import React from "react";
import { Composition } from "remotion";
import { Promo, totalFrames } from "./Promo";
import { FPS } from "./theme";

export const RemotionRoot: React.FC = () => (
  <>
    <Composition
      id="OpenManager-16x9"
      component={Promo}
      defaultProps={{ fmt: "landscape" as const }}
      durationInFrames={totalFrames("landscape")}
      fps={FPS}
      width={1920}
      height={1080}
    />
    <Composition
      id="OpenManager-Short-9x16"
      component={Promo}
      defaultProps={{ fmt: "portrait" as const }}
      durationInFrames={totalFrames("portrait")}
      fps={FPS}
      width={1080}
      height={1920}
    />
  </>
);
