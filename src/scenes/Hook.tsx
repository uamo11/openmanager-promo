import React from "react";
import { AbsoluteFill, Audio, Img, interpolate, Sequence, spring, staticFile, useCurrentFrame, useVideoConfig } from "remotion";
import { firstFrame } from "../clips";
import { PhoneMockup } from "../components/PhoneMockup";
import { Chip, KineticText } from "../components/Text";
import { useLayout } from "../layout";
import { C, FONT } from "../theme";

/** Colores de las palabras de impacto (el texto mostrado está en SHORT_FLASH, en inglés). */
const FLASH: [string, string, string][] = [
  ["Rápido.", "Fast.", C.green],
  ["Libre.", "Free.", C.orange],
  ["Open Source.", "GPL-3.0", C.cyan],
];

const SHORT_FLASH = ["Fast.", "Free.", "Open Source."];

const HERO = [firstFrame("dex-smali", 99), firstFrame("dual-panel-2", 10), firstFrame("terminal", 99)];

/** Gancho: tres palabras de impacto y la presentación de OpenManager frente a MT Manager. */
export const Hook: React.FC = () => {
  const { isPortrait } = useLayout();
  const w = isPortrait ? 16 : 18;
  const flashEnd = FLASH.length * w;
  return (
    <AbsoluteFill>
      {/* Short: en inglés y con un solo micro-acento suave en lugar de tres golpes. */}
      {FLASH.map(([es, en, col], i) => (
        <Sequence key={es} from={i * w} durationInFrames={w}>
          {i === 0 ? <Audio src={staticFile("sfx/hit.wav")} volume={0.08} /> : null}
          <FlashWord es={SHORT_FLASH[i]} en="" color={col} len={w} size={isPortrait ? 150 : 210} />
        </Sequence>
      ))}
      <Sequence from={flashEnd}>
        <Audio src={staticFile("sfx/pop.wav")} volume={0.07} />
        {isPortrait ? <RevealPortrait /> : <RevealLandscape />}
      </Sequence>
    </AbsoluteFill>
  );
};

const FlashWord: React.FC<{ es: string; en: string; color: string; len: number; size: number }> = ({ es, en, color, len, size }) => {
  const f = useCurrentFrame();
  const s = interpolate(f, [0, len], [1.18, 1]);
  const o = interpolate(f, [0, 3, len - 3, len], [0, 1, 1, 0], { extrapolateRight: "clamp" });
  return (
    <AbsoluteFill style={{ alignItems: "center", justifyContent: "center", opacity: o, transform: `scale(${s})` }}>
      <div style={{ fontFamily: FONT, fontWeight: 900, fontSize: size, color, letterSpacing: -size * 0.03, textAlign: "center", lineHeight: 1 }}>{es}</div>
      <div style={{ fontFamily: FONT, fontWeight: 500, fontSize: size * 0.22, color: C.dim, marginTop: size * 0.12, fontStyle: "italic" }}>{en}</div>
    </AbsoluteFill>
  );
};

const Logo: React.FC<{ f: number; size: number }> = ({ f, size }) => {
  const { fps } = useVideoConfig();
  const p = spring({ frame: f, fps, config: { damping: 11, stiffness: 160 } });
  return <Img src={staticFile("brand/om-logo.png")} style={{ width: size, height: size, borderRadius: size * 0.22, transform: `scale(${p}) rotate(${(1 - p) * -12}deg)` }} />;
};

const Fan: React.FC<{ f: number; height: number }> = ({ f, height }) => {
  const { fps } = useVideoConfig();
  const spots = [
    { x: -0.62, r: -9, s: 0.84, d: 8 },
    { x: 0.62, r: 9, s: 0.84, d: 12 },
    { x: 0, r: 0, s: 1, d: 0 },
  ];
  const order = [0, 2, 1];
  return (
    <div style={{ position: "relative", width: height * 1.3, height }}>
      {spots.map((sp, i) => {
        const p = spring({ frame: f - sp.d, fps, config: { damping: 16, stiffness: 120 } });
        const w = height * 0.46;
        return (
          <div
            key={i}
            style={{
              position: "absolute",
              left: "50%",
              top: 0,
              transform: `translateX(-50%) translateX(${sp.x * w * p}px) translateY(${(1 - p) * 300}px) rotate(${sp.r * p}deg) scale(${sp.s})`,
              opacity: Math.min(1, p * 1.5),
            }}
          >
            <PhoneMockup height={height} glow={[C.purple, C.cyan, C.green][i]}>
              <Img src={staticFile(HERO[order[i]])} style={{ width: "100%", height: "100%", objectFit: "cover" }} />
            </PhoneMockup>
          </div>
        );
      })}
    </div>
  );
};

const Badges: React.FC<{ size: number; center?: boolean; en?: boolean }> = ({ size, center, en }) => (
  <div style={{ display: "flex", gap: size * 0.6, flexWrap: "wrap", justifyContent: center ? "center" : "flex-start" }}>
    <Chip text="GPL-3.0" color={C.cyan} size={size} delay={en ? 24 : 36} />
    <Chip text={en ? "100% free" : "100 % gratis"} color={C.green} size={size} delay={en ? 28 : 42} />
    <Chip text={en ? "Fast" : "Rápido"} color={C.orange} size={size} delay={en ? 32 : 48} />
  </div>
);

const RevealLandscape: React.FC = () => {
  const f = useCurrentFrame();
  return (
    <AbsoluteFill>
      <div style={{ position: "absolute", right: -60, top: 70 }}>
        <Fan f={f} height={940} />
      </div>
      <div style={{ position: "absolute", left: 120, top: 0, bottom: 0, width: 800, display: "flex", flexDirection: "column", justifyContent: "center", gap: 26 }}>
        <div style={{ display: "flex", alignItems: "center", gap: 28 }}>
          <Logo f={f} size={120} />
          <KineticText text="OpenManager" size={90} accent={C.green} delay={0} />
        </div>
        <KineticText text="The fast *FOSS* alternative to MT Manager" size={66} accent={C.green} delay={6} stagger={2} />
        <div style={{ display: "flex", gap: 18, flexWrap: "wrap" }}>
          <Chip text="GPL-3.0" color={C.cyan} size={32} delay={22} />
          <Chip text="100% free" color={C.green} size={32} delay={26} />
          <Chip text="Root & Shizuku" color={C.orange} size={32} delay={30} />
        </div>
      </div>
    </AbsoluteFill>
  );
};

const RevealPortrait: React.FC = () => {
  const f = useCurrentFrame();
  return (
    <AbsoluteFill>
      <div style={{ position: "absolute", top: 120, left: 70, right: 70, display: "flex", flexDirection: "column", alignItems: "center", gap: 22 }}>
        <div style={{ display: "flex", alignItems: "center", gap: 24 }}>
          <Logo f={f} size={120} />
          <KineticText text="OpenManager" size={92} accent={C.green} />
        </div>
        <KineticText text="The *open-source* MT Manager alternative" size={64} accent={C.green} align="center" delay={6} stagger={2} />
        <Badges size={32} center en />
      </div>
      <div style={{ position: "absolute", left: 0, right: 0, bottom: -140, display: "flex", justifyContent: "center" }}>
        <Fan f={f} height={1040} />
      </div>
    </AbsoluteFill>
  );
};
