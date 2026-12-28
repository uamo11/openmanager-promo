#!/usr/bin/env bash
# Graba en el emulador Android de CI (API 29, imagen "default" con adb root) los clips que el
# teléfono no puede dar sin riesgo: Dead Man Protection, ejecución protegida de un ELF, la bóveda
# .om4 y el backup root. Usa la build debug de OpenManager y sus demos (--es SHOW_DEMO_DIALOG).
# Salida: $OUT/<slot>.mp4 (+ <slot>.start = segundos a saltar al principio) y capturas de control.
# Cada bloque es independiente: si uno falla se descarta su clip y el vídeo usa la animación de respaldo.
set -u
PKG=com.y.om
MAIN=$PKG/me.zhanghai.android.files.filelist.FileListActivity
SETTINGS=$PKG/me.zhanghai.android.files.settings.SettingsActivity
APPS=$PKG/me.zhanghai.android.files.appmanager.InstalledAppsActivity
OUT=${OUT:-emu-clips}
APK=${APK:?APK no definido}
mkdir -p "$OUT/ui"
log() { echo "[emu] $*" | tee -a "$OUT/log.txt"; }

wait_boot() {
    adb wait-for-device
    for _ in $(seq 1 150); do
        [ "$(adb shell getprop sys.boot_completed 2>/dev/null | tr -d '\r')" = 1 ] && adb shell pm path android >/dev/null 2>&1 && break
        sleep 2
    done
    sleep 5
}
demo() { adb shell am start -n "$MAIN" --es SHOW_DEMO_DIALOG "$@" >/dev/null 2>&1; }
stop_app() { adb shell am force-stop $PKG; sleep 1; }
start_main() { adb shell am start -W -n "$MAIN" >/dev/null 2>&1; sleep "${1:-4}"; }
snap() { adb shell screencap -p /data/local/tmp/s.png >/dev/null 2>&1; adb pull /data/local/tmp/s.png "$OUT/ui/$1.png" >/dev/null 2>&1; }

