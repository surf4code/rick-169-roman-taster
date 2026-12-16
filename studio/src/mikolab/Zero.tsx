import React from "react";
import { SceneReel } from "./engine";
import { ZERO_SCENES } from "./zero_scenes";

/** ZERO - the first minute (0:00-0:59), King's Mistress pipeline: SceneReel + zero scenes + v8_2 word timeline. Audio is muxed in CI. */
export const Zero60: React.FC = () => <SceneReel scenes={ZERO_SCENES} timeline="zero/timeline.json" minShot={0.85} noSplit />;
