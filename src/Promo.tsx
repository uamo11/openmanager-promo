import React from "react";
import { AbsoluteFill, Audio, interpolate, interpolateColors, Sequence, staticFile, useCurrentFrame, useVideoConfig } from "remotion";
import { TransitionSeries, linearTiming } from "@remotion/transitions";
import type { TransitionPresentation } from "@remotion/transitions";
import { fade } from "@remotion/transitions/fade";
import { slide } from "@remotion/transitions/slide";
import { wipe } from "@remotion/transitions/wipe";
import { Background } from "./components/Background";
import { LayoutProvider } from "./layout";
import { Cta } from "./scenes/Cta";
import { FeatureTour, TourItem } from "./scenes/FeatureTour";
import { Hook } from "./scenes/Hook";
import { C, FPS } from "./theme";

export type Format = "landscape" | "portrait";

/** Duración de cada transición entre escenas (0,3 s a 60 fps). */
export const TRANSITION = 18;

type TourDef = {
  kind: "tour";
  kicker: string;
  title: string;
  titleEn: string;
  accent: string;
  side: "left" | "right";
  items: TourItem[];
  /** Textos del Short 9:16 (inglés, 3–5 palabras por pantalla). */
  short: { kicker: string; title: string };
};
type SceneDef = { key: string; sec: [number, number]; accent: string; accent2: string; body: TourDef | { kind: "hook" } | { kind: "cta" } };

