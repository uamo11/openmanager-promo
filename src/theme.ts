import { loadFont as loadInter } from "@remotion/google-fonts/Inter";
import { loadFont as loadMono } from "@remotion/google-fonts/JetBrainsMono";

const inter = loadInter("normal", { weights: ["400", "500", "700", "800", "900"], subsets: ["latin", "latin-ext"] });
const mono = loadMono("normal", { weights: ["500", "700"], subsets: ["latin", "latin-ext"] });

export const FONT = `${inter.fontFamily}, "Noto Sans CJK SC", "Noto Sans SC", "PingFang SC", "Microsoft YaHei", sans-serif`;
export const MONO = `${mono.fontFamily}, "Noto Sans CJK SC", "Noto Sans SC", monospace`;

export const FPS = 60;

export const C = {
  bg: "#05070b",
  panel: "#0f141b",
  panel2: "#161c25",
  line: "rgba(255,255,255,0.09)",
  text: "#f3f6fa",
  dim: "#97a3b4",
  green: "#3ddc84",
  orange: "#ffb300",
  red: "#ff4d5e",
  blue: "#4da3ff",
  purple: "#a98bff",
  cyan: "#38d9f5",
} as const;
