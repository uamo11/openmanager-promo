#!/usr/bin/env node
// Genera src/generated/emuClips.ts con los clips presentes en public/clips/emu (grabados en CI) y
// public/clips/manual (subidos a mano; tienen prioridad). Un slot sin clip usa su animación de respaldo.
// Uso: node tools/gen-emu-manifest.mjs
import { execFileSync } from "node:child_process";
import { existsSync, readdirSync, readFileSync, statSync, writeFileSync } from "node:fs";
import { join } from "node:path";

const IDS = ["deadman", "prun", "imgui", "vault", "backup"];
const root = new URL("..", import.meta.url).pathname;
const pub = join(root, "public");
const out = {};

const probe = (file) => {
  try {
    const s = execFileSync("ffprobe", ["-v", "error", "-show_entries", "format=duration", "-of", "csv=p=0", file], { encoding: "utf8" });
    const d = parseFloat(s.trim());
    return Number.isFinite(d) ? d : null;
  } catch {
    return null;
  }
};

for (const dir of ["clips/emu", "clips/manual"]) {
  const abs = join(pub, dir);
  if (!existsSync(abs)) continue;
  for (const f of readdirSync(abs)) {
    const id = f.replace(/\.(mp4|webm|mov)$/i, "");
    if (id === f || !IDS.includes(id)) continue;
    const file = join(abs, f);
    if (statSync(file).size < 30_000) {
      console.log(`omitido ${dir}/${f}: demasiado pequeño`);
      continue;
    }
    const duration = probe(file);
    if (!duration || duration < 1) {
      console.log(`omitido ${dir}/${f}: duración ilegible`);
      continue;
    }
    const startFile = join(abs, `${id}.start`);
    const startAt = existsSync(startFile) ? Math.max(0, parseFloat(readFileSync(startFile, "utf8")) || 0) : 0;
    out[id] = { src: `${dir}/${f}`, duration: Math.round(duration * 100) / 100, ...(startAt ? { startAt } : {}) };
    console.log(`slot ${id} ← ${dir}/${f} (${out[id].duration} s, desde ${startAt} s)`);
  }
}

const body = `// Archivo generado en CI por tools/gen-emu-manifest.mjs a partir de public/clips/emu y public/clips/manual.
// En el repositorio queda vacío: cada slot sin clip usa su animación de respaldo (src/fallbacks).
import type { EmuClipMap } from "../clips";

export const EMU_CLIPS: EmuClipMap = ${JSON.stringify(out, null, 2)};
`;
writeFileSync(join(root, "src/generated/emuClips.ts"), body);
console.log(`emuClips.ts: ${Object.keys(out).length} slot(s) con clip real; respaldo para: ${IDS.filter((i) => !out[i]).join(", ") || "ninguno"}`);
