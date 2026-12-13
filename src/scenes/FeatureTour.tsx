import React from "react";
import { AbsoluteFill, Audio, interpolate, Sequence, spring, staticFile, useCurrentFrame, useVideoConfig } from "remotion";
import { isAvailable, Media, MediaView } from "../components/Media";
import { PhoneMockup } from "../components/PhoneMockup";
import { Kicker, KineticText } from "../components/Text";
import { useLayout } from "../layout";
import { C, FONT } from "../theme";

/** Plano de cámara del Short: general, cerca de la interfaz o con inclinación 3D sutil. */
export type Shot = "wide" | "close" | "tiltL" | "tiltR";
const SHOTS: Record<Shot, { s: number; ry: number; rx: number; x: number; oy: number }> = {
  wide: { s: 1, ry: 0, rx: 3, x: 0, oy: 50 },
  close: { s: 1.42, ry: 0, rx: 0, x: 0, oy: 22 },
  tiltL: { s: 1.04, ry: -16, rx: 5, x: 26, oy: 45 },
  tiltR: { s: 1.04, ry: 16, rx: 5, x: -26, oy: 45 },
};

export type TourItem = {
  label: string;
  en: string;
  /** Etiqueta del Short (inglés, 2–4 palabras). */
  tag?: string;
  shot?: Shot;
  media: Media;
  short?: boolean;
};

export type TourProps = {
  kicker: string;
  title: string;
  titleEn: string;
  items: TourItem[];
  accent: string;
  phoneSide: "left" | "right";
  durationInFrames: number;
  short: { kicker: string; title: string };
};

const XF = 10;

/**
 * Escena de recorrido: un teléfono que va pasando por varios clips reales mientras la lista de
 * funciones (16:9) o la etiqueta grande (9:16) marca cuál se está viendo.
 */