dump() {
    adb shell uiautomator dump /data/local/tmp/ui.xml >/dev/null 2>&1
    adb shell cat /data/local/tmp/ui.xml > "$OUT/ui.xml" 2>/dev/null
}
# find_attr <text|content-desc|resource-id> <valor>: centro del primer nodo que contiene el valor.
find_attr() {
    dump
    python3 - "$OUT/ui.xml" "$1" "$2" <<'PY'
import html, re, sys
xml = open(sys.argv[1], encoding="utf-8", errors="replace").read()
attr, want = sys.argv[2], sys.argv[3].lower()
for node in re.findall(r"<node [^>]*>", xml):
    m = re.search(r' %s="([^"]*)"' % re.escape(attr), node)
    if not m:
        continue
    val = html.unescape(m.group(1)).lower()
    ok = val.endswith(":id/" + want) if attr == "resource-id" else want in val
    if ok:
        x1, y1, x2, y2 = map(int, re.search(r'bounds="\[(\d+),(\d+)\]\[(\d+),(\d+)\]"', node).groups())
        print((x1 + x2) // 2, (y1 + y2) // 2)
        sys.exit(0)
sys.exit(1)
PY
}
find_text() { local l; for l in "$@"; do find_attr text "$l" && return 0; done; return 1; }
find_desc() { local l; for l in "$@"; do find_attr content-desc "$l" && return 0; done; return 1; }
node_id() { find_attr resource-id "$1"; }

# Grabación con screenrecord (720x1600, tope de 3 min). rec_mark guarda desde qué segundo empieza lo interesante.
rec_start() {
    REC=$1
    adb shell rm -f "/sdcard/rec_$REC.mp4" >/dev/null 2>&1
    adb shell screenrecord --size 720x1600 --bit-rate 8000000 --time-limit "${2:-40}" "/sdcard/rec_$REC.mp4" >/dev/null 2>&1 &
    REC_PID=$!
    REC_T0=$(date +%s.%N)
    sleep 1
}
rec_t() { python3 -c "import sys;print(round(max(0.0, float(sys.argv[1]) - float(sys.argv[2]) + float(sys.argv[3])), 2))" "$(date +%s.%N)" "$REC_T0" "$1"; }
# rec_mark [antelación]: aquí empieza la acción. rec_end [margen]: aquí termina (se deja un margen para verla).
rec_mark() { rec_t "-${1:-0}" > "$OUT/$REC.start"; }
rec_end() { rec_t "${1:-1.2}" > "$OUT/$REC.end"; }
rec_stop() {
    sleep "${1:-1.5}"
    adb shell 'kill -2 $(pidof screenrecord)' >/dev/null 2>&1
    wait "$REC_PID" 2>/dev/null
    sleep 2
    if adb pull "/sdcard/rec_$REC.mp4" "$OUT/$REC.mp4" >/dev/null 2>&1; then
        log "clip $REC: $(stat -c%s "$OUT/$REC.mp4") bytes"
    else
        log "SIN CLIP $REC"
    fi
    adb shell rm -f "/sdcard/rec_$REC.mp4" >/dev/null 2>&1
}
drop() { rm -f "$OUT/$1.mp4" "$OUT/$1.start"; log "descartado $1: $2"; }

ime_off() { IMES=$(adb shell ime list -s | tr -d '\r'); for i in $IMES; do adb shell ime disable "$i" >/dev/null 2>&1; done; }
ime_on() { for i in ${IMES:-}; do adb shell ime enable "$i" >/dev/null 2>&1; done; [ -n "${IMES:-}" ] && adb shell ime set "$(echo "$IMES" | head -1)" >/dev/null 2>&1; }

log "=== Preparación ==="
wait_boot
adb root >/dev/null 2>&1; wait_boot
# Idioma del sistema en español (los textos del vídeo están en español).
adb shell setprop persist.sys.locale es-ES
adb shell setprop ctl.restart zygote
sleep 8; wait_boot
log "locale: $(adb shell getprop persist.sys.locale | tr -d '\r')"
adb install -r -t -g "$APK" >/dev/null 2>&1 || adb install -r -t "$APK" >/dev/null 2>&1
adb shell pm path $PKG >/dev/null 2>&1 || { log "no se instaló el APK"; exit 0; }
for p in READ_EXTERNAL_STORAGE WRITE_EXTERNAL_STORAGE POST_NOTIFICATIONS; do adb shell pm grant $PKG android.permission.$p >/dev/null 2>&1; done
adb shell appops set $PKG MANAGE_EXTERNAL_STORAGE allow >/dev/null 2>&1
# Tema oscuro, como en las capturas del teléfono.
adb shell am start -W -n "$SETTINGS" --es DEMO_THEME dark >/dev/null 2>&1; sleep 3; stop_app
# Barra de estado limpia: 12:00, batería llena, sin notificaciones.
adb shell settings put global sysui_demo_allowed 1
for args in "enter" "clock -e hhmm 1200" "battery -e level 100 -e plugged false" "network -e wifi show -e level 4" \
    "network -e mobile show -e datatype none -e level 4" "notifications -e visible false"; do
    # shellcheck disable=SC2086
    adb shell am broadcast -a com.android.systemui.demo -e command $args >/dev/null 2>&1
done
start_main 6; snap 00_main; stop_app

log "=== Dead Man Protection: rm -rf sobre /system bloqueado ==="
ime_off
start_main 4
rec_start deadman 40
demo guard_deadman
sleep 2.5
rec_mark 0
sleep 4.5
if pos=$(find_text "DEAD MAN"); then
    # shellcheck disable=SC2086
    adb shell input tap $pos; sleep 3; rec_end 0.8; snap deadman_sheet; rec_stop 1.5
    ran=$(adb shell cat /sdcard/om_guard_test/deadman_ran.txt 2>/dev/null | tr -d '\r')
    log "deadman: $ran"
else
    snap deadman_nobadge; rec_stop 0.5; drop deadman "sin insignia DEAD MAN"
fi
stop_app

log "=== Ejecución protegida: un ELF que se disfraza de [kworker] ==="
adb logcat -c
start_main 3
rec_start prun 40
demo prun_kworker
sleep 5
rec_mark 0
sleep 6
if pos=$(find_text "▸"); then
    # shellcheck disable=SC2086
    adb shell input tap $pos; sleep 2.5
    adb shell input swipe 540 1700 540 900 600; sleep 2
fi
rec_end 0.5
snap prun_report
rec_stop 1
red=$(adb logcat -d -s OMProtectedRun | grep "Report om_probe" | grep "finished=true" | tail -n 1)
log "prun: $red"
case "$red" in *"light=RED"*) ;; *) drop prun "informe no rojo";; esac
stop_app
ime_on

