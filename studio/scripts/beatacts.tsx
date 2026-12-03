// dumps every beat's on-screen ACTIONS for the sound crew (tools/km_cues.py auto-foley): one JSON row per action
//   { t, id, set, line, frame, actor, cast, gown, do, prop }   t = seconds into the video when the action starts
import { KM_SCENES } from "../src/mikolab/KingsMistress";
import { wordTime, CAST } from "../src/mikolab/engine";
import fs from "fs";
const tl = JSON.parse(fs.readFileSync("public/km/timeline.json", "utf8"));
const startOf = (b: any) => { const L = tl.lines[Math.min(b.line, tl.lines.length - 1)]; const wt = b.atWord ? wordTime(tl, b.line, b.atWord) : null; return wt !== null ? wt - 0.1 : L.s + (b.at ?? 0) * (L.e - L.s) - 0.12; };
const rows: any[] = [];
for (const sc of KM_SCENES) sc.beats.forEach((b: any) => {
  const t0 = Math.max(0, startOf(b)), hide = new Set(b.hide ?? []);
  for (const [id, spec] of Object.entries(b.act ?? {})) {
    const a = sc.actors.find((x: any) => x.id === id); if (!a || a.hide || hide.has(id)) continue;
    const c = CAST[a.cast]; const gown = c?.fig?.outfit === "gown";
    for (const s of (Array.isArray(spec) ? spec : [spec]) as any[]) {
      const o = typeof s === "string" ? { do: s } : s;
      rows.push({ t: +(t0 + (o.at ?? 0)).toFixed(2), id: sc.id, set: sc.set, line: b.line, frame: b.frame.kind, actor: id, cast: a.cast, gown, do: o.do, prop: o.prop ?? null, walk: o.walk ?? null });
    }
  }
});
rows.sort((a, b) => a.t - b.t);
console.log(JSON.stringify(rows));
