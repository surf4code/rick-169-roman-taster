import { Scene } from "./engine";
import { Cue } from "./zero_audio";
import { ZERO_A07, A07 } from "./zero_arc07";
import { ZERO_A08, A08 } from "./zero_arc08";
import { ZERO_A09, A09 } from "./zero_arc09";
import { ZERO_A10, A10 } from "./zero_arc10";
import { ZERO_A11, A11 } from "./zero_arc11";

/** Arcs built by Antigravity (7-11). Add each finished arc here, e.g.
 *    import { ZERO_A07, A07 } from "./zero_arc07";
 *    export const AG_ARCS = { 7: { scenes: ZERO_A07, cues: A07 } };
 *  ZeroArcs.tsx merges this record, and Root.tsx then registers the composition "ZERO-A07" automatically. */
export const AG_ARCS: Record<number, { scenes: Scene[]; cues: Cue[] }> = {
  7: { scenes: ZERO_A07, cues: A07 },
  8: { scenes: ZERO_A08, cues: A08 },
  9: { scenes: ZERO_A09, cues: A09 },
  10: { scenes: ZERO_A10, cues: A10 },
  11: { scenes: ZERO_A11, cues: A11 },
};
