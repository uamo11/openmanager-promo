import React from "react";

export const SCREEN_W = 720;
export const SCREEN_H = 1640;

/**
 * Marco de teléfono. El contenido se maqueta en un lienzo de 720x1640 (la resolución de las
 * capturas) y se escala para encajar en la pantalla del mockup.
 */
export const PhoneMockup: React.FC<{
  height: number;
  glow?: string;
  style?: React.CSSProperties;
  children: React.ReactNode;
}> = ({ height, glow = "#3ddc84", style, children }) => {
  const bezel = Math.round(height * 0.016);
  const screenH = height - bezel * 2;
  const screenW = (screenH * SCREEN_W) / SCREEN_H;
  const width = screenW + bezel * 2;
  const radius = height * 0.062;
  const scale = screenW / SCREEN_W;
  return (
    <div style={{ position: "relative", width, height, ...style }}>
      {/* Halo de color bajo el teléfono (gradiente, sin filtros caros) */}
      <div
        style={{
          position: "absolute",
          left: -width * 0.45,
          right: -width * 0.45,
          top: height * 0.15,
          bottom: -height * 0.08,
          background: `radial-gradient(ellipse at center, ${glow}40 0%, ${glow}12 40%, transparent 70%)`,
        }}
      />
      {/* Botones laterales */}
      <div style={{ position: "absolute", right: -bezel * 0.35, top: height * 0.2, width: bezel * 0.6, height: height * 0.09, borderRadius: 4, background: "#2a2f37" }} />
      <div style={{ position: "absolute", right: -bezel * 0.35, top: height * 0.32, width: bezel * 0.6, height: height * 0.05, borderRadius: 4, background: "#2a2f37" }} />
      <div
        style={{
          position: "absolute",
          inset: 0,
          borderRadius: radius,
          background: "linear-gradient(145deg, #3a404a 0%, #14181e 35%, #0b0d11 65%, #30353d 100%)",
          boxShadow: `0 ${height * 0.04}px ${height * 0.08}px rgba(0,0,0,0.65), inset 0 0 0 2px rgba(255,255,255,0.08)`,
        }}
      />
      <div
        style={{
          position: "absolute",
          left: bezel,
          top: bezel,
          width: screenW,
          height: screenH,
          borderRadius: radius - bezel,
          overflow: "hidden",
          background: "#000",
        }}
      >
        <div style={{ position: "absolute", left: 0, top: 0, width: SCREEN_W, height: SCREEN_H, transform: `scale(${scale})`, transformOrigin: "0 0" }}>
          {children}
        </div>
        {/* Reflejo sutil */}
        <div style={{ position: "absolute", inset: 0, background: "linear-gradient(120deg, rgba(255,255,255,0.07) 0%, transparent 30%, transparent 75%, rgba(255,255,255,0.03) 100%)" }} />
      </div>
    </div>
  );
};
