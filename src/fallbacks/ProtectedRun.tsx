import React from "react";
import { C, MONO } from "../theme";
import { ramp, Shell, useProgress } from "./Shell";

const CALLS: [string, boolean][] = [
  ["openat(\"/proc/self/maps\")", true],
  ["read(3, …, 4096)", true],
  ["mmap(PROT_READ|PROT_EXEC)", true],
  ["socket(AF_INET)", true],
  ["prctl(PR_SET_NAME, \"[kworker/0:1H]\")", false],
];

/** Respaldo de la ejecución protegida: auditoría de syscalls de un ELF que se disfraza de hilo del kernel. */
export const ProtectedRunFallback: React.FC<{ seconds: number }> = ({ seconds }) => {
  const p = useProgress(seconds);
  const verdict = ramp(p, 0.62, 0.72);
  return (
    <Shell title="Ejecución protegida" subtitle="om_probe · ELF x86_64">
      <div style={{ padding: 36 }}>
        <div style={{ background: "#1c2027", borderRadius: 28, padding: 30 }}>
          <div style={{ fontSize: 28, color: "#a7adb5", marginBottom: 16 }}>Llamadas al sistema (en vivo)</div>
          {CALLS.map(([call, ok], i) => {
            const a = ramp(p, 0.08 + i * 0.1, 0.14 + i * 0.1);
            return (
              <div key={call} style={{ display: "flex", justifyContent: "space-between", alignItems: "center", fontFamily: MONO, fontSize: 23, padding: "12px 0", opacity: a, color: ok ? "#d7dde5" : C.red }}>
                <span>{call}</span>
                <span style={{ fontWeight: 700, color: ok ? C.green : C.red }}>{ok ? "OK" : "BLOQ."}</span>
              </div>
            );
          })}
        </div>
        <div style={{ marginTop: 40, display: "flex", gap: 34, alignItems: "center", opacity: verdict, transform: `translateY(${(1 - verdict) * 40}px)` }}>
          <div style={{ background: "#111", borderRadius: 40, padding: "18px 14px", display: "flex", flexDirection: "column", gap: 14 }}>
            {[C.red, "#4a3a12", "#123a22"].map((c, i) => (
              <div key={i} style={{ width: 66, height: 66, borderRadius: 33, background: c, boxShadow: i === 0 ? `0 0 40px ${C.red}` : undefined }} />
            ))}
          </div>
          <div style={{ flex: 1 }}>
            <div style={{ fontSize: 50, fontWeight: 900, color: C.red }}>Bloqueado</div>
            <div style={{ fontSize: 28, lineHeight: 1.35, marginTop: 8 }}>Se hizo pasar por un hilo del kernel. Proceso detenido y carpeta temporal eliminada.</div>
          </div>
        </div>
        <div style={{ marginTop: 40, fontSize: 26, color: "#8fb8ff", opacity: ramp(p, 0.8, 0.9) }}>▾ Ver detalles técnicos (avanzado)</div>
        <div style={{ marginTop: 14, fontFamily: MONO, fontSize: 22, color: "#c6ccd4", background: "#15181d", borderRadius: 18, padding: 22, opacity: ramp(p, 0.84, 0.94) }}>
          prctl [kworker/0:1H] · pid 4127 · SIGKILL
        </div>
      </div>
    </Shell>
  );
};
