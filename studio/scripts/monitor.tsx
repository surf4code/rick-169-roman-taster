// SCENE MONITOR: checks every shot against its own narration line - who speaks, who is named, the mood, poses, holds,
// props and framing - so nothing on screen does something different from what the line says.
//   build: npx esbuild scripts/monitor.tsx --bundle --platform=node --outfile=<x>.cjs ... ; node <x>.cjs [--json]
import { KM_SCENES } from "../src/mikolab/KingsMistress";
import { wordTime, CAST } from "../src/mikolab/engine";
import { obstaclesFor, blocking } from "../src/mikolab/obstacles";
import fs from "fs";
const tl = JSON.parse(fs.readFileSync("public/km/timeline.json", "utf8"));
const startOf = (b: any) => { const L = tl.lines[Math.min(b.line, tl.lines.length - 1)]; const wt = b.atWord ? wordTime(tl, b.line, b.atWord) : null; return wt !== null ? wt - 0.1 : L.s + (b.at ?? 0) * (L.e - L.s) - 0.12; };
type Shot = { s: number; d: number; sc: any; bi: number; b: any };
const shots: Shot[] = [];
for (const sc of KM_SCENES) sc.beats.forEach((b: any, bi: number) => shots.push({ s: Math.max(0, startOf(b)), d: 0, sc, bi, b }));
shots.sort((a, b) => a.s - b.s);
shots.forEach((o, k) => (o.d = (k + 1 < shots.length ? shots[k + 1].s : tl.duration) - o.s));

