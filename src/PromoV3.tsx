import React from "react";
import { AbsoluteFill, Audio, Img, interpolate, Loop, OffthreadVideo, Sequence, spring, staticFile, useCurrentFrame, useVideoConfig } from "remotion";
import { Media, MediaView } from "./components/Media";
import { PhoneMockup } from "./components/PhoneMockup";
import { LayoutProvider, useLayout } from "./layout";
import { C, FONT, FPS, MONO } from "./theme";

export type V3Format = "landscape" | "portrait";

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
  glitchRewind: "sfx-v2/glitch-rewind.wav",
  termGlitch: "sfx-v2/terminal-glitch.wav",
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

type BgKey = "iman" | "fire" | "matrix" | "paper" | "stripe" | "particles" | "lines" | "topo";

const BG_MAP: Record<BgKey, { src: string; loopFrames: number; opacity: number; blend?: React.CSSProperties["mixBlendMode"] }> = {
  iman: { src: "fx-v3/iman-bg.mp4", loopFrames: 1600, opacity: 0.72 },
  fire: { src: "fx-v3/fire-particles.mp4", loopFrames: 1800, opacity: 0.75, blend: "screen" },
  matrix: { src: "fx-v3/matrix-rain.mp4", loopFrames: 820, opacity: 0.58, blend: "screen" },
  paper: { src: "fx-v3/paper-bg.mp4", loopFrames: 1800, opacity: 0.65 },
  stripe: { src: "fx-v3/grid-stripe.mp4", loopFrames: 860, opacity: 0.45, blend: "screen" },
  particles: { src: "fx-v3/white-particles.mp4", loopFrames: 720, opacity: 0.65, blend: "screen" },
  lines: { src: "bg-v2/lines-abstract.mp4", loopFrames: 640, opacity: 0.6, blend: "screen" },
  topo: { src: "bg-v2/topographic.mp4", loopFrames: 580, opacity: 0.55, blend: "screen" },
};

type CutSpec = {
  sec: [number, number]; // [16:9, 9:16]
  bg: BgKey;
  bg2?: BgKey;
  accent: string;
  watermark: string;
  kicker: string;
  headline: string;
  sub?: string;
  sfx?: keyof typeof SFX;
  sfxVol?: number;
  shake?: number;
  flash?: boolean;
  kind:
    | { type: "hook" }
    | { type: "hero_shot"; media: Media; zoom?: number; focusY?: number; tilt?: number; callout?: string }
    | { type: "dual_shot"; left: Media; right: Media; leftLabel: string; rightLabel: string }
    | { type: "strobe_icons"; items: { src: string; label: string; color: string }[] }
    | { type: "strobe_themes" }
    | { type: "rapid_montage"; shots: { media: Media; badge: string; color: string }[] }
    | { type: "cta" };
};

const REAL_ICON_SHOTS: { src: string; label: string; color: string }[] = [
  { src: "clips/phone/icons-packs-real/0000.png", label: "5 FOLDER PACKS", color: C.orange },
  { src: "clips/phone/icons-packs-real/0001.png", label: "DESKTOP WIN11", color: "#fbbf24" },
  { src: "clips/phone/icons-packs-real/0002.png", label: "3D GLOSSY", color: "#38bdf8" },
  { src: "clips/phone/icons-packs-real/0003.png", label: "PAPER TAGS", color: "#60a5fa" },
  { src: "clips/phone/icons-packs-real/0004.png", label: "MATERIAL AMBER", color: "#f59e0b" },
  { src: "clips/phone/icons-packs-real/0006.png", label: "5 APP ICON PACKS", color: C.green },
  { src: "clips/phone/icons-packs-real/0007.png", label: "2 LAUNCHER ICONS", color: C.purple },
];

const REAL_THEME_SLOTS = [
  { id: "theme_light" as const, label: "LIGHT", color: "#60a5fa" },
  { id: "theme_amoled" as const, label: "AMOLED CYAN", color: C.cyan },
  { id: "theme_amber" as const, label: "AMBER", color: C.orange },
  { id: "theme_purple" as const, label: "MD3 PURPLE", color: C.purple },
  { id: "theme_emerald" as const, label: "EMERALD", color: "#10b981" },
];

