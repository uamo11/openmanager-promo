import React from "react";
import { AbsoluteFill } from "remotion";
import { FONT, MONO } from "../theme";
import { useProgress } from "./Shell";

export type ThemePreset = {
  name: string;
  tag: string;
  bg: string;
  bar: string;
  card: string;
  text: string;
  dim: string;
  accent: string;
};

export const THEME_PRESETS: Record<string, ThemePreset> = {
  light: { name: "Material Light", tag: "LIGHT", bg: "#f4f6f9", bar: "#ffffff", card: "#e8edf3", text: "#141a22", dim: "#5e6a7a", accent: "#2563eb" },
  amoled: { name: "AMOLED Cyan", tag: "AMOLED", bg: "#000000", bar: "#05080b", card: "#0d141a", text: "#eef9ff", dim: "#6c8799", accent: "#38d9f5" },
  emerald: { name: "Cyber Emerald", tag: "OMTHEME", bg: "#090f0e", bar: "#0f1715", card: "#16221f", text: "#ecfff8", dim: "#7fa396", accent: "#10b981" },
  amber: { name: "Amber Studio", tag: "DARK", bg: "#12100c", bar: "#1b1710", card: "#241e15", text: "#fff8eb", dim: "#a8987d", accent: "#ffb300" },
  purple: { name: "Deep Purple", tag: "MD3", bg: "#0f0b17", bar: "#161124", card: "#1f1833", text: "#f4efff", dim: "#9685b8", accent: "#a98bff" },
};

const FILES = [
  ["classes.dex", "4.8 MB"],
  ["AndroidManifest.xml", "18 KB"],
  ["om_mem_kmod.ko", "10 KB"],
  ["strings.xml", "92 KB"],
  ["vault.om4", "1.2 GB"],
  ["libommem.so", "610 KB"],
  ["backups/", "6 apps"],
  ["mcp-server.omx", "290 KB"],
];

export const ThemeMockScreen: React.FC<{ preset: ThemePreset }> = ({ preset: t }) => (
  <AbsoluteFill style={{ background: t.bg, fontFamily: FONT, color: t.text }}>
    {/* Status bar */}
    <div style={{ height: 68, background: t.bar, display: "flex", alignItems: "center", justifyContent: "space-between", padding: "0 40px", fontSize: 28, fontWeight: 600 }}>
      <span>12:00</span>
      <span style={{ fontFamily: MONO, fontSize: 20, color: t.accent, fontWeight: 700 }}>{t.tag}</span>
    </div>
    {/* Top toolbar */}
    <div style={{ padding: "24px 36px", background: t.bar, borderBottom: `2px solid ${t.accent}33` }}>
      <div style={{ fontSize: 38, fontWeight: 900, letterSpacing: -0.5 }}>{t.name}</div>
      <div style={{ fontFamily: MONO, fontSize: 21, color: t.dim, marginTop: 6 }}>/storage/emulated/0/OpenManager</div>
    </div>
    {/* Dual pane tabs */}
    <div style={{ display: "flex", padding: "18px 28px 10px", gap: 12 }}>
      <div style={{ flex: 1, background: t.accent, color: t.bg, fontWeight: 800, fontSize: 24, padding: "14px 18px", borderRadius: 16, textAlign: "center" }}>Pane A</div>
      <div style={{ flex: 1, background: t.card, color: t.dim, fontWeight: 700, fontSize: 24, padding: "14px 18px", borderRadius: 16, textAlign: "center" }}>Pane B</div>
    </div>
    {/* File list */}
    <div style={{ padding: "12px 28px", display: "flex", flexDirection: "column", gap: 14 }}>
      {FILES.map(([name, size], i) => (
        <div key={name} style={{ background: t.card, borderRadius: 20, padding: "22px 24px", display: "flex", alignItems: "center", justifyContent: "space-between", border: i === 2 ? `2px solid ${t.accent}` : "2px solid transparent" }}>
          <div style={{ display: "flex", alignItems: "center", gap: 20 }}>
            <div style={{ width: 52, height: 52, borderRadius: 14, background: `${t.accent}26`, border: `2px solid ${t.accent}88`, display: "flex", alignItems: "center", justifyContent: "center", fontFamily: MONO, fontSize: 20, fontWeight: 700, color: t.accent }}>
              {name.endsWith("/") ? "DIR" : name.split(".").pop()?.slice(0, 3).toUpperCase()}
            </div>
            <div>
              <div style={{ fontSize: 27, fontWeight: 800 }}>{name}</div>
              <div style={{ fontFamily: MONO, fontSize: 20, color: t.dim, marginTop: 2 }}>{size}</div>
            </div>
          </div>
          <span style={{ width: 12, height: 12, borderRadius: 6, background: i < 3 ? t.accent : `${t.dim}55` }} />
        </div>
      ))}
    </div>
  </AbsoluteFill>
);

export const makeThemeFallback = (key: keyof typeof THEME_PRESETS): React.FC<{ seconds: number }> => {
  const preset = THEME_PRESETS[key];
  return () => <ThemeMockScreen preset={preset} />;
};

/** Morphs across all 5 theme presets during a single slot. */
export const ThemeCycleFallback: React.FC<{ seconds: number }> = ({ seconds }) => {
  const p = useProgress(seconds);
  const keys = Object.keys(THEME_PRESETS);
  const idx = Math.min(keys.length - 1, Math.floor(p * keys.length));
  return <ThemeMockScreen preset={THEME_PRESETS[keys[idx]]} />;
};
