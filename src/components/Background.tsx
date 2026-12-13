import React from "react";
import { AbsoluteFill, useCurrentFrame, useVideoConfig } from "remotion";
import { C } from "../theme";

/** Fondo oscuro con dos halos de color que derivan despacio y una rejilla tenue. */
export const Background: React.FC<{ accent: string; accent2: string }> = ({ accent, accent2 }) => {
  const frame = useCurrentFrame();
  const { width, height, fps } = useVideoConfig();
  const t = frame / fps;
  const ax = 30 + Math.sin(t * 0.35) * 12;
  const ay = 35 + Math.cos(t * 0.28) * 10;
  const bx = 72 + Math.cos(t * 0.31) * 12;
  const by = 70 + Math.sin(t * 0.24) * 12;
  const grid = Math.round(Math.min(width, height) / 14);
  return (
    <AbsoluteFill style={{ backgroundColor: C.bg }}>
      <AbsoluteFill
        style={{
          background: `radial-gradient(ellipse 55% 45% at ${ax}% ${ay}%, ${accent}33 0%, transparent 70%),
            radial-gradient(ellipse 50% 50% at ${bx}% ${by}%, ${accent2}26 0%, transparent 70%)`,
        }}
      />
      <AbsoluteFill
        style={{
          backgroundImage: `linear-gradient(${C.line} 1px, transparent 1px), linear-gradient(90deg, ${C.line} 1px, transparent 1px)`,
          backgroundSize: `${grid}px ${grid}px`,
          backgroundPosition: `${(t * 6) % grid}px ${(t * 10) % grid}px`,
          opacity: 0.35,
          maskImage: "radial-gradient(ellipse 75% 70% at 50% 50%, black 20%, transparent 80%)",
          WebkitMaskImage: "radial-gradient(ellipse 75% 70% at 50% 50%, black 20%, transparent 80%)",
        }}
      />
      <AbsoluteFill style={{ background: "radial-gradient(ellipse at center, transparent 55%, rgba(0,0,0,0.6) 100%)" }} />
    </AbsoluteFill>
  );
};
