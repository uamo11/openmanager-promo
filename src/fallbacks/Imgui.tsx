import React from "react";
import { AbsoluteFill, useCurrentFrame, useVideoConfig } from "remotion";
import { useLayout } from "../layout";
import { MONO } from "../theme";
import { ramp, useAppear, useProgress } from "./Shell";

const IM = { win: "rgba(15,15,15,0.94)", title: "#294a7a", frame: "rgba(41,74,122,0.54)", accent: "#4296fa", text: "#ffffff", dim: "#808080" };

const Check: React.FC<{ label: string; on: boolean }> = ({ label, on }) => (
  <div style={{ display: "flex", alignItems: "center", gap: 16, margin: "12px 0" }}>
    <div style={{ width: 34, height: 34, background: IM.frame, display: "flex", alignItems: "center", justifyContent: "center" }}>
      {on ? <div style={{ width: 20, height: 20, background: IM.accent }} /> : null}
    </div>
    <span>{label}</span>
  </div>
);

/** Respaldo del menú Dear ImGui ejecutado con root desde el terminal de OpenManager. */
export const ImguiFallback: React.FC<{ seconds: number }> = ({ seconds }) => {
  const p = useProgress(seconds);
  const { isPortrait } = useLayout();
  const t = (es: string, en: string) => (isPortrait ? en : es);
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const win = useAppear(4, 14);
  const slider = 0.25 + 0.6 * (0.5 + 0.5 * Math.sin((frame / fps) * 2.2));
  const fpsVal = 58 + Math.round(2 * Math.sin(frame / 7));
  const rows: [string, string][] = [
    ["getpid", "38 ns"],
    ["getuid", "41 ns"],
    ["uname", "212 ns"],
    ["sysinfo", "305 ns"],
  ];
  return (
    <AbsoluteFill style={{ background: "radial-gradient(ellipse at 30% 20%, #1f3b2b 0%, #0b1014 55%, #050608 100%)", fontFamily: MONO, color: IM.text }}>
      <div style={{ position: "absolute", top: 120, left: 40, fontSize: 24, color: "#6f7a86" }}>su -c /data/local/tmp/test_script</div>
      <div
        style={{
          position: "absolute",
          left: 40,
          right: 40,
          top: 190,
          background: IM.win,
          border: "1px solid #43434f",
          transform: `scale(${0.8 + 0.2 * win})`,
          opacity: win,
          transformOrigin: "top left",
          fontSize: 26,
        }}
      >
        <div style={{ background: IM.title, padding: "10px 16px", display: "flex", gap: 14, alignItems: "center" }}>
          <span>▼</span>
          <span>OM ImGui · root</span>
        </div>
        <div style={{ padding: "18px 22px" }}>
          <div style={{ color: "#70e070" }}>uid=0(root) gid=0(root)</div>
          <div style={{ color: IM.dim, marginTop: 6 }}>SELinux: Permissive · x86_64</div>
          <div style={{ height: 1, background: "#43434f", margin: "18px 0" }} />
          <Check label={t("Overlay activo", "Overlay on")} on />
          <Check label="Dead Man Protection" on={p > 0.25} />
          <Check label={t("Bloquear red", "Block network")} on={p > 0.45} />
          <div style={{ marginTop: 18 }}>{t("FPS objetivo", "Target FPS")}</div>
          <div style={{ position: "relative", height: 40, background: IM.frame, marginTop: 8 }}>
            <div style={{ position: "absolute", top: 4, bottom: 4, width: 24, left: `calc(${slider * 100}% - 12px)`, background: IM.accent }} />
            <div style={{ position: "absolute", inset: 0, display: "flex", alignItems: "center", justifyContent: "center" }}>{Math.round(30 + slider * 90)}</div>
          </div>
          <div style={{ marginTop: 18 }}>{t("Memoria", "Memory")}</div>
          <div style={{ height: 34, background: IM.frame, marginTop: 8 }}>
            <div style={{ height: "100%", width: `${30 + 40 * ramp(p, 0.1, 0.9)}%`, background: "#e6b422" }} />
          </div>
          <div style={{ background: IM.frame, marginTop: 22, padding: "8px 14px" }}>{t("▼ Syscalls (50.000 iteraciones)", "▼ Syscalls (50,000 iterations)")}</div>
          {rows.map(([k, v], i) => (
            <div key={k} style={{ display: "flex", justifyContent: "space-between", padding: "8px 14px", opacity: ramp(p, 0.15 + i * 0.08, 0.22 + i * 0.08) }}>
              <span>{k}</span>
              <span style={{ color: IM.accent }}>{v}</span>
            </div>
          ))}
          <div style={{ display: "flex", gap: 16, marginTop: 20 }}>
            <div style={{ background: "rgba(66,150,250,0.4)", padding: "10px 22px" }}>{t("Aplicar", "Apply")}</div>
            <div style={{ background: "rgba(66,150,250,0.4)", padding: "10px 22px" }}>{t("Salir", "Exit")}</div>
          </div>
        </div>
      </div>
      <div style={{ position: "absolute", top: 1500, left: 40, fontSize: 24, color: "#70e070" }}>{fpsVal} FPS · Dear ImGui 1.92</div>
    </AbsoluteFill>
  );
};
