/** ZERO audio cue helpers (shared by ZeroArcs.tsx and the Antigravity arc files).
 *  f: "vo" = the arc's voice slice, "auto" = its auto-foley layer, "bgm:<name>" = public/zero/bgm/<name>.m4a, else public/zero/sfx/<f>.m4a.
 *  s/e: start/end seconds (relative to the arc), v: volume (1 = file level), fin/fout: fade seconds, from: seconds into the file, rate, loop. */
export type Cue = { f: string; s: number; e: number; v: number; fin?: number; fout?: number; from?: number; rate?: number; loop?: boolean };
export const C = (f: string, s: number, e: number, v: number, o: Partial<Cue> = {}): Cue => ({ f, s, e, v, ...o });
/** a crowd laughing = one laugh recording layered at different speeds / offsets */
export const crowdLaugh = (s: number, e: number, v: number): Cue[] => [0, 0.35, 0.8, 1.2, 1.7, 2.1, 2.6, 3.3, 4.0, 4.6, 5.3, 6.1, 6.8, 7.5, 8.3].filter((o) => s + o < e - 0.5)
  .map((o, i) => C("laugh", s + o, Math.min(e, s + o + 2.4 / (0.82 + (i % 5) * 0.09)), v * (0.55 + (i % 3) * 0.2), { rate: 0.82 + (i % 5) * 0.09, fout: 0.4 }));
