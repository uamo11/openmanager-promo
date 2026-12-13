import React from "react";
import { C, MONO } from "../theme";
import { ramp, Shell, useProgress } from "./Shell";

const TILES = ["#ff7a59,#ffb300", "#4da3ff,#a98bff", "#3ddc84,#38d9f5", "#a98bff,#ff4d9a", "#ffb300,#3ddc84", "#38d9f5,#4da3ff"];

/** Respaldo de la bóveda .om4: contraseña, desbloqueo y miniaturas cifradas. */
export const VaultFallback: React.FC<{ seconds: number }> = ({ seconds }) => {
  const p = useProgress(seconds);
  const dots = Math.round(ramp(p, 0.08, 0.32) * 10);
  const open = ramp(p, 0.4, 0.5);
  return (
    <Shell title="Bóveda" subtitle=".om4 · cifrada">
      <div style={{ position: "absolute", inset: 0, opacity: 1 - open, display: "flex", flexDirection: "column", alignItems: "center", paddingTop: 170 }}>
        <div style={{ width: 170, height: 170, borderRadius: 50, background: `${C.purple}2a`, border: `3px solid ${C.purple}`, display: "flex", alignItems: "center", justifyContent: "center" }}>
          <div style={{ width: 70, height: 56, background: C.purple, borderRadius: 10, marginTop: 30, position: "relative" }}>
            <div style={{ position: "absolute", left: 12, right: 12, top: -44, height: 54, border: `9px solid ${C.purple}`, borderBottom: "none", borderRadius: "30px 30px 0 0" }} />
          </div>
        </div>
        <div style={{ fontSize: 40, fontWeight: 800, marginTop: 50 }}>Introduce la contraseña</div>
        <div style={{ marginTop: 40, width: 560, height: 96, borderRadius: 20, background: "#1d2128", display: "flex", alignItems: "center", padding: "0 30px", gap: 16 }}>
          {Array.from({ length: dots }).map((_, i) => (
            <div key={i} style={{ width: 22, height: 22, borderRadius: 11, background: "#eef1f5" }} />
          ))}
        </div>
        <div style={{ marginTop: 40, fontSize: 30, fontWeight: 800, color: "#06120b", background: C.purple, borderRadius: 40, padding: "18px 60px", opacity: ramp(p, 0.3, 0.36) }}>Abrir</div>
      </div>
      <div style={{ position: "absolute", inset: 0, opacity: open, padding: 26 }}>
        <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 22 }}>
          {TILES.map((g, i) => {
            const a = ramp(p, 0.48 + i * 0.04, 0.56 + i * 0.04);
            return (
              <div key={i} style={{ height: 300, borderRadius: 22, background: `linear-gradient(135deg,${g})`, opacity: a, transform: `scale(${0.85 + 0.15 * a})`, position: "relative" }}>
                <div style={{ position: "absolute", left: 18, bottom: 16, fontSize: 22, fontWeight: 700, color: "#fff", textShadow: "0 2px 6px rgba(0,0,0,0.5)" }}>{["4K", "FHD", "HD", "4K", "FHD", "HD"][i]} · .om4</div>
              </div>
            );
          })}
        </div>
        <div style={{ marginTop: 36, display: "flex", flexDirection: "column", gap: 14, alignItems: "center", opacity: ramp(p, 0.75, 0.85) }}>
          <div style={{ fontFamily: MONO, fontSize: 26, color: C.purple }}>XChaCha20-Poly1305</div>
          <div style={{ fontFamily: MONO, fontSize: 26, color: C.purple }}>Argon2id</div>
        </div>
      </div>
    </Shell>
  );
};