/** Fast, aggressive, zero-mockup cut list synced to the 138 BPM Cyber-Rush soundtrack (drop @ 3.48s!). */
const CUTS: CutSpec[] = [
  // 0. HOOK (0.0 -> 3.48s): Tense build + snare roll -> MASSIVE DROP right into REAL MCP!
  {
    sec: [3.48, 3.48],
    bg: "stripe",
    bg2: "fire",
    accent: C.green,
    watermark: "OPENMANAGER",
    kicker: "OPEN SOURCE · v3.8.27",
    headline: "REAL POWER.",
    sfx: "riser",
    sfxVol: 0.45,
    kind: { type: "hook" },
  },
  // 1. DROP! REAL MCP SERVER RUNNING LIVE ON PHONE (3.48s)
  {
    sec: [4.2, 2.8],
    bg: "matrix",
    accent: C.green,
    watermark: "MCP SERVER",
    kicker: "LIVE ON ANDROID",
    headline: "REAL MCP SERVER",
    sub: "USB · Wi-Fi · Claude Code · OpenCode",
    sfx: "darkDrop",
    sfxVol: 0.55,
    shake: 18,
    flash: true,
    kind: {
      type: "hero_shot",
      media: { kind: "phone", clip: "mcp-real", from: 0, to: 2, maxHold: 1.2 },
      zoom: 1.06,
      tilt: -11,
      callout: "LIVE · :38765/mcp",
    },
  },
  // 2. MACRO ZOOM ON REAL CLAUDE CODE AUDIT LOG (/dev/om_mem + memory_modules!)
  {
    sec: [4.4, 2.8],
    bg: "iman",
    bg2: "matrix",
    accent: C.cyan,
    watermark: "CLAUDE CODE",
    kicker: "LIVE AGENT CALLS",
    headline: "PER-AGENT PERMISSIONS",
    sub: "memory_modules · process_list · /dev/om_mem",
    sfx: "accessGranted",
    sfxVol: 0.45,
    shake: 10,
    kind: {
      type: "dual_shot",
      left: { kind: "phone", clip: "mcp-real", from: 2, to: 3, maxHold: 2.5 },
      right: { kind: "phone", clip: "mcp-real", from: 3, to: 5, maxHold: 1.2 },
      leftLabel: "REAL AUDIT LOG",
      rightLabel: "GRANULAR ACCESS",
    },
  },
  // 3. REAL APP MEMORY + .KO GKI KERNEL READER (FIRE PARTICLES DROP!)
  {
    sec: [4.6, 3.0],
    bg: "fire",
    bg2: "iman",
    accent: C.orange,
    watermark: "GKI .KO",
    kicker: "KERNEL MODULE · READ-ONLY",
    headline: "om_mem_kmod.ko",
    sub: "4523 regions · 43 GB · AOB scan · 0 writes",
    sfx: "metalSlam",
    sfxVol: 0.52,
    shake: 16,
    flash: true,
    kind: {
      type: "hero_shot",
      media: { kind: "phone", clip: "app-memory-real", from: 1, to: 4, maxHold: 1.1 },
      zoom: 1.1,
      tilt: 12,
      callout: "GKI 5.15 → 6.18 · /dev/om_mem",
    },
  },
  // 4. REAL ELF DUMP + LIVE MEMORY READ + ROOT KERNEL MODULES (lsmod + KernelSU Next!)
  {
    sec: [4.8, 2.8],
    bg: "iman",
    bg2: "fire",
    accent: C.red,
    watermark: "KERNELSU",
    kicker: "ELF DUMP & ROOT KERNEL",
    headline: "LIVE ELF & LSMOD",
    sub: "Dump repaired .so · KernelSU Next + DFRoot",
    sfx: "dataTransfer",
    sfxVol: 0.45,
    shake: 10,
    kind: {
      type: "dual_shot",
      left: { kind: "phone", clip: "app-memory-real", from: 4, to: 6, maxHold: 1.4 },
      right: { kind: "phone", clip: "root-real", from: 0, to: 2, maxHold: 1.5 },
      leftLabel: "REAL ELF DUMP",
      rightLabel: "KERNELSU + LSMOD",
    },
  },
  // 5. FAST STROBE: ALL REAL ICON PACKS + FOLDER PACKS + APP ICONS (EDITORIAL PAPER BG!)
  {
    sec: [7.2, 4.4],
    bg: "paper",
    accent: C.orange,
    watermark: "ICON PACKS",
    kicker: "5 FOLDER · 5 APP · 2 LAUNCHER",
    headline: "ENDLESS ICON PACKS",
    sub: "Classic · 3D · Paper · Win11 · Material · Modern · Lineal",
    sfx: "flash",
    sfxVol: 0.42,
    flash: true,
    kind: { type: "strobe_icons", items: REAL_ICON_SHOTS },
  },
  // 6. FAST STROBE: REAL THEMES VARIETY (LIGHT · AMOLED · AMBER · MD3 PURPLE · EMERALD)
  {
    sec: [6.4, 3.8],
    bg: "topo",
    bg2: "particles",
    accent: C.purple,
    watermark: "THEMES",
    kicker: "REAL UI THEMES",
    headline: "LIGHT. AMOLED. MD3.",
    sub: "Switch full themes & accents in one tap",
    sfx: "hyperZoom",
    sfxVol: 0.42,
    shake: 10,
    kind: { type: "strobe_themes" },
  },
  // 7. REAL PLUGINS STORE + AI CLIs IN TERMINAL (OPENCODE · ANTIGRAVITY · PYTHON UV)
  {
    sec: [5.0, 2.8],
    bg: "lines",
    bg2: "matrix",
    accent: C.cyan,
    watermark: "PLUGINS",
    kicker: "SIGNED PLUGIN STORE",
    headline: "AI & PYTHON INSIDE",
    sub: "OpenCode · Antigravity · Pip (uv) · Translator · NetVex",
    sfx: "glitchPower",
    sfxVol: 0.44,
    shake: 12,
    kind: {
      type: "dual_shot",
      left: { kind: "phone", clip: "plugins-real", from: 1, to: 3, maxHold: 1.4 },
      right: { kind: "phone", clip: "plugins-real", from: 3, to: 4, maxHold: 2.5 },
      leftLabel: "REAL PLUGINS",
      rightLabel: "AI IN TERMINAL",
    },
  },
  // 8. RAPID PUNCH-CUT MONTAGE: APKTOOL · SMALI · HEX · DEAD MAN · VAULT (100% REAL!)
  {
    sec: [8.4, 4.4],
    bg: "particles",
    bg2: "stripe",
    accent: C.red,
    watermark: "ALL-IN-ONE",
    kicker: "REVERSE · SECURITY · VAULT",
    headline: "ZERO COMPROMISE.",
    sub: "Apktool · DEX→Smali · HEX · Dead Man · .om4 Vault",
    sfx: "glitchSlide",
    sfxVol: 0.44,
    shake: 14,
    flash: true,
    kind: {
      type: "rapid_montage",
      shots: [
        { media: { kind: "phone", clip: "apktool-menu", maxHold: 1.0 }, badge: "APKTOOL", color: C.orange },
        { media: { kind: "phone", clip: "dex-smali" }, badge: "DEX → SMALI", color: C.purple },
        { media: { kind: "phone", clip: "hex" }, badge: "HEX EDITOR", color: C.cyan },
        { media: { kind: "emu", id: "deadman", fallback: "deadman" }, badge: "DEAD MAN GUARD", color: C.red },
        { media: { kind: "emu", id: "vault", fallback: "vault" }, badge: ".OM4 VAULT", color: C.green },
      ],
    },
  },
  // 9. PUNCHY CTA WITH TYPING + METAL SLAM
  {
    sec: [5.4, 3.8],
    bg: "fire",
    bg2: "topo",
    accent: C.green,
    watermark: "GPL-3.0",
    kicker: "100% FREE & OPEN SOURCE",
    headline: "OpenManager",
    sfx: "hitBoom",
    sfxVol: 0.48,
    shake: 12,
    flash: true,
    kind: { type: "cta" },
  },
];

