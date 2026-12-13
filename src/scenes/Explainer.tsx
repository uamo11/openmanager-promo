import React from "react";
import { AbsoluteFill, interpolate, Sequence, spring, useCurrentFrame, useVideoConfig } from "remotion";
import { Media, MediaView } from "../components/Media";
import { PhoneMockup, SCREEN_W } from "../components/PhoneMockup";
import { Kicker, KineticText } from "../components/Text";
import { C, FONT, MONO } from "../theme";

/**
 * Escenas del vídeo 16:9: cada sección es una serie rápida de "beats" con composiciones distintas
 * (teléfono en 3D + explicación, zoom macro, pantalla partida y bento), siempre con un título grande
 * y 2–3 puntos que explican lo que se ve en ese momento.
 */
type Card = { media: Media; tag: string; points: string[]; focus?: number };
export type Beat = { sec: number } & (
  | { kind: "split"; phone: "left" | "right"; shot: "tilt" | "macro"; focus?: number; media: Media; tag: string; points: string[] }
  | { kind: "duo"; a: { media: Media; tag: string }; b: { media: Media; tag: string }; points: string[] }
  | { kind: "bento"; cards: Card[] }
);
export type WideDef = { kicker: string; title: string; beats: Beat[] };

/** Fundido cruzado entre beats (frames). */
const XB = 8;

export const beatsFrames = (def: WideDef, fps: number): number => def.beats.reduce((a, b) => a + Math.round(b.sec * fps), 0);

export const Explainer: React.FC<{ def: WideDef; accent: string }> = ({ def, accent }) => {
  const { fps } = useVideoConfig();
  let at = 0;
  return (
    <AbsoluteFill>
      {def.beats.map((b, i) => {
        const len = Math.round(b.sec * fps);
        const from = at;
        at += len;
        const last = i === def.beats.length - 1;
        return (
          <Sequence key={i} from={from} durationInFrames={last ? len : len + XB}>
            <BeatFrame len={last ? len : len + XB} first={i === 0} last={last}>
              <BeatView beat={b} def={def} accent={accent} first={i === 0} seconds={len / fps} />
            </BeatFrame>
          </Sequence>
        );
      })}
    </AbsoluteFill>
  );
};

/** Entrada con un leve empujón de zoom y salida en fundido rápido: corte dinámico entre beats. */
const BeatFrame: React.FC<{ len: number; first: boolean; last: boolean; children: React.ReactNode }> = ({ len, first, last, children }) => {
  const f = useCurrentFrame();
  const inO = first ? 1 : interpolate(f, [0, XB], [0, 1], { extrapolateRight: "clamp" });
  const outO = last ? 1 : interpolate(f, [len - XB, len], [1, 0], { extrapolateLeft: "clamp", extrapolateRight: "clamp" });
  const s = first ? 1 : interpolate(f, [0, XB * 2], [1.035, 1], { extrapolateRight: "clamp" });
  return <AbsoluteFill style={{ opacity: Math.min(inO, outO), transform: `scale(${s})` }}>{children}</AbsoluteFill>;
};

