import React from "react";
import { AbsoluteFill, useCurrentFrame, useVideoConfig } from "remotion";
import { C, MONO } from "../theme";
import { ramp, Shell, useProgress } from "./Shell";

const typed = (s: string, p: number) => s.slice(0, Math.round(s.length * p));

/** Respaldo de "Dead Man Protection": el terminal intenta un borrado en /system y queda bloqueado. */
export const DeadManFallback: React.FC<{ seconds: number }> = ({ seconds }) => {
  const p = useProgress(seconds);
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const l1 = "export OM_GUARD_SIM_ROOT=1";
  const l2 = "cd / && rm -rf system/om_fake_dir";
  const block = ramp(p, 0.42, 0.5);
  const sheet = ramp(p, 0.66, 0.78);
  const cursor = Math.floor(frame / (fps * 0.4)) % 2 === 0;
  return (
    <Shell title="Terminal" subtitle="/  ·  sh" bg="#0b0d10">
      <div style={{ padding: "36px 36px", fontFamily: MONO, fontSize: 27, lineHeight: 1.6, color: "#d7dde5" }}>
        <div>
          <span style={{ color: C.green }}>~ $</span> {typed(l1, ramp(p, 0.02, 0.18))}
        </div>
        {p > 0.2 ? (
          <div>
            <span style={{ color: C.green }}>/ $</span> {typed(l2, ramp(p, 0.2, 0.38))}
            {p < 0.42 && cursor ? <span style={{ background: "#d7dde5" }}>&nbsp;</span> : null}
          </div>
        ) : null}
        {block > 0 ? (
          <div style={{ marginTop: 26, opacity: block, color: C.red }}>
            om-guard: comando destructivo bloqueado
            <br />
            rm -rf → /system (zona crítica)
          </div>
        ) : null}
      </div>
      <div
        style={{
          position: "absolute",
          left: 36,
          right: 36,
          top: 520,
          opacity: block,
          transform: `scale(${0.85 + 0.15 * block})`,
          background: `${C.red}22`,
          border: `3px solid ${C.red}`,
          borderRadius: 26,
          padding: "26px 30px",
          display: "flex",
          alignItems: "center",
          gap: 22,
        }}
      >
        <div style={{ width: 64, height: 64, borderRadius: 32, background: C.red, display: "flex", alignItems: "center", justifyContent: "center", fontSize: 40, fontWeight: 900, color: "#fff" }}>!</div>
        <div>
          <div style={{ fontSize: 34, fontWeight: 900, color: "#fff", letterSpacing: 1 }}>DEAD MAN: BLOQUEADO</div>
          <div style={{ fontSize: 24, color: "#ffc7cd" }}>Detenido antes de ejecutarse</div>
        </div>
      </div>
      <AbsoluteFill style={{ justifyContent: "flex-end" }}>
        <div
          style={{
            transform: `translateY(${(1 - sheet) * 110}%)`,
            background: "#1d2128",
            borderRadius: "36px 36px 0 0",
            padding: "30px 40px 60px",
            boxShadow: "0 -20px 60px rgba(0,0,0,0.5)",
          }}
        >
          <div style={{ width: 80, height: 8, borderRadius: 4, background: "#555", margin: "0 auto 26px" }} />
          <div style={{ fontSize: 34, fontWeight: 800, marginBottom: 22 }}>Auditoría del terminal</div>
          {[
            ["Dead Man Protection", "Activa", C.green],
            ["DFRoot", "Activa", C.green],
            ["Comandos bloqueados", "1", C.red],
          ].map(([k, v, col], i) => (
            <div key={k} style={{ display: "flex", justifyContent: "space-between", fontSize: 28, padding: "16px 0", borderTop: i ? "1px solid #333" : undefined, opacity: ramp(p, 0.72 + i * 0.05, 0.8 + i * 0.05) }}>
              <span>{k}</span>
              <span style={{ color: col, fontWeight: 800 }}>{v}</span>
            </div>
          ))}
        </div>
      </AbsoluteFill>
    </Shell>
  );
};
