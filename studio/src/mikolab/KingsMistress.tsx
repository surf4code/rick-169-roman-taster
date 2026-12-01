import React from "react";
import { CalculateMetadataFunction, staticFile } from "remotion";
import { SceneReel, Timeline } from "./engine";
import { ACT1 } from "./km_act1";
import { ACT2 } from "./km_act2";
import { ACT3, ACT5, ACT6 } from "./km_act3";
import { MORE, patchScenes } from "./km_more";

/** "Why It Sucks to Be the King's Mistress (in Tudor England)" - full video, rendered act by act (fromLine..toLine). */
export const KM_SCENES = [...patchScenes([...ACT1, ...ACT2, ...ACT3, ...ACT5, ...ACT6]), ...MORE];
type P = { fromLine: number; toLine: number };
export const KingsMistress: React.FC<P> = ({ fromLine, toLine }) => <SceneReel scenes={KM_SCENES} timeline="km/timeline.json" fromLine={fromLine} toLine={toLine} />;
export const kmMetadata: CalculateMetadataFunction<P> = async ({ props }) => {
  const tl: Timeline = await fetch(staticFile("km/timeline.json")).then((r) => r.json());
  const s = props.fromLine > 0 ? Math.max(0, tl.lines[props.fromLine].s - 0.12) : 0;
  const e = props.toLine < tl.lines.length ? tl.lines[props.toLine].s - 0.12 : tl.duration;
  return { durationInFrames: Math.max(1, Math.round((e - s) * 60)) };
};