const cutFrames = (c: CutSpec, fmt: V3Format) => Math.round(c.sec[fmt === "landscape" ? 0 : 1] * FPS);

export const totalV3Frames = (fmt: V3Format): number => CUTS.reduce((a, c) => a + cutFrames(c, fmt), 0);

/** Impact camera shake decaying exponentially over the first 10 frames. */
const useShake = (strength: number) => {
  const f = useCurrentFrame();
  if (!strength || f > 12) return { x: 0, y: 0, r: 0 };
  const d = Math.exp(-f * 0.36);
  return {
    x: Math.sin(f * 2.7) * strength * d,
    y: Math.cos(f * 3.4) * strength * 0.7 * d,
    r: Math.sin(f * 2.1) * (strength * 0.08) * d,
  };
};

/** Full-bleed downloaded video background layer (high visibility, tinted cleanly to match the cut). */
const MotionBg: React.FC<{ bg: BgKey; bg2?: BgKey; accent: string }> = ({ bg, bg2, accent }) => {
  const b1 = BG_MAP[bg];
  const b2 = bg2 ? BG_MAP[bg2] : null;
  const isPaper = bg === "paper";
  return (
    <AbsoluteFill style={{ backgroundColor: isPaper ? "#15120e" : "#04060a", overflow: "hidden" }}>
      <AbsoluteFill style={{ opacity: b1.opacity, mixBlendMode: b1.blend }}>
        <Loop durationInFrames={b1.loopFrames}>
          <OffthreadVideo src={staticFile(b1.src)} muted style={{ width: "100%", height: "100%", objectFit: "cover" }} />
        </Loop>
      </AbsoluteFill>
      {b2 ? (
        <AbsoluteFill style={{ opacity: b2.opacity * 0.7, mixBlendMode: b2.blend ?? "screen" }}>
          <Loop durationInFrames={b2.loopFrames}>
            <OffthreadVideo src={staticFile(b2.src)} muted style={{ width: "100%", height: "100%", objectFit: "cover" }} />
          </Loop>
        </AbsoluteFill>
      ) : null}
      {/* Color grade wash + dark contrast vignette so foreground pops hard */}
      <AbsoluteFill style={{ background: `radial-gradient(ellipse 70% 60% at 50% 45%, ${accent}38 0%, rgba(4,6,10,0.72) 78%, rgba(2,3,6,0.92) 100%)` }} />
    </AbsoluteFill>
  );
};

/** Giant kinetic background typography sliding behind the floating phone (editorial depth!). */
const Watermark: React.FC<{ text: string; accent: string }> = ({ text, accent }) => {
  const f = useCurrentFrame();
  const { isPortrait } = useLayout();
  const dx = -f * 2.4;
  const sz = isPortrait ? 210 : 270;
  return (
    <AbsoluteFill style={{ justifyContent: "center", overflow: "hidden", pointerEvents: "none" }}>
      <div
        style={{
          fontFamily: FONT,
          fontWeight: 900,
          fontSize: sz,
          letterSpacing: -sz * 0.04,
          color: "transparent",
          WebkitTextStroke: `2px ${accent}33`,
          whiteSpace: "nowrap",
          transform: `translateX(${dx}px) rotate(-4deg)`,
          lineHeight: 0.9,
          userSelect: "none",
        }}
      >
        {`${text} · ${text} · ${text}`}
      </div>
    </AbsoluteFill>
  );
};

const ImpactFlash: React.FC<{ color?: string }> = ({ color = "#ffffff" }) => {
  const f = useCurrentFrame();
  const o = interpolate(f, [0, 2, 9], [0.55, 0.25, 0], { extrapolateRight: "clamp" });
  return o > 0.005 ? <AbsoluteFill style={{ background: color, opacity: o, pointerEvents: "none" }} /> : null;
};