/** [segundos en 16:9, segundos en 9:16]. El Short va a ~31 s: cortes de ~1,1–1,4 s en las funciones secundarias. */
const SCENES: SceneDef[] = [
  { key: "hook", sec: [5.6, 3.4], accent: C.green, accent2: C.cyan, body: { kind: "hook" } },
  {
    key: "dual",
    sec: [8.5, 4.0],
    accent: C.green,
    accent2: C.blue,
    body: {
      kind: "tour",
      kicker: "01 · Panel dual",
      title: "Dos paneles. *Cero esperas.*",
      short: { kicker: "01 · Speed", title: "Dual pane. *Zero wait.*" },
      titleEn: "Dual pane, instant navigation",
      accent: C.green,
      side: "right",
      items: [
        { label: "Copiar y mover entre paneles", en: "Copy & move across panes", tag: "Copy across panes", shot: "wide", media: { kind: "phone", clip: "dual-panel-2" } },
        { label: "Navegación ultrarrápida", en: "Blazing-fast browsing", tag: "Blazing-fast browsing", shot: "close", media: { kind: "phone", clip: "nav-speed", maxHold: 0.5 } },
      ],
    },
  },
  {
    key: "reverse",
    sec: [16.5, 5.6],
    accent: C.orange,
    accent2: C.purple,
    body: {
      kind: "tour",
      kicker: "02 · Ingeniería inversa",
      title: "Abre, edita y recompila *APKs*",
      short: { kicker: "02 · Reverse engineering", title: "Edit any *APK*" },
      titleEn: "Reverse engineering, built in",
      accent: C.orange,
      side: "left",
      items: [
        { label: "Apktool: decompilar y compilar", en: "Apktool decode & build", tag: "Decode & rebuild", shot: "tiltL", media: { kind: "phone", clip: "apktool-menu", maxHold: 1.6 } },
        { label: "DEX → Smali", en: "DEX to Smali editor", tag: "DEX → Smali", shot: "close", media: { kind: "phone", clip: "dex-smali" } },
        { label: "Editor HEX", en: "Hex editor", media: { kind: "phone", clip: "hex" }, short: false },
        { label: "Editor de texto con resaltado", en: "Syntax-highlighted editor", tag: "Syntax highlighting", shot: "wide", media: { kind: "phone", clip: "text-editor" } },
        { label: "Edita dentro de ZIP/APK", en: "Edit inside ZIP/APK", tag: "Edit inside APKs", shot: "close", media: { kind: "phone", clip: "apk-zip" } },
      ],
    },
  },
  {
    key: "security",
    sec: [18.5, 7.0],
    accent: C.red,
    accent2: C.orange,
    body: {
      kind: "tour",
      kicker: "03 · Seguridad root",
      title: "Root *sin miedo*",
      short: { kicker: "03 · Root safety", title: "Root *without fear*" },
      titleEn: "Root, with a safety net",
      accent: C.red,
      side: "right",
      items: [
        { label: "DFProtection: archivos críticos", en: "Critical files guarded", tag: "Critical files guarded", shot: "wide", media: { kind: "phone", clip: "protection" } },
        { label: "Dead Man Protection", en: "Destructive commands blocked", tag: "Dangerous commands blocked", shot: "close", media: { kind: "emu", id: "deadman", fallback: "deadman" } },
        { label: "Reglas de Dead Man", en: "Customizable rules", media: { kind: "phone", clip: "deadman-rules" }, short: false },
        { label: "Auditoría de syscalls", en: "Syscall auditing", tag: "Syscall auditing", shot: "tiltR", media: { kind: "phone", clip: "audit-syscalls" } },
        { label: "Scripts y ELF en sandbox", en: "Sandboxed scripts & ELF", tag: "Sandboxed ELF & scripts", shot: "close", media: { kind: "emu", id: "prun", fallback: "prun" } },
        { label: "Menú ImGui con root", en: "Root ImGui menu", tag: "Root ImGui menu", shot: "wide", media: { kind: "emu", id: "imgui", fallback: "imgui" } },
      ],
    },
  },
  {
    key: "terminal",
    sec: [11.5, 3.6],
    accent: C.cyan,
    accent2: C.green,
    body: {
      kind: "tour",
      kicker: "04 · Terminal y red",
      title: "Terminal, *conexiones* y backups",
      short: { kicker: "04 · Terminal & network", title: "Terminal. *Remote.* Backups." },
      titleEn: "Terminal, remote storage & root backups",
      accent: C.cyan,
      side: "left",
      items: [
        { label: "Terminal integrado", en: "Built-in terminal", tag: "Built-in terminal", shot: "close", media: { kind: "phone", clip: "terminal", maxHold: 0.45 } },
        { label: "SSH · SFTP · FTP · SMB · WebDAV", en: "Remote connections", tag: "SSH · SFTP · SMB", shot: "wide", media: { kind: "phone", clip: "connections", maxHold: 1.2 } },
        { label: "Backup y restore con root", en: "Root app backup & restore", tag: "Root app backups", shot: "close", media: { kind: "emu", id: "backup", fallback: "backup" } },
      ],
    },
  },
  {
    key: "style",
    sec: [14.5, 4.4],
    accent: C.purple,
    accent2: C.green,
    body: {
      kind: "tour",
      kicker: "05 · Bóveda y estilo",
      title: "Tu bóveda *.om4*. Tu estilo.",
      short: { kicker: "05 · Vault & themes", title: "Vault. *Your style.*" },
      titleEn: "Encrypted vault, themes & icons",
      accent: C.purple,
      side: "right",
      items: [
        { label: "Bóveda cifrada .om4", en: "Encrypted .om4 vault", tag: "Encrypted .om4 vault", shot: "tiltL", media: { kind: "emu", id: "vault", fallback: "vault" } },
        { label: "Temas: Claro, AMOLED, color", en: "Light, AMOLED & accents", tag: "AMOLED & accent themes", shot: "close", media: { kind: "phone", clip: "themes" } },
        { label: "Fondos e iconos", en: "Wallpapers & icon packs", tag: "Wallpapers & icons", shot: "wide", media: { kind: "phone", clip: "icons" } },
        { label: "Ajustes: modo Ultra RAM", en: "Ultra RAM performance mode", tag: "Ultra RAM mode", shot: "close", media: { kind: "phone", clip: "ultra-ram", to: 7, maxHold: 1.2 } },
      ],
    },
  },
  { key: "cta", sec: [7.2, 5.0], accent: C.green, accent2: C.purple, body: { kind: "cta" } },
];

const sceneFrames = (s: SceneDef, fmt: Format): number => Math.round(s.sec[fmt === "landscape" ? 0 : 1] * FPS);

export const totalFrames = (fmt: Format): number =>
  SCENES.reduce((a, s) => a + sceneFrames(s, fmt), 0) - TRANSITION * (SCENES.length - 1);

