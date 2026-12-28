import React from "react";
import { AbsoluteFill, Audio, Img, interpolate, interpolateColors, Loop, OffthreadVideo, Sequence, spring, staticFile, useCurrentFrame, useVideoConfig } from "remotion";
import { TransitionSeries, linearTiming } from "@remotion/transitions";
import type { TransitionPresentation } from "@remotion/transitions";
import { fade } from "@remotion/transitions/fade";
import { slide } from "@remotion/transitions/slide";
import { wipe } from "@remotion/transitions/wipe";
import { firstFrame } from "./clips";
import { Background } from "./components/Background";
import { MediaView } from "./components/Media";
import { PhoneMockup } from "./components/PhoneMockup";
import { Chip, Kicker, KineticText } from "./components/Text";
import { LayoutProvider, useLayout } from "./layout";
import { beatsFrames, Explainer, WideDef } from "./scenes/Explainer";
import { FeatureTour, TourItem } from "./scenes/FeatureTour";
import { C, FONT, FPS, MONO } from "./theme";

export type V2Format = "landscape" | "portrait";

/** Transition duration between scenes (0.3 s at 60 fps). */
export const V2_TRANSITION = 18;

const SFX = {
  hitImpact: "sfx-v2/hit-impact.wav",
  hitBoom: "sfx-v2/hit-boom.wav",
  riser: "sfx-v2/riser.wav",
  whoosh: "sfx-v2/whoosh.wav",
  swipeCam: "sfx-v2/swipe-cam.wav",
  glitchSlide: "sfx-v2/glitch-slide.wav",
  glitchRewind: "sfx-v2/glitch-rewind.wav",
  accessGranted: "sfx-v2/access-granted.wav",
  dataTransfer: "sfx-v2/data-transfer.wav",
  flash: "sfx-v2/flash.wav",
  pixelPerc: "sfx-v2/pixel-perc.wav",
  click: "sfx-v2/click.mp3",
  pop: "sfx-v2/pop.mp3",
  notify: "sfx-v2/notify.mp3",
  typing: "sfx-v2/typing.mp3",
} as const;

type SfxCue = { at: number; src: string; volume: number; dur: number };

type TourDef = {
  kind: "tour";
  kicker: string;
  title: string;
  titleEn: string;
  accent: string;
  side: "left" | "right";
  items: TourItem[];
  short: { kicker: string; title: string };
  wide: WideDef;
  sfx: keyof typeof SFX;
  sfxDur: number;
};

type SceneDef = {
  key: string;
  sec: [number, number];
  accent: string;
  accent2: string;
  body: TourDef | { kind: "hook" } | { kind: "themes_fan" } | { kind: "cta" };
};

const THEME_SLOTS = [
  { id: "theme_light" as const, fallback: "theme_light" as const, label: "Light", color: "#4da3ff" },
  { id: "theme_amoled" as const, fallback: "theme_amoled" as const, label: "AMOLED", color: C.cyan },
  { id: "theme_emerald" as const, fallback: "theme_emerald" as const, label: "Emerald", color: "#10b981" },
  { id: "theme_amber" as const, fallback: "theme_amber" as const, label: "Amber", color: C.orange },
  { id: "theme_purple" as const, fallback: "theme_purple" as const, label: "Purple", color: C.purple },
];

