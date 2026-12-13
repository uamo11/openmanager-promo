import React from "react";
import { spring, useCurrentFrame, useVideoConfig } from "remotion";
import { C, FONT, MONO } from "../theme";

type Word = { w: string; accent: boolean };

/** "La alternativa *Open Source*" → palabras; las que van entre asteriscos usan el color de acento. */
const parse = (text: string): Word[] => {
  const out: Word[] = [];
  text.split(/(\*[^*]+\*)/).forEach((seg) => {
    if (!seg) return;
    const accent = seg.startsWith("*") && seg.endsWith("*");
    (accent ? seg.slice(1, -1) : seg)
      .split(" ")
      .filter(Boolean)
      .forEach((w) => out.push({ w, accent }));
  });
  return out;
};

/** Tipografía cinética: cada palabra sube desde una máscara con un muelle, escalonada. */
export const KineticText: React.FC<{
  text: string;
  size: number;
  accent: string;
  delay?: number;
  stagger?: number;
  weight?: number;
  color?: string;
  align?: "left" | "center";
  lineHeight?: number;
  font?: string;
  italic?: boolean;
  style?: React.CSSProperties;
}> = ({ text, size, accent, delay = 0, stagger = 4, weight = 900, color = C.text, align = "left", lineHeight = 1.08, font = FONT, italic, style }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const words = parse(text);
  return (
    <div
      style={{
        fontFamily: font,
        fontSize: size,
        fontWeight: weight,
        lineHeight,
        color,
        textAlign: align,
        letterSpacing: weight >= 800 ? -size * 0.025 : 0,
        fontStyle: italic ? "italic" : "normal",
        display: "flex",
        flexWrap: "wrap",
        justifyContent: align === "center" ? "center" : "flex-start",
        columnGap: size * 0.26,
        ...style,
      }}
    >
      {words.map((wd, i) => {
        const p = spring({ frame: frame - delay - i * stagger, fps, config: { damping: 20, stiffness: 170, mass: 0.8 } });
        return (
          <span key={i} style={{ display: "inline-block", overflow: "hidden", paddingBottom: size * 0.08, marginBottom: -size * 0.08 }}>
            <span
              style={{
                display: "inline-block",
                transform: `translateY(${(1 - p) * 105}%)`,
                opacity: Math.min(1, p * 1.6),
                color: wd.accent ? accent : undefined,
              }}
            >
              {wd.w}
            </span>
          </span>
        );
      })}
    </div>
  );
};

export const Kicker: React.FC<{ text: string; accent: string; size: number; delay?: number; align?: "left" | "center" }> = ({
  text,
  accent,
  size,
  delay = 0,
  align = "left",
}) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const p = spring({ frame: frame - delay, fps, config: { damping: 22, stiffness: 140 } });
  return (
    <div style={{ display: "flex", justifyContent: align === "center" ? "center" : "flex-start", alignItems: "center", gap: size * 0.6 }}>
      <div style={{ width: size * 2.2 * p, height: 3, background: accent, borderRadius: 2 }} />
      <div
        style={{
          fontFamily: MONO,
          fontWeight: 700,
          fontSize: size,
          letterSpacing: size * 0.18,
          color: accent,
          textTransform: "uppercase",
          opacity: p,
          transform: `translateX(${(1 - p) * -20}px)`,
        }}
      >
        {text}
      </div>
    </div>
  );
};

export const Chip: React.FC<{ text: string; color: string; size: number; delay?: number; filled?: boolean }> = ({
  text,
  color,
  size,
  delay = 0,
  filled,
}) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const p = spring({ frame: frame - delay, fps, config: { damping: 14, stiffness: 200 } });
  return (
    <div
      style={{
        display: "inline-flex",
        alignItems: "center",
        gap: size * 0.45,
        padding: `${size * 0.42}px ${size * 0.85}px`,
        borderRadius: size * 2,
        border: `2px solid ${color}88`,
        background: filled ? color : `${color}1f`,
        color: filled ? "#06120b" : C.text,
        fontFamily: FONT,
        fontWeight: 800,
        fontSize: size,
        transform: `scale(${0.6 + 0.4 * p})`,
        opacity: Math.min(1, p * 1.5),
        whiteSpace: "nowrap",
      }}
    >
      {!filled ? <span style={{ width: size * 0.5, height: size * 0.5, borderRadius: "50%", background: color }} /> : null}
      {text}
    </div>
  );
};