log "=== Bóveda .om4 ==="
VPASS=promo4242
adb shell run-as $PKG touch files/om_debug_vault_screens
start_main 3
adb logcat -c
demo vault_setup --es VAULT_PASSWORD $VPASS --es VAULT_CODE 4242
for _ in $(seq 1 60); do adb logcat -d -s OMVaultE2E | grep -q "setup code=" && break; sleep 1; done
log "vault: $(adb logcat -d -s OMVaultE2E | grep -m1 "setup" | sed 's/.*: //')"
mkdir -p "$OUT/fixtures"
i=0
for spec in "Atardecer:mandelbrot=s=1920x1080:r=24" "Ciudad de noche:testsrc2=s=1920x1080:r=24" "Playa:life=s=1280x720:mold=10:r=24:ratio=0.1:death_color=#C83232:life_color=#00ff00" "Montaña:cellauto=s=1920x1080:r=24:rule=110"; do
    title=${spec%%:*}; src=${spec#*:}
    ffmpeg -loglevel error -y -f lavfi -i "$src" -t 3 -c:v libx264 -preset ultrafast -pix_fmt yuv420p "$OUT/fixtures/$title.mp4" || continue
    adb push "$OUT/fixtures/$title.mp4" "/sdcard/Download/$title.mp4" >/dev/null
    before=$(adb logcat -d -s OMVaultE2E | grep -c "import ")
    demo vault_import --es VAULT_PASSWORD $VPASS --es DEMO_FILE "'/sdcard/Download/$title.mp4'"
    for _ in $(seq 1 90); do [ "$(adb logcat -d -s OMVaultE2E | grep -c "import ")" -gt "$before" ] && break; sleep 1; done
    i=$((i + 1))
done
log "vault: $i vídeos importados"
stop_app
start_main 4
if pos=$(node_id btnBottomAdd); then
    rec_start vault 150
    # La bóveda se abre con una pulsación larga oculta en el botón "+".
    # shellcheck disable=SC2086
    adb shell input swipe $pos $pos 3300
    sleep 2.5
    adb shell input text "$VPASS"; sleep 1
    if pos=$(node_id button1); then
        # El diálogo de contraseña es una ventana segura (sale en negro) y el desbloqueo con Argon2id
        # tarda en el emulador: el clip empieza cuando la cuadrícula de la bóveda ya está a la vista.
        # shellcheck disable=SC2086
        adb shell input tap $pos
        # dumpsys es instantáneo; uiautomator se bloquea con la ventana segura y el teclado abiertos.
        for _ in $(seq 1 40); do
            adb shell dumpsys activity activities 2>/dev/null | grep -E "mResumedActivity|ResumedActivity:" | grep -q "vault.VaultActivity" && break
            sleep 0.5
        done
        sleep 2
        rec_mark 0
        sleep 1.5
        for view in "Miniaturas grandes" "Large thumbnails" "Miniaturas" "Thumbnails"; do
            # shellcheck disable=SC2086
            if p2=$(find_desc "$view"); then adb shell input tap $p2; sleep 2.5; break; fi
        done
        rec_end 0.5
        snap vault_open
        rec_stop 1.5
    else
        snap vault_nodialog; rec_stop 0.5; drop vault "no apareció el diálogo de contraseña"
    fi
else
    log "vault: no hay btnBottomAdd"
fi
stop_app
adb shell run-as $PKG rm -f files/om_debug_vault_screens

log "=== Backup root (puente su sobre adb root) ==="
# La app pide root con libsu (`su`). En el emulador solo adb tiene root, así que un pequeño `su`
# reenvía cada sesión a un shell root que escucha en 127.0.0.1:9999. libsu espera un marcador
# también por stderr, así que el stderr del shell root vuelve por un FIFO propio de cada sesión.
adb shell setenforce 0 >/dev/null 2>&1
adb shell "mkdir -p /data/local/tmp/omsu && chmod 777 /data/local/tmp/omsu"
cat > "$OUT/su" <<'SU'
#!/system/bin/sh
case "$1" in
    -v|--version) echo "26.0:OMBRIDGE"; exit 0 ;;
    -V) echo 26000; exit 0 ;;
esac
NC="/system/bin/toybox nc 127.0.0.1 9999"
while [ $# -gt 0 ]; do
    case "$1" in
        -c) shift; printf '/dev/null\n%s\nexit\n' "$1" | $NC; exit $? ;;
        *) shift ;;
    esac