const V2_SCENES: SceneDef[] = [
  { key: "hook", sec: [4.8, 3.4], accent: C.green, accent2: C.cyan, body: { kind: "hook" } },
  {
    key: "mcp",
    sec: [10.4, 5.6],
    accent: C.cyan,
    accent2: C.green,
    body: {
      kind: "tour",
      kicker: "01 · AI & MCP Server",
      title: "Your AI. *On your phone.*",
      titleEn: "MCP server plugin (v1.1.0, 290 KB)",
      short: { kicker: "01 · MCP Server", title: "AI agents *inside Android*" },
      accent: C.cyan,
      side: "right",
      sfx: "accessGranted",
      sfxDur: 120,
      wide: {
        kicker: "01 · MCP server & plugins",
        title: "Connect AI agents *directly.*",
        beats: [
          {
            sec: 5.4,
            kind: "split",
            phone: "right",
            shot: "tilt",
            media: { kind: "emu", id: "mcp", fallback: "mcp" },
            tag: "POST /mcp · Bearer keys",
            points: ["Claude Code & OpenCode ready", "Per-agent groups & prompt approval", "8 read-only MEMORY tools"],
          },
          {
            sec: 5.0,
            kind: "duo",
            a: { media: { kind: "emu", id: "plugins", fallback: "plugins" }, tag: "Plugin Store (20+)" },
            b: { media: { kind: "phone", clip: "terminal", to: 33, maxHold: 0.45 }, tag: "Ubuntu & AI CLIs" },
            points: ["Python + uv, FFmpeg, OCR", "Install only what you need"],
          },
        ],
      },
      items: [
        { label: "MCP Server plugin", en: "Claude Code & OpenCode", tag: "MCP · USB & Wi-Fi", shot: "wide", media: { kind: "emu", id: "mcp", fallback: "mcp" } },
        { label: "Plugin Store (20+)", en: "Ubuntu, Python, FFmpeg", tag: "20+ signed plugins", shot: "tiltL", media: { kind: "emu", id: "plugins", fallback: "plugins" } },
      ],
    },
  },
  {
    key: "gki",
    sec: [10.8, 5.8],
    accent: C.orange,
    accent2: C.red,
    body: {
      kind: "tour",
      kicker: "02 · Kernel & Memory",
      title: "Read-only *.ko* GKI reader",
      titleEn: "om_mem_kmod.ko (ABI v2) + Rust engine",
      short: { kicker: "02 · GKI .ko + Rust", title: "Live *memory.* Read-only." },
      accent: C.orange,
      side: "left",
      sfx: "dataTransfer",
      sfxDur: 115,
      wide: {
        kicker: "02 · App memory & GKI .ko",
        title: "Inspect memory *from the kernel.*",
        beats: [
          {
            sec: 5.6,
            kind: "split",
            phone: "left",
            shot: "tilt",
            media: { kind: "emu", id: "gki_mem", fallback: "gki_mem" },
            tag: "om_mem_kmod.ko · ABI v2",
            points: ["Strictly read-only (no FOLL_WRITE)", "10 ioctls: maps, scan, procs, fds", "Android 13–17 (GKI 5.15 → 6.18)"],
          },
          {
            sec: 5.2,
            kind: "bento",
            cards: [
              { media: { kind: "emu", id: "gki_mem", fallback: "gki_mem" }, tag: "AOB scan & ELF dump", points: ["Pointer chains up to 32 hops", "Rust libommem.so fallback"], focus: 120 },
              { media: { kind: "phone", clip: "audit-syscalls" }, tag: "Syscall auditing", points: ["Inspect script behavior live", "Know what every command runs"], focus: 120 },
              { media: { kind: "emu", id: "prun", fallback: "prun" }, tag: "Sandboxed ELF", points: ["Disguised binaries stopped", "Full execution report"], focus: 100 },
            ],
          },
        ],
      },
      items: [
        { label: "om_mem_kmod.ko (GKI)", en: "10 read-only ioctls", tag: ".ko GKI · 5.15 → 6.18", shot: "wide", media: { kind: "emu", id: "gki_mem", fallback: "gki_mem" } },
        { label: "AOB scan & syscalls", en: "Live memory & audit", tag: "AOB scan · ELF dump", shot: "close", media: { kind: "phone", clip: "audit-syscalls" } },
      ],
    },
  },
  {
    key: "reverse",
    sec: [11.2, 5.2],
    accent: C.purple,
    accent2: C.orange,
    body: {
      kind: "tour",
      kicker: "03 · Reverse & Translate",
      title: "Translate *DEX & XML.* On-device.",
      titleEn: "v3.8.26 translation mode + AXML decode",
      short: { kicker: "03 · Reverse engineering", title: "Translate *DEX & XML*" },
      accent: C.purple,
      side: "right",
      sfx: "glitchSlide",
      sfxDur: 75,
      wide: {
        kicker: "03 · Reverse engineering v3.8.26",
        title: "Edit & translate *any APK.*",
        beats: [
          {
            sec: 5.4,
            kind: "split",
            phone: "right",
            shot: "tilt",
            media: { kind: "emu", id: "translate", fallback: "translate" },
            tag: "Side-by-side translation",
            points: ["classes.dex const-string safe", "strings.xml with placeholder guard", "Standalone AXML / ABX decode"],
          },
          {
            sec: 5.8,
            kind: "bento",
            cards: [
              { media: { kind: "phone", clip: "apktool-menu", maxHold: 1.5 }, tag: "Apktool", points: ["Decode, rebuild & sign APKs", "No PC required"], focus: 120 },
              { media: { kind: "phone", clip: "dex-smali" }, tag: "DEX → Smali", points: ["Fast class & method edits", "Save straight to .dex"], focus: 120 },
              { media: { kind: "phone", clip: "hex" }, tag: "HEX editor", points: ["Offset · hex · ASCII", "Live data inspector"], focus: 160 },
              { media: { kind: "phone", clip: "apk-zip" }, tag: "Inside ZIP/APK", points: ["Browse archives as folders", "Edit entries in place"], focus: 120 },
            ],
          },
        ],
      },
      items: [
        { label: "DEX & XML Translate", en: "Side-by-side + AXML decode", tag: "DEX & XML translate", shot: "wide", media: { kind: "emu", id: "translate", fallback: "translate" } },
        { label: "Apktool & DEX → Smali", en: "Full on-device RE", tag: "Apktool · Smali · HEX", shot: "tiltR", media: { kind: "phone", clip: "dex-smali" } },
      ],
    },
  },
  {
    key: "themes_fan",
    sec: [8.5, 5.4],
    accent: "#10b981",
    accent2: C.purple,
    body: { kind: "themes_fan" },
  },
  {
    key: "power",
    sec: [9.6, 3.8],
    accent: C.red,
    accent2: C.cyan,
    body: {
      kind: "tour",
      kicker: "05 · Root Safety & Workflow",
      title: "Fast. *Protected.* Encrypted.",
      titleEn: "Dead Man, ImGui, Vault & Dual-Pane",
      short: { kicker: "05 · Safety & Vault", title: "Root safety. *.om4 Vault.*" },
      accent: C.red,
      side: "left",
      sfx: "hitBoom",
      sfxDur: 135,
      wide: {
        kicker: "05 · Safety, vault & workflow",
        title: "Built for *daily power users.*",
        beats: [
          {
            sec: 4.8,
            kind: "duo",
            a: { media: { kind: "emu", id: "deadman", fallback: "deadman" }, tag: "Dead Man Guard" },
            b: { media: { kind: "emu", id: "imgui", fallback: "imgui" }, tag: "ImGui Root Menu" },
            points: ["Blocks destructive rm commands", "Native root overlay & backups"],
          },
          {
            sec: 4.8,
            kind: "bento",
            cards: [
              { media: { kind: "phone", clip: "dual-panel-2" }, tag: "Dual-pane speed", points: ["Two folders side by side", "Copy & move instantly"], focus: 110 },
              { media: { kind: "phone", clip: "connections", maxHold: 1.2 }, tag: "Remote storage", points: ["SSH · SFTP · FTP · SMB · WebDAV", "Saved servers in one tap"], focus: 130 },
              { media: { kind: "emu", id: "vault", fallback: "vault" }, tag: ".om4 Encrypted Vault", points: ["XChaCha20-Poly1305 + Argon2id", "FLAG_SECURE screenshot block"], focus: 100 },
            ],
          },
        ],
      },
      items: [
        { label: "Dead Man & ImGui", en: "Root safety net", tag: "Dead Man · ImGui", shot: "close", media: { kind: "emu", id: "deadman", fallback: "deadman" } },
        { label: "Encrypted .om4 Vault", en: "Argon2id + XChaCha20", tag: "Vault · Dual-pane", shot: "tiltL", media: { kind: "emu", id: "vault", fallback: "vault" } },
      ],
    },
  },
  { key: "cta", sec: [6.4, 4.6], accent: C.green, accent2: C.cyan, body: { kind: "cta" } },
];