const PRESENTATIONS = [
  () => slide({ direction: "from-right" }),
  () => fade(),
  () => slide({ direction: "from-bottom" }),
  () => wipe({ direction: "from-left" }),
  () => slide({ direction: "from-left" }),
  () => fade(),
] as unknown as (() => TransitionPresentation<Record<string, unknown>>)[];

/** Fondo que funde sus colores con la escena activa. */
const SceneBackground: React.FC<{ fmt: Format }> = ({ fmt }) => {
  const frame = useCurrentFrame();
  const starts: number[] = [];
  let acc = 0;
  SCENES.forEach((s) => {
    starts.push(acc);
    acc += sceneFrames(s, fmt) - TRANSITION;
  });
  const input = starts.map((s, i) => (i === 0 ? 0 : s + TRANSITION / 2));
  const pick = (k: "accent" | "accent2") =>
    input.length > 1 ? interpolateColors(frame, input, SCENES.map((s) => s[k])) : SCENES[0][k];
  return <Background accent={pick("accent")} accent2={pick("accent2")} />;
};

const Music: React.FC<{ fmt: Format }> = ({ fmt }) => {
  const { durationInFrames, fps } = useVideoConfig();
  const short = fmt === "portrait";
  // Short: beat dark tech minimalista (tools/gen-music.py) a ~0,3 con entrada y salida suaves.
  const v = short ? 0.3 : 0.6;
  const fadeIn = short ? fps * 1.2 : fps * 0.8;
  return (
    <Audio
      src={staticFile(short ? "music/dark-tech-minimal.wav" : "music/upbeat-inspiring-corporate.mp3")}
      volume={(f) =>
        interpolate(f, [0, fadeIn, durationInFrames - fps * 2.5, durationInFrames - 4], [0, v, v, 0], {
          extrapolateLeft: "clamp",
          extrapolateRight: "clamp",
        })
      }
    />
  );
};

export const Promo: React.FC<{ fmt: Format }> = ({ fmt }) => {
  const { width, height } = useVideoConfig();
  const timing = linearTiming({ durationInFrames: TRANSITION });
  let cursor = 0;
  const whooshes: number[] = [];
  let securityAt: number | null = null;
  return (
    <LayoutProvider width={width} height={height}>
      <AbsoluteFill style={{ backgroundColor: C.bg }}>
        <SceneBackground fmt={fmt} />
        <TransitionSeries>
          {SCENES.flatMap((s, i) => {
            const dur = sceneFrames(s, fmt);
            const body = s.body;
            const node = (
              <TransitionSeries.Sequence key={s.key} durationInFrames={dur}>
                {body.kind === "hook" ? (
                  <Hook />
                ) : body.kind === "cta" ? (
                  <Cta />
                ) : (
                  <FeatureTour
                    kicker={body.kicker}
                    title={body.title}
                    titleEn={body.titleEn}
                    short={body.short}
                    items={body.items}
                    accent={body.accent}
                    phoneSide={body.side}
                    durationInFrames={dur}
                  />
                )}
              </TransitionSeries.Sequence>
            );
            if (s.key === "security") securityAt = cursor + 6;
            cursor += dur - TRANSITION;
            if (i === SCENES.length - 1) return [node];
            whooshes.push(cursor);
            return [
              node,
              <TransitionSeries.Transition key={`${s.key}-tr`} presentation={PRESENTATIONS[i % PRESENTATIONS.length]()} timing={timing} />,
            ];
          })}
        </TransitionSeries>
        {fmt === "landscape"
          ? whooshes.map((at) => (
              <Sequence key={at} from={Math.max(0, at - 6)} durationInFrames={50}>
                <Audio src={staticFile("sfx/whoosh.wav")} volume={0.45} />
              </Sequence>
            ))
          : null}
        {/* Short: sin whooshes; solo un micro-acento suave al entrar en la seguridad root (los otros van en Hook y Cta). */}
        {fmt === "portrait" && securityAt !== null ? (
          <Sequence from={securityAt} durationInFrames={40}>
            <Audio src={staticFile("sfx/hit.wav")} volume={0.08} />
          </Sequence>
        ) : null}
        <Music fmt={fmt} />
      </AbsoluteFill>
    </LayoutProvider>
  );
};
