import React from "react";
import { C, MONO } from "../theme";
import { ramp, Shell, useProgress } from "./Shell";

const PARTS = ["APK (base + splits)", "Datos /data/data", "user_de", "Android/data", "obb y media"];

/** Respaldo de backup/restore con root: copia de APK y datos privados, y restauración. */
export const BackupFallback: React.FC<{ seconds: number }> = ({ seconds }) => {
  const p = useProgress(seconds);
  const done = ramp(p, 0.7, 0.78);
  return (
    <Shell title="Apps instaladas" subtitle="Root · libsu">
      <div style={{ padding: 30 }}>
        <div style={{ display: "flex", alignItems: "center", gap: 24, background: "#1d2128", borderRadius: 24, padding: 24 }}>
          <div style={{ width: 90, height: 90, borderRadius: 22, background: "linear-gradient(135deg,#4da3ff,#1e5bb8)" }} />
          <div>
            <div style={{ fontSize: 34, fontWeight: 700 }}>Calculadora</div>
            <div style={{ fontSize: 24, color: "#a7adb5", fontFamily: MONO }}>com.android.calculator2</div>
          </div>
          <div style={{ marginLeft: "auto", fontSize: 22, fontWeight: 900, color: "#06120b", background: C.orange, borderRadius: 12, padding: "6px 14px" }}>ROOT</div>
        </div>
        <div style={{ marginTop: 34, fontSize: 32, fontWeight: 800 }}>Backup de la app y sus datos</div>
        <div style={{ fontSize: 24, color: "#a7adb5", marginBottom: 20 }}>APK, datos, Android/data, obb y media</div>
        {PARTS.map((part, i) => {
          const v = ramp(p, 0.08 + i * 0.11, 0.18 + i * 0.11);
          return (
            <div key={part} style={{ padding: "14px 0" }}>
              <div style={{ display: "flex", justifyContent: "space-between", fontSize: 27 }}>
                <span>{part}</span>
                <span style={{ color: v >= 1 ? C.green : "#a7adb5", fontWeight: 700 }}>{v >= 1 ? "✓" : `${Math.round(v * 100)}%`}</span>
              </div>
              <div style={{ height: 10, background: "#333a44", borderRadius: 5, marginTop: 10 }}>
                <div style={{ height: "100%", width: `${v * 100}%`, background: C.green, borderRadius: 5 }} />
              </div>
            </div>
          );
        })}
        <div style={{ marginTop: 28, opacity: done, transform: `scale(${0.9 + 0.1 * done})`, background: `${C.green}1f`, border: `2px solid ${C.green}`, borderRadius: 22, padding: 24 }}>
          <div style={{ fontSize: 30, fontWeight: 800, color: C.green }}>Backup completado</div>
          <div style={{ fontSize: 22, fontFamily: MONO, color: "#c6ccd4", marginTop: 6 }}>OM2/Backups/calculator2.tar.gz</div>
        </div>
        <div style={{ marginTop: 26, display: "flex", justifyContent: "flex-end", opacity: ramp(p, 0.82, 0.9) }}>
          <div style={{ fontSize: 28, fontWeight: 800, color: "#06120b", background: C.green, borderRadius: 40, padding: "16px 40px" }}>Restaurar…</div>
        </div>
      </div>
    </Shell>
  );
};