const sceneFrames = (s: SceneDef, fmt: V2Format): number =>
  fmt === "landscape" && s.body.kind === "tour" ? beatsFrames(s.body.wide, FPS) : Math.round(s.sec[fmt === "landscape" ? 0 : 1] * FPS);

export const totalV2Frames = (fmt: V2Format): number =>
  V2_SCENES.reduce((a, s) => a + sceneFrames(s, fmt), 0) - V2_TRANSITION * (V2_SCENES.length - 1);

const PRESENTATIONS = [
  () => slide({ direction: "from-right" }),
  () => wipe({ direction: "from-left" }),
  () => fade(),
  () => slide({ direction: "from-bottom" }),
  () => slide({ direction: "from-left" }),
  () => fade(),
] as unknown as (() => TransitionPresentation<Record<string, unknown>>)[];

/** Cinema motion background: color-shifting radial glows + subtle looped motion textures from downloads/Fondos. */
const SceneBg: React.FC<{ fmt: V2Format }> = ({ fmt }) => {
  const frame = useCurrentFrame();
  const { durationInFrames } = useVideoConfig();
  const starts: number[] = [];
  let acc = 0;
  V2_SCENES.forEach((s) => {
    starts.push(acc);
    acc += sceneFrames(s, fmt) - V2_TRANSITION;
  });
  const input = starts.map((s, i) => (i === 0 ? 0 : s + V2_TRANSITION / 2));
  const pick = (k: "accent" | "accent2") =>
    input.length > 1 ? interpolateColors(frame, input, V2_SCENES.map((s) => s[k])) : V2_SCENES[0][k];
  const split = Math.round(durationInFrames * 0.48);
  const linesOp = interpolate(frame, [0, 20, split - 20, split + 20], [0.16, 0.16, 0.16, 0], { extrapolateLeft: "clamp", extrapolateRight: "clamp" });
  const topoOp = interpolate(frame, [split - 20, split + 20, durationInFrames], [0, 0.14, 0.14], { extrapolateLeft: "clamp", extrapolateRight: "clamp" });
  return (
    <AbsoluteFill>
      <Background accent={pick("accent")} accent2={pick("accent2")} />
      {linesOp > 0.005 ? (
        <AbsoluteFill style={{ opacity: linesOp, mixBlendMode: "screen", pointerEvents: "none" }}>
          <Loop durationInFrames={640}>
            <OffthreadVideo src={staticFile("bg-v2/lines-abstract.mp4")} muted style={{ width: "100%", height: "100%", objectFit: "cover" }} />
          </Loop>
        </AbsoluteFill>
      ) : null}
      {topoOp > 0.005 ? (
        <AbsoluteFill style={{ opacity: topoOp, mixBlendMode: "screen", pointerEvents: "none" }}>
          <Loop durationInFrames={580}>
            <OffthreadVideo src={staticFile("bg-v2/topographic.mp4")} muted style={{ width: "100%", height: "100%", objectFit: "cover" }} />
          </Loop>
        </AbsoluteFill>
      ) : null}
      <AbsoluteFill style={{ background: "radial-gradient(ellipse at center, transparent 48%, rgba(3,5,9,0.68) 100%)", pointerEvents: "none" }} />
    </AbsoluteFill>
  );
};