done
f=/data/local/tmp/omsu/err.$$
rm -f "$f"; mkfifo -m 666 "$f"
cat "$f" >&2 &
{ echo "$f"; cat; } | $NC
rm -f "$f"
SU
cat > "$OUT/rootsh" <<'RS'
#!/system/bin/sh
read -r f
exec /system/bin/sh 2>"$f"
RS
adb push "$OUT/su" /data/local/tmp/su >/dev/null 2>&1
adb push "$OUT/rootsh" /data/local/tmp/omsu/rootsh >/dev/null 2>&1
adb shell chmod 755 /data/local/tmp/su /data/local/tmp/omsu/rootsh
adb shell "chcon u:object_r:system_file:s0 /data/local/tmp/su" >/dev/null 2>&1
adb shell "mount -o bind /data/local/tmp/su /system/xbin/su" >/dev/null 2>&1 || log "backup: no se pudo montar /system/xbin/su"
adb shell "setsid nohup /system/bin/toybox nc -L -s 127.0.0.1 -p 9999 /system/bin/sh /data/local/tmp/omsu/rootsh </dev/null >/dev/null 2>&1 &" >/dev/null 2>&1
sleep 2
log "backup: stderr por FIFO → $(adb shell "echo 'echo out; echo err >&2; exit' | /data/local/tmp/su 2>&1 | tr '\n' ' '" | tr -d '\r')"
log "backup: su -c id → $(adb shell "/data/local/tmp/su -c id" 2>&1 | tr -d '\r' | head -1)"
if adb shell "/data/local/tmp/su -c id" 2>/dev/null | grep -q "uid=0"; then
    adb shell am start -W -n "$APPS" >/dev/null 2>&1; sleep 6
    # No vale OpenManager: el backup hace `am force-stop` del paquete y se cerraría a sí misma.
    if p0=$(find_text "Sistema ("); then
        # shellcheck disable=SC2086
        adb shell input tap $p0; sleep 3
    fi
    pos=""
    for _ in 1 2 3 4 5 6 7 8; do
        pos=$(find_text "Calculadora" "Calendario" "Contactos" "Galería" "Reloj" "Cámara") && break
        adb shell input swipe 540 1900 540 700 400; sleep 1.5
    done
    if [ -n "$pos" ]; then
        rec_start backup 60
        rec_mark 0.3
        # shellcheck disable=SC2086
        adb shell input tap $pos; sleep 2.5
        found=""
        for _ in 1 2 3 4 5 6 7; do
            if p2=$(node_id btnActionBackup); then found=$p2; break; fi
            adb shell input swipe 540 1800 540 900 500; sleep 1.2
        done
        if [ -n "$found" ]; then
            # shellcheck disable=SC2086
            adb shell input tap $found
            for _ in $(seq 1 60); do find_text "Backup guardado" "El backup falló" "Backup saved" "Backup failed" >/dev/null && break; sleep 2; done
            rec_end 1.5
            sleep 1.5; snap backup_result
            grep -o 'text="[^"]*"' "$OUT/ui.xml" | head -8 | tee -a "$OUT/log.txt"
            rec_stop 1.5
            if find_text "Backup guardado" "Backup saved" >/dev/null; then log "backup: guardado"; else drop backup "el backup no terminó bien"; fi
        else
            rec_stop 0.3; drop backup "no se encontró el botón de backup"
        fi
    else
        log "backup: no se encontró ninguna app en la lista"
    fi
else
    log "backup: el puente su no dio root"
fi
stop_app

# Variedad de temas reales usando DEMO_THEME y DEMO_THEME_COLOR.
rec_theme() {
    local slot=$1 theme=$2 color=$3 md3=${4:-off}
    log "=== Tema $slot ($theme / $color / md3=$md3) ==="
    stop_app
    adb shell am start -W -n "$SETTINGS" --es DEMO_THEME "$theme" --es DEMO_THEME_COLOR "$color" --es DEMO_MD3 "$md3" >/dev/null 2>&1
    sleep 2.5
    stop_app
    start_main 4
    rec_start "$slot" 12
    rec_mark 0
    adb shell input swipe 540 1700 540 900 500
    sleep 1.8
    adb shell input swipe 540 900 540 1700 500
    sleep 1.8
    rec_end 0.3
    snap "$slot"
    rec_stop 0.8
    stop_app
}

rec_theme theme_light light MATERIAL_BLUE off
rec_theme theme_amoled amoled MATERIAL_CYAN off
rec_theme theme_emerald dark MATERIAL_GREEN off
rec_theme theme_amber dark MATERIAL_AMBER off
rec_theme theme_purple dark MATERIAL_DEEP_PURPLE on

# Restaurar tema oscuro por defecto.
adb shell am start -W -n "$SETTINGS" --es DEMO_THEME dark --es DEMO_THEME_COLOR MATERIAL_GREEN --es DEMO_MD3 off >/dev/null 2>&1
sleep 2
stop_app

log "=== Tienda de plugins ==="
STORE=$PKG/me.zhanghai.android.files.extensions.OmStoreActivity
if adb shell am start -W -n "$STORE" >/dev/null 2>&1; then
    sleep 4
    rec_start plugins 16
    rec_mark 0
    adb shell input swipe 540 1700 540 900 600
    sleep 2
    adb shell input swipe 540 1700 540 900 600
    sleep 2
    rec_end 0.3
    snap plugins
    rec_stop 0.8
else
    log "plugins: no se pudo abrir OmStoreActivity"
fi
stop_app

log "=== Fin ==="
ls -la "$OUT" | tee -a "$OUT/log.txt"
exit 0
