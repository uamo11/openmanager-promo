import React from "react";
import { AbsoluteFill, OffthreadVideo, Sequence, staticFile, useVideoConfig } from "remotion";
import { EmuClipId, PhoneClipId } from "../clips";
import { FALLBACKS, FallbackId } from "../fallbacks";
import { EMU_CLIPS } from "../generated/emuClips";
import { FrameSequence } from "./FrameSequence";

export type Media =
  | { kind: "phone"; clip: PhoneClipId; from?: number; to?: number; maxHold?: number }
  | { kind: "emu"; id: EmuClipId; fallback?: FallbackId; startAt?: number };

/** Un slot de emulador sin clip y sin animación de respaldo se omite del recorrido. */
export const isAvailable = (m: Media): boolean => m.kind === "phone" || Boolean(EMU_CLIPS[m.id]) || Boolean(m.fallback);

export const MediaView: React.FC<{ media: Media; seconds: number }> = ({ media, seconds }) => {
  const { fps } = useVideoConfig();
  if (media.kind === "phone") {
    return <FrameSequence clip={media.clip} from={media.from} to={media.to} maxHold={media.maxHold} fitSeconds={seconds} />;
  }
  const clip = EMU_CLIPS[media.id];
  if (clip) {
    // Tramo útil del clip: [startAt, endAt] lo marca el grabador del emulador.
    const end = Math.min(clip.duration, clip.endAt ?? clip.duration);
    const start = Math.max(0, Math.min(media.startAt ?? clip.startAt ?? 0, end - seconds - 0.1));
    const span = end - start;
    const MAX_RATE = 3;
    const video = (from: number, rate: number) => (
      <OffthreadVideo
        src={staticFile(clip.src)}
        muted
        trimBefore={Math.round(from * fps)}
        playbackRate={rate}
        style={{ width: "100%", height: "100%", objectFit: "cover" }}
      />
    );
    if (span / seconds <= MAX_RATE) {
      return <AbsoluteFill style={{ backgroundColor: "#000" }}>{video(start, Math.max(1, span / seconds))}</AbsoluteFill>;
    }
    // Demasiado largo incluso acelerado: corte en salto entre el arranque de la acción y su final.
    const firstFrames = Math.round(seconds * 0.45 * fps);
    const restSeconds = seconds - firstFrames / fps;
    return (
      <AbsoluteFill style={{ backgroundColor: "#000" }}>
        <Sequence durationInFrames={firstFrames}>{video(start, MAX_RATE)}</Sequence>
        <Sequence from={firstFrames}>{video(Math.max(start, end - restSeconds * MAX_RATE), MAX_RATE)}</Sequence>
      </AbsoluteFill>
    );
  }
  if (media.fallback) {
    const Fallback = FALLBACKS[media.fallback];
    return <Fallback seconds={seconds} />;
  }
  return <AbsoluteFill style={{ backgroundColor: "#000" }} />;
};