const MusicBed: React.FC<{ fmt: V2Format }> = ({ fmt }) => {
  const { durationInFrames, fps } = useVideoConfig();
  const v = fmt === "portrait" ? 0.28 : 0.26;
  return (
    <Audio
      src={staticFile(fmt === "portrait" ? "music/dark-tech-minimal.wav" : "music/dark-tech-minimal-long.wav")}
      volume={(f) =>
        interpolate(f, [0, fps * 0.9, durationInFrames - fps * 2.2, durationInFrames - 4], [0, v, v, 0], {
          extrapolateLeft: "clamp",
          extrapolateRight: "clamp",
        })
      }
    />
  );
};

/** Hook V2: high-impact flash words with radial pulse, chromatic glitch on MCP, camera flash, + 3-phone reveal. */
const HookV2: React.FC = () => {
  const { isPortrait } = useLayout();
  const words: { txt: string; col: string; glitch?: boolean; flash?: boolean }[] = [
    { txt: "v3.8.26", col: C.green },
    { txt: "MCP.", col: C.cyan, glitch: true },
    { txt: "GKI .ko", col: C.orange, flash: true },
  ];
  const w = isPortrait ? 18 : 20;
  const flashEnd = words.length * w;
  const heroImgs = [firstFrame("dual-panel-2", 10), firstFrame("dex-smali", 99), firstFrame("themes", 8)];
  return (
    <AbsoluteFill>
      {words.map((item, i) => (
        <Sequence key={item.txt} from={i * w} durationInFrames={w}>
          <Audio src={staticFile(i === 0 ? SFX.hitImpact : i === 1 ? SFX.glitchRewind : SFX.flash)} volume={i === 0 ? 0.32 : 0.24} />
          <FlashWord text={item.txt} color={item.col} len={w} size={isPortrait ? 168 : 226} glitch={item.glitch} flash={item.flash} />
        </Sequence>
      ))}
      <Sequence from={flashEnd}>
        <Audio src={staticFile(SFX.pop)} volume={0.28} />
        <HookReveal portrait={isPortrait} heroImgs={heroImgs} />
      </Sequence>
    </AbsoluteFill>
  );
};

