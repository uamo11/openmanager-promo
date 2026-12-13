import React from "react";
import { AbsoluteFill, interpolate, spring, useCurrentFrame, useVideoConfig } from "remotion";
import { FONT } from "../theme";

/** Progreso 0..1 de la animación de respaldo dentro del tiempo que tiene el slot. */
export const useProgress = (seconds: number): number => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  return Math.min(1, frame / (seconds * fps));
};

export const useAppear = (atFrame: number, damping = 16): number => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  return spring({ frame: frame - atFrame, fps, config: { damping, stiffness: 170 } });
};

export const ramp = (p: number, a: number, b: number): number =>
  interpolate(p, [a, b], [0, 1], { extrapolateLeft: "clamp", extrapolateRight: "clamp" });

/** Pantalla de app con barra de estado y barra de herramientas, imitando el tema oscuro de OpenManager. */
export const Shell: React.FC<{ title: string; subtitle?: string; bg?: string; children: React.ReactNode }> = ({
  title,
  subtitle,
  bg = "#262626",
  children,
}) => (
  <AbsoluteFill style={{ background: bg, fontFamily: FONT, color: "#eef1f5" }}>
    <div style={{ height: 70, background: "#141414", display: "flex", alignItems: "center", justifyContent: "space-between", padding: "0 44px", fontSize: 30, fontWeight: 500 }}>
      <span>12:00</span>
      <span style={{ display: "flex", gap: 14, alignItems: "center" }}>
        <span style={{ width: 30, height: 20, borderRadius: 3, border: "2px solid #eef1f5" }} />
        <span>100</span>
      </span>
    </div>
    <div style={{ height: 128, background: "#1b1b1b", display: "flex", flexDirection: "column", justifyContent: "center", padding: "0 40px", gap: 6 }}>
      <div style={{ fontSize: 38, fontWeight: 600 }}>{title}</div>
      {subtitle ? <div style={{ fontSize: 24, color: "#a7adb5" }}>{subtitle}</div> : null}
    </div>
    <div style={{ position: "relative", flex: 1 }}>{children}</div>
  </AbsoluteFill>
);
