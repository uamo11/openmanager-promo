import React from "react";
import { C, FONT, MONO } from "../theme";
import { ramp, Shell, useProgress } from "./Shell";

const KERNELS = ["5.15", "6.1", "6.6", "6.12", "6.18"];
const IOCTLS = [
  ["OM_MEM_IOC_INFO", "ABI v2"],
  ["OM_MEM_IOC_MAPS", "maple_tree"],
  ["OM_MEM_IOC_READ", "read-only"],
  ["OM_MEM_IOC_CHAIN", "32 hops"],
  ["OM_MEM_IOC_SCAN", "AOB scan"],
  ["OM_MEM_IOC_PROCS", "PID / RSS"],
  ["OM_MEM_IOC_FDS", "d_path"],
  ["OM_MEM_IOC_SYSINFO", "uts / RAM"],
];

/** Animated fallback for App Memory + strictly read-only om_mem_kmod.ko GKI reader. */
export const GkiMemoryFallback: React.FC<{ seconds: number }> = ({ seconds }) => {
  const p = useProgress(seconds);
  const scanPct = Math.round(ramp(p, 0.25, 0.78) * 100);
  const dumpPct = Math.round(ramp(p, 0.55, 0.92) * 100);
  return (
    <Shell title="App Memory" subtitle="libommem.so · /dev/om_mem (ABI v2)" bg="#080c12">
      <div style={{ padding: "24px 28px", display: "flex", flexDirection: "column", gap: 20 }}>
        {/* Active kernel reader badge */}
        <div style={{ background: "#101822", borderRadius: 22, padding: "22px 24px", border: `2px solid ${C.cyan}`, boxShadow: `0 0 36px ${C.cyan}25` }}>
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
            <div style={{ fontFamily: MONO, fontSize: 27, fontWeight: 700, color: C.cyan }}>om_mem_kmod.ko</div>
            <span style={{ fontFamily: MONO, fontSize: 19, fontWeight: 700, color: C.green, background: `${C.green}22`, border: `1px solid ${C.green}`, borderRadius: 10, padding: "4px 12px" }}>READ-ONLY</span>
          </div>
          <div style={{ fontSize: 22, color: C.dim, marginTop: 8 }}>0600 root · CAP_SYS_PTRACE · no FOLL_WRITE</div>
          <div style={{ display: "flex", gap: 10, marginTop: 16 }}>
            {KERNELS.map((k, i) => {
              const a = ramp(p, 0.06 + i * 0.05, 0.16 + i * 0.05);
              return (
                <div key={k} style={{ flex: 1, textAlign: "center", padding: "8px 0", borderRadius: 12, background: `${C.cyan}1f`, border: `1.5px solid ${C.cyan}88`, fontFamily: MONO, fontSize: 21, fontWeight: 700, color: C.text, opacity: a }}>
                  {k}
                </div>
              );
            })}
          </div>
          <div style={{ fontFamily: MONO, fontSize: 18, color: C.dim, marginTop: 10, textAlign: "center" }}>Android 13 → 17 · GKI ARM64 matrix</div>
        </div>

        {/* Read-only ioctls */}
        <div style={{ background: "#0d131b", borderRadius: 22, padding: "18px 22px", border: "1px solid rgba(255,255,255,0.09)" }}>
          <div style={{ fontFamily: MONO, fontSize: 19, color: C.orange, letterSpacing: 2, marginBottom: 10 }}>10 READ-ONLY IOCTLS</div>
          <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 10 }}>
            {IOCTLS.map(([name, meta], i) => {
              const a = ramp(p, 0.12 + i * 0.035, 0.22 + i * 0.035);
              return (
                <div key={name} style={{ background: "#141c27", borderRadius: 12, padding: "10px 12px", opacity: a, transform: `scale(${0.92 + 0.08 * a})` }}>
                  <div style={{ fontFamily: MONO, fontSize: 17, fontWeight: 700, color: C.text }}>{name.replace("OM_MEM_IOC_", "")}</div>
                  <div style={{ fontFamily: MONO, fontSize: 16, color: C.cyan, marginTop: 2 }}>{meta}</div>
                </div>
              );
            })}
          </div>
        </div>

        {/* Live VMA + AOB scan */}
        <div style={{ background: "#070a0f", borderRadius: 22, padding: "20px 24px", border: `1px solid ${C.green}55`, fontFamily: MONO }}>
          <div style={{ display: "flex", justifyContent: "space-between", fontSize: 20, color: C.green }}>
            <span>AOB SCAN · libil2cpp.so</span>
            <span>{scanPct}%</span>
          </div>
          <div style={{ height: 14, borderRadius: 7, background: "#18212b", marginTop: 10, overflow: "hidden" }}>
            <div style={{ height: "100%", width: `${scanPct}%`, background: `linear-gradient(90deg, ${C.cyan}, ${C.green})` }} />
          </div>
          <div style={{ fontSize: 19, color: C.text, marginTop: 14, opacity: ramp(p, 0.42, 0.5) }}>
            <span style={{ color: C.orange }}>HIT</span> 0x7a4f1c2080 · r-xp · +0x1c2080
          </div>
          <div style={{ fontSize: 19, color: C.dim, marginTop: 6, opacity: ramp(p, 0.48, 0.56) }}>
            PTR 0x7a4f1c2080 → [0x10] → [0x28] = 1024
          </div>
        </div>

        {/* Repaired ELF dump */}
        <div style={{ background: "#111923", borderRadius: 20, padding: "18px 24px", border: "1px solid rgba(255,255,255,0.1)", opacity: ramp(p, 0.5, 0.6) }}>
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", fontFamily: FONT }}>
            <span style={{ fontSize: 24, fontWeight: 800, color: C.text }}>Dump repaired ELF</span>
            <span style={{ fontFamily: MONO, fontSize: 22, color: C.purple }}>{dumpPct}%</span>
          </div>
          <div style={{ height: 10, borderRadius: 5, background: "#1b2430", marginTop: 10, overflow: "hidden" }}>
            <div style={{ height: "100%", width: `${dumpPct}%`, background: C.purple }} />
          </div>
          <div style={{ fontFamily: MONO, fontSize: 18, color: C.dim, marginTop: 8 }}>skipped_bytes: 0 · Rust native engine</div>
        </div>
      </div>
    </Shell>
  );
};
