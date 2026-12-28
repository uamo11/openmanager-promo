import React, { createContext, useContext } from "react";
import { AbsoluteFill, Audio, Easing, Img, interpolate, OffthreadVideo, Sequence, spring, staticFile, useCurrentFrame, useVideoConfig } from "remotion";
import { EmuClipId, PHONE_CLIPS, PhoneClipId } from "./clips";
import { MediaView } from "./components/Media";
import { PhoneMockup, SCREEN_H, SCREEN_W } from "./components/PhoneMockup";
import { EMU_CLIPS } from "./generated/emuClips";
import { LayoutProvider, useLayout } from "./layout";
import { C, FONT, FPS, MONO } from "./theme";

export type V4Format = "landscape" | "portrait";
export type V4Lang = "en" | "zh";
const LangContext = createContext<V4Lang>("en");
const useLang = (): V4Lang => useContext(LangContext);
const useT = () => {
  const lang = useLang();
  return (en: string, zh: string) => (lang === "zh" ? zh : en);
};

/* ------------------------------------------------------------------------------------------------
 * Rejilla musical: 138 BPM. Todo el montaje se mide en pulsos (beats) y solo se redondea a frames
 * al final, así los cortes caen siempre en el pulso y no acumulan deriva.
 * ---------------------------------------------------------------------------------------------- */
const BPM = 138;
const BEAT_F = (60 / BPM) * FPS; // 26,087 frames
const beatToFrame = (beat: number): number => Math.round(beat * BEAT_F);

type SceneId =
  | "hook"
  | "mcp"
  | "audit"
  | "memory"
  | "root"
  | "plugins"
  | "icons"
  | "themes"
  | "opencode"
  | "ultra"
  | "editor"
  | "smali"
  | "hex"
  | "montage"
  | "cta";

type Section = { name: string; startBeat: number; scenes: [SceneId, number][] };

/** Secciones de public/music/cyber-v4-*.wav (tools/gen-music-v4.py): startBeat = compás × 4. */
const SECTIONS: Record<V4Format, Section[]> = {
  landscape: [
    { name: "intro", startBeat: 0, scenes: [["hook", 8]] },
    { name: "drop1", startBeat: 8, scenes: [["mcp", 12], ["audit", 8], ["memory", 12], ["root", 8]] }, // 3,48 s
    { name: "breakdown", startBeat: 48, scenes: [["icons", 16], ["themes", 16]] }, // 20,87 s
    { name: "build2", startBeat: 80, scenes: [["plugins", 4]] }, // 34,78 s
    { name: "drop2", startBeat: 84, scenes: [["opencode", 12], ["ultra", 8], ["editor", 8], ["smali", 3], ["hex", 3], ["montage", 6]] }, // 36,52 s
    { name: "outro", startBeat: 124, scenes: [["cta", 0]] }, // 53,91 s → final
  ],
  portrait: [
    { name: "intro", startBeat: 0, scenes: [["hook", 8]] },
    { name: "drop1", startBeat: 8, scenes: [["mcp", 5], ["audit", 5], ["memory", 5], ["root", 5], ["plugins", 4]] }, // 3,48 s
    { name: "breakdown", startBeat: 32, scenes: [["icons", 10], ["themes", 10]] }, // 13,91 s
    { name: "drop2", startBeat: 52, scenes: [["opencode", 6], ["ultra", 4], ["editor", 3], ["smali", 2], ["hex", 2], ["montage", 3]] }, // 22,61 s
    { name: "outro", startBeat: 72, scenes: [["cta", 0]] }, // 31,30 s → final
  ],
};

/** Duración exacta de cada pista. */
const TOTAL_SECONDS: Record<V4Format, number> = { landscape: 60, portrait: 36 };

export const totalV4Frames = (fmt: V4Format): number => TOTAL_SECONDS[fmt] * FPS;

type Placed = { id: SceneId; section: string; from: number; dur: number; beats: number };

/** Coloca las escenas y falla al cargar si alguna sección no empieza justo en su frontera musical. */
const placeScenes = (fmt: V4Format): Placed[] => {
  const total = totalV4Frames(fmt);
  const out: Placed[] = [];
  let beat = 0;
  for (const s of SECTIONS[fmt]) {
    if (beat !== s.startBeat) throw new Error(`V4 ${fmt}: "${s.name}" empieza en el pulso ${beat}, no en ${s.startBeat}`);
    for (const [id, beats] of s.scenes) {
      const from = beatToFrame(beat);
      const end = beats === 0 ? total : beatToFrame(beat + beats);
      out.push({ id, section: s.name, from, dur: end - from, beats: beats === 0 ? (total - from) / BEAT_F : beats });
      beat += beats;
    }
  }
  return out;
};

const PLACED: Record<V4Format, Placed[]> = { landscape: placeScenes("landscape"), portrait: placeScenes("portrait") };

/* ------------------------------------------------------------------------------------------------
 * Recursos
 * ---------------------------------------------------------------------------------------------- */
const SFX = {
  darkDrop: "sfx-v2/dark-drop.wav",
  metalSlam: "sfx-v2/metal-slam.wav",
  hitBoom: "sfx-v2/hit-boom.wav",
  hitImpact: "sfx-v2/hit-impact.wav",
  riser: "sfx-v2/riser.wav",
  whoosh: "sfx-v2/whoosh.wav",
  swipeCam: "sfx-v2/swipe-cam.wav",
  glitchSlide: "sfx-v2/glitch-slide.wav",
  glitchPower: "sfx-v2/glitch-power.wav",
  hyperZoom: "sfx-v2/hyper-zoom.wav",
  accessGranted: "sfx-v2/access-granted.wav",
  dataTransfer: "sfx-v2/data-transfer.wav",
  flash: "sfx-v2/flash.wav",
  pixelPerc: "sfx-v2/pixel-perc.wav",
  click: "sfx-v2/click.mp3",
  pop: "sfx-v2/pop.mp3",
  notify: "sfx-v2/notify.mp3",
  typing: "sfx-v2/typing.mp3",
} as const;
type SfxKey = keyof typeof SFX;

const Sfx: React.FC<{ k: SfxKey; at?: number; vol?: number; len?: number }> = ({ k, at = 0, vol = 0.36, len = 90 }) => (
  <Sequence from={at} durationInFrames={len} layout="none">
    <Audio src={staticFile(SFX[k])} volume={vol} />
  </Sequence>
);

/** Los fondos duran más que la escena más larga (16 pulsos ≈ 7 s), así que no hace falta <Loop>. */
const BG = {
  glow: { src: "fx-v3/hd-glow.mp4", opacity: 0.6 },
  iman: { src: "fx-v3/iman-bg.mp4", opacity: 0.66 },
  fire: { src: "fx-v3/fire-particles.mp4", opacity: 0.7 },
  matrix: { src: "fx-v3/matrix-rain.mp4", opacity: 0.45 },
  paper: { src: "fx-v3/paper-bg.mp4", opacity: 0.5 },
  stripe: { src: "fx-v3/grid-stripe.mp4", opacity: 0.45 },
  particles: { src: "fx-v3/white-particles.mp4", opacity: 0.6 },
  lines: { src: "bg-v2/lines-abstract.mp4", opacity: 0.55 },
  topo: { src: "bg-v2/topographic.mp4", opacity: 0.5 },
} as const;
type BgKey = keyof typeof BG;

/** Ruta de una captura real; falla al cargar si el fotograma no figura en el manifest del clip. */
const shot = (clip: PhoneClipId, n: number): string => {
  const f = `${String(n).padStart(4, "0")}.png`;
  const frames: { f: string }[] = PHONE_CLIPS[clip].frames;
  if (!frames.some((x) => x.f === f)) throw new Error(`V4: ${clip}/${f} no existe en su manifest`);
  return `clips/phone/${clip}/${f}`;
};

/* ------------------------------------------------------------------------------------------------
 * Pulso, transiciones y fondo
 * ---------------------------------------------------------------------------------------------- */
type SceneCtx = { beats: number; dur: number; energy: number; accent: string };
const SceneContext = createContext<SceneCtx>({ beats: 1, dur: 1, energy: 1, accent: C.green });
const useScene = (): SceneCtx => useContext(SceneContext);

/** Envolvente 0–1 que golpea en cada pulso (todas las escenas empiezan en un pulso exacto). */
const beatPulse = (f: number): number => Math.exp(-((f / BEAT_F) % 1) * 4.5);

const MotionBg: React.FC<{ bg: BgKey; bg2?: BgKey; dim: number }> = ({ bg, bg2, dim }) => {
  const f = useCurrentFrame();
  const { accent, energy } = useScene();
  const p = beatPulse(f) * energy;
  const cover: React.CSSProperties = { width: "100%", height: "100%", objectFit: "cover" };
  return (
    <AbsoluteFill style={{ backgroundColor: "#04060a", overflow: "hidden" }}>
      <AbsoluteFill style={{ opacity: BG[bg].opacity, transform: `scale(${1.04 + p * 0.018})` }}>
        <OffthreadVideo src={staticFile(BG[bg].src)} muted style={cover} />
      </AbsoluteFill>
      {bg2 ? (
        <AbsoluteFill style={{ opacity: BG[bg2].opacity * 0.65, mixBlendMode: "screen" }}>
          <OffthreadVideo src={staticFile(BG[bg2].src)} muted style={cover} />
        </AbsoluteFill>
      ) : null}
      <AbsoluteFill style={{ background: `radial-gradient(ellipse 75% 65% at 50% 45%, ${accent}30 0%, rgba(4,6,10,${dim}) 74%, rgba(2,3,6,0.94) 100%)` }} />
      {/* Pulso ambiental a 138 BPM */}
      <AbsoluteFill style={{ opacity: p * 0.5, background: `radial-gradient(ellipse 60% 45% at 50% 108%, ${accent}aa 0%, transparent 70%)` }} />
      <AbsoluteFill style={{ opacity: 0.12 + p * 0.45, boxShadow: `inset 0 0 160px ${accent}66` }} />
    </AbsoluteFill>
  );
};