const FlashWord: React.FC<{ text: string; color: string; len: number; size: number; glitch?: boolean; flash?: boolean }> = ({
  text,
  color,
  len,
  size,
  glitch,
  flash,
}) => {
  const f = useCurrentFrame();
  const s = interpolate(f, [0, len], [1.24, 1]);
  const o = interpolate(f, [0, 3, len - 3, len], [0, 1, 1, 0], { extrapolateRight: "clamp" });
  const ring = interpolate(f, [0, len], [0.65, 1.45]);
  const jitter = glitch ? Math.sin(f * 3.7) * 7 : 0;
  const flashAlpha = flash ? interpolate(f, [0, 3, 10], [0.32, 0.12, 0], { extrapolateRight: "clamp" }) : 0;
  return (
    <AbsoluteFill style={{ alignItems: "center", justifyContent: "center", opacity: o }}>
      {flashAlpha > 0 ? <AbsoluteFill style={{ background: "#ffffff", opacity: flashAlpha }} /> : null}
      <div
        style={{
          position: "absolute",
          width: size * 3.1,
          height: size * 3.1,
          borderRadius: "50%",
          border: `3px solid ${color}44`,
          background: `radial-gradient(circle, ${color}24 0%, transparent 66%)`,
          transform: `scale(${ring})`,
        }}
      />
      <div style={{ position: "relative", transform: `scale(${s})` }}>
        {glitch ? (
          <>
            <div style={{ position: "absolute", inset: 0, fontFamily: FONT, fontWeight: 900, fontSize: size, color: C.red, opacity: 0.55, transform: `translate(${jitter}px, -3px)`, letterSpacing: -size * 0.03 }}>{text}</div>
            <div style={{ position: "absolute", inset: 0, fontFamily: FONT, fontWeight: 900, fontSize: size, color: C.purple, opacity: 0.55, transform: `translate(${-jitter}px, 3px)`, letterSpacing: -size * 0.03 }}>{text}</div>
          </>
        ) : null}
        <div style={{ position: "relative", fontFamily: FONT, fontWeight: 900, fontSize: size, color, letterSpacing: -size * 0.03, textShadow: `0 0 70px ${color}77` }}>{text}</div>
      </div>
    </AbsoluteFill>
  );
};

const HookReveal: React.FC<{ portrait: boolean; heroImgs: string[] }> = ({ portrait, heroImgs }) => {
  const f = useCurrentFrame();
  const { fps } = useVideoConfig();
  const logo = spring({ frame: f, fps, config: { damping: 11, stiffness: 160 } });
  const spots = [
    { x: -0.64, r: -10, s: 0.84, d: 7 },
    { x: 0.64, r: 10, s: 0.84, d: 11 },
    { x: 0, r: 0, s: 1, d: 0 },
  ];
  const phoneH = portrait ? 1020 : 920;
  const fan = (
    <div style={{ position: "relative", width: phoneH * 1.32, height: phoneH }}>
      {spots.map((sp, i) => {
        const p = spring({ frame: f - sp.d, fps, config: { damping: 16, stiffness: 120 } });
        return (
          <div
            key={i}
            style={{
              position: "absolute",
              left: "50%",
              top: 0,
              transform: `translateX(-50%) translateX(${sp.x * phoneH * 0.45 * p}px) translateY(${(1 - p) * 280}px) rotate(${sp.r * p}deg) scale(${sp.s})`,
              opacity: Math.min(1, p * 1.4),
            }}
          >
            <PhoneMockup height={phoneH} glow={[C.cyan, C.purple, C.green][i]}>
              <Img src={staticFile(heroImgs[i])} style={{ width: "100%", height: "100%", objectFit: "cover" }} />
            </PhoneMockup>
          </div>
        );
      })}
    </div>
  );
  if (portrait) {
    return (
      <AbsoluteFill>
        <div style={{ position: "absolute", top: 115, left: 60, right: 60, display: "flex", flexDirection: "column", alignItems: "center", gap: 20 }}>
          <div style={{ display: "flex", alignItems: "center", gap: 22 }}>
            <Img src={staticFile("brand/om-logo.png")} style={{ width: 116, height: 116, borderRadius: 26, transform: `scale(${logo})` }} />
            <KineticText text="OpenManager" size={90} accent={C.green} />
          </div>
          <KineticText text="MCP. *.ko* GKI. Themes." size={64} accent={C.cyan} align="center" delay={5} stagger={2} />
          <div style={{ display: "flex", gap: 14, flexWrap: "wrap", justifyContent: "center" }}>
            <Chip text="v3.8.26" color={C.green} size={30} delay={16} filled />
            <Chip text="GPL-3.0" color={C.cyan} size={30} delay={20} />
            <Chip text="100% Free" color={C.orange} size={30} delay={24} />
          </div>
        </div>
        <div style={{ position: "absolute", left: 0, right: 0, bottom: -130, display: "flex", justifyContent: "center" }}>{fan}</div>
      </AbsoluteFill>
    );
  }
  return (
    <AbsoluteFill>
      <div style={{ position: "absolute", right: -45, top: 80 }}>{fan}</div>
      <div style={{ position: "absolute", left: 120, top: 0, bottom: 0, width: 820, display: "flex", flexDirection: "column", justifyContent: "center", gap: 24 }}>
        <div style={{ display: "flex", alignItems: "center", gap: 28 }}>
          <Img src={staticFile("brand/om-logo.png")} style={{ width: 120, height: 120, borderRadius: 28, transform: `scale(${logo})` }} />
          <KineticText text="OpenManager" size={92} accent={C.green} delay={0} />
        </div>
        <KineticText text="Android's *open-source* power suite" size={66} accent={C.cyan} delay={6} stagger={2} />
        <div style={{ display: "flex", gap: 16, flexWrap: "wrap" }}>
          <Chip text="v3.8.26" color={C.green} size={32} delay={18} filled />
          <Chip text="MCP Server" color={C.cyan} size={32} delay={22} />
          <Chip text="GKI .ko" color={C.orange} size={32} delay={26} />
          <Chip text="GPL-3.0" color={C.purple} size={32} delay={30} />
        </div>
      </div>
    </AbsoluteFill>
  );
};