/** Cut 0: Aggressive 3.48s Hook synced right into the 138 BPM Bass Drop! */
const HookCut: React.FC<{ dur: number }> = ({ dur }) => {
  const { isPortrait } = useLayout();
  const f = useCurrentFrame();
  const beats: { text: string; col: string; from: number; len: number; sfx?: keyof typeof SFX }[] = [
    { text: "FORGET", col: "#ffffff", from: 0, len: 28, sfx: "hitImpact" },
    { text: "CLOSED", col: C.red, from: 28, len: 28, sfx: "glitchRewind" },
    { text: "MANAGERS.", col: C.orange, from: 56, len: 32, sfx: "flash" },
    { text: "OPENMANAGER", col: C.green, from: 88, len: Math.max(40, dur - 88), sfx: "hitBoom" },
  ];
  const sz = isPortrait ? 132 : 196;
  return (
    <AbsoluteFill>
      {beats.map((b, i) => (
        <Sequence key={b.text} from={b.from} durationInFrames={b.len}>
          {b.sfx ? <Audio src={staticFile(SFX[b.sfx])} volume={0.42} /> : null}
          <HookWord text={b.text} color={b.col} size={i === 3 ? sz * 0.85 : sz} final={i === 3} len={b.len} />
        </Sequence>
      ))}
      {/* Pre-drop flash flicker on final 14 frames */}
      {f > dur - 14 && f % 4 < 2 ? <AbsoluteFill style={{ background: C.green, opacity: 0.14 }} /> : null}
    </AbsoluteFill>
  );
};

const HookWord: React.FC<{ text: string; color: string; size: number; final: boolean; len: number }> = ({ text, color, size, final, len }) => {
  const f = useCurrentFrame();
  const { fps } = useVideoConfig();
  const p = spring({ frame: f, fps, config: { damping: 12, stiffness: 260 } });
  const punch = interpolate(f, [0, 6], [1.28, 1], { extrapolateRight: "clamp" });
  const out = final ? 1 : interpolate(f, [len - 3, len], [1, 0], { extrapolateLeft: "clamp" });
  return (
    <AbsoluteFill style={{ alignItems: "center", justifyContent: "center", opacity: out }}>
      <ImpactFlash color={color} />
      <div style={{ display: "flex", flexDirection: "column", alignItems: "center", gap: 26, transform: `scale(${punch * (0.85 + 0.15 * p)})` }}>
        {final ? (
          <Img src={staticFile("brand/om-logo.png")} style={{ width: size * 1.05, height: size * 1.05, borderRadius: size * 0.24, boxShadow: `0 0 80px ${C.green}88` }} />
        ) : null}
        <div style={{ fontFamily: FONT, fontWeight: 900, fontSize: size, color, letterSpacing: -size * 0.04, textAlign: "center", textShadow: `0 10px 60px ${color}88`, lineHeight: 0.96 }}>
          {text}
        </div>
        {final ? (
          <div style={{ fontFamily: MONO, fontWeight: 700, fontSize: size * 0.26, color: C.cyan, letterSpacing: 5, background: "rgba(0,0,0,0.65)", padding: "12px 28px", borderRadius: 999, border: `2px solid ${C.cyan}` }}>
            MCP · GKI .KO · THEMES · GPL-3.0
          </div>
        ) : null}
      </div>
    </AbsoluteFill>
  );
};

/** Cut header banner (editorial, crisp, zero overlap). */
const CutHeader: React.FC<{ kicker: string; headline: string; sub?: string; accent: string; align?: "left" | "center"; compact?: boolean }> = ({
  kicker,
  headline,
  sub,
  accent,
  align = "left",
  compact,
}) => {
  const f = useCurrentFrame();
  const { fps } = useVideoConfig();
  const { isPortrait } = useLayout();
  const p = spring({ frame: f, fps, config: { damping: 14, stiffness: 220 } });
  const hSize = isPortrait ? (compact ? 66 : 78) : compact ? 64 : 84;
  return (
    <div style={{ display: "flex", flexDirection: "column", alignItems: align === "center" ? "center" : "flex-start", gap: 10, transform: `translateY(${(1 - p) * 40}px)`, opacity: Math.min(1, p * 1.6) }}>
      <div style={{ fontFamily: MONO, fontSize: isPortrait ? 24 : 22, fontWeight: 700, letterSpacing: 4, color: "#050a0f", background: accent, padding: "7px 18px", borderRadius: 10, textTransform: "uppercase" }}>
        {kicker}
      </div>
      <div style={{ fontFamily: FONT, fontWeight: 900, fontSize: hSize, color: "#ffffff", letterSpacing: -hSize * 0.035, lineHeight: 0.98, textAlign: align, textShadow: "0 8px 36px rgba(0,0,0,0.8)" }}>
        {headline}
      </div>
      {sub ? (
        <div style={{ fontFamily: MONO, fontSize: isPortrait ? 24 : 25, fontWeight: 600, color: "#d7e2ee", background: "rgba(6,10,16,0.72)", padding: "8px 18px", borderRadius: 12, border: `1px solid ${accent}55`, textAlign: align }}>
          {sub}
        </div>
      ) : null}
    </div>
  );
};

