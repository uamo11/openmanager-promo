import React from "react";
import { C, FONT, MONO } from "../theme";
import { ramp, Shell, useProgress } from "./Shell";

const ROWS: [string, string, string][] = [
  ["settings_title", "Settings", "Ajustes"],
  ["save_ok", "Saved %1$s", "Guardado %1$s"],
  ["empty_dir", "No files here", "Sin archivos"],
  ["confirm_del", "Delete {0}?", "¿Borrar {0}?"],
];

/** Animated fallback for v3.8.26 DEX & XML translation mode + standalone AXML decode. */
export const TranslateModeFallback: React.FC<{ seconds: number }> = ({ seconds }) => {
  const p = useProgress(seconds);
  const tab = p < 0.52 ? 0 : 1;
  return (
    <Shell title="Translate Mode" subtitle="classes.dex · strings.xml · AXML decode" bg="#100d17">
      <div style={{ padding: "24px 28px", display: "flex", flexDirection: "column", gap: 20 }}>
        {/* Mode chips */}
        <div style={{ display: "flex", gap: 12 }}>
          {["classes.dex", "strings.xml", "AXML / ABX"].map((label, i) => {
            const on = i === tab;
            return (
              <div key={label} style={{ flex: 1, textAlign: "center", padding: "14px 10px", borderRadius: 16, fontFamily: MONO, fontSize: 21, fontWeight: 700, background: on ? `${C.orange}2b` : "#191522", border: `2px solid ${on ? C.orange : "rgba(255,255,255,0.09)"}`, color: on ? C.text : C.dim }}>
                {label}
              </div>
            );
          })}
        </div>

        {/* Column headers */}
        <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 14, fontFamily: MONO, fontSize: 19, letterSpacing: 2, color: C.dim, padding: "0 8px" }}>
          <span>ORIGINAL</span>
          <span style={{ color: C.green }}>TRANSLATION (ES)</span>
        </div>

        {/* Side-by-side rows */}
        <div style={{ display: "flex", flexDirection: "column", gap: 14 }}>
          {ROWS.map(([id, src, dst], i) => {
            const a = ramp(p, 0.08 + i * 0.08, 0.2 + i * 0.08);
            const tDone = ramp(p, 0.26 + i * 0.1, 0.42 + i * 0.1);
            return (
              <div key={id} style={{ background: "#181423", borderRadius: 20, padding: "18px 20px", border: `1.5px solid ${tDone > 0.8 ? `${C.green}66` : "rgba(255,255,255,0.08)"}`, opacity: a, transform: `translateX(${(1 - a) * -24}px)` }}>
                <div style={{ fontFamily: MONO, fontSize: 18, color: C.orange, marginBottom: 8 }}>
                  {tab === 0 ? `const-string · ${id}` : `<string name="${id}">`}
                </div>
                <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 14, fontFamily: FONT, fontSize: 25, fontWeight: 700 }}>
                  <div style={{ color: C.dim, background: "#110e19", padding: "12px 14px", borderRadius: 12 }}>{src}</div>
                  <div style={{ color: C.text, background: `${C.green}16`, padding: "12px 14px", borderRadius: 12, border: `1px solid ${C.green}44` }}>
                    {dst.slice(0, Math.round(dst.length * tDone))}
                    {tDone > 0 && tDone < 1 ? <span style={{ color: C.green }}>▍</span> : null}
                  </div>
                </div>
              </div>
            );
          })}
        </div>

        {/* Protection badges */}
        <div style={{ display: "flex", gap: 12, flexWrap: "wrap", opacity: ramp(p, 0.45, 0.6) }}>
          {["Multi-DEX safe", "%1$s / {0} guarded", "Verified temp save"].map((b) => (
            <div key={b} style={{ padding: "10px 18px", borderRadius: 999, background: `${C.green}20`, border: `1.5px solid ${C.green}88`, fontFamily: MONO, fontSize: 20, color: C.text }}>
              ✓ {b}
            </div>
          ))}
        </div>

        {/* Standalone AXML decode pill */}
        <div style={{ background: "#111820", borderRadius: 20, padding: "20px 24px", border: `2px solid ${C.cyan}88`, opacity: ramp(p, 0.56, 0.72) }}>
          <div style={{ fontFamily: MONO, fontSize: 20, color: C.cyan }}>STANDALONE AXML / ABX DECODE</div>
          <div style={{ fontFamily: MONO, fontSize: 22, color: C.text, marginTop: 8 }}>AndroidManifest.xml → .decoded.xml</div>
        </div>
      </div>
    </Shell>
  );
};
