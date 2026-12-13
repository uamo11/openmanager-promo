import React, { useMemo } from "react";
import { AbsoluteFill, Img, staticFile, useCurrentFrame, useVideoConfig } from "remotion";
import { buildTimeline, PhoneClipId } from "../clips";

const XFADE = 0.1;

/**
 * Reproduce un clip PNG del teléfono. Si se indica fitSeconds, la línea de tiempo se acelera lo
 * justo para que el clip entero quepa en ese tiempo (nunca se ralentiza).
 */
export const FrameSequence: React.FC<{
  clip: PhoneClipId;
  from?: number;
  to?: number;
  fitSeconds?: number;
  maxHold?: number;
}> = ({ clip, from, to, fitSeconds, maxHold }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const tl = useMemo(() => buildTimeline(clip, { from, to, maxHold }), [clip, from, to, maxHold]);
  const speed = fitSeconds ? Math.max(1, tl.total / fitSeconds) : 1;
  const t = Math.min((frame / fps) * speed, tl.total - 0.001);
  let i = 0;
  while (i + 1 < tl.starts.length && tl.starts[i + 1] <= t) i++;
  const fadeIn = i > 0 ? Math.min(1, (t - tl.starts[i]) / (XFADE * speed)) : 1;
  const img: React.CSSProperties = { position: "absolute", inset: 0, width: "100%", height: "100%", objectFit: "cover" };
  return (
    <AbsoluteFill style={{ backgroundColor: "#000" }}>
      {i > 0 && fadeIn < 1 ? <Img src={staticFile(tl.srcs[i - 1])} style={img} /> : null}
      <Img src={staticFile(tl.srcs[i])} style={{ ...img, opacity: fadeIn }} />
      {/* Precarga del siguiente frame */}
      {i + 1 < tl.srcs.length ? <Img src={staticFile(tl.srcs[i + 1])} style={{ ...img, opacity: 0 }} /> : null}
    </AbsoluteFill>
  );
};