const BeatView: React.FC<{ beat: Beat; def: WideDef; accent: string; first: boolean; seconds: number }> = ({ beat, def, accent, first, seconds }) => {
  const f = useCurrentFrame();
  const { fps } = useVideoConfig();
  if (beat.kind === "split") {
    const textLeft = beat.phone === "right";
    return (
      <AbsoluteFill>
        <TextColumn def={def} accent={accent} first={first} tag={beat.tag} points={beat.points} x={textLeft ? 130 : 1000} width={800} />
        <div style={{ position: "absolute", top: 0, bottom: 0, left: textLeft ? 960 : 0, width: 960, display: "flex", alignItems: "center", justifyContent: "center" }}>
          {beat.shot === "macro" ? (
            <Macro media={beat.media} accent={accent} seconds={seconds} focus={beat.focus ?? 30} />
          ) : (
            <TiltPhone media={beat.media} accent={accent} seconds={seconds} dir={textLeft ? -1 : 1} />
          )}
        </div>
      </AbsoluteFill>
    );
  }
  if (beat.kind === "duo") {
    return (
      <AbsoluteFill>
        <TextColumn def={def} accent={accent} first={first} points={beat.points} x={110} width={640} titleSize={68} />
        {[beat.a, beat.b].map((p, i) => {
          const e = spring({ frame: f - 4 - i * 6, fps, config: { damping: 17, stiffness: 120 } });
          const rot = i === 0 ? 10 : -10;
          return (
            <div key={i} style={{ position: "absolute", top: 40, left: 790 + i * 540, width: 520, display: "flex", flexDirection: "column", alignItems: "center", gap: 18 }}>
              <Tag text={p.tag} accent={accent} size={30} delay={10 + i * 6} />
              <div style={{ transform: `perspective(2000px) translateY(${(1 - e) * 240}px) rotateY(${rot * e}deg) rotateX(2deg)`, opacity: Math.min(1, e * 1.4) }}>
                <PhoneMockup height={900} glow={accent}>
                  <MediaView media={p.media} seconds={seconds} />
                </PhoneMockup>
              </div>
            </div>
          );
        })}
      </AbsoluteFill>
    );
  }
  // Bento: la tarjeta activa se ilumina y el texto de la izquierda explica esa tarjeta.
  const len = Math.round(seconds * fps);
  const per = Math.floor(len / beat.cards.length);
  const active = Math.min(beat.cards.length - 1, Math.floor(f / per));
  const card = beat.cards[active];
  const three = beat.cards.length === 3;
  const W = 480;
  const H = 450;
  const G = 24;
  const slots = three
    ? [
        { x: 0, y: 0, w: W, h: H * 2 + G },
        { x: W + G, y: 0, w: W, h: H },
        { x: W + G, y: H + G, w: W, h: H },
      ]
    : [
        { x: 0, y: 0, w: W, h: H },
        { x: W + G, y: 0, w: W, h: H },
        { x: 0, y: H + G, w: W, h: H },
        { x: W + G, y: H + G, w: W, h: H },
      ];
  return (
    <AbsoluteFill>
      <Sequence from={active * per} layout="none" key={active}>
        <TextColumn def={def} accent={accent} first={first && active === 0} tag={card.tag} points={card.points} x={110} width={680} titleSize={74} />
      </Sequence>
      <div style={{ position: "absolute", left: 830, top: (1080 - (H * 2 + G)) / 2, width: W * 2 + G, height: H * 2 + G }}>
        {beat.cards.map((c, i) => {
          const e = spring({ frame: f - i * 5, fps, config: { damping: 16, stiffness: 130 } });
          const on = i === active;
          const hl = on ? spring({ frame: f - active * per, fps, config: { damping: 18, stiffness: 200 } }) : 0;
          const sl = slots[i];
          return (
            <div
              key={i}
              style={{
                position: "absolute",
                left: sl.x,
                top: sl.y,
                width: sl.w,
                height: sl.h,
                transform: `translateY(${(1 - e) * 120}px) scale(${0.9 + 0.1 * e + 0.025 * hl})`,
                opacity: Math.min(1, e * 1.4) * (on ? 1 : 0.5),
                zIndex: on ? 2 : 1,
              }}
            >
              <ScreenCard media={c.media} width={sl.w} height={sl.h} focus={c.focus ?? 0} seconds={seconds} accent={on ? accent : undefined} label={c.tag} />
            </div>
          );
        })}
      </div>
    </AbsoluteFill>
  );
};

const TextColumn: React.FC<{
  def: WideDef;
  accent: string;
  first: boolean;
  tag?: string;
  points: string[];
  x: number;
  width: number;
  titleSize?: number;
}> = ({ def, accent, first, tag, points, x, width, titleSize = 80 }) => {
  const f = useCurrentFrame();
  const { fps } = useVideoConfig();
  // El título solo se anima al entrar en la sección; en los beats siguientes ya está asentado.
  const tDelay = first ? 2 : -60;
  return (
    <div style={{ position: "absolute", left: x, top: 0, bottom: 0, width, display: "flex", flexDirection: "column", justifyContent: "center", gap: 24 }}>
      <Kicker text={def.kicker} accent={accent} size={26} delay={first ? 0 : -60} />
      <KineticText text={def.title} size={titleSize} accent={accent} delay={tDelay} stagger={2} />
      {tag ? <Tag text={tag} accent={accent} size={40} delay={first ? 12 : 2} live /> : null}
      <div style={{ display: "flex", flexDirection: "column", gap: 16, marginTop: 6 }}>
        {points.map((p, i) => {
          const s = spring({ frame: f - (first ? 18 : 6) - i * 5, fps, config: { damping: 18, stiffness: 170 } });
          return (
            <div key={p} style={{ display: "flex", alignItems: "center", gap: 18, opacity: s, transform: `translateX(${(1 - s) * -30}px)`, fontFamily: FONT, fontSize: 34, fontWeight: 600, color: C.text }}>
              <span style={{ width: 34, height: 34, borderRadius: 10, background: `${accent}26`, border: `2px solid ${accent}aa`, color: accent, fontSize: 22, fontWeight: 900, display: "flex", alignItems: "center", justifyContent: "center", flexShrink: 0 }}>✓</span>
              {p}
            </div>
          );
        })}
      </div>
    </div>
  );
};