/** Single hero phone with aggressive zoom-punch entry & callout pill. */
const HeroShot: React.FC<{ cut: CutSpec; dur: number; media: Media; zoom?: number; tilt?: number; callout?: string }> = ({
  cut,
  dur,
  media,
  zoom = 1.05,
  tilt = -10,
  callout,
}) => {
  const f = useCurrentFrame();
  const { fps } = useVideoConfig();
  const { isPortrait } = useLayout();
  const e = spring({ frame: f, fps, config: { damping: 13, stiffness: 190 } });
  const push = interpolate(f, [0, dur], [zoom, zoom + 0.07]);
  const phoneH = isPortrait ? 1240 : 920;
  const phone = (
    <div style={{ position: "relative", transform: `perspective(1800px) translateY(${(1 - e) * 200}px) rotateY(${tilt * e}deg) rotateX(3deg) scale(${push * (0.9 + 0.1 * e)})` }}>
      <PhoneMockup height={phoneH} glow={cut.accent}>
        <MediaView media={media} seconds={dur / fps} />
      </PhoneMockup>
      {callout ? (
        <div style={{ position: "absolute", right: isPortrait ? 10 : -45, bottom: isPortrait ? 80 : 95, background: "#070c12", border: `3px solid ${cut.accent}`, boxShadow: `0 0 40px ${cut.accent}88`, borderRadius: 18, padding: "14px 26px", fontFamily: MONO, fontWeight: 800, fontSize: isPortrait ? 26 : 28, color: "#fff", transform: `scale(${e}) rotate(-2deg)` }}>
          <span style={{ color: cut.accent }}>● </span>
          {callout}
        </div>
      ) : null}
    </div>
  );
  if (isPortrait) {
    return (
      <AbsoluteFill>
        <div style={{ position: "absolute", top: 76, left: 48, right: 48 }}>
          <CutHeader kicker={cut.kicker} headline={cut.headline} sub={cut.sub} accent={cut.accent} align="center" />
        </div>
        <AbsoluteFill style={{ alignItems: "center", justifyContent: "flex-end", paddingBottom: 34 }}>{phone}</AbsoluteFill>
      </AbsoluteFill>
    );
  }
  const leftPhone = tilt > 0;
  return (
    <AbsoluteFill>
      <div style={{ position: "absolute", top: 0, bottom: 0, left: leftPhone ? 880 : 96, width: 920, display: "flex", alignItems: "center" }}>
        <CutHeader kicker={cut.kicker} headline={cut.headline} sub={cut.sub} accent={cut.accent} />
      </div>
      <div style={{ position: "absolute", top: 0, bottom: 0, left: leftPhone ? 120 : 1080, width: 720, display: "flex", alignItems: "center", justifyContent: "center" }}>{phone}</div>
    </AbsoluteFill>
  );
};

/** Dual real-screen showcase: 2 real captures side by side (16:9) or rapid snap swap (9:16). */
const DualShot: React.FC<{ cut: CutSpec; dur: number; left: Media; right: Media; leftLabel: string; rightLabel: string }> = ({
  cut,
  dur,
  left,
  right,
  leftLabel,
  rightLabel,
}) => {
  const f = useCurrentFrame();
  const { fps } = useVideoConfig();
  const { isPortrait } = useLayout();
  const half = Math.floor(dur / 2);

  if (isPortrait) {
    const second = f >= half;
    const local = second ? f - half : f;
    const pop = spring({ frame: local, fps, config: { damping: 14, stiffness: 220 } });
    return (
      <AbsoluteFill>
        <Sequence from={half} durationInFrames={24}>
          <Audio src={staticFile(SFX.click)} volume={0.45} />
        </Sequence>
        <div style={{ position: "absolute", top: 76, left: 48, right: 48 }}>
          <CutHeader kicker={second ? rightLabel : leftLabel} headline={cut.headline} sub={cut.sub} accent={cut.accent} align="center" compact />
        </div>
        <AbsoluteFill style={{ alignItems: "center", justifyContent: "flex-end", paddingBottom: 34 }}>
          <div style={{ transform: `perspective(1800px) rotateY(${second ? 10 : -10}deg) scale(${0.93 + 0.08 * pop})` }}>
            <PhoneMockup height={1240} glow={cut.accent}>
              {second ? <MediaView media={right} seconds={(dur - half) / fps} /> : <MediaView media={left} seconds={half / fps} />}
            </PhoneMockup>
          </div>
        </AbsoluteFill>
      </AbsoluteFill>
    );
  }

  return (
    <AbsoluteFill>
      <div style={{ position: "absolute", top: 0, bottom: 0, left: 84, width: 690, display: "flex", alignItems: "center" }}>
        <CutHeader kicker={cut.kicker} headline={cut.headline} sub={cut.sub} accent={cut.accent} compact />
      </div>
      {[
        { m: left, lbl: leftLabel, x: 830, rot: 9, d: 0 },
        { m: right, lbl: rightLabel, x: 1350, rot: -9, d: 6 },
      ].map((p) => {
        const e = spring({ frame: f - p.d, fps, config: { damping: 14, stiffness: 180 } });
        return (
          <div key={p.lbl} style={{ position: "absolute", top: 60, left: p.x, width: 490, display: "flex", flexDirection: "column", alignItems: "center", gap: 16 }}>
            <div style={{ fontFamily: MONO, fontSize: 22, fontWeight: 800, color: "#05090e", background: cut.accent, padding: "6px 18px", borderRadius: 999 }}>{p.lbl}</div>
            <div style={{ transform: `perspective(1800px) translateY(${(1 - e) * 200}px) rotateY(${p.rot * e}deg)` }}>
              <PhoneMockup height={860} glow={cut.accent}>
                <MediaView media={p.m} seconds={dur / fps} />
              </PhoneMockup>
            </div>
          </div>
        );
      })}
    </AbsoluteFill>
  );
};