type EnterKind = "whip" | "punch" | "none";
const ENTER_F = 11;
const EXIT_F = 5;

/**
 * Transición de cámara: látigo lateral o golpe de zoom. Al asentarse devuelve estilos vacíos, de
 * modo que el contenido queda sin transform ni filter y el texto se rasteriza sin remuestreo.
 */
const CameraShell: React.FC<{ enter: EnterKind; dir: 1 | -1; exit: boolean; children: React.ReactNode }> = ({ enter, dir, exit, children }) => {
  const f = useCurrentFrame();
  const { width } = useVideoConfig();
  const { dur } = useScene();
  const style: React.CSSProperties = {};
  const out = exit ? interpolate(f, [dur - EXIT_F, dur], [0, 1], { extrapolateLeft: "clamp", extrapolateRight: "clamp", easing: Easing.in(Easing.cubic) }) : 0;
  if (enter !== "none" && f < ENTER_F) {
    const r = 1 - interpolate(f, [0, ENTER_F], [0, 1], { easing: Easing.out(Easing.cubic) });
    if (enter === "whip") {
      style.transform = `translateX(${dir * r * width * 0.5}px)`;
      style.filter = `blur(${r * 12}px)`;
    } else {
      style.transform = `scale(${1 + r * 0.16})`;
      style.filter = `blur(${r * 6}px)`;
    }
  } else if (out > 0) {
    style.transform = `translateX(${-dir * out * width * 0.35}px)`;
    style.filter = `blur(${out * 12}px)`;
  }
  return <AbsoluteFill style={style}>{children}</AbsoluteFill>;
};

/** Estelas horizontales que acompañan al látigo. */
const WhipStreaks: React.FC<{ dir: 1 | -1 }> = ({ dir }) => {
  const f = useCurrentFrame();
  const { width, height } = useVideoConfig();
  const { accent } = useScene();
  if (f > 12) return null;
  const x = interpolate(f, [0, 12], [dir * width, -dir * width]);
  const o = interpolate(f, [0, 3, 12], [0.7, 0.5, 0]);
  return (
    <AbsoluteFill style={{ opacity: o, transform: `translateX(${x}px)` }}>
      {[0.14, 0.33, 0.52, 0.71, 0.88].map((y, i) => (
        <div key={y} style={{ position: "absolute", left: 0, right: 0, top: y * height, height: i % 2 ? 3 : 7, background: `linear-gradient(90deg, transparent, ${i % 2 ? "#ffffff" : accent}, transparent)` }} />
      ))}
    </AbsoluteFill>
  );
};

const ImpactFlash: React.FC = () => {
  const f = useCurrentFrame();
  const { accent } = useScene();
  if (f > 9) return null;
  return <AbsoluteFill style={{ background: accent, opacity: interpolate(f, [0, 9], [0.42, 0]) }} />;
};

/** Barrido de luz brillante. El padre debe tener position relative/absolute y overflow hidden. */
const Sweep: React.FC<{ delay?: number; every?: number; strength?: number }> = ({ delay = 8, every = BEAT_F * 4, strength = 0.38 }) => {
  const f = useCurrentFrame();
  if (f < delay) return null;
  const t = (f - delay) % every;
  if (t > 30) return null;
  const x = interpolate(t, [0, 30], [-120, 220], { easing: Easing.inOut(Easing.quad) });
  return (
    <div
      style={{
        position: "absolute",
        top: 0,
        bottom: 0,
        left: 0,
        width: "50%",
        transform: `translateX(${x}%) skewX(-18deg)`,
        background: `linear-gradient(90deg, transparent, rgba(255,255,255,${strength}), transparent)`,
      }}
    />
  );
};

/* ------------------------------------------------------------------------------------------------
 * Tipografía cinética y HUD
 * ---------------------------------------------------------------------------------------------- */

/** Mayor cuerpo que cabe en el ancho dado (Inter Black ≈ 0,70 em; CJK ≈ 1,05 em por carácter). */
const lineUnits = (line: string): number =>
  Array.from(line).reduce((a, ch) => a + (ch.charCodeAt(0) > 0x2e80 ? 1.05 : 0.7), 0);
const fitSize = (lines: string[], width: number, max: number): number =>
  Math.floor(Math.min(max, width / Math.max(1, ...lines.map(lineUnits))));

/** Titular con máscara: cada palabra sube desde detrás de su propia línea. La última línea va en color. */
const Headline: React.FC<{ lines: string[]; size: number; align: "left" | "center"; accent: string; delay?: number }> = ({ lines, size, align, accent, delay = 2 }) => {
  const f = useCurrentFrame();
  const { fps } = useVideoConfig();
  let n = 0;
  return (
    <div style={{ fontFamily: FONT, fontWeight: 900, fontSize: size, letterSpacing: -size * 0.035, lineHeight: 1.08, textAlign: align }}>
      {lines.map((line, li) => (
        <div key={li} style={{ whiteSpace: "nowrap", color: li === lines.length - 1 && lines.length > 1 ? accent : "#ffffff" }}>
          {line.split(" ").map((w, wi) => {
            const p = spring({ frame: f - delay - n++ * 3, fps, config: { damping: 17, stiffness: 210 } });
            return (
              <React.Fragment key={wi}>
                {wi > 0 ? " " : null}
                <span style={{ display: "inline-block", overflow: "hidden", verticalAlign: "top", padding: "0 0.07em", margin: "0 -0.07em" }}>
                  <span style={{ display: "inline-block", transform: p > 0.999 ? undefined : `translateY(${(1 - p) * 112}%)` }}>{w}</span>
                </span>
              </React.Fragment>
            );
          })}
        </div>
      ))}
    </div>
  );
};

const Kicker: React.FC<{ text: string; accent: string }> = ({ text, accent }) => {
  const { isPortrait } = useLayout();
  const f = useCurrentFrame();
  const { fps } = useVideoConfig();
  const p = spring({ frame: f, fps, config: { damping: 16, stiffness: 240 } });
  return (
    <div style={{ position: "relative", overflow: "hidden", borderRadius: 10, background: accent, color: "#05090e", fontFamily: MONO, fontWeight: 700, fontSize: isPortrait ? 26 : 22, letterSpacing: 3, padding: "7px 18px", whiteSpace: "nowrap", opacity: p }}>
      {text}
      <Sweep strength={0.65} delay={14} />
    </div>
  );
};

type Stat = { value: string; label: string } | { count: number; decimals?: number; prefix?: string; suffix?: string; label: string };

/** Tarjeta HUD de cristal; los valores numéricos suben hasta el dato leído en la captura. */
const StatHud: React.FC<{ stat: Stat; accent: string; index: number }> = ({ stat, accent, index }) => {
  const f = useCurrentFrame();
  const { fps } = useVideoConfig();
  const { isPortrait } = useLayout();
  const start = 6 + index * 5;
  const p = spring({ frame: f - start, fps, config: { damping: 15, stiffness: 200 } });
  let text: string;
  if ("count" in stat) {
    const v = interpolate(f, [start, start + 26], [0, stat.count], { extrapolateLeft: "clamp", extrapolateRight: "clamp", easing: Easing.out(Easing.cubic) });
    const d = stat.decimals ?? 0;
    text = `${stat.prefix ?? ""}${v.toLocaleString("en-US", { minimumFractionDigits: d, maximumFractionDigits: d })}${stat.suffix ?? ""}`;
  } else {
    text = stat.value;
  }
  return (
    <div
      style={{
        position: "relative",
        overflow: "hidden",
        borderRadius: 20,
        padding: isPortrait ? "12px 24px" : "16px 26px",
        background: "linear-gradient(150deg, rgba(24,32,43,0.94), rgba(7,11,17,0.94))",
        border: `2px solid ${accent}88`,
        boxShadow: `0 14px 40px rgba(0,0,0,0.5), 0 0 34px ${accent}33`,
        opacity: Math.min(1, p),
        transform: p > 0.999 ? undefined : `translateY(${(1 - p) * 36}px)`,
        whiteSpace: "nowrap",
      }}
    >
      <div style={{ fontFamily: FONT, fontWeight: 900, fontSize: isPortrait ? 48 : 50, lineHeight: 1.08, letterSpacing: -1.5, color: "#fff", fontVariantNumeric: "tabular-nums" }}>{text}</div>
      <div style={{ fontFamily: MONO, fontWeight: 700, fontSize: isPortrait ? 22 : 20, letterSpacing: 2, color: accent, marginTop: 2 }}>{stat.label}</div>
      <Sweep delay={start + 22} strength={0.22} />
    </div>
  );
};

/* Zonas verticales de 9:16: la cabecera termina en y=510 y ningún teléfono sube de y=531. */
const P_HEADER_TOP = 80;
const P_HEADER_H = 430;
const P_PHONE_BOTTOM = 50;