/** Etiqueta de la función que se ve; con "live" lleva un punto que late (demo real en curso). */
const Tag: React.FC<{ text: string; accent: string; size: number; delay: number; live?: boolean }> = ({ text, accent, size, delay, live }) => {
  const f = useCurrentFrame();
  const { fps } = useVideoConfig();
  const p = spring({ frame: f - delay, fps, config: { damping: 16, stiffness: 190 } });
  const pulse = 0.55 + 0.45 * Math.abs(Math.sin(f / 12));
  return (
    <div style={{ alignSelf: "flex-start", display: "inline-flex", alignItems: "center", gap: size * 0.4, padding: `${size * 0.3}px ${size * 0.7}px`, borderRadius: size, background: `${accent}22`, border: `2px solid ${accent}aa`, fontFamily: FONT, fontWeight: 800, fontSize: size, color: C.text, opacity: p, transform: `translateY(${(1 - p) * 18}px)`, whiteSpace: "nowrap" }}>
      {live ? <span style={{ width: size * 0.32, height: size * 0.32, borderRadius: "50%", background: accent, opacity: pulse, boxShadow: `0 0 ${size * 0.4}px ${accent}` }} /> : null}
      {text}
    </div>
  );
};

const TiltPhone: React.FC<{ media: Media; accent: string; seconds: number; dir: number }> = ({ media, accent, seconds, dir }) => {
  const f = useCurrentFrame();
  const { fps } = useVideoConfig();
  const e = spring({ frame: f, fps, config: { damping: 17, stiffness: 110 } });
  const drift = interpolate(f, [0, seconds * fps], [0, 1]);
  return (
    <div style={{ transform: `perspective(2000px) translateX(${(1 - e) * dir * -200}px) rotateY(${dir * (12 + 4 * (1 - e)) + dir * 3 * drift}deg) rotateX(3deg) scale(${1 + 0.04 * drift})`, opacity: Math.min(1, e * 1.4) }}>
      <PhoneMockup height={960} glow={accent}>
        <MediaView media={media} seconds={seconds} />
      </PhoneMockup>
    </div>
  );
};

/** Zoom macro: el teléfono ampliado dentro de una "lente" con borde de acento. */
const Macro: React.FC<{ media: Media; accent: string; seconds: number; focus: number }> = ({ media, accent, seconds, focus }) => {
  const f = useCurrentFrame();
  const { fps } = useVideoConfig();
  const e = spring({ frame: f, fps, config: { damping: 18, stiffness: 120 } });
  const z = interpolate(f, [0, seconds * fps], [1.5, 1.65]) * (0.85 + 0.15 * e);
  return (
    <div style={{ position: "relative", width: 800, height: 940, borderRadius: 44, overflow: "hidden", border: `3px solid ${accent}99`, boxShadow: `0 30px 90px rgba(0,0,0,0.6), 0 0 60px ${accent}33`, background: "#06080c", opacity: Math.min(1, e * 1.5), transform: `scale(${0.92 + 0.08 * e})` }}>
      <div style={{ position: "absolute", left: "50%", top: "50%", transform: `translate(-50%, -50%) scale(${z})`, transformOrigin: `50% ${focus}%` }}>
        <PhoneMockup height={1000} glow={accent}>
          <MediaView media={media} seconds={seconds} />
        </PhoneMockup>
      </div>
      <div style={{ position: "absolute", top: 22, left: 26, fontFamily: MONO, fontSize: 20, fontWeight: 700, letterSpacing: 3, color: accent, background: "rgba(0,0,0,0.55)", padding: "6px 12px", borderRadius: 8 }}>● ZOOM</div>
    </div>
  );
};

/** Tarjeta bento: recorte de la pantalla del teléfono (lienzo 720x1640) a partir de "focus" px. */
const ScreenCard: React.FC<{ media: Media; width: number; height: number; focus: number; seconds: number; accent?: string; label: string }> = ({
  media,
  width,
  height,
  focus,
  seconds,
  accent,
  label,
}) => {
  const k = width / SCREEN_W;
  return (
    <div style={{ position: "relative", width, height, borderRadius: 28, overflow: "hidden", background: "#000", border: `2px solid ${accent ? `${accent}` : "rgba(255,255,255,0.12)"}`, boxShadow: accent ? `0 0 50px ${accent}55, 0 20px 60px rgba(0,0,0,0.6)` : "0 20px 60px rgba(0,0,0,0.5)" }}>
      <div style={{ position: "absolute", left: 0, top: -focus * k, width: SCREEN_W, height: 1640, transform: `scale(${k})`, transformOrigin: "0 0" }}>
        <MediaView media={media} seconds={seconds} />
      </div>
      <div style={{ position: "absolute", left: 0, right: 0, bottom: 0, padding: "40px 20px 16px", background: "linear-gradient(transparent, rgba(0,0,0,0.85))", fontFamily: FONT, fontWeight: 800, fontSize: 28, color: C.text }}>{label}</div>
    </div>
  );
};