/** 5-Theme variety showcase: Light, AMOLED Cyan, Cyber Emerald, Amber Studio, Deep Purple. */
const ThemeVarietyScene: React.FC<{ durationInFrames: number }> = ({ durationInFrames }) => {
  const f = useCurrentFrame();
  const { fps } = useVideoConfig();
  const { isPortrait } = useLayout();
  const per = Math.floor(durationInFrames / THEME_SLOTS.length);
  const active = Math.min(THEME_SLOTS.length - 1, Math.floor(f / per));
  const cur = THEME_SLOTS[active];
  const local = f - active * per;
  const flashO = interpolate(local, [0, 3, 12], [0.22, 0.08, 0], { extrapolateLeft: "clamp", extrapolateRight: "clamp" });

  const sfxCues = THEME_SLOTS.map((_, i) => (
    <Sequence key={i} from={i * per} durationInFrames={45}>
      <Audio src={staticFile(i === 0 ? SFX.flash : SFX.pixelPerc)} volume={i === 0 ? 0.22 : 0.16} />
    </Sequence>
  ));

  if (isPortrait) {
    const pop = spring({ frame: local, fps, config: { damping: 16, stiffness: 200 } });
    return (
      <AbsoluteFill>
        {sfxCues}
        <AbsoluteFill style={{ background: cur.color, opacity: flashO, pointerEvents: "none" }} />
        <div style={{ position: "absolute", top: 54, left: 60, right: 60, display: "flex", gap: 10 }}>
          {THEME_SLOTS.map((t, i) => {
            const fill = i < active ? 1 : i > active ? 0 : Math.min(1, local / per);
            return (
              <div key={t.id} style={{ flex: 1, height: 7, borderRadius: 4, background: "rgba(255,255,255,0.2)", overflow: "hidden" }}>
                <div style={{ width: `${fill * 100}%`, height: "100%", background: t.color }} />
              </div>
            );
          })}
        </div>
        <div style={{ position: "absolute", top: 108, left: 60, right: 60, display: "flex", flexDirection: "column", alignItems: "center", gap: 16 }}>
          <Kicker text="04 · Themes & Icon Packs" accent={cur.color} size={28} align="center" />
          <KineticText text="Make it *yours.*" size={82} accent={cur.color} align="center" delay={2} />
          <div style={{ display: "inline-flex", alignItems: "center", gap: 14, padding: "12px 30px", borderRadius: 999, background: `${cur.color}28`, border: `2px solid ${cur.color}`, fontFamily: FONT, fontWeight: 800, fontSize: 38, color: C.text, transform: `scale(${0.92 + 0.08 * pop})` }}>
            <span style={{ width: 18, height: 18, borderRadius: 9, background: cur.color, boxShadow: `0 0 14px ${cur.color}` }} />
            {cur.label}
          </div>
        </div>
        <AbsoluteFill style={{ alignItems: "center", justifyContent: "flex-end", paddingBottom: 42 }}>
          <div style={{ transform: `perspective(1800px) rotateY(${(active % 2 === 0 ? -1 : 1) * 7}deg) scale(${0.97 + 0.03 * pop})` }}>
            <PhoneMockup height={1220} glow={cur.color}>
              <MediaView key={cur.id} media={{ kind: "emu", id: cur.id, fallback: cur.fallback }} seconds={per / fps} />
            </PhoneMockup>
          </div>
        </AbsoluteFill>
      </AbsoluteFill>
    );
  }

  // Landscape: 5-phone gallery strip where the active theme pops forward with ambient floor glow.
  return (
    <AbsoluteFill>
      {sfxCues}
      <AbsoluteFill style={{ background: cur.color, opacity: flashO * 0.55, pointerEvents: "none" }} />
      <div style={{ position: "absolute", left: "50%", bottom: -120, width: 1400, height: 420, transform: "translateX(-50%)", background: `radial-gradient(ellipse at center, ${cur.color}30 0%, transparent 70%)`, pointerEvents: "none" }} />
      <div style={{ position: "absolute", top: 68, left: 100, right: 100, display: "flex", justifyContent: "space-between", alignItems: "flex-end" }}>
        <div>
          <Kicker text="04 · Themes, AMOLED & Custom Icon Packs" accent={cur.color} size={26} />
          <KineticText text="Every mood. *Every theme.*" size={78} accent={cur.color} delay={2} />
        </div>
        <div style={{ display: "flex", gap: 12 }}>
          {THEME_SLOTS.map((t, i) => (
            <div key={t.id} style={{ display: "inline-flex", alignItems: "center", gap: 10, padding: "10px 22px", borderRadius: 999, fontFamily: FONT, fontWeight: 800, fontSize: 25, background: i === active ? t.color : "rgba(255,255,255,0.08)", color: i === active ? "#060b10" : C.dim, border: `2px solid ${i === active ? t.color : "transparent"}` }}>
              <span style={{ width: 12, height: 12, borderRadius: 6, background: i === active ? "#060b10" : t.color }} />
              {t.label}
            </div>
          ))}
        </div>
      </div>
      <div style={{ position: "absolute", left: 60, right: 60, bottom: 52, display: "flex", justifyContent: "center", alignItems: "flex-end", gap: 28 }}>
        {THEME_SLOTS.map((t, i) => {
          const on = i === active;
          const enter = spring({ frame: f - i * 4, fps, config: { damping: 16, stiffness: 130 } });
          const lift = on ? spring({ frame: local, fps, config: { damping: 15, stiffness: 190 } }) : 0;
          return (
            <div
              key={t.id}
              style={{
                display: "flex",
                flexDirection: "column",
                alignItems: "center",
                gap: 14,
                transform: `translateY(${(1 - enter) * 180 - lift * 38}px) scale(${0.86 + 0.14 * enter + 0.085 * lift})`,
                opacity: Math.min(1, enter * 1.4) * (on ? 1 : 0.62),
                zIndex: on ? 5 : 1,
              }}
            >
              <PhoneMockup height={690} glow={on ? t.color : undefined}>
                <MediaView media={{ kind: "emu", id: t.id, fallback: t.fallback }} seconds={durationInFrames / fps} />
              </PhoneMockup>
              <div style={{ fontFamily: MONO, fontSize: 22, fontWeight: 700, color: on ? t.color : C.dim, letterSpacing: 2 }}>{t.label.toUpperCase()}</div>
            </div>
          );
        })}
      </div>
    </AbsoluteFill>
  );
};

