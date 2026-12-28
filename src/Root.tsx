import React from "react";
import { Composition } from "remotion";
import { Promo, totalFrames } from "./Promo";
import { PromoV2, totalV2Frames } from "./PromoV2";
import { PromoV3, totalV3Frames } from "./PromoV3";
import { PromoV4, totalV4Frames } from "./PromoV4";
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
    <Composition
      id="OpenManager-V2-16x9"
      component={PromoV2}
      defaultProps={{ fmt: "landscape" as const }}
      durationInFrames={totalV2Frames("landscape")}
      fps={FPS}
      width={1920}
      height={1080}
    />
    <Composition
      id="OpenManager-V2-Short-9x16"
      component={PromoV2}
      defaultProps={{ fmt: "portrait" as const }}
      durationInFrames={totalV2Frames("portrait")}
      fps={FPS}
      width={1080}
      height={1920}
    />
    <Composition
      id="OpenManager-V3-16x9"
      component={PromoV3}
      defaultProps={{ fmt: "landscape" as const }}
      durationInFrames={totalV3Frames("landscape")}
      fps={FPS}
      width={1920}
      height={1080}
    />
    <Composition
      id="OpenManager-V3-Short-9x16"
      component={PromoV3}
      defaultProps={{ fmt: "portrait" as const }}
      durationInFrames={totalV3Frames("portrait")}
      fps={FPS}
      width={1080}
      height={1920}
    />
    <Composition
      id="OpenManager-V4-16x9"
      component={PromoV4}
      defaultProps={{ fmt: "landscape" as const }}
      durationInFrames={totalV4Frames("landscape")}
      fps={FPS}
      width={1920}
      height={1080}
    />
    <Composition
      id="OpenManager-V4-Short-9x16"
      component={PromoV4}
      defaultProps={{ fmt: "portrait" as const, lang: "en" as const }}
      durationInFrames={totalV4Frames("portrait")}
      fps={FPS}
      width={1080}
      height={1920}
    />
    <Composition
      id="OpenManager-V4-Short-9x16-ZH"
      component={PromoV4}
      defaultProps={{ fmt: "portrait" as const, lang: "zh" as const }}
      durationInFrames={totalV4Frames("portrait")}
      fps={FPS}
      width={1080}
      height={1920}
    />
  </>
);
