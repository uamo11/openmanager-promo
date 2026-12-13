# OpenManager · vídeos promocionales

Proyecto [Remotion](https://www.remotion.dev/) con los dos vídeos promocionales de
[OpenManager](https://github.com/uamo11/OpenManager):

| Composición | Formato | Duración | Salida |
|---|---|---|---|
| `OpenManager-16x9` | 1920×1080, 60 fps | ~80 s | `openmanager-16x9.mp4` (YouTube) |
| `OpenManager-Short-9x16` | 1080×1920, 60 fps | ~44 s | `openmanager-short-9x16.mp4` (Shorts, Reels, TikTok) |

## Render: solo en GitHub Actions

No renderices en el VPS (1 GB de RAM: Chrome + ffmpeg harían OOM). Lanza el workflow
**Render promo videos** (`.github/workflows/render-videos.yml`) desde la pestaña Actions o con:

```bash
gh workflow run render-videos.yml -f om_release=v3.5.9
```

1. **`emulator-clips`**: arranca un emulador Android (API 29, imagen con `adb root`), instala el APK
   debug de la release indicada y graba con `screenrecord` los clips de seguridad que no conviene
   grabar en un teléfono real (`tools/record-emulator.sh`): Dead Man Protection, ejecución protegida
   de un ELF, bóveda `.om4` y backup root (a través de un puente `su` sobre `adb root`).
2. **`render`** (matriz 16:9 y 9:16): descarga esos clips, genera `src/generated/emuClips.ts`
   (`tools/gen-emu-manifest.mjs`), comprueba tipos y renderiza. Los MP4 quedan como *Artifacts*.

Si un clip del emulador falla, su slot usa una animación de respaldo (`src/fallbacks/`), así que el
render nunca se queda sin vídeo.

### Clips subidos a mano

Un MP4 en `public/clips/manual/<slot>.mp4` sustituye al clip del emulador y a la animación. Slots:
`deadman`, `prun`, `imgui`, `vault`, `backup`. El menú **ImGui con root** no puede ejecutarse en el
emulador de CI: para usar el real, sube un clip vertical de ~5 s como `public/clips/manual/imgui.mp4`.

## Estructura

- `public/clips/phone/<clip>/`: secuencias PNG 720×1640 grabadas en un teléfono real + `manifest.json`
  (marca de tiempo de cada frame). `src/clips.ts` las importa.
- `src/Promo.tsx`: guion (escenas, duraciones por formato, textos ES/EN, transiciones, música y SFX).
- `src/scenes/`: `Hook`, `FeatureTour` (teléfono + lista de funciones) y `Cta`.
- `src/components/`: mockup del teléfono, reproductor de secuencias, fondo y tipografía cinética.

Comprobación local (sin renderizar): `npm ci && npx tsc --noEmit`.

## Créditos de audio

- Música del vídeo 16:9: *The Upbeat Inspiring Corporate* (Pixabay, licencia de contenido de Pixabay: uso libre, sin atribución obligatoria).
- Música del Short 9:16: beat dark tech minimalista generado por síntesis en `tools/gen-music.py` (sin muestras de terceros).
- Efectos de sonido: generados por síntesis en `tools/gen-sfx.py` (sin muestras de terceros).