export const FeatureTour: React.FC<TourProps> = ({ kicker, title, titleEn, items, accent, phoneSide, durationInFrames, short }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const { isPortrait } = useLayout();
  const list = items.filter((it) => isAvailable(it.media) && (!isPortrait || it.short !== false));
  const per = Math.floor(durationInFrames / list.length);
  const active = Math.min(list.length - 1, Math.floor(frame / per));
  const local = frame - active * per;

  const enter = spring({ frame, fps, config: { damping: 18, stiffness: 110, mass: 0.9 } });
  const punch = active > 0 ? spring({ frame: local, fps, config: { damping: 12, stiffness: 160 } }) : 1;
  const drift = interpolate(frame, [0, durationInFrames], [1, 1.045]);
  const phoneScale = drift * (1 + 0.03 * (1 - punch));

  const phoneH = isPortrait ? 1230 : 940;
  const tilt = phoneSide === "right" ? -9 : 9;

  // Short: cada corte mueve la cámara rápido (~0,25 s) al plano del clip nuevo.
  const cur = SHOTS[list[active].shot ?? "wide"];
  const prev = active > 0 ? SHOTS[list[active - 1].shot ?? "wide"] : cur;
  const cam = active > 0 ? spring({ frame: local, fps, config: { damping: 22, stiffness: 220 } }) : 1;
  const mix = (k: keyof typeof cur) => prev[k] + (cur[k] - prev[k]) * cam;

  const phoneTransform = isPortrait
    ? `perspective(1800px) translateY(${(1 - enter) * 260}px) translateX(${mix("x")}px) rotateY(${mix("ry")}deg) rotateX(${mix("rx")}deg) scale(${phoneScale * mix("s")})`
    : `perspective(2200px) translateY(${(1 - enter) * 260}px) rotateY(${tilt * (0.6 + 0.4 * enter)}deg) rotateX(2deg) scale(${phoneScale})`;

  const phone = (
    <div
      style={{
        transform: phoneTransform,
        transformOrigin: isPortrait ? `50% ${mix("oy")}%` : undefined,
        opacity: Math.min(1, enter * 1.4),
      }}
    >
      <PhoneMockup height={phoneH} glow={accent}>
        {list.map((it, i) => {
          const len = i === list.length - 1 ? durationInFrames - i * per : per + XF;
          return (
            <Sequence key={i} from={i * per} durationInFrames={len} layout="none">
              <Fade>
                <MediaView media={it.media} seconds={len / fps} />
              </Fade>
            </Sequence>
          );
        })}
      </PhoneMockup>
    </div>
  );

  const ticks = list.slice(1).map((_, k) => (
    <Sequence key={`t${k}`} from={(k + 1) * per} durationInFrames={30}>
      <Audio src={staticFile("sfx/tick.wav")} volume={0.32} />
    </Sequence>
  ));

  if (isPortrait) {
    const it = list[active];
    const swap = spring({ frame: local, fps, config: { damping: 18, stiffness: 180 } });
    return (
      <AbsoluteFill>
        {/* Barras de progreso estilo "stories" */}
        <div style={{ position: "absolute", top: 54, left: 60, right: 60, display: "flex", gap: 10 }}>
          {list.map((_, i) => {
            const fill = i < active ? 1 : i > active ? 0 : Math.min(1, local / per);
            return (
              <div key={i} style={{ flex: 1, height: 7, borderRadius: 4, background: "rgba(255,255,255,0.18)", overflow: "hidden" }}>
                <div style={{ width: `${fill * 100}%`, height: "100%", background: accent }} />
              </div>
            );
          })}
        </div>
        <div style={{ position: "absolute", top: 108, left: 70, right: 70, display: "flex", flexDirection: "column", alignItems: "center", gap: 16 }}>
          <Kicker text={short.kicker} accent={accent} size={28} align="center" />
          <KineticText text={short.title} size={78} accent={accent} align="center" delay={2} stagger={2} />
          <div
            style={{
              marginTop: 10,
              padding: "14px 30px",
              borderRadius: 999,
              background: `${accent}22`,
              border: `2px solid ${accent}99`,
              fontFamily: FONT,
              fontWeight: 800,
              fontSize: 38,
              color: C.text,
              transform: `translateY(${(1 - swap) * 24}px)`,
              opacity: swap,
              textAlign: "center",
            }}
          >
            {it.tag ?? it.en}
          </div>
        </div>
        <AbsoluteFill style={{ alignItems: "center", justifyContent: "flex-end", paddingBottom: 40 }}>{phone}</AbsoluteFill>
      </AbsoluteFill>
    );
  }

  const textLeft = phoneSide === "right";
  return (
    <AbsoluteFill>
      {ticks}
      <div style={{ position: "absolute", top: 0, bottom: 0, [textLeft ? "left" : "right"]: 0, width: 1000, display: "flex", flexDirection: "column", justifyContent: "center", padding: textLeft ? "0 40px 0 130px" : "0 130px 0 60px", gap: 22 }}>
        <Kicker text={kicker} accent={accent} size={26} />
        <KineticText text={title} size={78} accent={accent} delay={4} />
        <KineticText text={titleEn} size={32} accent={accent} weight={500} color={C.dim} italic delay={16} stagger={2} />
        <div style={{ marginTop: 26, display: "flex", flexDirection: "column", gap: 10 }}>
          {list.map((it, i) => {
            const show = spring({ frame: frame - 18 - i * 5, fps, config: { damping: 20, stiffness: 160 } });
            const on = i === active;
            const fill = i < active ? 1 : on ? Math.min(1, local / per) : 0;
            return (
              <div
                key={i}
                style={{
                  position: "relative",
                  overflow: "hidden",
                  padding: on ? "14px 24px" : "8px 24px",
                  borderRadius: 18,
                  background: on ? `${accent}1c` : "transparent",
                  border: `2px solid ${on ? `${accent}88` : "transparent"}`,
                  opacity: show * (on ? 1 : i < active ? 0.55 : 0.4),
                  transform: `translateX(${(1 - show) * -40}px)`,
                  fontFamily: FONT,
                }}
              >
                <div style={{ display: "flex", alignItems: "center", gap: 18, fontSize: on ? 36 : 30, fontWeight: 800, color: C.text }}>
                  <span style={{ width: 12, height: 12, borderRadius: 6, background: i <= active ? accent : C.dim }} />
                  {it.label}
                </div>
                {on ? <div style={{ fontSize: 24, color: C.dim, marginLeft: 30, marginTop: 4, fontStyle: "italic" }}>{it.en}</div> : null}
                {on ? <div style={{ position: "absolute", left: 0, bottom: 0, height: 4, width: `${fill * 100}%`, background: accent }} /> : null}
              </div>
            );
          })}
        </div>
      </div>
      <div style={{ position: "absolute", top: 0, bottom: 0, [textLeft ? "right" : "left"]: 0, width: 920, display: "flex", alignItems: "center", justifyContent: "center" }}>{phone}</div>
    </AbsoluteFill>
  );
};

/** Entrada en fundido de cada clip dentro de la pantalla del teléfono. */
const Fade: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const frame = useCurrentFrame();
  const o = interpolate(frame, [0, XF], [0, 1], { extrapolateRight: "clamp" });
  return <AbsoluteFill style={{ opacity: o }}>{children}</AbsoluteFill>;
};