const SAD = /\b(died|dies|dead|death|execut\w*|cry|cries|crying|tears|alone|lonely|nobody|hurt|use you up|cut(s)? you off|cut off|buried|sick|sweat\w*|fever|funeral|lost|takes your son|belongs to|forgot\w*|debts|broke|alone|hate|no one|out of my|sends? you|ruin\w*|disgrace\w*)\b/i;
const ANGRY = /\b(furious|angry|get out|out of my (court|sight)|rage|scandal|permission|shouts?)\b/i;
const MOOD_OVERRIDE: Record<number, string> = { 49: "", 168: "", 199: "" };   // happy / romantic lines whose words look sad
const LAUGHLINE = /\b(laugh\w*|giggl\w*|joke)\b/i;
const HAPPY_EXPR = new Set(["happy", "laugh", "grin", "love"]);
const HAPPY_ACT = new Set(["laugh", "giggle", "cheer", "dance", "sparkle", "heart"]);
const LEAD = (c: string) => /^(MARY|MARY_TEEN|MARY_CHILD|MARY_WIDOW|MARY_PREG|TODDLER_MARY)$/.test(c);
const NAMES: [RegExp, RegExp][] = [
  [/\bAnne\b/, /^ANNE/], [/\b(Henry|Henry's)\b(?! Carey)/, /^HENRY$/], [/\bMary Tudor\b|\bprincess\b/i, /^MARY_TUDOR/], [/\b(your father|Thomas Boleyn)\b/i, /^THOMAS/],
  [/\b(your mother|Elizabeth Howard)\b/i, /^ELIZABETH$/], [/\bGeorge\b/, /^GEORGE/], [/\bQueen Catherine\b|\bCatherine prays\b/, /^CATHERINE$/], [/\bFrancis\b/, /^FRANCIS/],
  [/\bLouis\b/, /^LOUIS/], [/\bClaude\b/, /^CLAUDE/], [/\bStafford\b/, /^STAFFORD/], [/\bWilliam Carey\b|\bCarey\b/, /^CAREY/], [/\bCromwell\b/, /^CROMWELL/],
  [/\bJane\b/, /^JANE/], [/\bBrandon\b/, /^BRANDON/],
];
const exprAt = (sc: any, bi: number) => { const m: Record<string, string> = {}; sc.actors.forEach((a: any) => (m[a.id] = a.expr ?? "neutral")); for (let k = 0; k <= bi; k++) Object.assign(m, sc.beats[k].expr ?? {}); return m; };
const actsOf = (b: any) => { const out: { id: string; do: string; at: number }[] = []; for (const [id, spec] of Object.entries(b.act ?? {})) for (const o of (Array.isArray(spec) ? spec : [spec]) as any[]) { const x = typeof o === "string" ? { do: o } : o; out.push({ id, do: x.do, at: x.at ?? 0 }); } return out; };
const visible = (sc: any, b: any): string[] => { const hide = new Set(b.hide ?? []); const main = sc.actors.filter((a: any) => !a.hide && !hide.has(a.id)).map((a: any) => a.id); const f = b.frame;
  if (f.kind === "close") return [f.a]; if (f.kind === "two") return [f.a, f.b]; if (f.kind === "ots") return [f.a, f.over]; return main; };
const issues: { sev: "HIGH" | "warn"; code: string; k: number; t: number; id: string; line: number; msg: string }[] = [];
const add = (sev: "HIGH" | "warn", code: string, k: number, msg: string) => { const o = shots[k]; issues.push({ sev, code, k, t: +o.s.toFixed(1), id: o.sc.id, line: o.b.line, msg }); };
shots.forEach((o, k) => {
  const { sc, b } = o, L = tl.lines[Math.min(b.line, tl.lines.length - 1)], text: string = L.text;
  if (sc.set === "black" || !sc.actors.length) return;
  const vis = visible(sc, b), cast = (id: string) => sc.actors.find((a: any) => a.id === id)?.cast ?? "", ex = exprAt(sc, o.bi), acts = actsOf(b);
  // 1. the character who speaks must be on screen
  if (L.speaker !== "NARRATOR") { const ok = vis.some((id) => CAST[cast(id)]?.speaker === L.speaker); if (!ok) add("HIGH", "SPEAKER_NOT_SHOWN", k, `${L.speaker} speaks "${text.slice(0, 40)}" but the shot shows ${vis.map(cast).join(", ")}`); }
  // 2. the lead's mood must match a sad / angry line
  const mood = b.line in MOOD_OVERRIDE ? MOOD_OVERRIDE[b.line] : SAD.test(text) ? "sad" : ANGRY.test(text) ? "angry" : "";
  if (mood && !LAUGHLINE.test(text)) for (const id of vis) { const c = cast(id); if (!LEAD(c)) continue;
    if (HAPPY_EXPR.has(ex[id])) add("HIGH", "LEAD_MOOD", k, `${mood} line but ${id} (${c}) looks "${ex[id]}": "${text.slice(0, 50)}"`);
    const ha = acts.find((a) => a.id === id && HAPPY_ACT.has(a.do)); if (ha) add("HIGH", "LEAD_MOOD", k, `${mood} line but ${id} does "${ha.do}"`); }
  if (mood) for (const id of vis) if (ex[id] === "love") add("HIGH", "BLUSH_ON_SAD", k, `${id} blushes ("love") on a ${mood} line`);
  // 3. a named person should be in the shot (unless it is an insert)
  if (L.speaker === "NARRATOR") for (const [re, cre] of NAMES) if (re.test(text) && !vis.some((id) => cre.test(cast(id))) && !sc.actors.some((a: any) => cre.test(a.cast) && !a.hide)) add("warn", "NAMED_NOT_SHOWN", k, `"${text.match(re)![0]}" is named but not in the scene`);
  // 4. two people never do the identical action at the same moment (the engine staggers these; reported for the record)
  const seen: Record<string, string> = {}; for (const a of acts) { const key = a.do + "@" + a.at.toFixed(1); if (seen[key] && vis.includes(a.id) && vis.includes(seen[key]) && !["walk", "bow", "curtsy", "pray", "kneel", "cheer", "clap"].includes(a.do)) add("warn", "TWIN_POSE", k, `${seen[key]} and ${a.id} both "${a.do}" at the same time`); seen[key] = a.id; }
  // 5. long shot with nobody doing anything
  if (o.d > 4.5 && !acts.length && !(b.frame.kind === "cam" && b.frame.cam1) && !b.overlay) add("warn", "STATIC", k, `${o.d.toFixed(1)} s with no action for anyone`);
  // 6. writing needs a desk
  const obs = obstaclesFor(sc.set, sc.setProps ?? {});
  for (const a of acts.filter((x) => x.do === "write")) { const A = sc.actors.find((x: any) => x.id === a.id); const P = A?.at ?? [0, 0, 0];
    const desk = obs.find((q: any) => P[0] > q.x0 - 0.1 && P[0] < q.x1 + 0.1 && q.z0 > P[2] - 0.2 && q.z0 < P[2] + 1.4 && q.h > 0.55 && q.h < 1.25); if (!desk) add("HIGH", "WRITE_NO_DESK", k, `${a.id} writes with no desk in front`); }
  // 8. people placed inside furniture (the engine pushes them out -> they jump / walks detour around things and people)
  if (o.bi === 0) for (const A of sc.actors) { if (A.hide || (A.at?.[1] ?? 0) > 0.2) continue; const [x, , z] = A.at;
    const hit = obs.find((q: any) => !q.plat && x > q.x0 + 0.05 && x < q.x1 - 0.05 && z > q.z0 + 0.05 && z < q.z1 - 0.05);   // truly inside (standing behind a desk / altar is fine)
    if (hit) add("HIGH", "INSIDE_PROP", k, `${A.id} at ${A.at.map((v: number) => v.toFixed(2)).join(",")} is inside the ${hit.name} [${[hit.x0, hit.x1, hit.z0, hit.z1].map((v: number) => v.toFixed(2)).join(",")}]`); }
  // 9. a walk whose straight line crosses furniture (the engine will detour - check it reads as intended)
  for (const a of actsOf(b).filter((x) => x.do === "walk")) { const A = sc.actors.find((x: any) => x.id === a.id); const spec = ([] as any[]).concat(b.act[a.id]).find((q: any) => q && q.do === "walk");
    if (A && spec?.to && blocking([A.at[0], A.at[2]], [spec.to[0], spec.to[2]], obs, 0)) add("warn", "WALK_DETOUR", k, `${a.id}'s walk to ${spec.to.map((v: number) => v.toFixed(1)).join(",")} crosses furniture (detour)`); }
  // 7. same framing twice in a row
  const p = shots[k - 1]; if (p && p.sc === sc && JSON.stringify(p.b.frame) === JSON.stringify(b.frame) && p.b.move === b.move) add("warn", "SAME_FRAMING", k, `same framing as the previous shot (${b.frame.kind})`);
});
const json = process.argv.includes("--json");
if (json) console.log(JSON.stringify(issues, null, 1));
else { const by: Record<string, number> = {}; issues.forEach((i) => (by[i.code] = (by[i.code] ?? 0) + 1));
  console.log(`MONITOR: ${shots.length} shots, ${issues.length} issues`, by);
  for (const i of issues.filter((x) => x.sev === "HIGH").concat(issues.filter((x) => x.sev !== "HIGH"))) console.log(`${i.sev.padEnd(4)} ${i.code.padEnd(17)} #${String(i.k).padEnd(3)} ${String(i.t).padStart(6)}s L${String(i.line).padEnd(3)} ${i.id.padEnd(14)} ${i.msg}`); }
