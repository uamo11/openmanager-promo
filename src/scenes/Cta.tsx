import React from "react";
import { AbsoluteFill, Audio, Img, interpolate, spring, staticFile, useCurrentFrame, useVideoConfig } from "remotion";
import { Chip, KineticText } from "../components/Text";
import { useLayout } from "../layout";
import { C, FONT, MONO } from "../theme";

const URL = "github.com/uamo11/OpenManager";
const SITE = "uamo11.github.io/OpenManager";

/** Cierre: logo, URL del repositorio tecleándose y sellos de software libre. */
export const Cta: React.FC = () => {
  const { isPortrait } = useLayout();
  return isPortrait ? <CtaShort /> : <CtaWide />;
};

const CtaShort: React.FC = () => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const isPortrait = true;
  const logo = spring({ frame, fps, config: { damping: 10, stiffness: 140 } });
  const typedChars = Math.round(interpolate(frame, [26, 26 + URL.length * 1.6], [0, URL.length], { extrapolateLeft: "clamp", extrapolateRight: "clamp" }));
  const pill = spring({ frame: frame - 20, fps, config: { damping: 16, stiffness: 150 } });
  const cursorOn = Math.floor(frame / 18) % 2 === 0;
  const glow = 0.5 + 0.5 * Math.sin(frame / 14);
  const k = isPortrait ? 1 : 1.05;
  return (
    <AbsoluteFill style={{ alignItems: "center", justifyContent: "center" }}>
      <Audio src={staticFile("sfx/pop.wav")} volume={isPortrait ? 0.08 : 0.6} />
      <div
        style={{
          position: "absolute",
          width: 900 * k,
          height: 900 * k,
          borderRadius: "50%",
          background: `radial-gradient(circle, ${C.green}${Math.round(30 + glow * 25).toString(16)} 0%, transparent 65%)`,
        }}
      />
      <div style={{ display: "flex", flexDirection: "column", alignItems: "center", gap: isPortrait ? 34 : 26 }}>
        <Img src={staticFile("brand/om-logo.png")} style={{ width: 200 * k, height: 200 * k, borderRadius: 44 * k, transform: `scale(${logo})` }} />
        <KineticText text="OpenManager" size={isPortrait ? 112 : 120} accent={C.green} align="center" delay={6} />
        {isPortrait ? (
          <KineticText text="Free on *GitHub*" size={64} accent={C.green} weight={800} align="center" delay={12} stagger={3} />
        ) : (
          <>
            <KineticText text="Descárgalo *gratis* en GitHub" size={56} accent={C.green} weight={800} align="center" delay={14} stagger={3} />
            <KineticText text="Get it free on GitHub" size={30} accent={C.green} weight={500} color={C.dim} italic align="center" delay={22} stagger={2} />
          </>
        )}
        <div
          style={{
            marginTop: 10,
            padding: isPortrait ? "24px 40px" : "22px 46px",
            borderRadius: 24,
            background: "#0d1218",
            border: `2px solid ${C.green}`,
            boxShadow: `0 0 ${40 + glow * 30}px ${C.green}55`,
            fontFamily: MONO,
            fontWeight: 700,
            fontSize: isPortrait ? 44 : 50,
            color: C.text,
            transform: `scale(${0.7 + 0.3 * pill})`,
            opacity: pill,
            whiteSpace: "nowrap",
          }}
        >
          <span style={{ color: C.green }}>›</span> {URL.slice(0, typedChars)}
          <span style={{ opacity: cursorOn ? 1 : 0, color: C.green }}>▍</span>
        </div>
        <div style={{ display: "flex", gap: 18, marginTop: 14, flexWrap: "wrap", justifyContent: "center", maxWidth: isPortrait ? 900 : 1400 }}>
          <Chip text={isPortrait ? "100% free" : "100 % gratis"} color={C.green} size={32} delay={70} filled />
          <Chip text="FOSS" color={C.cyan} size={32} delay={76} />
          <Chip text="GPL-3.0" color={C.purple} size={32} delay={82} />
          <Chip text={isPortrait ? "Root optional" : "Root opcional"} color={C.orange} size={32} delay={88} />
        </div>
        <div style={{ fontFamily: FONT, fontSize: 28, color: C.dim, marginTop: 8, opacity: interpolate(frame, [100, 120], [0, 1], { extrapolateLeft: "clamp", extrapolateRight: "clamp" }) }}>
          {isPortrait ? "⭐ Star it on GitHub" : "⭐ Dale una estrella · Star it on GitHub"}
        </div>
      </div>
    </AbsoluteFill>
  );
};

/** Cierre 16:9: los dos enlaces grandes y legibles desde el primer segundo, y el aviso de la descripción. */
const CtaWide: React.FC = () => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const logo = spring({ frame, fps, config: { damping: 12, stiffness: 140 } });
  const glow = 0.5 + 0.5 * Math.sin(frame / 14);
  const links: [string, string, string, number][] = [
    ["Source code", URL, C.green, 14],
    ["Website", SITE, C.cyan, 22],
  ];
  return (
    <AbsoluteFill style={{ alignItems: "center", justifyContent: "center" }}>
      <Audio src={staticFile("sfx/pop.wav")} volume={0.08} />
      <div style={{ position: "absolute", width: 1300, height: 1300, borderRadius: "50%", background: `radial-gradient(circle, ${C.green}${Math.round(26 + glow * 20).toString(16)} 0%, transparent 62%)` }} />
      <div style={{ display: "flex", flexDirection: "column", alignItems: "center", gap: 30 }}>
        <div style={{ display: "flex", alignItems: "center", gap: 34 }}>
          <Img src={staticFile("brand/om-logo.png")} style={{ width: 150, height: 150, borderRadius: 34, transform: `scale(${logo})` }} />
          <KineticText text="OpenManager" size={120} accent={C.green} delay={2} />
        </div>
        <div style={{ display: "flex", flexDirection: "column", gap: 22, marginTop: 10 }}>
          {links.map(([label, url, col, d]) => {
            const p = spring({ frame: frame - d, fps, config: { damping: 16, stiffness: 150 } });
            return (
              <div key={url} style={{ display: "flex", alignItems: "center", gap: 28, padding: "22px 44px", borderRadius: 26, background: "#0d1218", border: `3px solid ${col}`, boxShadow: `0 0 ${36 + glow * 26}px ${col}44`, opacity: p, transform: `translateY(${(1 - p) * 40}px)` }}>
                <span style={{ fontFamily: FONT, fontWeight: 800, fontSize: 30, color: col, width: 230, textTransform: "uppercase", letterSpacing: 3 }}>{label}</span>
                <span style={{ fontFamily: MONO, fontWeight: 700, fontSize: 60, color: C.text, whiteSpace: "nowrap" }}>{url}</span>
              </div>
            );
          })}
        </div>
        <div style={{ fontFamily: FONT, fontWeight: 700, fontSize: 40, color: C.text, marginTop: 16, opacity: interpolate(frame, [34, 50], [0, 1], { extrapolateLeft: "clamp", extrapolateRight: "clamp" }) }}>
          100% Free &amp; Open Source <span style={{ color: C.green }}>(GPL-3.0)</span> <span style={{ color: C.dim }}>· Links in description</span>
        </div>
      </div>
    </AbsoluteFill>
  );
};
