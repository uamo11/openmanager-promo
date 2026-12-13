import React from "react";
import { AbsoluteFill, OffthreadVideo, staticFile, useVideoConfig } from "remotion";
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
    // Si lo que queda tras el salto no llena el slot, se adelanta el inicio para no acabar en negro.
    const startAt = Math.max(0, Math.min(media.startAt ?? clip.startAt ?? 0, clip.duration - seconds - 0.2));
    const rate = Math.min(2.5, Math.max(1, (clip.duration - startAt) / seconds));
    return (
      <AbsoluteFill style={{ backgroundColor: "#000" }}>
        <OffthreadVideo
          src={staticFile(clip.src)}
          muted
          trimBefore={Math.round(startAt * fps)}
          playbackRate={rate}
          style={{ width: "100%", height: "100%", objectFit: "cover" }}
        />
      </AbsoluteFill>
    );
  }
  if (media.fallback) {
    const Fallback = FALLBACKS[media.fallback];
    return <Fallback seconds={seconds} />;
  }
  return <AbsoluteFill style={{ backgroundColor: "#000" }} />;
};