/** Fast strobe showcase of ALL 5 Folder Packs + 5 App Icon Packs + 2 Launcher Icons (100% real phone PNGs!). */
const StrobeIconsCut: React.FC<{ cut: CutSpec; dur: number; items: { src: string; label: string; color: string }[] }> = ({ cut, dur, items }) => {
  const f = useCurrentFrame();
  const { fps } = useVideoConfig();
  const { isPortrait } = useLayout();
  const per = Math.floor(dur / items.length);
  const idx = Math.min(items.length - 1, Math.floor(f / per));
  const local = f - idx * per;
  const cur = items[idx];
  const pop = spring({ frame: local, fps, config: { damping: 13, stiffness: 250 } });

  const sfx = items.map((_, i) => (
    <Sequence key={i} from={i * per} durationInFrames={30}>
      <Audio src={staticFile(i % 2 === 0 ? SFX.pixelPerc : SFX.click)} volume={0.34} />
    </Sequence>
  ));

  if (isPortrait) {
    return (
      <AbsoluteFill>
        {sfx}
        <div style={{ position: "absolute", top: 70, left: 48, right: 48 }}>
          <CutHeader kicker={cur.label} headline={cut.headline} sub={cut.sub} accent={cur.color} align="center" compact />
        </div>
        <AbsoluteFill style={{ alignItems: "center", justifyContent: "flex-end", paddingBottom: 34 }}>
          <div style={{ transform: `perspective(1600px) rotateY(${(idx % 2 === 0 ? -1 : 1) * 9}deg) scale(${0.94 + 0.08 * pop})` }}>
            <PhoneMockup height={1240} glow={cur.color}>
              <Img src={staticFile(cur.src)} style={{ width: "100%", height: "100%", objectFit: "cover" }} />
            </PhoneMockup>
          </div>
        </AbsoluteFill>
      </AbsoluteFill>
    );
  }

  // Landscape: Clean top header + 3-phone window (prev / ACTIVE / next) well below header (ZERO overlap!).
  const prev = items[(idx - 1 + items.length) % items.length];
  const next = items[(idx + 1) % items.length];
  return (
    <AbsoluteFill>
      {sfx}
      <div style={{ position: "absolute", top: 44, left: 80, right: 80, display: "flex", justifyContent: "space-between", alignItems: "center" }}>
        <CutHeader kicker={cut.kicker} headline={cut.headline} accent={cur.color} compact />
        <div style={{ fontFamily: MONO, fontSize: 32, fontWeight: 900, color: "#05090e", background: cur.color, padding: "14px 30px", borderRadius: 16, boxShadow: `0 0 40px ${cur.color}88`, transform: `scale(${0.92 + 0.08 * pop})` }}>
          {cur.label} ({idx + 1}/{items.length})
        </div>
      </div>
      <div style={{ position: "absolute", left: 0, right: 0, bottom: 32, display: "flex", justifyContent: "center", alignItems: "flex-end", gap: 46 }}>
        {[
          { it: prev, h: 610, rot: 14, op: 0.55, sc: 0.94 },
          { it: cur, h: 730, rot: 0, op: 1, sc: 0.96 + 0.05 * pop },
          { it: next, h: 610, rot: -14, op: 0.55, sc: 0.94 },
        ].map((slot, k) => (
          <div key={k} style={{ opacity: slot.op, transform: `perspective(1800px) rotateY(${slot.rot}deg) scale(${slot.sc})`, zIndex: k === 1 ? 5 : 1 }}>
            <PhoneMockup height={slot.h} glow={k === 1 ? cur.color : undefined}>
              <Img src={staticFile(slot.it.src)} style={{ width: "100%", height: "100%", objectFit: "cover" }} />
            </PhoneMockup>
          </div>
        ))}
      </div>
    </AbsoluteFill>
  );
};

