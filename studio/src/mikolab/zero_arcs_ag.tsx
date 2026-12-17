import { Scene } from "./engine";
import { Cue } from "./zero_audio";

/** Arcs built by Antigravity (7-11). Add each finished arc here, e.g.
 *    import { ZERO_A07, A07 } from "./zero_arc07";
 *    export const AG_ARCS = { 7: { scenes: ZERO_A07, cues: A07 } };
 *  ZeroArcs.tsx merges this record, and Root.tsx then registers the composition "ZERO-A07" automatically. */
export const AG_ARCS: Record<number, { scenes: Scene[]; cues: Cue[] }> = {};
