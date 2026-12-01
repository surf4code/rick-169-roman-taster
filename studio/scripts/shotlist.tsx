// prints the real shot list (after patches) of the King's Mistress: start, duration, set, scene id, line
import { KM_SCENES } from "../src/mikolab/KingsMistress";
import { wordTime } from "../src/mikolab/engine";
import fs from "fs";
const tl = JSON.parse(fs.readFileSync("public/km/timeline.json", "utf8"));
const startOf = (b: any) => { const L = tl.lines[Math.min(b.line, tl.lines.length - 1)]; const wt = b.atWord ? wordTime(tl, b.line, b.atWord) : null; return wt !== null ? wt - 0.1 : L.s + (b.at ?? 0) * (L.e - L.s) - 0.12; };
const flat: any[] = [];
const bad: string[] = [];
for (const sc of KM_SCENES) sc.beats.forEach((b: any, bi: number) => { if (b.atWord && wordTime(tl, b.line, b.atWord) === null) bad.push(`${sc.id} L${b.line} "${b.atWord}"`); flat.push({ s: Math.max(0, startOf(b)), id: sc.id, set: sc.set, line: b.line, kind: b.frame.kind }); });
flat.sort((a, b) => a.s - b.s);
const out = flat.map((f, k) => ({ ...f, d: (k + 1 < flat.length ? flat[k + 1].s : tl.duration) - f.s }));
for (const o of out) console.log(`${o.s.toFixed(2).padStart(7)} ${o.d.toFixed(2).padStart(5)} ${o.d < 0.7 ? "!!" : o.d > 5 ? "LG" : "  "} L${String(o.line).padEnd(3)} ${o.set.padEnd(8)} ${o.id}`);
let runs: any[] = [], cur: any = null; for (const o of out) { if (cur && cur.set === o.set) cur.d += o.d; else { cur = { set: o.set, s: o.s, d: o.d }; runs.push(cur); } }
console.log("BEATS", out.length, "tiny", out.filter((o) => o.d < 0.7).length, "long>5", out.filter((o) => o.d > 5).length, "avg", (tl.duration / out.length).toFixed(2));
console.log("RUNS>12", runs.filter((r) => r.d > 12).map((r) => `${r.set}@${r.s.toFixed(0)}:${r.d.toFixed(0)}s`).join(" "));
console.log("BAD WORDS", bad.join(" | "));
