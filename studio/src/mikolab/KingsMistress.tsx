import React from "react";
import { CalculateMetadataFunction, staticFile } from "remotion";
import { SceneReel, Timeline } from "./engine";
import { ACT1 } from "./km_act1";
import { ACT2 } from "./km_act2";
import { ACT3, ACT5, ACT6 } from "./km_act3";
import { MORE, patchScenes } from "./km_more";
import { MORE2, PATCH2 } from "./km_more2";
import { MORE3, PATCH3, ADD3, addBeats } from "./km_more3";
import { Beat } from "./engine";
import { buildPlan } from "./km_plan";
const mergeP = (...ps: Record<string, [number, number, Partial<Beat> | null][]>[]) => { const o: Record<string, [number, number, Partial<Beat> | null][]> = {}; for (const p of ps) for (const k of Object.keys(p)) o[k] = [...(o[k] ?? []), ...p[k]]; return o; };

/** "Why It Sucks to Be the King's Mistress (in Tudor England)" - full video, rendered act by act (fromLine..toLine). */
/** The scene list follows the Creative Director's shot plan (km_plan.tsx, 374 shots). BASE = every scene of the earlier passes
 *  (patched); buildPlan picks / re-times / re-frames the beats the plan uses and adds its new scenes. Scenes and beats the plan
 *  does not use (the old CALM_DROP list, superseded close-ups, black-sea warship, ...) are simply not in the result. */
const BASE = addBeats([...patchScenes([...ACT1, ...ACT2, ...ACT3, ...ACT5, ...ACT6], mergeP(PATCH2, PATCH3)), ...MORE, ...MORE2, ...MORE3], ADD3);
export const KM_SCENES = buildPlan(BASE);
type P = { fromLine: number; toLine: number };
export const KingsMistress: React.FC<P> = ({ fromLine, toLine }) => <SceneReel scenes={KM_SCENES} timeline="km/timeline.json" fromLine={fromLine} toLine={toLine} />;
export const kmMetadata: CalculateMetadataFunction<P> = async ({ props }) => {
  const tl: Timeline = await fetch(staticFile("km/timeline.json")).then((r) => r.json());
  const s = props.fromLine > 0 ? Math.max(0, tl.lines[props.fromLine].s - 0.12) : 0;
  const e = props.toLine < tl.lines.length ? tl.lines[props.toLine].s - 0.12 : tl.duration;
  return { durationInFrames: Math.max(1, Math.round((e - s) * 60)) };
};
