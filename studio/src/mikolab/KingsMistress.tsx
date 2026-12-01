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
const mergeP = (...ps: Record<string, [number, number, Partial<Beat> | null][]>[]) => { const o: Record<string, [number, number, Partial<Beat> | null][]> = {}; for (const p of ps) for (const k of Object.keys(p)) o[k] = [...(o[k] ?? []), ...p[k]]; return o; };

/** "Why It Sucks to Be the King's Mistress (in Tudor England)" - full video, rendered act by act (fromLine..toLine). */
/** Miko clarity pass: no jumps to another place just for a 1-2 s close-up of someone already in the scene */
const CALM_DROP = new Set(["aman", "french", "names", "unaware", "husbandshrug", "princess", "hlaugh", "songs", "afraid", "georgelaughs", "memfr", "memhere", "dadsmile", "useyou", "smoke", "charm", "nickname", "bff", "gossip", "secretprice", "count", "ason", "hiswife", "widow", "georgearrest", "mind", "fashion", "cousin", "men", "takeback", "early", "rehearse", "hairshirt", "braggart", "invite", "promo", "howards", "worth"]);
export const KM_SCENES = addBeats([...patchScenes([...ACT1, ...ACT2, ...ACT3, ...ACT5, ...ACT6], mergeP(PATCH2, PATCH3)), ...MORE, ...MORE2, ...MORE3].filter((sc) => !CALM_DROP.has(sc.id)), ADD3);
type P = { fromLine: number; toLine: number };
export const KingsMistress: React.FC<P> = ({ fromLine, toLine }) => <SceneReel scenes={KM_SCENES} timeline="km/timeline.json" fromLine={fromLine} toLine={toLine} />;
export const kmMetadata: CalculateMetadataFunction<P> = async ({ props }) => {
  const tl: Timeline = await fetch(staticFile("km/timeline.json")).then((r) => r.json());
  const s = props.fromLine > 0 ? Math.max(0, tl.lines[props.fromLine].s - 0.12) : 0;
  const e = props.toLine < tl.lines.length ? tl.lines[props.toLine].s - 0.12 : tl.duration;
  return { durationInFrames: Math.max(1, Math.round((e - s) * 60)) };
};