/** Fast strobe showcase of ALL 5 REAL emulator-recorded themes (Light, AMOLED Cyan, Amber, MD3 Purple, Emerald) — ZERO header overlap! */
const StrobeThemesCut: React.FC<{ cut: CutSpec; dur: number }> = ({ cut, dur }) => {
  const f = useCurrentFrame();
  const { fps } = useVideoConfig();
  const { isPortrait } = useLayout();
  const per = Math.floor(dur / REAL_THEME_SLOTS.length);
  const idx = Math.min(REAL_THEME_SLOTS.length - 1, Math.floor(f / per));
  const local = f - idx * per;
  const cur = REAL_THEME_SLOTS[idx];
  const pop = spring({ frame: local, fps, config: { damping: 14, stiffness: 230 } });

  const sfx = REAL_THEME_SLOTS.map((_, i) => (
    <Sequence key={i} from={i * per} durationInFrames={36}>
      <Audio src={staticFile(i === 0 ? SFX.flash : SFX.pixelPerc)} volume={0.34} />
    </Sequence>
  ));

  if (isPortrait) {
    return (
      <AbsoluteFill>
        {sfx}
        <div style={{ position: "absolute", top: 70, left: 48, right: 48 }}>
          <CutHeader kicker={cur.label} headline={cut.headline} sub={cut.sub} accent={cur.color} align="center" compact />
        </div>
        <AbsoluteFill style={{ alignItems: "center", justifyContent: "flex-end", paddingBottom: 34 }}>
          <div style={{ transform: `perspective(1600px) rotateY(${(idx % 2 === 0 ? -1 : 1) * 8}deg) scale(${0.94 + 0.08 * pop})` }}>
            <PhoneMockup height={1240} glow={cur.color}>
              <MediaView key={cur.id} media={{ kind: "emu", id: cur.id, fallback: cur.id }} seconds={per / fps} />
            </PhoneMockup>
          </div>
        </AbsoluteFill>
      </AbsoluteFill>
    );
  }

  return (
    <AbsoluteFill>
      {sfx}
      <div style={{ position: "absolute", top: 38, left: 76, right: 76, display: "flex", justifyContent: "space-between", alignItems: "center" }}>
        <CutHeader kicker={cut.kicker} headline={cut.headline} accent={cur.color} compact />
        <div style={{ display: "flex", gap: 10 }}>
          {REAL_THEME_SLOTS.map((t, i) => (
            <div key={t.id} style={{ padding: "8px 18px", borderRadius: 999, fontFamily: MONO, fontSize: 20, fontWeight: 800, background: i === idx ? t.color : "rgba(255,255,255,0.1)", color: i === idx ? "#05090e" : "#cfd9e4" }}>
              {t.label}
            </div>
          ))}
        </div>
      </div>
      {/* 5 compact phones strictly below y=260 so they NEVER touch the header! */}
      <div style={{ position: "absolute", left: 40, right: 40, bottom: 28, display: "flex", justifyContent: "center", alignItems: "flex-end", gap: 26 }}>
        {REAL_THEME_SLOTS.map((t, i) => {
          const on = i === idx;
          const lift = on ? pop * 22 : 0;
          return (
            <div key={t.id} style={{ display: "flex", flexDirection: "column", alignItems: "center", gap: 10, transform: `translateY(${-lift}px) scale(${on ? 1.05 : 0.94})`, opacity: on ? 1 : 0.6, zIndex: on ? 5 : 1 }}>
              <PhoneMockup height={620} glow={on ? t.color : undefined}>
                <MediaView media={{ kind: "emu", id: t.id, fallback: t.id }} seconds={dur / fps} />
              </PhoneMockup>
              <div style={{ fontFamily: MONO, fontSize: 19, fontWeight: 800, color: on ? t.color : C.dim }}>{t.label}</div>
            </div>
          );
        })}
      </div>
    </AbsoluteFill>
  );
};

/** Rapid-fire punch montage: Apktool -> DEX/Smali -> HEX -> Dead Man -> .om4 Vault! */
const RapidMontageCut: React.FC<{ cut: CutSpec; dur: number; shots: { media: Media; badge: string; color: string }[] }> = ({ cut, dur, shots }) => {
  const f = useCurrentFrame();
  const { fps } = useVideoConfig();
  const { isPortrait } = useLayout();
  const per = Math.floor(dur / shots.length);
  const idx = Math.min(shots.length - 1, Math.floor(f / per));
  const local = f - idx * per;
  const cur = shots[idx];
  const punch = interpolate(local, [0, 7], [1.14, 1], { extrapolateRight: "clamp" });

  const sfx = shots.map((_, i) => (
    <Sequence key={i} from={i * per} durationInFrames={30}>
      <Audio src={staticFile(i % 2 === 0 ? SFX.swipeCam : SFX.click)} volume={0.38} />
    </Sequence>
  ));

  return (
    <AbsoluteFill>
      {sfx}
      <ImpactFlash color={cur.color} />
      {isPortrait ? (
        <>
          <div style={{ position: "absolute", top: 72, left: 48, right: 48 }}>
            <CutHeader kicker={cur.badge} headline={cut.headline} accent={cur.color} align="center" compact />
          </div>
          <AbsoluteFill style={{ alignItems: "center", justifyContent: "flex-end", paddingBottom: 34 }}>
            <div style={{ transform: `perspective(1600px) rotateY(${(idx % 2 === 0 ? -1 : 1) * 11}deg) scale(${punch})` }}>
              <PhoneMockup height={1260} glow={cur.color}>
                <MediaView key={idx} media={cur.media} seconds={per / fps} />
              </PhoneMockup>
            </div>
          </AbsoluteFill>
        </>
      ) : (
        <>
          <div style={{ position: "absolute", top: 0, bottom: 0, left: 96, width: 840, display: "flex", flexDirection: "column", justifyContent: "center", gap: 28 }}>
            <CutHeader kicker={cut.kicker} headline={cut.headline} sub={cut.sub} accent={cur.color} />
            <div style={{ display: "flex", flexWrap: "wrap", gap: 14 }}>
              {shots.map((s, i) => (
                <div key={s.badge} style={{ padding: "12px 24px", borderRadius: 14, fontFamily: MONO, fontWeight: 800, fontSize: 24, background: i === idx ? s.color : "rgba(255,255,255,0.08)", color: i === idx ? "#05090e" : "#b8c4d4", border: `2px solid ${i === idx ? s.color : "transparent"}`, transform: `scale(${i === idx ? 1.06 : 1})` }}>
                  {s.badge}
                </div>
              ))}
            </div>
          </div>
          <div style={{ position: "absolute", top: 0, bottom: 0, right: 140, width: 720, display: "flex", alignItems: "center", justifyContent: "center" }}>
            <div style={{ transform: `perspective(1800px) rotateY(${(idx % 2 === 0 ? -1 : 1) * 12}deg) scale(${punch})` }}>
              <PhoneMockup height={920} glow={cur.color}>
                <MediaView key={idx} media={cur.media} seconds={per / fps} />
              </PhoneMockup>
            </div>
          </div>
        </>
      )}
    </AbsoluteFill>
  );
};