/** CTA V2: real mechanical typing SFX + GitHub URL + notification chime. */
const CtaV2: React.FC = () => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const { isPortrait } = useLayout();
  const url = "github.com/uamo11/OpenManager";
  const site = "uamo11.github.io/OpenManager";
  const logo = spring({ frame, fps, config: { damping: 11, stiffness: 150 } });
  const typedChars = Math.round(interpolate(frame, [20, 20 + url.length * 1.4], [0, url.length], { extrapolateLeft: "clamp", extrapolateRight: "clamp" }));
  const cursorOn = Math.floor(frame / 16) % 2 === 0;
  const glow = 0.5 + 0.5 * Math.sin(frame / 14);
  const pill = spring({ frame: frame - 14, fps, config: { damping: 16, stiffness: 150 } });
  return (
    <AbsoluteFill style={{ alignItems: "center", justifyContent: "center" }}>
      <Audio src={staticFile(SFX.pop)} volume={0.22} />
      <Sequence from={18} durationInFrames={Math.round(url.length * 1.4) + 6}>
        <Audio src={staticFile(SFX.typing)} volume={0.22} />
      </Sequence>
      <Sequence from={Math.round(20 + url.length * 1.4) + 6} durationInFrames={70}>
        <Audio src={staticFile(SFX.notify)} volume={0.26} />
      </Sequence>
      <div style={{ position: "absolute", width: isPortrait ? 900 : 1320, height: isPortrait ? 900 : 1320, borderRadius: "50%", background: `radial-gradient(circle, ${C.green}${Math.round(28 + glow * 22).toString(16)} 0%, transparent 64%)` }} />
      <div style={{ display: "flex", flexDirection: "column", alignItems: "center", gap: isPortrait ? 30 : 26 }}>
        <div style={{ display: "flex", alignItems: "center", gap: 28, flexDirection: isPortrait ? "column" : "row" }}>
          <Img src={staticFile("brand/om-logo.png")} style={{ width: isPortrait ? 190 : 152, height: isPortrait ? 190 : 152, borderRadius: 40, transform: `scale(${logo})` }} />
          <KineticText text="OpenManager" size={isPortrait ? 108 : 122} accent={C.green} align="center" delay={4} />
        </div>
        <KineticText text="v3.8.26 · Free on *GitHub*" size={isPortrait ? 58 : 54} accent={C.cyan} align="center" delay={10} stagger={2} />
        <div style={{ padding: isPortrait ? "24px 36px" : "24px 48px", borderRadius: 24, background: "#0c1219", border: `2.5px solid ${C.green}`, boxShadow: `0 0 ${40 + glow * 30}px ${C.green}44`, fontFamily: MONO, fontWeight: 700, fontSize: isPortrait ? 42 : 56, color: C.text, opacity: pill, transform: `scale(${0.86 + 0.14 * pill})`, whiteSpace: "nowrap" }}>
          <span style={{ color: C.green }}>›</span> {url.slice(0, typedChars)}
          <span style={{ opacity: cursorOn ? 1 : 0, color: C.green }}>▍</span>
        </div>
        {!isPortrait ? (
          <div style={{ fontFamily: MONO, fontSize: 36, color: C.cyan, opacity: interpolate(frame, [52, 68], [0, 1], { extrapolateLeft: "clamp", extrapolateRight: "clamp" }) }}>
            {site}
          </div>
        ) : null}
        <div style={{ display: "flex", gap: 16, flexWrap: "wrap", justifyContent: "center", maxWidth: isPortrait ? 900 : 1400 }}>
          <Chip text="100% Free" color={C.green} size={32} delay={56} filled />
          <Chip text="GPL-3.0" color={C.purple} size={32} delay={62} />
          <Chip text="MCP + GKI .ko" color={C.cyan} size={32} delay={68} />
          <Chip text="Root optional" color={C.orange} size={32} delay={74} />
        </div>
      </div>
    </AbsoluteFill>
  );
};