const PortraitHeader: React.FC<{ kicker: string; lines: string[]; accent: string; max?: number; children?: React.ReactNode }> = ({ kicker, lines, accent, max = 104, children }) => (
  <div style={{ position: "absolute", top: P_HEADER_TOP, height: P_HEADER_H, left: 50, right: 50, display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", gap: 18 }}>
    <Kicker text={kicker} accent={accent} />
    <Headline lines={lines} size={fitSize(lines, 980, lines.length > 1 ? Math.min(max, 92) : max)} align="center" accent={accent} />
    {children ? <div style={{ display: "flex", gap: 16, alignItems: "stretch", justifyContent: "center" }}>{children}</div> : null}
  </div>
);

/** Columna de texto de 16:9, centrada en vertical junto al teléfono. */
const SideHeader: React.FC<{ kicker: string; lines: string[]; accent: string; left: number; width: number; max?: number; children?: React.ReactNode }> = ({ kicker, lines, accent, left, width, max = 112, children }) => (
  <div style={{ position: "absolute", top: 0, bottom: 0, left, width, display: "flex", flexDirection: "column", alignItems: "flex-start", justifyContent: "center", gap: 22 }}>
    <Kicker text={kicker} accent={accent} />
    <Headline lines={lines} size={fitSize(lines, width, max)} align="left" accent={accent} />
    {children ? <div style={{ display: "flex", flexWrap: "wrap", gap: 18, marginTop: 10 }}>{children}</div> : null}
  </div>
);

/* ------------------------------------------------------------------------------------------------
 * Capturas reales
 * ---------------------------------------------------------------------------------------------- */
type Box = [x: number, y: number, w: number, h: number]; // en píxeles de la captura (720x1640)
type Step = { src: string; w: number; focus?: Box; label?: string };

/** Reparte los pulsos según el peso de cada paso, ajustado a semicorcheas. */
const stepFrames = (steps: { w: number }[], beats: number): number[] => {
  const total = steps.reduce((a, s) => a + s.w, 0);
  let acc = 0;
  return steps.map((s) => {
    const at = beatToFrame(Math.round((acc / total) * beats * 4) / 4);
    acc += s.w;
    return at;
  });
};

const activeStep = (starts: number[], f: number): number => {
  let i = 0;
  while (i + 1 < starts.length && starts[i + 1] <= f) i++;
  return i;
};

/** Marco que señala el dato real dentro de la captura. */
const FocusBox: React.FC<{ box: Box; local: number; accent: string }> = ({ box: [x, y, w, h], local, accent }) => {
  const { fps } = useVideoConfig();
  const p = spring({ frame: local - 8, fps, config: { damping: 15, stiffness: 190 } });
  if (p <= 0) return null;
  const pad = 8 + (1 - p) * 40;
  return (
    <div
      style={{
        position: "absolute",
        left: x - pad,
        top: y - pad,
        width: w + pad * 2,
        height: h + pad * 2,
        borderRadius: 18,
        border: `5px solid ${accent}`,
        boxShadow: `0 0 34px ${accent}`,
        opacity: Math.min(1, p),
      }}
    />
  );
};

/**
 * Reproduce capturas reales al pulso. Con hardCut (código, hex, terminal) no hay fundidos: cada
 * fotograma en pantalla es exactamente una captura, sin mezclar dos textos.
 */
const Reel: React.FC<{ steps: Step[]; beats: number; accent: string; hardCut?: boolean }> = ({ steps, beats, accent, hardCut }) => {
  const f = useCurrentFrame();
  const starts = stepFrames(steps, beats);
  const i = activeStep(starts, f);
  const local = f - starts[i];
  const cur = steps[i];
  const changed = i > 0 && steps[i - 1].src !== cur.src;
  const t = hardCut || !changed ? 1 : interpolate(local, [0, 7], [0, 1], { extrapolateRight: "clamp", easing: Easing.out(Easing.cubic) });
  const img: React.CSSProperties = { position: "absolute", left: 0, top: 0, width: SCREEN_W, height: SCREEN_H };
  return (
    <AbsoluteFill style={{ backgroundColor: "#000", overflow: "hidden" }}>
      {t < 1 ? <Img src={staticFile(steps[i - 1].src)} style={{ ...img, transform: `translateX(${-t * 200}px)` }} /> : null}
      <Img src={staticFile(cur.src)} style={t < 1 ? { ...img, transform: `translateX(${(1 - t) * SCREEN_W}px)` } : img} />
      {cur.focus ? <FocusBox box={cur.focus} local={local} accent={accent} /> : null}
    </AbsoluteFill>
  );
};

const phoneWidth = (h: number): number => {
  const bezel = Math.round(h * 0.016);
  return ((h - bezel * 2) * SCREEN_W) / SCREEN_H + bezel * 2;
};

/** Teléfono con inclinación ligera que se endereza (solo para pantallas que no son código). */
const TiltPhone: React.FC<{ height: number; tilt: number; accent: string; children: React.ReactNode }> = ({ height, tilt, accent, children }) => {
  const f = useCurrentFrame();
  const { fps } = useVideoConfig();
  const { dur } = useScene();
  const e = spring({ frame: f, fps, config: { damping: 18, stiffness: 90 } });
  const ry = tilt * (2.6 - 1.6 * e);
  return (
    <div style={{ transformOrigin: "50% 100%", transform: `perspective(2200px) rotateY(${ry}deg) scale(${interpolate(f, [0, dur], [1, 1.02])})` }}>
      <PhoneMockup height={height} glow={accent}>
        {children}
        <Sweep delay={10} every={BEAT_F * 8} strength={0.16} />
      </PhoneMockup>
    </div>
  );
};

/** Teléfono PLANO para texto: sin rotateX/rotateY, solo un avance limpio de 1.00 a 1.03. */
const FlatPhone: React.FC<{ height: number; accent: string; children: React.ReactNode }> = ({ height, accent, children }) => {
  const f = useCurrentFrame();
  const { dur } = useScene();
  return (
    <div style={{ transformOrigin: "50% 100%", transform: `scale(${interpolate(f, [0, dur], [1, 1.03])})` }}>
      <PhoneMockup height={height} glow={accent}>
        {children}
      </PhoneMockup>
    </div>
  );
};

const PortraitPhoneSlot: React.FC<{ height: number; children: React.ReactNode }> = ({ height, children }) => (
  <div style={{ position: "absolute", bottom: P_PHONE_BOTTOM, left: Math.round((1080 - phoneWidth(height)) / 2) }}>{children}</div>
);

const LENS_W = SCREEN_W;
const LENS_H = 640;

/** Recorte de la misma captura a escala 1:1: un píxel del teléfono = un píxel del vídeo. */
const PixelLens: React.FC<{ steps: Step[]; beats: number; cropY: number; accent: string; title: string }> = ({ steps, beats, cropY, accent, title }) => {
  const f = useCurrentFrame();
  const i = activeStep(stepFrames(steps, beats), f);
  return (
    <div style={{ width: LENS_W, borderRadius: 16, overflow: "hidden", boxShadow: `0 0 0 2px ${accent}99, 0 24px 70px rgba(0,0,0,0.6)`, background: "#0b1017" }}>
      <div style={{ position: "relative", overflow: "hidden", height: 44, display: "flex", alignItems: "center", justifyContent: "space-between", padding: "0 18px", fontFamily: MONO, fontWeight: 700, fontSize: 20, color: "#dbe5f0", background: "#151c26" }}>
        <span>{title}</span>
        <span style={{ color: accent }}>1:1 PIXELS</span>
        <Sweep strength={0.25} delay={18} />
      </div>
      <div style={{ position: "relative", width: LENS_W, height: LENS_H, overflow: "hidden" }}>
        <Img src={staticFile(steps[i].src)} style={{ position: "absolute", left: 0, top: -cropY, width: SCREEN_W, height: SCREEN_H, maxWidth: "none" }} />
      </div>
    </div>
  );
};

/* ------------------------------------------------------------------------------------------------
 * Plantillas
 * ---------------------------------------------------------------------------------------------- */
type Copy = { kicker: string; lines: string[]; stats?: Stat[] };

const Stats: React.FC<{ stats?: Stat[]; accent: string }> = ({ stats = [], accent }) => (
  <>
    {stats.map((s, i) => (
      <StatHud key={s.label} stat={s} accent={accent} index={i} />
    ))}
  </>
);

/** Un teléfono protagonista con ligera perspectiva. */
const HeroScene: React.FC<Copy & { steps: Step[]; phoneLeft?: boolean }> = ({ kicker, lines, stats, steps, phoneLeft }) => {
  const { isPortrait } = useLayout();
  const { accent, beats } = useScene();
  const reel = <Reel steps={steps} beats={beats} accent={accent} />;
  if (isPortrait) {
    return (
      <AbsoluteFill>
        <PortraitHeader kicker={kicker} lines={lines} accent={accent}>
          {stats ? <Stats stats={stats} accent={accent} /> : null}
        </PortraitHeader>
        <PortraitPhoneSlot height={1270}>
          <TiltPhone height={1270} tilt={-3} accent={accent}>{reel}</TiltPhone>
        </PortraitPhoneSlot>
      </AbsoluteFill>
    );
  }
  return (
    <AbsoluteFill>
      <SideHeader kicker={kicker} lines={lines} accent={accent} left={phoneLeft ? 830 : 110} width={980}>
        {stats ? <Stats stats={stats} accent={accent} /> : null}
      </SideHeader>
      <div style={{ position: "absolute", top: 66, left: phoneLeft ? 210 : 1280 }}>
        <TiltPhone height={950} tilt={phoneLeft ? 5 : -5} accent={accent}>{reel}</TiltPhone>
      </div>
    </AbsoluteFill>
  );
};

/** Dos pantallas reales: juntas en 16:9; en 9:16, una detrás de otra en el mismo teléfono. */
const DuoScene: React.FC<Copy & { a: Step[]; b: Step[]; aLabel: string; bLabel: string; extra?: React.ReactNode }> = ({ kicker, lines, stats, a, b, aLabel, bLabel, extra }) => {
  const f = useCurrentFrame();
  const { fps } = useVideoConfig();
  const { isPortrait } = useLayout();
  const { accent, beats } = useScene();
  if (isPortrait) {
    const steps = [...a, ...b];
    const second = activeStep(stepFrames(steps, beats), f) >= a.length;
    return (
      <AbsoluteFill>
        <PortraitHeader kicker={second ? bLabel : aLabel} lines={lines} accent={accent}>
          {extra ?? (stats ? <Stats stats={stats} accent={accent} /> : null)}
        </PortraitHeader>
        <PortraitPhoneSlot height={1270}>
          <TiltPhone height={1270} tilt={3} accent={accent}>
            <Reel steps={steps} beats={beats} accent={accent} />
          </TiltPhone>
        </PortraitPhoneSlot>
      </AbsoluteFill>
    );
  }
  return (
    <AbsoluteFill>
      <SideHeader kicker={kicker} lines={lines} accent={accent} left={90} width={700} max={96}>
        {extra ?? (stats ? <Stats stats={stats} accent={accent} /> : null)}
      </SideHeader>
      {[
        { steps: a, label: aLabel, left: 860, tilt: 4, delay: 0 },
        { steps: b, label: bLabel, left: 1390, tilt: -4, delay: 5 },
      ].map((p) => {
        const e = spring({ frame: f - p.delay, fps, config: { damping: 17, stiffness: 150 } });
        return (
          <React.Fragment key={p.label}>
            <div style={{ position: "absolute", top: 46, left: p.left, width: phoneWidth(870), display: "flex", justifyContent: "center" }}>
              <Kicker text={p.label} accent={accent} />
            </div>
            <div style={{ position: "absolute", top: 152, left: p.left, transform: e > 0.999 ? undefined : `translateY(${(1 - e) * 180}px)` }}>
              <TiltPhone height={870} tilt={p.tilt} accent={accent}>
                <Reel steps={p.steps} beats={beats} accent={accent} />
              </TiltPhone>
            </div>
          </React.Fragment>
        );
      })}
    </AbsoluteFill>
  );
};

/** Texto y código: teléfono plano (960 en 16:9, 1300 en 9:16) y, en 16:9, lupa a píxel exacto. */
const CodeScene: React.FC<Copy & { steps: Step[]; cropY: number; lensTitle: string }> = ({ kicker, lines, stats, steps, cropY, lensTitle }) => {
  const { isPortrait } = useLayout();
  const { accent, beats } = useScene();
  const reel = <Reel steps={steps} beats={beats} accent={accent} hardCut />;
  if (isPortrait) {
    return (
      <AbsoluteFill>
        <PortraitHeader kicker={kicker} lines={lines} accent={accent}>
          {stats ? <Stats stats={stats} accent={accent} /> : null}
        </PortraitHeader>
        <PortraitPhoneSlot height={1300}>
          <FlatPhone height={1300} accent={accent}>{reel}</FlatPhone>
        </PortraitPhoneSlot>
      </AbsoluteFill>
    );
  }
  return (
    <AbsoluteFill>
      <div style={{ position: "absolute", top: 52, left: 100, width: 1160, height: 262, display: "flex", flexDirection: "column", alignItems: "flex-start", justifyContent: "flex-end", gap: 12 }}>
        <Kicker text={kicker} accent={accent} />
        <Headline lines={lines} size={fitSize(lines, 1160, lines.length > 1 ? 88 : 116)} align="left" accent={accent} />
      </div>
      <div style={{ position: "absolute", top: 340, left: 100 }}>
        <PixelLens steps={steps} beats={beats} cropY={cropY} accent={accent} title={lensTitle} />
      </div>
      <div style={{ position: "absolute", top: 340, left: 856, width: 400, display: "flex", flexDirection: "column", alignItems: "flex-start", gap: 18 }}>
        {stats ? <Stats stats={stats} accent={accent} /> : null}
      </div>
      <div style={{ position: "absolute", top: 72, left: 1370 }}>
        <FlatPhone height={960} accent={accent}>{reel}</FlatPhone>
      </div>
    </AbsoluteFill>
  );
};

/* ------------------------------------------------------------------------------------------------
 * Escenas
 * ---------------------------------------------------------------------------------------------- */
const HOOK_WORDS = [
  { text: "ROOT IT.", zh: "获取 ROOT.", color: "#ffffff", sfx: "hitImpact" },
  { text: "REVERSE IT.", zh: "逆向解析.", color: C.orange, sfx: "metalSlam" },
  { text: "AUTOMATE IT.", zh: "AI 自动化.", color: C.cyan, sfx: "hitImpact" },
  { text: "OWN IT.", zh: "完全掌控.", color: C.green, sfx: "metalSlam" },
] as const;

const HookWord: React.FC<{ text: string; color: string }> = ({ text, color }) => {
  const f = useCurrentFrame();
  const { isPortrait, width } = useLayout();
  const size = fitSize([text], width * 0.86, isPortrait ? 190 : 230);
  const s = interpolate(f, [0, 7], [1.35, 1], { extrapolateRight: "clamp", easing: Easing.out(Easing.cubic) }) + f * 0.0012;
  return (
    <AbsoluteFill style={{ alignItems: "center", justifyContent: "center" }}>
      <div style={{ transform: `scale(${s})`, fontFamily: FONT, fontWeight: 900, fontSize: size, letterSpacing: -size * 0.04, color, whiteSpace: "nowrap", textShadow: `0 0 80px ${color}66` }}>{text}</div>
    </AbsoluteFill>
  );
};

const HookReveal: React.FC = () => {
  const f = useCurrentFrame();
  const { fps } = useVideoConfig();
  const { isPortrait } = useLayout();
  const t = useT();
  const logo = spring({ frame: f, fps, config: { damping: 12, stiffness: 200 } });
  const rise = spring({ frame: f - 3, fps, config: { damping: 18, stiffness: 130 } });
  const steps: Step[] = [0, 4, 12, 20].map((n) => ({ src: shot("dual-panel-2", n), w: 1 }));
  const h = isPortrait ? 1270 : 950;
  const phone = (
    <div style={{ transform: rise > 0.999 ? undefined : `translateY(${(1 - rise) * 420}px)` }}>
      <PhoneMockup height={h} glow={C.green}>
        <Reel steps={steps} beats={4} accent={C.green} hardCut />
      </PhoneMockup>
    </div>
  );
  const logoSize = isPortrait ? 150 : 190;
  const badge = <Img src={staticFile("brand/om-logo.png")} style={{ width: logoSize, height: logoSize, borderRadius: logoSize * 0.2, transform: `scale(${logo})`, boxShadow: `0 0 80px ${C.green}77` }} />;
  const kickerText = t("ONE APP · OPEN SOURCE", "一站式 · 完全开源");
  if (isPortrait) {
    return (
      <AbsoluteFill>
        <div style={{ position: "absolute", top: P_HEADER_TOP, height: P_HEADER_H, left: 50, right: 50, display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", gap: 22 }}>
          {badge}
          <Headline lines={["OPENMANAGER"]} size={122} align="center" accent={C.green} />
          <Kicker text={kickerText} accent={C.green} />
        </div>
        <PortraitPhoneSlot height={h}>{phone}</PortraitPhoneSlot>
      </AbsoluteFill>
    );
  }
  return (
    <AbsoluteFill>
      <div style={{ position: "absolute", top: 0, bottom: 0, left: 110, width: 1080, display: "flex", flexDirection: "column", alignItems: "flex-start", justifyContent: "center", gap: 28 }}>
        {badge}
        <Headline lines={["OPENMANAGER"]} size={138} align="left" accent={C.green} />
        <Kicker text={kickerText} accent={C.green} />
      </div>
      <div style={{ position: "absolute", top: 66, left: 1330 }}>{phone}</div>
    </AbsoluteFill>
  );
};

const HookScene: React.FC = () => {
  const { dur } = useScene();
  const t = useT();
  const reveal = beatToFrame(4);
  return (
    <AbsoluteFill>
      {HOOK_WORDS.map((w, i) => (
        <Sequence key={w.text} from={beatToFrame(i)} durationInFrames={beatToFrame(i + 1) - beatToFrame(i)}>
          <Sfx k={w.sfx} vol={0.3} len={26} />
          <HookWord text={t(w.text, w.zh)} color={w.color} />
        </Sequence>
      ))}
      <Sequence from={reveal} durationInFrames={dur - reveal}>
        <Sfx k="riser" vol={0.34} len={dur - reveal} />
        <HookReveal />
      </Sequence>
    </AbsoluteFill>
  );
};

const McpScene: React.FC = () => {
  const t = useT();
  return (
    <HeroScene
      kicker={t("LIVE ON ANDROID", "安卓真机运行")}
      lines={[t("REAL", "真正的"), t("MCP SERVER", "MCP 服务器")]}
      stats={[{ value: ":38765", label: t("/mcp ENDPOINT", "/mcp 接口") }, { value: "USB + Wi-Fi", label: t("KEY PROTECTED", "独立密钥保护") }]}
      steps={[
        { src: shot("mcp-real", 0), w: 1, focus: [24, 481, 223, 80] },
        { src: shot("mcp-real", 1), w: 2, focus: [24, 208, 672, 131] },
        { src: shot("mcp-real", 1), w: 2, focus: [24, 979, 672, 477] },
      ]}
    />
  );
};

const AuditScene: React.FC = () => {
  const t = useT();
  return (
    <DuoScene
      kicker={t("CLAUDE CODE ON YOUR PHONE", "手机直连 CLAUDE CODE")}
      lines={[t("EVERY CALL", "每次调用"), t("LOGGED", "全程记录")]}
      stats={[{ value: "PID 2031", label: "memory_modules" }, { value: t("PER AGENT", "按助手授权"), label: t("PERMISSIONS", "细粒度权限") }]}
      aLabel={t("REAL AUDIT LOG", "真实审计日志")}
      bLabel={t("PERMISSIONS", "权限控制")}
      a={[{ src: shot("mcp-real", 2), w: 2, focus: [44, 940, 460, 74] }]}
      b={[
        { src: shot("mcp-real", 3), w: 1.5 },
        { src: shot("mcp-real", 4), w: 1.5 },
      ]}
    />
  );
};

const MemoryScene: React.FC = () => {
  const t = useT();
  return (
    <HeroScene
      phoneLeft
      kicker={t("GKI .KO READER · READ-ONLY", "GKI .KO 内核读取 · 只读")}
      lines={[t("LIVE APP", "实时应用"), t("MEMORY", "内存检视")]}
      stats={[{ count: 4523, label: t("REGIONS", "内存区域") }, { count: 43, suffix: " GB", label: t("MAPPED", "映射空间") }]}
      steps={[
        { src: shot("app-memory-real", 1), w: 2, focus: [44, 260, 574, 68] },
        { src: shot("app-memory-real", 2), w: 1.5 },
        { src: shot("app-memory-real", 3), w: 1.5, focus: [24, 646, 672, 165] },
      ]}
    />
  );
};

const RootScene: React.FC = () => {
  const t = useT();
  return (
    <DuoScene
      kicker={t("ROOT LEVEL", "内核级权限")}
      lines={[t("DUMP ELF.", "导出 ELF."), t("READ KERNEL.", "读取内核.")]}
      stats={[{ value: "KernelSU Next", label: t("+ DFROOT ACTIVE", "+ DFROOT 已激活") }]}
      aLabel={t("ELF EXTRACTOR", "ELF 内存导出")}
      bLabel={t("ROOT + LSMOD", "ROOT + 内核模块")}
      a={[
        { src: shot("app-memory-real", 4), w: 1.25, focus: [24, 743, 263, 68] },
        { src: shot("app-memory-real", 5), w: 1.25, focus: [66, 665, 588, 284] },
      ]}
      b={[
        { src: shot("root-real", 0), w: 1.25, focus: [32, 382, 656, 160] },
        { src: shot("root-real", 1), w: 1.25 },
      ]}
    />
  );
};

const PluginsScene: React.FC = () => {
  const t = useT();
  return (
    <HeroScene
      kicker={t("PLUGIN STORE", "插件商店")}
      lines={[t("AI AGENTS", "内置 AI"), t("INSIDE", "智能体")]}
      stats={[{ count: 7, label: t("PLUGINS INSTALLED", "已装插件") }, { value: "Python", label: "PIP (UV)" }]}
      steps={[
        { src: shot("plugins-real", 1), w: 1.5 },
        { src: shot("plugins-real", 2), w: 1.25 },
        { src: shot("plugins-real", 3), w: 1.25 },
      ]}
    />
  );
};

const ICON_SHOTS: { src: string; label: string; zh: string; color: string; short: number }[] = [
  { src: shot("icons-packs-real", 0), label: "5 FOLDER PACKS", zh: "5 套文件夹图标", color: C.orange, short: 1 },
  { src: shot("icons-packs-real", 1), label: "DESKTOP WIN11", zh: "桌面 Win11 风", color: "#fbbf24", short: 1 },
  { src: shot("icons-packs-real", 2), label: "3D GLOSSY", zh: "3D 质感", color: "#38bdf8", short: 1 },
  { src: shot("icons-packs-real", 3), label: "PAPER TAGS", zh: "纸质标签", color: "#60a5fa", short: 1 },
  { src: shot("icons-packs-real", 4), label: "MATERIAL AMBER", zh: "琥珀质感", color: "#f59e0b", short: 1 },
  { src: shot("icons-packs-real", 5), label: "EMERALD CLASSIC", zh: "翡翠经典", color: "#10b981", short: 1 },
  { src: shot("icons-packs-real", 6), label: "5 APP ICON PACKS", zh: "5 套应用图标", color: C.green, short: 2 },
  { src: shot("icons-packs-real", 7), label: "2 LAUNCHER ICONS", zh: "2 款桌面图标", color: C.purple, short: 2 },
];

/** Carrusel continuo con los 8 fotogramas reales de paquetes de iconos. */
const IconsScene: React.FC = () => {
  const f = useCurrentFrame();
  const { fps } = useVideoConfig();
  const { isPortrait } = useLayout();
  const { beats } = useScene();
  const t = useT();
  const starts = stepFrames(ICON_SHOTS.map((s) => ({ w: isPortrait ? s.short : 1 })), beats);
  const idx = activeStep(starts, f);
  const pos = starts.slice(1).reduce((a, s) => a + spring({ frame: f - s, fps, config: { damping: 20, stiffness: 190 } }), 0);
  const cur = ICON_SHOTS[idx];
  const h = isPortrait ? 1270 : 770;
  const w = phoneWidth(h);
  const spacing = isPortrait ? 720 : 430;
  const pill = (
    <div style={{ position: "relative", overflow: "hidden", fontFamily: MONO, fontWeight: 700, fontSize: isPortrait ? 34 : 30, color: "#05090e", background: cur.color, borderRadius: 16, padding: "14px 28px", whiteSpace: "nowrap", alignSelf: "center" }}>
      {t(cur.label, cur.zh)} · {idx + 1}/{ICON_SHOTS.length}
      <Sweep strength={0.55} delay={4} every={BEAT_F * 2} />
    </div>
  );
  const stat: Stat = { count: 5, suffix: "+", label: t("ICON PACKS", "套图标包") };
  return (
    <AbsoluteFill>
      {starts.slice(1).map((s, i) => (
        <Sfx key={s} k={i % 2 ? "click" : "pixelPerc"} at={s} vol={0.26} len={24} />
      ))}
      {isPortrait ? (
        <PortraitHeader kicker={t("MAKE IT YOURS", "随心定制")} lines={[t("ENDLESS ICON PACKS", "海量图标包")]} accent={cur.color}>
          <StatHud stat={stat} accent={cur.color} index={0} />
          {pill}
        </PortraitHeader>
      ) : (
        <div style={{ position: "absolute", top: 50, left: 90, right: 90, height: 160, display: "flex", alignItems: "center", justifyContent: "space-between" }}>
          <div style={{ display: "flex", flexDirection: "column", alignItems: "flex-start", gap: 12 }}>
            <Kicker text={t("MAKE IT YOURS", "随心定制")} accent={cur.color} />
            <Headline lines={[t("ENDLESS ICON PACKS", "海量图标包")]} size={82} align="left" accent={cur.color} />
          </div>
          <div style={{ display: "flex", gap: 20 }}>
            {pill}
            <StatHud stat={stat} accent={cur.color} index={0} />
          </div>
        </div>
      )}
      {ICON_SHOTS.map((s, i) => {
        const d = i - pos;
        const far = Math.min(1, Math.abs(d));
        if (Math.abs(d) > (isPortrait ? 1.6 : 2.6)) return null;
        const flat = far < 0.004;
        return (
          <div
            key={s.src}
            style={{
              position: "absolute",
              bottom: isPortrait ? P_PHONE_BOTTOM : 40,
              left: Math.round((isPortrait ? 540 : 960) - w / 2),
              zIndex: 10 - Math.round(Math.abs(d)),
              opacity: 1 - 0.5 * Math.min(1.6, Math.abs(d)) * 0.9,
              transform: flat ? undefined : `translateX(${d * spacing}px) perspective(1800px) rotateY(${Math.max(-1, Math.min(1, d)) * -16}deg) scale(${1 - far * 0.16})`,
            }}
          >
            <PhoneMockup height={h} glow={s.color}>
              <Img src={staticFile(s.src)} style={{ position: "absolute", left: 0, top: 0, width: SCREEN_W, height: SCREEN_H }} />
            </PhoneMockup>
          </div>
        );
      })}
    </AbsoluteFill>
  );
};

/**
 * Slots del emulador en V4: clip grabado en CI o, si falta, otra captura REAL del teléfono (`alt`).
 * Nunca se usan las animaciones de src/fallbacks; sin ninguna de las dos cosas, el plano se omite.
 */
type RealSlot = { id: EmuClipId; alt?: string; label: string; zh?: string; color: string };
const isReal = (s: RealSlot): boolean => Boolean(EMU_CLIPS[s.id]) || Boolean(s.alt);

const SlotView: React.FC<{ slot: RealSlot; seconds: number; tail?: boolean }> = ({ slot, seconds, tail }) => {
  if (EMU_CLIPS[slot.id]) {
    // tail: últimos instantes del clip, con el resultado ya en pantalla (planos de un solo pulso).
    return <MediaView media={{ kind: "emu", id: slot.id, startAt: tail ? Number.MAX_SAFE_INTEGER : undefined }} seconds={seconds} />;
  }
  return slot.alt ? <Img src={staticFile(slot.alt)} style={{ position: "absolute", left: 0, top: 0, width: SCREEN_W, height: SCREEN_H }} /> : null;
};

const THEME_SLOTS: RealSlot[] = [
  { id: "theme_light", alt: shot("themes", 5), label: "LIGHT", zh: "浅色", color: "#60a5fa" },
  { id: "theme_amoled", alt: shot("themes", 8), label: "AMOLED", zh: "纯黑 OLED", color: C.cyan },
  { id: "theme_amber", label: "AMBER", zh: "琥珀", color: C.orange },
  { id: "theme_purple", label: "MD3 PURPLE", zh: "MD3 紫", color: C.purple },
  { id: "theme_emerald", alt: shot("icons-packs-real", 5), label: "EMERALD", zh: "翡翠绿", color: "#10b981" },
];

const WIPE_F = 24;

/** Revelado circular desde la parte inferior, como un cambio de tema real. */
const ThemeWipe: React.FC<{ first: boolean; children: React.ReactNode }> = ({ first, children }) => {
  const f = useCurrentFrame();
  const r = interpolate(f, [0, WIPE_F], [0, 1700], { extrapolateRight: "clamp", easing: Easing.inOut(Easing.quad) });
  return <AbsoluteFill style={{ clipPath: first || f >= WIPE_F ? undefined : `circle(${r}px at 360px 1420px)` }}>{children}</AbsoluteFill>;
};

const ThemesScene: React.FC = () => {
  const f = useCurrentFrame();
  const { fps } = useVideoConfig();
  const { isPortrait } = useLayout();
  const { beats, dur } = useScene();
  const t = useT();
  const slots = THEME_SLOTS.filter(isReal);
  const base = Math.floor(beats / slots.length);
  const extra = beats - base * slots.length; // los pulsos sobrantes van a los últimos temas
  const starts: number[] = [];
  slots.reduce((beat, _, i) => {
    starts.push(beatToFrame(beat));
    return beat + base + (i >= slots.length - extra ? 1 : 0);
  }, 0);
  const idx = activeStep(starts, f);
  const cur = slots[idx];
  const lines = [t(`${slots.length} REAL`, `${slots.length} 款真实`), t("THEMES", "主题皮肤")];
  const screen = slots.map((s, i) => {
    const end = i + 1 < slots.length ? starts[i + 1] + WIPE_F : dur;
    const len = Math.min(dur, end) - starts[i];
    return (
      <Sequence key={s.id} from={starts[i]} durationInFrames={len}>
        <ThemeWipe first={i === 0}>
          <SlotView slot={s} seconds={len / fps} />
        </ThemeWipe>
      </Sequence>
    );
  });
  const sfx = starts.slice(1).map((s, i) => <Sfx key={s} k={i % 2 ? "swipeCam" : "whoosh"} at={s} vol={0.26} len={50} />);
  if (isPortrait) {
    return (
      <AbsoluteFill>
        {sfx}
        <PortraitHeader kicker={t("SWITCH IN ONE TAP", "一键切换")} lines={lines} accent={cur.color}>
          <div style={{ display: "flex", alignItems: "center", gap: 14 }}>
            {slots.map((s, i) => (
              <div key={s.id} style={{ height: 52, minWidth: 52, borderRadius: 26, boxSizing: "border-box", padding: i === idx ? "0 26px" : 0, display: "flex", alignItems: "center", background: i === idx ? s.color : `${s.color}55`, border: `2px solid ${s.color}`, fontFamily: MONO, fontWeight: 700, fontSize: 28, color: "#05090e", whiteSpace: "nowrap" }}>
                {i === idx ? t(s.label, s.zh ?? s.label) : null}
              </div>
            ))}
          </div>
        </PortraitHeader>
        <PortraitPhoneSlot height={1270}>
          <TiltPhone height={1270} tilt={-2.5} accent={cur.color}>{screen}</TiltPhone>
        </PortraitPhoneSlot>
      </AbsoluteFill>
    );
  }
  return (
    <AbsoluteFill>
      {sfx}
      <SideHeader kicker={t("SWITCH IN ONE TAP", "一键切换")} lines={lines} accent={cur.color} left={110} width={980} max={132}>
        <div style={{ display: "flex", flexWrap: "wrap", gap: 16, width: 860 }}>
          {slots.map((s, i) => {
            const on = i === idx;
            const p = spring({ frame: f - starts[i], fps, config: { damping: 16, stiffness: 220 } });
            return (
              <div key={s.id} style={{ position: "relative", overflow: "hidden", display: "flex", alignItems: "center", gap: 14, padding: "14px 26px", borderRadius: 16, background: on ? s.color : "rgba(14,20,28,0.85)", border: `2px solid ${s.color}${on ? "" : "77"}`, fontFamily: MONO, fontWeight: 700, fontSize: 28, color: on ? "#05090e" : "#cfd9e4", transform: on && p < 0.999 ? `scale(${0.9 + 0.1 * p})` : undefined }}>
                <span style={{ width: 20, height: 20, borderRadius: 10, background: on ? "#05090e" : s.color }} />
                {t(s.label, s.zh ?? s.label)}
              </div>
            );
          })}
        </div>
      </SideHeader>
      <div style={{ position: "absolute", top: 66, left: 1280 }}>
        <TiltPhone height={950} tilt={-4} accent={cur.color}>{screen}</TiltPhone>
      </div>
    </AbsoluteFill>
  );
};

const OpenCodeScene: React.FC = () => {
  const { beats } = useScene();
  const t = useT();
  const steps: Step[] = [
    { src: shot("opencode-real", 0), w: 0.5 },
    { src: shot("opencode-real", 1), w: 1.5, focus: [46, 583, 629, 99] },
    { src: shot("opencode-real", 2), w: 4, focus: [310, 814, 202, 34] },
  ];
  const starts = stepFrames(steps, beats);
  return (
    <>
      <Sfx k="typing" at={starts[1]} vol={0.32} len={starts[2] - starts[1]} />
      <Sfx k="notify" at={starts[2]} vol={0.38} />
      <CodeScene
        kicker={t("OPENCODE · RUNNING ON THE PHONE", "OPENCODE · 手机端直跑")}
        lines={[t("SAY “HELLO”.", "发送 “HELLO”"), t("IT REPLIES.", "秒级回复")]}
        stats={[{ count: 255, suffix: " tok/s", label: t("REPLY SPEED", "生成速度") }, { count: 1.6, decimals: 1, suffix: " s", label: t("FULL REPLY", "完整响应") }]}
        steps={steps}
        cropY={270}
        lensTitle="opencode"
      />
    </>
  );
};

/** Lecturas de RAM que se ven en las propias capturas de esta escena. */
const RAM_READINGS = [8.8, 8.0, 8.3, 9.2];

const RamTelemetry: React.FC = () => {
  const f = useCurrentFrame();
  const { fps } = useVideoConfig();
  const { isPortrait } = useLayout();
  const { accent } = useScene();
  const t = useT();
  const p = spring({ frame: f - 6, fps, config: { damping: 16, stiffness: 170 } });
  const v = interpolate(f, [6, 32], [0, 8.3], { extrapolateLeft: "clamp", extrapolateRight: "clamp", easing: Easing.out(Easing.cubic) });
  const barMax = isPortrait ? 74 : 104;
  return (
    <div style={{ position: "relative", overflow: "hidden", display: "flex", alignItems: "center", gap: isPortrait ? 30 : 38, padding: isPortrait ? "16px 32px" : "26px 34px", borderRadius: 26, background: "linear-gradient(150deg, rgba(22,33,30,0.96), rgba(6,11,14,0.96))", border: `2px solid ${accent}`, boxShadow: `0 0 ${36 + beatPulse(f) * 34}px ${accent}55`, opacity: Math.min(1, p), transform: p > 0.999 ? undefined : `translateY(${(1 - p) * 40}px)`, whiteSpace: "nowrap" }}>
      <div>
        <div style={{ fontFamily: FONT, fontWeight: 900, fontSize: isPortrait ? 74 : 96, letterSpacing: -3, lineHeight: 1, color: "#fff", fontVariantNumeric: "tabular-nums" }}>
          {v.toFixed(1)} <span style={{ fontSize: "0.55em", letterSpacing: -1 }}>MB RAM</span>
        </div>
        <div style={{ marginTop: 8, display: "flex", alignItems: "center", gap: 8, fontFamily: MONO, fontWeight: 700, fontSize: 24, letterSpacing: 2, color: accent }}>
          <svg width={18} height={26} viewBox="0 0 18 26" style={{ opacity: 0.55 + 0.45 * beatPulse(f) }}>
            <path d="M11 0 L0 15 H7 L5 26 L18 9 H10 Z" fill="#fbbf24" />
          </svg>
          {t("0 ms ANIMATIONS", "0 ms 零延迟动画")}
        </div>
      </div>
      <div style={{ display: "flex", alignItems: "flex-end", gap: 12 }}>
        {RAM_READINGS.map((r, i) => {
          const g = spring({ frame: f - 14 - i * 4, fps, config: { damping: 14, stiffness: 160 } });
          const main = r === 8.3;
          return (
            <div key={r} style={{ display: "flex", flexDirection: "column", alignItems: "center", gap: 6 }}>
              <div style={{ width: isPortrait ? 44 : 40, height: (r / 9.2) * barMax * g, borderRadius: 8, background: main ? accent : `${accent}55` }} />
              <div style={{ fontFamily: MONO, fontWeight: 700, fontSize: 20, color: main ? "#fff" : C.dim }}>{r.toFixed(1)}</div>
            </div>
          );
        })}
      </div>
      <Sweep strength={0.24} delay={30} />
    </div>
  );
};

const UltraScene: React.FC = () => {
  const t = useT();
  return (
    <DuoScene
      kicker={t("LIVE IN-APP READOUT", "实测内存占用")}
      lines={[t("ULTRA RAM", "极速省内存"), t("MODE", "ULTRA RAM")]}
      aLabel="ULTRA RAM · 8.3 MB"
      bLabel={t("PERFORMANCE MODE", "高性能模式")}
      a={[
        { src: shot("ultraram-real", 0), w: 2, focus: [404, 846, 256, 40] },
        { src: shot("ultraram-real", 1), w: 1, focus: [32, 720, 656, 265] },
      ]}
      b={[
        { src: shot("ultra-ram", 0), w: 0.5, focus: [402, 1414, 258, 40] },
        { src: shot("ultra-ram", 2), w: 1, focus: [32, 720, 656, 265] },
      ]}
      extra={<RamTelemetry />}
    />
  );
};

const EditorScene: React.FC = () => {
  const t = useT();
  return (
    <CodeScene
      kicker={t("SYNTAX HIGHLIGHTING", "语法高亮")}
      lines={[t("RAZOR-SHARP", "超清锐利"), t("TEXT EDITOR", "代码编辑器")]}
      stats={[{ value: "UTF-8 · LF", label: t("ENCODING", "文件编码") }, { value: "Shell / Bash", label: t("SYNTAX", "语言高亮") }]}
      steps={[
        { src: shot("text-editor", 3), w: 2.5 },
        // Desplazamiento real del archivo
        ...[5, 6, 7, 8].map((n) => ({ src: shot("text-editor", n), w: 0.25 })),
        { src: shot("text-editor", 10), w: 2.5 },
        { src: shot("text-editor", 14), w: 2 },
      ]}
      cropY={205}
      lensTitle="audioserver.rc"
    />
  );
};

const SmaliScene: React.FC = () => {
  const t = useT();
  return (
    <CodeScene
      kicker={t("DEX EDITOR", "DEX 编辑器")}
      lines={[t("DEX TO SMALI", "DEX 转 SMALI")]}
      stats={[{ count: 246, label: t("CLASSES", "类数量") }, { count: 3860, label: t("STRINGS", "字符串") }]}
      steps={[
        { src: shot("dex-smali", 9), w: 1 },
        { src: shot("dex-smali", 14), w: 2 },
      ]}
      cropY={205}
      lensTitle="Am.smali"
    />
  );
};

const HexScene: React.FC = () => {
  const t = useT();
  return (
    <CodeScene
      kicker={t("BYTE LEVEL", "字节级编辑")}
      lines={[t("HEX EDITOR", "十六进制编辑器")]}
      stats={[{ value: "560.8 KB", label: "classes.dex" }, { value: "HEX · INT", label: t("INSPECTOR", "数据检视") }]}
      steps={[
        { src: shot("hex", 9), w: 1 },
        { src: shot("hex", 10), w: 2 },
      ]}
      cropY={185}
      lensTitle="classes.dex"
    />
  );
};

type MontageShot = { label: string; zh?: string; color: string } & ({ src: string } | { slot: RealSlot });
const slotShot = (slot: RealSlot): MontageShot => ({ label: slot.label, zh: slot.zh, color: slot.color, slot });

const DEADMAN = slotShot({ id: "deadman", alt: shot("deadman-rules", 10), label: "DEAD MAN GUARD", zh: "防误删保护", color: C.red });
const VAULT = slotShot({ id: "vault", label: ".OM4 VAULT", zh: ".OM4 加密保险箱", color: C.green });
const APKTOOL: MontageShot = { src: shot("apktool-menu", 3), label: "APKTOOL + JADX", zh: "APKTOOL 反编译", color: C.orange };

const MONTAGE: Record<V4Format, MontageShot[]> = {
  landscape: [
    APKTOOL,
    { src: shot("apk-zip", 8), label: "INSIDE ANY APK", zh: "直改 APK 内部", color: C.cyan },
    DEADMAN,
    slotShot({ id: "prun", label: "SANDBOXED ELF", zh: "沙箱运行 ELF", color: C.purple }),
    VAULT,
    slotShot({ id: "backup", label: "ROOT BACKUP", zh: "ROOT 完整备份", color: C.blue }),
  ],
  portrait: [APKTOOL, DEADMAN, VAULT],
};

const MontagePhone: React.FC<{ shot: MontageShot; seconds: number; height: number }> = ({ shot: s, seconds, height }) => {
  const f = useCurrentFrame();
  const k = interpolate(f, [0, 7], [1, 0], { extrapolateRight: "clamp", easing: Easing.out(Easing.cubic) });
  return (
    <div style={{ transformOrigin: "50% 100%", transform: k > 0 ? `translateY(${k * 60}px) scale(${1 - k * 0.08})` : undefined }}>
      <PhoneMockup height={height} glow={s.color}>
        {"src" in s ? <Img src={staticFile(s.src)} style={{ position: "absolute", left: 0, top: 0, width: SCREEN_W, height: SCREEN_H }} /> : <SlotView slot={s.slot} seconds={seconds} tail />}
      </PhoneMockup>
    </div>
  );
};

const MontageScene: React.FC = () => {
  const f = useCurrentFrame();
  const { fps } = useVideoConfig();
  const { isPortrait } = useLayout();
  const { beats, dur } = useScene();
  const t = useT();
  const shots = MONTAGE[isPortrait ? "portrait" : "landscape"].filter((s) => "src" in s || isReal(s.slot));
  const starts = stepFrames(shots.map(() => ({ w: 1 })), beats);
  const idx = activeStep(starts, f);
  const cur = shots[idx];
  const h = isPortrait ? 1270 : 950;
  const phones = shots.map((s, i) => {
    const len = (starts[i + 1] ?? dur) - starts[i];
    return (
      <Sequence key={s.label} from={starts[i]} durationInFrames={len} layout="none">
        <Sfx k={i % 2 ? "swipeCam" : "click"} vol={0.3} len={len} />
        <MontagePhone shot={s} seconds={len / fps} height={h} />
      </Sequence>
    );
  });
  if (isPortrait) {
    return (
      <AbsoluteFill>
        <PortraitHeader kicker={t(cur.label, cur.zh ?? cur.label)} lines={[t("ALL IN", "全能工具"), t("ONE APP", "集于一身")]} accent={cur.color} />
        <PortraitPhoneSlot height={h}>{phones}</PortraitPhoneSlot>
      </AbsoluteFill>
    );
  }
  return (
    <AbsoluteFill>
      <SideHeader kicker={t("REVERSE · PROTECT · BACK UP", "逆向 · 防护 · 备份")} lines={[t("ALL IN", "全能工具"), t("ONE APP", "集于一身")]} accent={cur.color} left={110} width={980} max={150}>
        <div style={{ display: "flex", flexWrap: "wrap", gap: 14, width: 940 }}>
          {shots.map((s, i) => (
            <div key={s.label} style={{ padding: "13px 24px", borderRadius: 14, fontFamily: MONO, fontWeight: 700, fontSize: 26, background: i === idx ? s.color : "rgba(14,20,28,0.85)", color: i === idx ? "#05090e" : "#b8c4d4", border: `2px solid ${s.color}${i === idx ? "" : "55"}` }}>{t(s.label, s.zh ?? s.label)}</div>
          ))}
        </div>
      </SideHeader>
      <div style={{ position: "absolute", top: 66, left: 1280 }}>{phones}</div>
    </AbsoluteFill>
  );
};

/** Icono Duotone oficial de OpenManager (trazados exactos del recurso vectorial de la app). */
const DuotoneIcon: React.FC<{ size: number }> = ({ size }) => (
  <svg width={size} height={size} viewBox="0 0 108 108" style={{ display: "block" }}>
    <path fill="#181B22" d="M26,6 H82 A20,20 0 0 1 102,26 V82 A20,20 0 0 1 82,102 H26 A20,20 0 0 1 6,82 V26 A20,20 0 0 1 26,6 Z" />
    <path fill="#272C36" d="M26,6 H82 A20,20 0 0 1 99.3,16 L16,99.3 A20,20 0 0 1 6,82 V26 A20,20 0 0 1 26,6 Z" />
    <g transform="translate(24,24) scale(2.5)">
      <path fill="#8E97A6" d="M4,4 H9.2 A1.2,1.2 0 0 1 10.05,4.35 L11.7,6 H20 A2,2 0 0 1 22,8 V18 A2,2 0 0 1 20,20 H4 A2,2 0 0 1 2,18 V6 A2,2 0 0 1 4,4 Z" />
      <path fill="#F1F5F9" d="M2,9.6 A1.6,1.6 0 0 1 3.6,8 H20.4 A1.6,1.6 0 0 1 22,9.6 V18 A2,2 0 0 1 20,20 H4 A2,2 0 0 1 2,18 Z" />
      <path
        fill="#272C36"
        d="M7.6,12 H11 A0.6,0.6 0 0 1 11.6,12.6 V16.9 A0.6,0.6 0 0 1 11,17.5 H7.6 A0.6,0.6 0 0 1 7,16.9 V12.6 A0.6,0.6 0 0 1 7.6,12 Z M13,12 H16.4 A0.6,0.6 0 0 1 17,12.6 V16.9 A0.6,0.6 0 0 1 16.4,17.5 H13 A0.6,0.6 0 0 1 12.4,16.9 V12.6 A0.6,0.6 0 0 1 13,12 Z"
      />
    </g>
  </svg>
);

/** Tarjeta de cristal con un icono; se oculta cuando su giro la deja de espaldas. */
const IconCard: React.FC<{ label: string; accent: string; x: number; rotate: number; size: number; labelOpacity: number; children: React.ReactNode }> = ({ label, accent, x, rotate, size, labelOpacity, children }) => {
  const pad = Math.round(size * 0.13);
  if (Math.cos((rotate * Math.PI) / 180) <= 0) return null;
  const settled = Math.abs(rotate % 360) < 0.05;
  return (
    <div style={{ position: "absolute", left: "50%", top: 0, marginLeft: -(size / 2 + pad), transform: `translateX(${Math.round(x)}px)${settled ? "" : ` perspective(1400px) rotateY(${rotate}deg)`}` }}>
      <div style={{ position: "relative", overflow: "hidden", padding: pad, borderRadius: 38, background: "linear-gradient(150deg, rgba(255,255,255,0.17), rgba(255,255,255,0.05))", border: `2px solid ${accent}99`, boxShadow: `0 26px 70px rgba(0,0,0,0.55), 0 0 60px ${accent}44` }}>
        <div style={{ width: size, height: size }}>{children}</div>
        <div style={{ marginTop: 14, height: 44, textAlign: "center", fontFamily: FONT, fontWeight: 800, fontSize: 34, lineHeight: "44px", color: "#fff", opacity: labelOpacity }}>{label}</div>
        <Sweep strength={0.4} delay={beatToFrame(4)} every={BEAT_F * 4} />
      </div>
    </div>
  );
};

const CtaScene: React.FC = () => {
  const f = useCurrentFrame();
  const { fps } = useVideoConfig();
  const { isPortrait } = useLayout();
  const { dur } = useScene();
  const t = useT();
  const url = "github.com/uamo11/OpenManager";
  // Pulso 1: gira de Classic a Duotone. Pulso 3: se separan y quedan lado a lado.
  const flipAt = beatToFrame(1);
  const splitAt = beatToFrame(3);
  const typeAt = beatToFrame(4);
  const flip = spring({ frame: f - flipAt, fps, config: { damping: 18, stiffness: 95 } });
  const split = spring({ frame: f - splitAt, fps, config: { damping: 17, stiffness: 110 } });
  const intro = spring({ frame: f, fps, config: { damping: 13, stiffness: 170 } });
  const typed = Math.round(interpolate(f, [typeAt, typeAt + url.length * 1.4], [0, url.length], { extrapolateLeft: "clamp", extrapolateRight: "clamp" }));
  const typeEnd = Math.round(typeAt + url.length * 1.4);
  const size = isPortrait ? 300 : 236;
  const pad = Math.round(size * 0.13);
  const cardH = size + pad * 2 + 58 + 4;
  const offset = split * (isPortrait ? 216 : 190);
  const fade = interpolate(f, [dur - 18, dur - 2], [0, 1], { extrapolateLeft: "clamp", extrapolateRight: "clamp" });
  const tail = spring({ frame: f - typeEnd, fps, config: { damping: 18, stiffness: 150 } });
  return (
    <AbsoluteFill>
      <Sfx k="whoosh" at={flipAt} vol={0.3} />
      <Sfx k="pop" at={splitAt} vol={0.4} />
      <Sfx k="typing" at={typeAt} vol={0.3} len={typeEnd - typeAt} />
      <Sfx k="notify" at={typeEnd + 2} vol={0.36} />
      <AbsoluteFill style={{ alignItems: "center", justifyContent: "center", gap: isPortrait ? 46 : 30 }}>
        <Headline lines={["OpenManager"]} size={isPortrait ? 144 : 128} align="center" accent={C.green} />
        <Kicker text={t("FREE · OPEN SOURCE · GPL-3.0", "完全免费 · 开源 · GPL-3.0")} accent={C.green} />
        <div style={{ position: "relative", width: "100%", height: cardH, transform: intro > 0.999 ? undefined : `scale(${0.6 + 0.4 * intro})` }}>
          <IconCard label={t("Classic", "经典图标")} accent={C.green} x={-offset} rotate={split > 0 ? 180 + split * 180 : flip * 180} size={size} labelOpacity={split}>
            <Img src={staticFile("brand/om-logo.png")} style={{ width: size, height: size, display: "block", borderRadius: size * 0.2 }} />
          </IconCard>
          <IconCard label={t("Duotone", "双色图标")} accent="#cbd5e1" x={offset} rotate={(flip - 1) * 180} size={size} labelOpacity={split}>
            <DuotoneIcon size={size} />
          </IconCard>
        </div>
        <div style={{ position: "relative", overflow: "hidden", padding: isPortrait ? "28px 34px" : "24px 46px", borderRadius: 24, background: "rgba(5,9,14,0.94)", border: `3px solid ${C.green}`, boxShadow: `0 0 ${44 + beatPulse(f) * 34}px ${C.green}66`, fontFamily: MONO, fontWeight: 700, fontSize: isPortrait ? 48 : 58, lineHeight: 1.15, color: "#fff", whiteSpace: "pre" }}>
          {url.slice(0, typed)}
          {typed < url.length ? <span style={{ position: "relative" }}><span style={{ position: "absolute", left: 0, color: C.green }}>▍</span><span style={{ opacity: 0 }}>{url.slice(typed)}</span></span> : null}
          <Sweep strength={0.3} delay={typeEnd + 6} />
        </div>
        <div style={{ fontFamily: FONT, fontWeight: 700, fontSize: isPortrait ? 34 : 32, color: "#d5e0ec", opacity: Math.min(1, tail) }}>{t("MCP · Ultra RAM · 5+ Icon Packs · Real Themes", "MCP · Ultra RAM · 多套图标包 · 真实多主题")}</div>
      </AbsoluteFill>
      <AbsoluteFill style={{ background: "#04060a", opacity: fade }} />
    </AbsoluteFill>
  );
};

/* ------------------------------------------------------------------------------------------------
 * Montaje
 * ---------------------------------------------------------------------------------------------- */
type SceneDef = {
  Comp: React.FC;
  accent: string;
  bg: BgKey;
  bg2?: BgKey;
  /** Oscurecido del fondo: más alto en escenas de lectura. */
  dim: number;
  enter: EnterKind;
  dir?: 1 | -1;
  flash?: boolean;
  sfx?: SfxKey;
  vol?: number;
};

const SCENES: Record<SceneId, SceneDef> = {
  hook: { Comp: HookScene, accent: C.green, bg: "stripe", bg2: "glow", dim: 0.6, enter: "none" },
  mcp: { Comp: McpScene, accent: C.green, bg: "matrix", dim: 0.66, enter: "punch", flash: true, sfx: "darkDrop", vol: 0.46 },
  audit: { Comp: AuditScene, accent: C.cyan, bg: "iman", bg2: "matrix", dim: 0.7, enter: "whip", dir: 1, sfx: "accessGranted" },
  memory: { Comp: MemoryScene, accent: C.orange, bg: "fire", bg2: "iman", dim: 0.62, enter: "punch", flash: true, sfx: "metalSlam", vol: 0.42 },
  root: { Comp: RootScene, accent: C.red, bg: "iman", bg2: "stripe", dim: 0.68, enter: "whip", dir: -1, sfx: "dataTransfer" },
  plugins: { Comp: PluginsScene, accent: C.cyan, bg: "lines", dim: 0.66, enter: "whip", dir: 1, sfx: "glitchPower", vol: 0.34 },
  icons: { Comp: IconsScene, accent: C.orange, bg: "paper", bg2: "particles", dim: 0.66, enter: "whip", dir: 1, sfx: "flash", vol: 0.3 },
  themes: { Comp: ThemesScene, accent: C.purple, bg: "topo", bg2: "glow", dim: 0.6, enter: "whip", dir: -1, sfx: "hyperZoom", vol: 0.3 },
  opencode: { Comp: OpenCodeScene, accent: C.green, bg: "matrix", dim: 0.8, enter: "punch", flash: true, sfx: "darkDrop", vol: 0.46 },
  ultra: { Comp: UltraScene, accent: C.green, bg: "glow", bg2: "particles", dim: 0.66, enter: "whip", dir: 1, sfx: "hyperZoom", vol: 0.38 },
  editor: { Comp: EditorScene, accent: C.cyan, bg: "lines", dim: 0.8, enter: "punch", flash: true, sfx: "metalSlam", vol: 0.38 },
  smali: { Comp: SmaliScene, accent: C.purple, bg: "stripe", dim: 0.8, enter: "punch", sfx: "glitchSlide", vol: 0.32 },
  hex: { Comp: HexScene, accent: C.cyan, bg: "matrix", dim: 0.8, enter: "punch", sfx: "swipeCam", vol: 0.32 },
  montage: { Comp: MontageScene, accent: C.red, bg: "particles", bg2: "fire", dim: 0.66, enter: "whip", dir: -1, sfx: "glitchSlide", vol: 0.32 },
  cta: { Comp: CtaScene, accent: C.green, bg: "glow", bg2: "fire", dim: 0.62, enter: "punch", flash: true, sfx: "hitBoom", vol: 0.42 },
};

const SECTION_ENERGY: Record<string, number> = { intro: 0.5, drop1: 1, breakdown: 0.5, build2: 0.7, drop2: 1, outro: 0.6 };

const SceneView: React.FC<{ p: Placed; last: boolean }> = ({ p, last }) => {
  const { Comp, accent, bg, bg2, dim, enter, dir = 1, flash, sfx, vol } = SCENES[p.id];
  return (
    <SceneContext.Provider value={{ beats: p.beats, dur: p.dur, energy: SECTION_ENERGY[p.section] ?? 0.6, accent }}>
      <AbsoluteFill>
        <MotionBg bg={bg} bg2={bg2} dim={dim} />
        {sfx ? <Sfx k={sfx} vol={vol} len={Math.min(p.dur, 150)} /> : null}
        <CameraShell enter={enter} dir={dir} exit={!last}>
          <Comp />
        </CameraShell>
        {enter === "whip" ? <WhipStreaks dir={dir} /> : null}
        {flash ? <ImpactFlash /> : null}
      </AbsoluteFill>
    </SceneContext.Provider>
  );
};

export const PromoV4: React.FC<{ fmt: V4Format; lang?: V4Lang }> = ({ fmt, lang = "en" }) => {
  const { width, height, durationInFrames } = useVideoConfig();
  const placed = PLACED[fmt];
  return (
    <LangContext.Provider value={lang}>
      <LayoutProvider width={width} height={height}>
        <AbsoluteFill style={{ backgroundColor: "#04060a" }}>
          {placed.map((p, i) => (
            <Sequence key={p.id} from={p.from} durationInFrames={p.dur} name={`${p.section} · ${p.id}`}>
              <SceneView p={p} last={i === placed.length - 1} />
            </Sequence>
          ))}
          <Audio
            src={staticFile(fmt === "portrait" ? "music/cyber-v4-short.wav" : "music/cyber-v4-long.wav")}
            volume={(f) => interpolate(f, [0, 4, durationInFrames - 36, durationInFrames - 2], [0, 0.5, 0.5, 0], { extrapolateLeft: "clamp", extrapolateRight: "clamp" })}
          />
        </AbsoluteFill>
      </LayoutProvider>
    </LangContext.Provider>
  );
};
