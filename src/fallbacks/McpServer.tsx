import React from "react";
import { C, FONT, MONO } from "../theme";
import { ramp, Shell, useProgress } from "./Shell";

const GROUPS: [string, string, string, boolean][] = [
  ["FILES", "Read & edit", C.green, true],
  ["CODE", "Smali / DEX / XML", C.orange, true],
  ["MEMORY", "8 read-only tools", C.cyan, true],
  ["APPS", "Info & backups", C.blue, true],
  ["TERMINAL", "Ask before run", C.red, false],
];

/** Animated fallback for the MCP Server plugin UI (v3.8.24 / 1.1.0). */
export const McpServerFallback: React.FC<{ seconds: number }> = ({ seconds }) => {
  const p = useProgress(seconds);
  const on = ramp(p, 0.04, 0.16);
  const ask = ramp(p, 0.62, 0.72);
  const callIdx = Math.floor(ramp(p, 0.28, 0.62) * 3);
  const calls = [
    "dex_search(query=\"auth\") → 14 hits",
    "mem_maps(pid=4821) → 128 regions",
    "file_read(AndroidManifest.xml)",
  ];
  return (
    <Shell title="MCP Server" subtitle="v1.1.0 · 290 KB · 127.0.0.1:38765/mcp" bg="#0b1016">
      <div style={{ padding: "26px 30px", display: "flex", flexDirection: "column", gap: 22 }}>
        {/* Server status card */}
        <div style={{ background: "#121a24", borderRadius: 24, padding: 26, border: `2px solid ${C.green}88`, display: "flex", alignItems: "center", justifyContent: "space-between", boxShadow: `0 0 36px ${C.green}22` }}>
          <div>
            <div style={{ fontFamily: FONT, fontSize: 32, fontWeight: 800, color: C.text, display: "flex", alignItems: "center", gap: 14 }}>
              <span style={{ width: 18, height: 18, borderRadius: 9, background: C.green, boxShadow: `0 0 14px ${C.green}` }} />
              Server running
            </div>
            <div style={{ fontFamily: MONO, fontSize: 22, color: C.cyan, marginTop: 8 }}>POST /mcp · Bearer om_••••</div>
          </div>
          <div style={{ width: 96, height: 52, borderRadius: 26, background: C.green, position: "relative", opacity: 0.6 + 0.4 * on }}>
            <div style={{ position: "absolute", top: 6, right: 6, width: 40, height: 40, borderRadius: 20, background: "#06120b" }} />
          </div>
        </div>

        {/* Connected agents */}
        <div style={{ display: "flex", gap: 16 }}>
          {[["Claude Code", "USB · adb", C.orange], ["OpenCode", "USB · key #2", C.cyan]].map(([name, mode, col], i) => {
            const a = ramp(p, 0.1 + i * 0.08, 0.22 + i * 0.08);
            return (
              <div key={name} style={{ flex: 1, background: "#121a24", borderRadius: 20, padding: "18px 20px", border: `2px solid ${col}66`, opacity: a, transform: `translateY(${(1 - a) * 20}px)` }}>
                <div style={{ fontSize: 27, fontWeight: 800, color: C.text }}>{name}</div>
                <div style={{ fontFamily: MONO, fontSize: 20, color: col, marginTop: 6 }}>{mode}</div>
              </div>
            );
          })}
        </div>

        {/* Permission groups */}
        <div style={{ background: "#10161e", borderRadius: 24, padding: "18px 24px", border: "1px solid rgba(255,255,255,0.09)" }}>
          <div style={{ fontFamily: MONO, fontSize: 20, color: C.dim, letterSpacing: 2, marginBottom: 12 }}>PERMISSIONS PER AGENT</div>
          {GROUPS.map(([name, desc, col, active], i) => {
            const a = ramp(p, 0.16 + i * 0.05, 0.28 + i * 0.05);
            return (
              <div key={name} style={{ display: "flex", alignItems: "center", justifyContent: "space-between", padding: "13px 0", borderBottom: i < GROUPS.length - 1 ? "1px solid rgba(255,255,255,0.07)" : "none", opacity: a }}>
                <div style={{ display: "flex", alignItems: "center", gap: 16 }}>
                  <span style={{ fontFamily: MONO, fontSize: 22, fontWeight: 700, color: col, width: 145 }}>{name}</span>
                  <span style={{ fontSize: 23, color: C.text }}>{desc}</span>
                </div>
                <span style={{ fontFamily: MONO, fontSize: 19, fontWeight: 700, color: active ? C.green : C.dim, padding: "5px 12px", borderRadius: 10, background: active ? `${C.green}22` : "rgba(255,255,255,0.06)" }}>{active ? "ON" : "OFF"}</span>
              </div>
            );
          })}
        </div>

        {/* Live audit log */}
        <div style={{ background: "#070b10", borderRadius: 20, padding: "18px 22px", border: `1px solid ${C.cyan}44`, fontFamily: MONO }}>
          <div style={{ fontSize: 18, color: C.cyan, letterSpacing: 2, marginBottom: 10 }}>● LIVE TOOL LOG</div>
          {calls.map((line, i) => (
            <div key={line} style={{ fontSize: 21, color: i === callIdx ? C.green : C.dim, padding: "5px 0", opacity: ramp(p, 0.25 + i * 0.1, 0.35 + i * 0.1) }}>
              › {line}
            </div>
          ))}
        </div>

        {/* Safety confirmation banner */}
        <div style={{ background: "#1e1612", borderRadius: 22, padding: "20px 24px", border: `2px solid ${C.orange}`, opacity: ask, transform: `translateY(${(1 - ask) * 28}px)` }}>
          <div style={{ fontSize: 25, fontWeight: 800, color: C.orange }}>🔐 Ask before executing</div>
          <div style={{ fontFamily: MONO, fontSize: 21, color: C.text, marginTop: 8 }}>file_delete(/sdcard/temp.apk)</div>
          <div style={{ display: "flex", gap: 14, marginTop: 16 }}>
            <div style={{ flex: 1, textAlign: "center", padding: "12px 0", borderRadius: 14, background: "rgba(255,255,255,0.08)", fontSize: 24, fontWeight: 700, color: C.text }}>Deny</div>
            <div style={{ flex: 1, textAlign: "center", padding: "12px 0", borderRadius: 14, background: C.green, fontSize: 24, fontWeight: 800, color: "#06120b" }}>Allow once</div>
          </div>
        </div>
      </div>
    </Shell>
  );
};
