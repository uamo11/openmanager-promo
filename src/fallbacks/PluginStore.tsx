import React from "react";
import { C, FONT, MONO } from "../theme";
import { ramp, Shell, useProgress } from "./Shell";

const PLUGINS: [string, string, string, string][] = [
  ["MCP Server", "290 KB", "AI tool server", C.cyan],
  ["Ubuntu Linux", "chroot", "Terminal distro", C.orange],
  ["Claude Code", "CLI", "AI agent", C.orange],
  ["OpenCode", "CLI", "AI agent", C.green],
  ["Python + uv", "native", "Pip packages", C.blue],
  ["IL2CPP Dumper", "RE", "Unity analysis", C.purple],
  ["FFmpeg", "media", "Audio & video", C.red],
  ["Cyber Emerald", "theme", "Custom icons", C.green],
];

/** Animated fallback for OpenManager Plugins & Themes Store. */
export const PluginStoreFallback: React.FC<{ seconds: number }> = ({ seconds }) => {
  const p = useProgress(seconds);
  return (
    <Shell title="Plugin & Theme Store" subtitle="20+ optional extensions · signed registry" bg="#0b0f14">
      <div style={{ padding: "24px 28px", display: "grid", gridTemplateColumns: "1fr 1fr", gap: 18 }}>
        {PLUGINS.map(([name, badge, desc, col], i) => {
          const a = ramp(p, 0.04 + i * 0.07, 0.16 + i * 0.07);
          const installed = i < 4 && p > 0.45 + i * 0.08;
          return (
            <div key={name} style={{ background: "#141b24", borderRadius: 22, padding: "22px 20px", border: `2px solid ${installed ? col : "rgba(255,255,255,0.09)"}`, opacity: a, transform: `translateY(${(1 - a) * 24}px)`, display: "flex", flexDirection: "column", justifyContent: "space-between", height: 220 }}>
              <div>
                <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                  <span style={{ width: 16, height: 16, borderRadius: 8, background: col, boxShadow: `0 0 12px ${col}` }} />
                  <span style={{ fontFamily: MONO, fontSize: 18, color: col, background: `${col}20`, padding: "4px 10px", borderRadius: 8 }}>{badge}</span>
                </div>
                <div style={{ fontFamily: FONT, fontSize: 28, fontWeight: 800, color: C.text, marginTop: 18 }}>{name}</div>
                <div style={{ fontSize: 21, color: C.dim, marginTop: 4 }}>{desc}</div>
              </div>
              <div style={{ fontFamily: MONO, fontSize: 19, fontWeight: 700, color: installed ? "#06120b" : C.text, background: installed ? col : "rgba(255,255,255,0.08)", borderRadius: 12, padding: "8px 14px", textAlign: "center" }}>
                {installed ? "INSTALLED ✓" : "INSTALL"}
              </div>
            </div>
          );
        })}
      </div>
    </Shell>
  );
};