export const PromoV2: React.FC<{ fmt: V2Format }> = ({ fmt }) => {
  const { width, height } = useVideoConfig();
  const timing = linearTiming({ durationInFrames: V2_TRANSITION });
  const cues: SfxCue[] = [];
  let cursor = 0;

  return (
    <LayoutProvider width={width} height={height}>
      <AbsoluteFill style={{ backgroundColor: C.bg }}>
        <SceneBg fmt={fmt} />
        <TransitionSeries>
          {V2_SCENES.flatMap((s, i) => {
            const dur = sceneFrames(s, fmt);
            const body = s.body;
            const node = (
              <TransitionSeries.Sequence key={s.key} durationInFrames={dur}>
                {body.kind === "hook" ? (
                  <HookV2 />
                ) : body.kind === "cta" ? (
                  <CtaV2 />
                ) : body.kind === "themes_fan" ? (
                  <ThemeVarietyScene durationInFrames={dur} />
                ) : fmt === "landscape" ? (
                  <Explainer def={body.wide} accent={body.accent} />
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
            if (body.kind === "tour") {
              cues.push({ at: cursor + 4, src: SFX[body.sfx], volume: 0.2, dur: body.sfxDur });
              // Subtle crisp click when transitioning between internal beats in landscape Explainer.
              if (fmt === "landscape" && body.wide.beats.length > 1) {
                let bOff = Math.round(body.wide.beats[0].sec * FPS);
                for (let b = 1; b < body.wide.beats.length; b++) {
                  cues.push({ at: cursor + bOff, src: SFX.click, volume: 0.16, dur: 24 });
                  bOff += Math.round(body.wide.beats[b].sec * FPS);
                }
              }
            }
            if (i < V2_SCENES.length - 1) {
              const nextStart = cursor + dur - V2_TRANSITION;
              if (i === 0 || i === V2_SCENES.length - 2) {
                cues.push({ at: Math.max(0, nextStart - 52), src: SFX.riser, volume: 0.16, dur: 90 });
              }
              cues.push({ at: nextStart, src: i % 2 === 0 ? SFX.swipeCam : SFX.whoosh, volume: 0.16, dur: 72 });
              cursor = nextStart;
              return [
                node,
                <TransitionSeries.Transition key={`${s.key}-tr`} presentation={PRESENTATIONS[i % PRESENTATIONS.length]()} timing={timing} />,
              ];
            }
            return [node];
          })}
        </TransitionSeries>

        {cues.map((c, idx) => (
          <Sequence key={`sfx-${idx}`} from={c.at} durationInFrames={c.dur}>
            <Audio src={staticFile(c.src)} volume={c.volume} />
          </Sequence>
        ))}

        <MusicBed fmt={fmt} />
      </AbsoluteFill>
    </LayoutProvider>
  );
};