/** Punchy Final CTA with real mechanical typing SFX + GitHub URL. */
const CtaCut: React.FC = () => {
  const f = useCurrentFrame();
  const { fps } = useVideoConfig();
  const { isPortrait } = useLayout();
  const url = "github.com/uamo11/OpenManager";
  const typed = Math.round(interpolate(f, [14, 14 + url.length * 1.2], [0, url.length], { extrapolateLeft: "clamp", extrapolateRight: "clamp" }));
  const logo = spring({ frame: f, fps, config: { damping: 10, stiffness: 180 } });
  const blink = Math.floor(f / 14) % 2 === 0;
  return (
    <AbsoluteFill style={{ alignItems: "center", justifyContent: "center" }}>
      <Sequence from={12} durationInFrames={Math.round(url.length * 1.2) + 8}>
        <Audio src={staticFile(SFX.typing)} volume={0.38} />
      </Sequence>
      <Sequence from={Math.round(14 + url.length * 1.2) + 6} durationInFrames={65}>
        <Audio src={staticFile(SFX.notify)} volume={0.42} />
      </Sequence>
      <div style={{ display: "flex", flexDirection: "column", alignItems: "center", gap: isPortrait ? 28 : 24 }}>
        <Img src={staticFile("brand/om-logo.png")} style={{ width: isPortrait ? 200 : 170, height: isPortrait ? 200 : 170, borderRadius: 42, transform: `scale(${logo})`, boxShadow: `0 0 80px ${C.green}77` }} />
        <div style={{ fontFamily: FONT, fontWeight: 900, fontSize: isPortrait ? 106 : 132, color: "#fff", letterSpacing: -4, lineHeight: 1 }}>OpenManager</div>
        <div style={{ fontFamily: MONO, fontWeight: 800, fontSize: isPortrait ? 30 : 34, color: C.cyan, letterSpacing: 4 }}>FREE · OPEN SOURCE · GPL-3.0</div>
        <div style={{ padding: isPortrait ? "24px 36px" : "24px 52px", borderRadius: 22, background: "rgba(5,9,14,0.92)", border: `3px solid ${C.green}`, boxShadow: `0 0 55px ${C.green}55`, fontFamily: MONO, fontWeight: 800, fontSize: isPortrait ? 40 : 58, color: "#fff", whiteSpace: "nowrap" }}>
          <span style={{ color: C.green }}>›</span> {url.slice(0, typed)}
          <span style={{ color: C.green, opacity: blink ? 1 : 0 }}>▍</span>
        </div>
        <div style={{ fontFamily: FONT, fontWeight: 700, fontSize: isPortrait ? 30 : 34, color: "#d5e0ec" }}>
          MCP · GKI .ko · 5+ Icon Packs · All Themes
        </div>
      </div>
    </AbsoluteFill>
  );
};

const CutRenderer: React.FC<{ cut: CutSpec; dur: number }> = ({ cut, dur }) => {
  const shake = useShake(cut.shake ?? 0);
  const k = cut.kind;
  return (
    <AbsoluteFill style={{ transform: `translate(${shake.x}px, ${shake.y}px) rotate(${shake.r}deg)` }}>
      <MotionBg bg={cut.bg} bg2={cut.bg2} accent={cut.accent} />
      <Watermark text={cut.watermark} accent={cut.accent} />
      {cut.sfx ? <Audio src={staticFile(SFX[cut.sfx])} volume={cut.sfxVol ?? 0.42} /> : null}
      {k.type === "hook" ? (
        <HookCut dur={dur} />
      ) : k.type === "hero_shot" ? (
        <HeroShot cut={cut} dur={dur} media={k.media} zoom={k.zoom} tilt={k.tilt} callout={k.callout} />
      ) : k.type === "dual_shot" ? (
        <DualShot cut={cut} dur={dur} left={k.left} right={k.right} leftLabel={k.leftLabel} rightLabel={k.rightLabel} />
      ) : k.type === "strobe_icons" ? (
        <StrobeIconsCut cut={cut} dur={dur} items={k.items} />
      ) : k.type === "strobe_themes" ? (
        <StrobeThemesCut cut={cut} dur={dur} />
      ) : k.type === "rapid_montage" ? (
        <RapidMontageCut cut={cut} dur={dur} shots={k.shots} />
      ) : (
        <CtaCut />
      )}
      {cut.flash ? <ImpactFlash color={cut.accent} /> : null}
    </AbsoluteFill>
  );
};

export const PromoV3: React.FC<{ fmt: V3Format }> = ({ fmt }) => {
  const { width, height, durationInFrames, fps } = useVideoConfig();
  let cursor = 0;
  return (
    <LayoutProvider width={width} height={height}>
      <AbsoluteFill style={{ backgroundColor: "#04060a" }}>
        {CUTS.map((cut, idx) => {
          const dur = cutFrames(cut, fmt);
          const from = cursor;
          cursor += dur;
          return (
            <Sequence key={idx} from={from} durationInFrames={dur}>
              <CutRenderer cut={cut} dur={dur} />
            </Sequence>
          );
        })}
        {/* Brand-new 138 BPM Cyber-Rush soundtrack */}
        <Audio
          src={staticFile(fmt === "portrait" ? "music/cyber-rush-short.wav" : "music/cyber-rush-long.wav")}
          volume={(f) =>
            interpolate(f, [0, 12, durationInFrames - fps * 1.6, durationInFrames - 2], [0, 0.42, 0.42, 0], {
              extrapolateLeft: "clamp",
              extrapolateRight: "clamp",
            })
          }
        />
      </AbsoluteFill>
    </LayoutProvider>
  );
};
