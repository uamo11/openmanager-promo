// Clips reales grabados en el teléfono (secuencias PNG 720x1640 + manifest.json con la marca de tiempo de cada frame).
import m0 from "../public/clips/phone/apk-zip/manifest.json";
import m1 from "../public/clips/phone/apktool-menu/manifest.json";
import m2 from "../public/clips/phone/audit-syscalls/manifest.json";
import m3 from "../public/clips/phone/connections/manifest.json";
import m4 from "../public/clips/phone/deadman-rules/manifest.json";
import m5 from "../public/clips/phone/dex-smali/manifest.json";
import m6 from "../public/clips/phone/dual-panel-2/manifest.json";
import m7 from "../public/clips/phone/hex/manifest.json";
import m8 from "../public/clips/phone/icons/manifest.json";
import m9 from "../public/clips/phone/nav-speed/manifest.json";
import m10 from "../public/clips/phone/protection/manifest.json";
import m11 from "../public/clips/phone/terminal/manifest.json";
import m12 from "../public/clips/phone/text-editor/manifest.json";
import m13 from "../public/clips/phone/themes/manifest.json";
import m14 from "../public/clips/phone/ultra-ram/manifest.json";
import m15 from "../public/clips/phone/mcp-real/manifest.json";
import m16 from "../public/clips/phone/app-memory-real/manifest.json";
import m17 from "../public/clips/phone/plugins-real/manifest.json";
import m18 from "../public/clips/phone/icons-packs-real/manifest.json";
import m19 from "../public/clips/phone/root-real/manifest.json";
import m20 from "../public/clips/phone/opencode-real/manifest.json";
import m21 from "../public/clips/phone/ultraram-real/manifest.json";

export type Manifest = {
  name: string;
  duration: number;
  w: number;
  h: number;
  frames: { f: string; t: number }[];
};

export const PHONE_CLIPS = {
  "apk-zip": m0,
  "apktool-menu": m1,
  "audit-syscalls": m2,
  "connections": m3,
  "deadman-rules": m4,
  "dex-smali": m5,
  "dual-panel-2": m6,
  "hex": m7,
  "icons": m8,
  "nav-speed": m9,
  "protection": m10,
  "terminal": m11,
  "text-editor": m12,
  "themes": m13,
  "ultra-ram": m14,
  "mcp-real": m15,
  "app-memory-real": m16,
  "plugins-real": m17,
  "icons-packs-real": m18,
  "root-real": m19,
  "opencode-real": m20,
  "ultraram-real": m21,
} satisfies Record<string, Manifest>;

export type PhoneClipId = keyof typeof PHONE_CLIPS;

// Slots grabados en el emulador root de CI (job emulator-clips) o subidos a mano a public/clips/manual.
export const EMU_CLIP_IDS = [
  "deadman",
  "prun",
  "imgui",
  "vault",
  "backup",
  "mcp",
  "gki_mem",
  "translate",
  "plugins",
  "theme_light",
  "theme_amoled",
  "theme_emerald",
  "theme_amber",
  "theme_purple",
] as const;
export type EmuClipId = (typeof EMU_CLIP_IDS)[number];
/** startAt / endAt: inicio y fin de la acción dentro del clip, en segundos (los marca el grabador del emulador). */
export type EmuClip = { src: string; duration: number; startAt?: number; endAt?: number };
export type EmuClipMap = Partial<Record<EmuClipId, EmuClip>>;

export type Timeline = { srcs: string[]; starts: number[]; total: number };

/**
 * Convierte el manifest en una línea de tiempo compacta: cada frame se mantiene lo que duró en la
 * grabación, pero acotado entre minHold y maxHold (los tiempos muertos del dispositivo se recortan).
 */
export const buildTimeline = (
  id: PhoneClipId,
  opts: { from?: number; to?: number; minHold?: number; maxHold?: number } = {},
): Timeline => {
  const m: Manifest = PHONE_CLIPS[id];
  const { from = 0, to = m.frames.length, minHold = 0.18, maxHold = 0.75 } = opts;
  const frames = m.frames.slice(from, to);
  const starts: number[] = [];
  let acc = 0;
  frames.forEach((fr, i) => {
    starts.push(acc);
    const next = i + 1 < frames.length ? frames[i + 1].t : Math.max(m.duration, fr.t + maxHold);
    acc += Math.min(maxHold, Math.max(minHold, next - fr.t));
  });
  return { srcs: frames.map((fr) => `clips/phone/${id}/${fr.f}`), starts, total: acc };
};

export const firstFrame = (id: PhoneClipId, index = 0): string =>
  `clips/phone/${id}/${PHONE_CLIPS[id].frames[Math.min(index, PHONE_CLIPS[id].frames.length - 1)].f}`;
