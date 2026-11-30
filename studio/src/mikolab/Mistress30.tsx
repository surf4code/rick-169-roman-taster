import React from "react";
import { AbsoluteFill, Audio, Sequence, staticFile, useCurrentFrame, useVideoConfig, delayRender, continueRender } from "remotion";
import { ThreeCanvas } from "@remotion/three";
import { MK, Grain, RimDefs } from "./kit";
import { MikoHead, Beard, Sleeve, Mitten } from "./chars";
import { RomanBust, Baby, RomanHair } from "./roman";
import { SetCam } from "./sets";
import { TudorManorSet, TudorRoomSet, Sleeper as BedSleeper } from "./tudor";
import { TudorFigure, tudorArm } from "./tudorchars";

/**
 * "Why It Sucks to Be the King's Mistress (in Tudor England)" - first 30 s.
 * Bernard script + Miko look + Miko camera grammar measured on 7 videos (shot ~1.9 s, 43% static, 40% push-in at ~2%/s,
 * moves EASE-OUT: fast start that settles). Voice: Gemini TTS, line timings from vo_timing.json. SFX mixed separately.
 */
const I = MK.ink;
if (typeof document !== "undefined" && !(document as any).__mikoNum) {
  (document as any).__mikoNum = true;
  const h = delayRender("MikoNum font");
  const ff = new FontFace("MikoNum", `url(${staticFile("fonts/Poppins-Bold.ttf")})`, { weight: "700" });
  ff.load().then((f) => { (document as any).fonts.add(f); continueRender(h); }).catch(() => continueRender(h));
}
type V3 = [number, number, number];
const ss = (x: number) => { const k = Math.min(1, Math.max(0, x)); return k * k * (3 - 2 * k); };
const easeOut = (x: number) => { const k = Math.min(1, Math.max(0, x)); return 1 - Math.pow(1 - k, 3); };
const lerp = (a: number, b: number, u: number) => a + (b - a) * u;
const lerp3 = (a: V3, b: V3, u: number): V3 => [lerp(a[0], b[0], u), lerp(a[1], b[1], u), lerp(a[2], b[2], u)];
// smooth blink: lid closes in 80 ms, holds 40 ms, opens in 160 ms; each character has its own rhythm
const lidAt = (t: number, seed: number) => {
  const per = 2.9 + (seed % 5) * 0.37, x = ((t + seed * 1.37) % per) - (per - 0.3);
  if (x < 0) return 0;
  return x < 0.08 ? ss(x / 0.08) : x < 0.12 ? 1 : 1 - ss((x - 0.12) / 0.16);
};
const hash = (i: number) => { const x = Math.sin(i * 127.1 + 311.7) * 43758.5453; return x - Math.floor(x); };
// eyes dart to a new point every ~1-1.6 s with a quick ease-out saccade, then hold
const gazeAt = (t: number, seed: number, amp = 0.05): [number, number] => {
  const T = 1.05 + (seed % 3) * 0.28, v = (t + seed) / T, i = Math.floor(v);
  const g = (k: number): [number, number] => [(hash(k * 3 + seed) - 0.5) * 2 * amp, (hash(k * 7 + seed * 2) - 0.5) * amp];
  const a = g(i - 1), b = g(i), e = easeOut(Math.min(1, ((v - i) * T) / 0.14));
  return [lerp(a[0], b[0], e), lerp(a[1], b[1], e)];
};
const EYE = (t: number, seed: number, amp?: number) => ({ lid: lidAt(t, seed), gaze: gazeAt(t, seed, amp) });
const pulse = (t: number, at: number, w = 0.12) => ss(1 - Math.abs(t - at) / w);
const sub = (a: V3, b: V3): V3 => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
const dot = (a: V3, b: V3) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const cross = (a: V3, b: V3): V3 => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const norm = (a: V3): V3 => { const l = Math.hypot(a[0], a[1], a[2]) || 1; return [a[0] / l, a[1] / l, a[2] / l]; };
const project = (cam: SetCam, P: V3) => {
  const f = norm(sub(cam.look, cam.pos)), r = norm(cross(f, [0, 1, 0])), u = cross(r, f);
  const v = sub(P, cam.pos), z = dot(v, f), th = Math.tan(((cam.fov ?? 32) / 2) * Math.PI / 180);
  return { x: 640 + (dot(v, r) / (z * th * (16 / 9))) * 640, y: 360 - (dot(v, u) / (z * th)) * 360, ppu: 360 / (z * th) };
};
const Anchored: React.FC<{ cam: SetCam; at: V3; h: number; canon: { cx: number; foot: number; r: number }; children: React.ReactNode }> = ({ cam, at, h, canon, children }) => {
  const p = project(cam, at); const k = (h * p.ppu) / 6.15 / canon.r;
  return <g transform={`translate(${p.x} ${p.y}) scale(${k}) translate(${-canon.cx} ${-canon.foot})`}>{children}</g>;
};
const cr = (p0: number, p1: number, p2: number, p3: number, t: number) => 0.5 * (2 * p1 + (-p0 + p2) * t + (2 * p0 - 5 * p1 + 4 * p2 - p3) * t * t + (-p0 + 3 * p1 - 3 * p2 + p3) * t * t * t);
const spline = (pts: V3[], u: number): V3 => {
  const n = pts.length - 1, f = Math.min(n - 1e-6, Math.max(0, u * n)), i = Math.floor(f), t = f - i;
  const P = (k: number) => pts[Math.max(0, Math.min(n, k))];
  return [0, 1, 2].map((a) => cr(P(i - 1)[a], P(i)[a], P(i + 1)[a], P(i + 2)[a], t)) as V3;
};

const GlowWord: React.FC<{ x: number; y: number; text: string; size: number; t: number; at: number; small?: string; until?: number }> = ({ x, y, text, size, t, at, small, until }) => {
  const a = ss((t - at) / 0.16) * (until ? 1 - ss((t - until) / 0.25) : 1); if (a <= 0) return null;
  return (
    <g transform={`translate(${x} ${y}) scale(${1 + 0.18 * (1 - a)})`} opacity={a}>
      <text textAnchor="middle" fontFamily="MikoNum, Poppins, 'Arial Black', sans-serif" fontWeight={700} fontSize={size} fill="#FFFEFC" filter="url(#mGlow)">{text}</text>
      {small && <text y={size * 0.45} textAnchor="middle" fontFamily="MikoNum, Poppins, Arial, sans-serif" fontWeight={700} fontSize={size * 0.32} fill="#F2EEF6">{small}</text>}
    </g>
  );
};
const Pool: React.FC<{ x: number; y: number; rx: number; ry: number; color: string; o: number }> = (p) => (
  <ellipse cx={p.x} cy={p.y} rx={p.rx} ry={p.ry} fill={p.color} opacity={p.o} filter="url(#mPool)" style={{ mixBlendMode: "screen" }} />
);

// cast (library + Tudor outfits)
const FATHER = { build: 1.32, legs: "#2a2a34", outfit: "doublet" as const, color: ["#2E3A30", "#243028"] as [string, string], accent: "#C9A24A", hair: "flatcap" as const, hairColor: "#15121C" };
const FATHER_HEAD = (t: number, extra: object = {}) => ({ eyes: "half" as const, ...EYE(t, 2), brows: "flat" as const, mouth: "flat" as const, curl: false as const, shape: "box" as const, under: <Beard color="#6a4a3a" seed={7} />, light: { fill: ["#FFF2E8", "#E6D6D6"] as [string, string], angle: 0 }, ...extra });
const MIDWIFE = { build: 1.25, under: "#B89A7A", outfit: "gown" as const, color: ["#8A6A54", "#7A5A46"] as [string, string], accent: "#E8DCCC", hair: "coif" as const };
const GIRL_YOU = { build: 0.84, outfit: "gown" as const, color: ["#6E8FB8", "#5C7AA6"] as [string, string], accent: "#E8DCCC", hair: "girl" as const, hairColor: "#7A4A2A" };
const GIRL_ANNE = { build: 0.84, outfit: "gown" as const, color: ["#7A3A4A", "#6A2E3E"] as [string, string], accent: "#E8DCCC", hair: "girl" as const, hairColor: "#22161A" };

/** people lying in bed, tucked in (front-on, Miko style): shoulders, the blanket pulled up to the chest with a body bump
 * under it for each person, the turned-down sheet, arms resting on top. Heads are drawn by the caller AFTER this
 * (layer "body"), arms after the heads would cover the chin, so arms are part of this layer and sit below the chin line. */
type Sleeper = { x: number; y: number; r: number; gown: string; skin?: string; seed: number };
const hull = (pts: [number, number][]) => {
  const P = [...pts].sort((a, b) => a[0] - b[0] || a[1] - b[1]); if (P.length < 3) return P;
  const cr = (o: number[], a: number[], b: number[]) => (a[0] - o[0]) * (b[1] - o[1]) - (a[1] - o[1]) * (b[0] - o[0]);
  const lo: [number, number][] = [], up: [number, number][] = [];
  for (const p of P) { while (lo.length >= 2 && cr(lo[lo.length - 2], lo[lo.length - 1], p) <= 0) lo.pop(); lo.push(p); }
  for (const p of [...P].reverse()) { while (up.length >= 2 && cr(up[up.length - 2], up[up.length - 1], p) <= 0) up.pop(); up.push(p); }
  return [...lo.slice(0, -1), ...up.slice(0, -1)];
};
/** someone lying on their back along the four-poster (head on the pillow at z~0.55, feet toward z~2.5), seen in perspective */
const LyingInBed: React.FC<{ cam: SetCam; x: number; gown: string; t: number; seed: number; belly?: number }> = ({ cam, x, gown, t, seed, belly = 0 }) => {
  const br = Math.sin(t * 2.0 + seed) * 0.012;
  const prof: [number, number, number][] = [[0.82, 1.1 + br, 0.3], [1.15, 1.17 + br + belly * 0.4, 0.33], [1.45, 1.2 + belly + br, 0.34], [1.75, 1.14, 0.3], [2.1, 1.1, 0.24], [2.45, 1.12, 0.2]];
  const segs = prof.map(([z, y, w]) => [project(cam, [x - w, 1.0, z]), project(cam, [x + w, 1.0, z]), project(cam, [x, y, z])]);
  const sil = hull(segs.flat().map((p) => [p.x, p.y] as [number, number]));
  const sw = Math.max(2, segs[0][2].ppu * 0.014);
  const ridge = segs.map((q) => q[2]);
  const sh = project(cam, [x, 1.08, 0.72]), s0 = project(cam, [x - 0.42, 1.12, 0.82]), s1 = project(cam, [x + 0.42, 1.12, 0.82]);
  const hand = (sd: number) => project(cam, [x + sd * 0.14, 1.2 + belly * 0.8, 1.3]);
  const elbow = (sd: number) => project(cam, [x + sd * 0.34, 1.12, 1.1]);
  const shoulder = (sd: number) => project(cam, [x + sd * 0.26, 1.1, 0.84]);
  return (<g>
    <ellipse cx={sh.x} cy={sh.y} rx={sh.ppu * 0.3} ry={sh.ppu * 0.12} fill={gown} stroke={I} strokeWidth={sw} />
    <path d={"M " + sil.map((p) => `${p[0]} ${p[1]}`).join(" L ") + " Z"} fill="#A8343C" stroke={I} strokeWidth={sw} strokeLinejoin="round" />
    <path d={"M " + ridge.map((p) => `${p.x} ${p.y}`).join(" L ")} fill="none" stroke="#C24A50" strokeWidth={sw * 1.4} strokeLinecap="round" opacity={0.6} />
    <path d={`M ${s0.x} ${s0.y} L ${s1.x} ${s1.y}`} stroke="#F2ECE2" strokeWidth={sh.ppu * 0.09} strokeLinecap="round" />
    {[-1, 1].map((sd) => { const a = shoulder(sd), e = elbow(sd), h = hand(sd); return (<g key={sd}><Sleeve pts={[[a.x, a.y], [e.x, e.y], [h.x, h.y]]} w={h.ppu * 0.1} fill={gown} /><Mitten x={h.x} y={h.y} r={h.ppu * 0.06} fill="#FFF0E6" arc={sd > 0 ? 300 : 240} /></g>); })}
  </g>);
};
const TuckedIn: React.FC<{ who: Sleeper[]; t: number; depth?: number }> = ({ who, t, depth = 3.4 }) => {
  const xs = who.map((w) => w.x), r0 = Math.max(...who.map((w) => w.r));
  const x0 = Math.min(...xs) - 2.0 * r0, x1 = Math.max(...xs) + 2.0 * r0;
  const sy = Math.max(...who.map((w) => w.y + 1.05 * w.r)), bot = sy + depth * r0, sw = Math.max(2.5, r0 * 0.06);
  const breathe = (w: Sleeper) => Math.sin(t * 2.2 + w.seed) * 0.03 * w.r;
  // blanket top edge with a bump per body
  let top = `M ${x0} ${sy + 0.1 * r0}`;
  who.forEach((w) => { top += ` L ${w.x - 1.5 * w.r} ${sy + 0.05 * r0} Q ${w.x} ${sy - 0.25 * w.r - breathe(w)} ${w.x + 1.5 * w.r} ${sy + 0.05 * r0}`; });
  top += ` L ${x1} ${sy + 0.1 * r0}`;
  return (<g>
    {who.map((w) => <path key={"sh" + w.seed} d={`M ${w.x - 1.35 * w.r} ${sy + 0.2 * w.r} Q ${w.x - 1.3 * w.r} ${w.y + 0.62 * w.r} ${w.x} ${w.y + 0.6 * w.r} Q ${w.x + 1.3 * w.r} ${w.y + 0.62 * w.r} ${w.x + 1.35 * w.r} ${sy + 0.2 * w.r} Z`} fill={w.gown} stroke={I} strokeWidth={sw} strokeLinejoin="round" />)}
    <path d={`${top} L ${x1 + 0.7 * r0} ${bot} L ${x0 - 0.7 * r0} ${bot} Z`} fill="#9A3038" stroke={I} strokeWidth={sw} strokeLinejoin="round" />
    {who.map((w) => <path key={"fold" + w.seed} d={`M ${w.x - 0.9 * w.r} ${sy + 1.2 * w.r} Q ${w.x - 0.2 * w.r} ${sy + 2.0 * w.r} ${w.x - 0.5 * w.r} ${bot} M ${w.x + 1.0 * w.r} ${sy + 1.0 * w.r} Q ${w.x + 1.3 * w.r} ${sy + 2.2 * w.r} ${w.x + 0.9 * w.r} ${bot}`} fill="none" stroke="#6E1C24" strokeWidth={sw * 0.8} strokeLinecap="round" opacity={0.75} />)}
    <path d={`${top.replace(/^M ([\d.-]+) ([\d.-]+)/, (_m, a, b) => `M ${a} ${+b - 0.32 * r0}`)} L ${x1} ${sy + 0.42 * r0} L ${x0} ${sy + 0.42 * r0} Z`} fill="#F2ECE2" stroke={I} strokeWidth={sw} strokeLinejoin="round" />
    {who.map((w) => [-1, 1].map((sd) => {
      const fid = sd > 0 ? Math.sin(t * 3 + w.seed) * 0.06 * w.r : 0;
      const p0: [number, number] = [w.x + sd * 1.15 * w.r, w.y + 0.85 * w.r], p1: [number, number] = [w.x + sd * 1.45 * w.r, sy + 0.55 * w.r], p2: [number, number] = [w.x + sd * 0.6 * w.r + fid, sy + 0.45 * w.r];
      return (<g key={w.seed + "a" + sd}><Sleeve pts={[p0, p1, p2]} w={0.42 * w.r} fill={w.gown} /><Mitten x={p2[0]} y={p2[1]} r={0.24 * w.r} fill={w.skin ?? "#FFF0E6"} arc={sd > 0 ? 200 : 340} /></g>);
    }))}
  </g>);
};
/** arm for a TudorFigure (canon cx 640, cy 340, r 42): relaxed -> hands on hips (hips 0..1); swing while walking */
const figArm = (sd: -1 | 1, t: number, seed: number, hips = 0, swing = 0, turn = 0, build = 1.32): [number, number][] => {
  const r = 42, rest = tudorArm(sd, 640, 340, r, build, turn), idle = Math.sin(t * 1.8 + seed + sd) * 1.4, sw = swing * sd;
  const relaxed: [number, number][] = [rest[0], [rest[1][0] + sw * 0.5, rest[1][1]], [rest[2][0] + sw + idle * 0.4, rest[2][1] + idle]];
  const onHip: [number, number][] = [rest[0], [rest[1][0] + sd * 0.38 * r, rest[1][1] - 0.05 * r], [rest[2][0] - sd * 0.02 * r, 340 + 2.62 * r]];
  return relaxed.map((q, k) => [lerp(q[0], onHip[k][0], hips), lerp(q[1], onHip[k][1], hips)] as [number, number]);
};

type Shot = { id: string; from: number; to: number; set: "manor" | "room"; path?: SetCam[]; cam0?: SetCam; cam1?: SetCam; ease?: "out" | "inout" | "static"; blur?: number; punch?: number; door?: (t: number) => number; sleepers?: (t: number) => BedSleeper[];
  draw: (t: number, u: number, cam: SetCam) => React.ReactNode };

const ROOM_WIDE0: SetCam = { pos: [0.4, 1.75, 8.4], look: [0.4, 1.45, 0], fov: 40 };
const SHOTS: Shot[] = [
  // S1 0.00-4.65 Miko-style opening: fast drone run over the fields into the manor, push into the lit birth-room window
  { id: "S1", from: 0, to: 140, set: "manor", blur: 0.5,
    path: [
      { pos: [0, 3.2, 30], look: [0, 4.0, -30], fov: 55 },
      { pos: [0.6, 3.6, 12], look: [0, 4.6, -30], fov: 52 },
      { pos: [0, 5.0, -6], look: [0, 5.3, -28], fov: 46 },
      { pos: [0, 5.4, -20], look: [0, 5.4, -28], fov: 42 },
      { pos: [0, 5.4, -25.2], look: [0, 5.4, -28], fov: 40 },
    ],
    draw: (t) => (<>
      <GlowWord x={640} y={250} text="NORFOLK, ENGLAND" size={64} t={t} at={0.5} small="AROUND 1500" until={2.7} />
      <rect x={0} y={0} width={1280} height={720} fill="#FFD8A0" opacity={Math.max(0, (t - 4.25) / 0.4) * 0.8} />
    </>) },
  // S2 4.65-8.31 the birth room: wide, mother in bed, midwife by the bed, father near the door (ease-out push)
  { id: "S2", from: 140, to: 249, set: "room", blur: 0.7, sleepers: (t) => [{ x: 0, len: 1.8, belly: 0.11, w: 1.15, gown: "#E8DCCC", breath: 1 + 0.04 * Math.sin(t * 2.0) }], cam0: ROOM_WIDE0, cam1: { pos: [0.1, 1.7, 7.4], look: [0.1, 1.4, 0], fov: 40 }, ease: "out",
    draw: (t, _u, cam) => (<>
      <Pool x={860} y={400} rx={260} ry={200} color="#ffb070" o={0.18} />
      {(() => { const m = project(cam, [-2.3, 1.19, 0.66]); return (<>
        <g filter="url(#mRimWarm)" transform={`translate(${m.x} ${m.y}) rotate(-8)`}><MikoHead cx={0} cy={0} r={m.ppu * 0.2} look={-0.12} eyes="half" {...EYE(t, 5)} brows="sad" mouth="flat" curl={false} shape="egg" light={{ fill: ["#FFF2EC", "#E8DCE2"] }} hair={<RomanHair kind="coif" />} /></g></>); })()}
      <Anchored cam={cam} at={[-0.7, 0, 2.2]} h={1.55} canon={{ cx: 640, foot: 556, r: 42 }}>
        <g filter="url(#mRimWarm)"><TudorFigure cx={640} cy={340} r={42} turn={-0.18} {...MIDWIFE} head={{ eyes: "half" as const, ...EYE(t, 3, 0.03), brows: "raised", mouth: "smile", curl: false, shape: "egg", light: { fill: ["#FFF0E6", "#E8D8D6"] } }}
          armL={[tudorArm(-1, 640, 340, 42, 1.25, -0.18)[0], [597, 432 + Math.sin(t * 3) * 2], [622 + Math.sin(t * 3) * 2, 452 + Math.sin(t * 3) * 2.5]]} armR={[tudorArm(1, 640, 340, 42, 1.25, -0.18)[0], [683, 432 + Math.sin(t * 3) * 2], [658 + Math.sin(t * 3) * 2, 452 + Math.sin(t * 3) * 2.5]]}
          holding={<Baby x={640 + Math.sin(t * 3) * 2} y={446 + Math.sin(t * 3) * 2.5} r={20} />} /></g>
      </Anchored>
    </>) },
  // S3 8.31-9.86 "The midwife holds you up," close, baby raised into the firelight (punch-in)
  { id: "S3", from: 249, to: 296, set: "room", blur: 6, cam0: { pos: [-0.2, 1.55, 4.6], look: [-0.9, 1.4, 1.5], fov: 38 }, cam1: { pos: [-0.25, 1.55, 4.3], look: [-0.9, 1.4, 1.5], fov: 38 }, ease: "out",
    draw: (t) => (<>
      <Pool x={900} y={420} rx={300} ry={260} color="#ffa860" o={0.25} />
      <g filter="url(#mRimWarm)">
        {(() => { const lift = 50 * (1 - easeOut(t / 0.55)), bx = 640 + Math.sin(t * 5) * 6 * ss(t / 0.6), by = 200 + lift + Math.sin(t * 10) * 3 * ss(t / 0.6); return (<g>
          <RomanBust cx={640} cy={470} r={118} turn={0} {...MIDWIFE} head={{ eyes: "open" as const, lid: lidAt(t, 3) * 0.9, gaze: [0, -0.07], brows: "raised", mouth: "smile", mouthScale: 1.2, curl: false, shape: "egg", look: -0.18, light: { fill: ["#FFF0E6", "#E8D8D6"] } }} />
          {[[-1, 540], [1, 740]].map(([sd, sx]) => {
            const d = `M ${sx} 640 C ${640 + sd * 190} 560 ${640 + sd * 175} ${by + 120} ${bx + sd * 66} ${by + 22}`;
            return (<g key={sd}><path d={d} stroke={I} strokeWidth={50} strokeLinecap="round" fill="none" /><path d={d} stroke="#8A6A54" strokeWidth={38} strokeLinecap="round" fill="none" /></g>);
          })}
          <Baby x={bx} y={by} r={70} eyes="closed" cry={t > 0.1 ? 1 : 0} t={t} />
          {[-1, 1].map((sd) => <circle key={sd} cx={bx + sd * 66} cy={by + 22} r={21} fill="#FFF0E6" stroke={I} strokeWidth={6} />)}
        </g>); })()}
      </g>
      {/* crying lines */}
      {t > 0.1 && [0, 1, 2].map((k) => <path key={k} d={`M ${715 + k * 16} ${150 - k * 8} l ${16 + k * 4} ${-14 - k * 4}`} stroke="#FFFFFF" strokeWidth={6} strokeLinecap="round" opacity={0.8 * (0.6 + 0.4 * Math.sin(t * 14 + k))} />)}
    </>) },
  // S4 9.86-12.88 father in the doorway: looks, turns, walks out (static, then he moves)
  { id: "S4", from: 296, to: 386, set: "room", blur: 1.5, door: (t) => t < 2.75 ? ss((t - 2.05) / 0.4) : 1 - ss((t - 2.75) / 0.14), cam0: { pos: [5.0, 1.6, 4.3], look: [6.6, 1.3, 0.6], fov: 38 }, cam1: { pos: [5.0, 1.6, 4.3], look: [6.6, 1.3, 0.6], fov: 38 }, ease: "static",
    draw: (t, _u, cam) => {
      const leave = ss((t - 1.6) / 1.2);
      return (<>
        <Anchored cam={cam} at={[5.9 + leave * 1.3, 0, 1.5 - leave * 1.25]} h={1.75} canon={{ cx: 640, foot: 556, r: 42 }}>
          <g filter="url(#mRimWarm)" opacity={1 - ss((t - 2.5) / 0.3)}><TudorFigure cx={640} cy={340} r={42} turn={lerp(-0.45, 0.6, ss((t - 1.3) / 0.35))} {...FATHER} stride={Math.sin(t * 9) * leave * (1 - leave * 0.3)}
            head={FATHER_HEAD(t, { brows: t < 1.2 ? "raised" : "angry", mouth: t < 1.2 ? "o" : "frown", eyes: t < 1.2 ? "open" : "half", lid: Math.max(lidAt(t, 2), pulse(t, 1.2)), gaze: [lerp(-0.06, 0.06, ss((t - 1.25) / 0.2)), 0] })}
            armL={figArm(-1, t, 2, ss((t - 0.9) / 0.3) * (1 - ss((t - 1.5) / 0.25)), Math.sin(t * 9) * 7 * leave)} armR={figArm(1, t, 2, ss((t - 0.9) / 0.3) * (1 - ss((t - 1.5) / 0.25)), -Math.sin(t * 9) * 7 * leave)} /></g>
        </Anchored>
      </>);
    } },
  // S5 12.88-14.29 "You're a girl." punch-in on the baby, GIRL lands
  { id: "S5", from: 386, to: 429, set: "room", blur: 9, punch: 0.08, cam0: { pos: [0.3, 1.2, 4.0], look: [0.6, 1.0, 1.0], fov: 38 }, cam1: { pos: [0.3, 1.2, 3.8], look: [0.6, 1.0, 1.0], fov: 38 }, ease: "out",
    draw: (t) => (<>
      <Pool x={640} y={420} rx={340} ry={260} color="#ffb070" o={0.25} />
      <g filter="url(#mRimWarm)"><Baby x={640} y={470} r={150} eyes="open" lid={Math.max(1 - ss((t - 0.35) / 0.22), lidAt(t, 4))} gaze={[0, lerp(0.06, 0, ss((t - 0.35) / 0.4))]} /></g>
      <GlowWord x={640} y={175} text="GIRL" size={120} t={t} at={0.12} />
    </>) },
  // S6 14.29-16.95 Thomas Boleyn at his desk with coins, pleased with himself
  { id: "S6", from: 429, to: 509, set: "room", blur: 2.5, cam0: { pos: [3.6, 1.5, 4.8], look: [4.9, 1.1, 1.4], fov: 38 }, cam1: { pos: [3.7, 1.5, 4.4], look: [4.9, 1.1, 1.4], fov: 38 }, ease: "out",
    draw: (t, _u, cam) => (<>
      <Pool x={900} y={380} rx={200} ry={180} color="#ffc070" o={0.3} />
      <Anchored cam={cam} at={[4.3, 0, 2.15]} h={1.75} canon={{ cx: 640, foot: 556, r: 42 }}>
        <g filter="url(#mRimWarm)"><TudorFigure cx={640} cy={340} r={42} turn={0.35} {...FATHER} head={FATHER_HEAD(t, { eyes: "sly", mouth: "smirk", brows: "raised" })}
          armR={[[672, 404], [700, 432 + Math.sin(t * 5) * 1.5], [720 + Math.sin(t * 5) * 5, 450 + Math.cos(t * 5) * 2]]} armL={figArm(-1, t, 2, 1, 0, 0.35)} /></g>
      </Anchored>
      <GlowWord x={420} y={160} text="THOMAS BOLEYN" size={46} t={t} at={0.25} />
    </>) },
  // S7 16.95-21.31 the baby in the cradle; S7b 21.31-23.03 INVESTMENT with a swinging price tag
  { id: "S7", from: 509, to: 691, set: "room", blur: 3, cam0: { pos: [1.2, 1.35, 3.9], look: [1.1, 0.55, 2.0], fov: 38 }, cam1: { pos: [1.15, 1.3, 3.5], look: [1.1, 0.55, 2.0], fov: 38 }, ease: "out",
    draw: (t, _u, cam) => {
      const p = project(cam, [1.12, 0.66, 2.1]);
      const tagIn = ss((t - 4.36) / 0.3), swing = Math.sin((t - 4.36) * 5) * 10 * Math.exp(-(t - 4.36) * 1.5);
      return (<>
        <Pool x={p.x + 260} y={p.y} rx={260} ry={200} color="#ffa860" o={0.28} />
        <g filter="url(#mRimWarm)"><Baby x={p.x} y={p.y - p.ppu * 0.05} r={p.ppu * 0.15} eyes="open" {...EYE(t, 6, 0.04)} /></g>
        {tagIn > 0 && (
          <g transform={`translate(${p.x + 250} 45) rotate(${swing}) scale(${tagIn})`}>
            <path d="M 0 0 L 0 50" stroke="#E8DCC0" strokeWidth={4} transform="scale(1 3.6)" />
            <g transform="translate(0 130)">
            <path d="M -60 50 L 60 50 L 80 90 L 60 130 L -60 130 Z" fill="#E8D4A8" stroke={I} strokeWidth={6} strokeLinejoin="round" />
            <circle cx={62} cy={90} r={7} fill={I} />
            <text x={-5} y={102} textAnchor="middle" fontFamily="Georgia, serif" fontWeight={700} fontSize={34} fill="#3A2418">£ ?</text>
            </g>
          </g>
        )}
        <GlowWord x={560} y={600} text="INVESTMENT" size={96} t={t} at={4.36} />
      </>);
    } },
  // S8 23.03-26.35 a year later: two cradles, ANNE arrives
  { id: "S8", from: 691, to: 791, set: "room", blur: 2.5, cam0: { pos: [1.7, 1.5, 4.9], look: [1.5, 0.5, 2.3], fov: 38 }, cam1: { pos: [1.65, 1.45, 4.5], look: [1.5, 0.5, 2.3], fov: 38 }, ease: "out",
    draw: (t, _u, cam) => {
      const a = project(cam, [1.12, 0.66, 2.1]), b = project(cam, [1.97, 0.66, 2.55]);
      return (<>
        <Pool x={b.x + 200} y={b.y} rx={260} ry={200} color="#ffa860" o={0.25} />
        <g filter="url(#mRimWarm)">
          <Baby x={a.x} y={a.y - a.ppu * 0.05} r={a.ppu * 0.15} eyes="open" lid={lidAt(t, 4)} gaze={[lerp(0, 0.07, ss((t - 1.0) / 0.3)), 0]} />
          <g transform={`translate(0 ${-20 * (1 - easeOut(t / 0.4))})`}><Baby x={b.x} y={b.y - b.ppu * 0.05} r={b.ppu * 0.15} eyes="closed" cry={t > 1.05 ? 1 : 0} t={t} /></g>
        </g>
        <GlowWord x={b.x} y={b.y - b.ppu * 0.45} text="ANNE" size={64} t={t} at={0.9} />
        <GlowWord x={a.x} y={a.y - a.ppu * 0.42} text="YOU" size={44} t={t} at={1.6} />
      </>);
    } },
  // S9 26.35-28.90 the two girls share a bed (a few years on)
  { id: "S9", from: 791, to: 867, set: "room", blur: 2, sleepers: (t) => [{ x: -0.45, len: 1.25, w: 0.72, gown: GIRL_YOU.color[0], breath: 1 + 0.05 * Math.sin(t * 2.4) }, { x: 0.45, len: 1.2, w: 0.72, gown: GIRL_ANNE.color[0], breath: 1 + 0.05 * Math.sin(t * 2.4 + 1.3) }], cam0: { pos: [-2.3, 1.75, 3.25], look: [-2.3, 1.05, 0.55], fov: 38 }, cam1: { pos: [-2.3, 1.72, 3.0], look: [-2.3, 1.05, 0.55], fov: 38 }, ease: "out",
    draw: (t, _u, cam) => {
      const L = project(cam, [-2.75, 1.19, 0.66]), R = project(cam, [-1.85, 1.19, 0.66]);
      return (<g filter="url(#mRimWarm)">
        <g transform={`translate(${L.x} ${L.y}) rotate(-8)`}><MikoHead cx={0} cy={0} r={L.ppu * 0.2} eyes="open" {...EYE(t, 7)} brows="flat" mouth="flat" curl={false} light={{ fill: ["#FFF2EC", "#E8DCE2"] }} hair={<RomanHair kind="girl" color="#7A4A2A" />} /></g>
        <g transform={`translate(${R.x} ${R.y}) rotate(8)`}><MikoHead cx={0} cy={0} r={R.ppu * 0.2} eyes="sly" {...EYE(t, 8)} brows="raised" mouth="smirk" curl={false} light={{ fill: ["#FFF2EC", "#E8DCE2"] }} hair={<RomanHair kind="girl" color="#22161A" />} /></g>
        <GlowWord x={(L.x + R.x) / 2} y={L.y - L.ppu * 0.55} text="SHARE A BED" size={44} t={t} at={1.3} />
      </g>);
    } },
  // S10 28.90-29.90 a tutor, quick insert
  { id: "S10", from: 867, to: 897, set: "room", blur: 7, punch: 0.05, cam0: { pos: [-3.2, 1.9, 3.6], look: [-4.2, 2.4, 0], fov: 38 }, cam1: { pos: [-3.2, 1.9, 3.4], look: [-4.2, 2.4, 0], fov: 38 }, ease: "out",
    draw: (t) => (<g filter="url(#mRimCool)">
      <RomanBust cx={640} cy={410} r={130} turn={0.15} build={0.86} outfit="robe" color={["#2A2430", "#221E28"]} accent="#C9A24A" hair="flatcap" hairColor="#15121C"
        head={{ eyes: "half", brows: "raised", mouth: "flat", curl: false, shape: "box", light: { fill: ["#F2EEF6", "#D8D2E2"] }, ...EYE(t, 11, 0.04) }}
        holding={<g transform={`translate(0 ${Math.sin(t * 4) * 3}) rotate(-8 640 640)`}><rect x={560} y={590} width={170} height={110} rx={6} fill="#7A3A2A" stroke={I} strokeWidth={6} /><rect x={575} y={600} width={140} height={90} fill="#E8DCC0" />
          <Sleeve pts={[[470, 720], [500, 680], [556, 640]]} w={44} fill="#221E28" /><Mitten x={562} y={636} r={24} fill="#F2EEF6" arc={300} />
          <Sleeve pts={[[810, 720], [790, 690], [734, 620 - ss(t / 0.5) * 18]]} w={44} fill="#221E28" /><Mitten x={728} y={616 - ss(t / 0.5) * 18} r={24} fill="#F2EEF6" arc={240} /></g>} />
    </g>) },
  // S11 29.90-31.69 "and eventually, a man." - a crowned silhouette fills the bright doorway, two small heads in the foreground
  { id: "S11", from: 897, to: 951, set: "room", blur: 2, door: (t) => easeOut(t / 0.5), cam0: { pos: [3.4, 1.35, 5.2], look: [7.2, 1.5, 0.2], fov: 40 }, cam1: { pos: [3.45, 1.35, 4.9], look: [7.2, 1.5, 0.2], fov: 40 }, ease: "out",
    draw: (t, _u, cam) => {
      return (<>
        <Anchored cam={cam} at={[7.25, 0, 0.12]} h={1.95} canon={{ cx: 640, foot: 556, r: 42 }}>
          <g opacity={ss((t - 0.2) / 0.3)}><TudorFigure cx={640} cy={340} r={42} build={1.5} outfit="doublet" color={["#1A1420", "#120E18"]} accent="#2A2030" hair="crown" hairColor="#120E18" royal={{ gown: "#16101C", fur: "#2A2030" }}
            head={{ eyes: "none", brows: "none", mouth: "none", curl: false, shape: "box", ink: "#0E0A12", light: { fill: ["#1A1420", "#120E18"] } }} legs="#1A1420" shoes="#0E0A12" skin="#1A1420" ink="#0E0A12" /></g>
        </Anchored>
        <g filter="url(#mFg)">
          <ellipse cx={250} cy={820} rx={190} ry={110} fill="#2a1e2a" stroke={I} strokeWidth={8} />
          <ellipse cx={470} cy={850} rx={175} ry={100} fill="#2a1e2a" stroke={I} strokeWidth={8} />
          <MikoHead cx={250} cy={640} r={120} eyes="none" brows="none" mouth="none" curl={false} light={{ fill: ["#3a2a3a", "#2a1e2a"] }} hair={undefined} />
          <MikoHead cx={470} cy={680} r={110} eyes="none" brows="none" mouth="none" curl={false} light={{ fill: ["#3a2a3a", "#2a1e2a"] }} />
        </g>
      </>);
    } },
  // S12 31.69-34.60 "Nobody asks what you think." deadpan close-up, static
  { id: "S12", from: 951, to: 1038, set: "room", blur: 8, cam0: { pos: [-1.0, 1.4, 4.4], look: [-2.0, 1.4, 0.5], fov: 38 }, cam1: { pos: [-1.0, 1.4, 4.4], look: [-2.0, 1.4, 0.5], fov: 38 }, ease: "static",
    draw: (t) => (<>
      <Pool x={980} y={380} rx={280} ry={240} color="#ffa860" o={0.22} />
      <g filter="url(#mRimWarm)" transform={`translate(0 ${Math.sin(t * 2.1) * 2.5})`}><RomanBust cx={640} cy={380} r={140} turn={-0.05} {...GIRL_YOU}
        arms={<g><Sleeve pts={[[505, 560], [560, 650], [700, 640]]} w={58} fill={GIRL_YOU.color[1]} /><Mitten x={712} y={632} r={30} fill="#FFF2EC" arc={200} />
          <Sleeve pts={[[775, 560], [730, 655], [585, 650]]} w={58} fill={GIRL_YOU.color[0]} /><Mitten x={575} y={646} r={30} fill="#FFF2EC" arc={330} /></g>} head={{ eyes: "half" as const, ...EYE(t, 9), brows: "flat", mouth: "flat", curl: false, shape: "egg", look: 0.02, light: { fill: ["#FFF2EC", "#E6DAE2"] } }} /></g>
    </>) },
];

const ShotView: React.FC<{ shot: Shot }> = ({ shot }) => {
  const frame = useCurrentFrame();
  const { fps, width: W, height: H } = useVideoConfig();
  const t = frame / fps, dur = (shot.to - shot.from) / 30, u = Math.min(1, t / dur);
  let cam: SetCam;
  if (shot.path) {
    const e = u < 0.82 ? u * 0.86 / 0.82 : 0.86 + 0.14 * easeOut((u - 0.82) / 0.18);
    cam = { pos: spline(shot.path.map((c) => c.pos), e), look: spline(shot.path.map((c) => c.look), e), fov: lerp(shot.path[0].fov ?? 40, shot.path[shot.path.length - 1].fov ?? 40, e) };
  } else {
    const e = shot.ease === "static" ? 0 : shot.ease === "out" ? easeOut(u * 1.6) : ss(u);
    cam = { pos: lerp3(shot.cam0!.pos, shot.cam1!.pos, e), look: lerp3(shot.cam0!.look, shot.cam1!.look, e), fov: shot.cam0!.fov };
  }
  const punch = shot.punch ? 1 + shot.punch * easeOut(t / 0.35) : 1;
  return (
    <AbsoluteFill style={{ background: "#000", transform: `scale(${punch})` }}>
      <div style={{ position: "absolute", inset: 0, filter: `blur(${(shot.blur ?? 1) * (W / 1280)}px) saturate(0.92)` }}>
        <ThreeCanvas width={W} height={H} gl={{ antialias: true }} camera={{ fov: 40, near: 0.1, far: 220 }}>
          {shot.set === "manor" ? <TudorManorSet cam={cam} /> : <TudorRoomSet cam={cam} fire={1 + 0.12 * Math.sin(t * 9) + 0.06 * Math.sin(t * 23)} door={shot.door ? shot.door(t) : 0} sleepers={shot.sleepers ? shot.sleepers(t) : undefined} />}
        </ThreeCanvas>
      </div>
      <svg width={W} height={H} viewBox="0 0 1280 720" style={{ position: "absolute", inset: 0 }}>
        <defs>
          <RimDefs id="mRimWarm" dx={4} dy={-2} color="#FFC878" strength={0.95} halo={5} edge={2.2} />
          <RimDefs id="mRimCool" dx={-4} dy={-1} color="#C8D4FF" strength={0.85} halo={5} edge={1.8} />
          <filter id="mGlow" x="-50%" y="-50%" width="200%" height="200%"><feGaussianBlur stdDeviation="7" result="b" /><feMerge><feMergeNode in="b" /><feMergeNode in="b" /><feMergeNode in="SourceGraphic" /></feMerge></filter>
          <filter id="mPool" x="-50%" y="-50%" width="200%" height="200%"><feGaussianBlur stdDeviation="40" /></filter>
          <filter id="mFg" x="-30%" y="-30%" width="160%" height="160%"><feGaussianBlur stdDeviation="12" /></filter>
          <filter id="mSoft"><feGaussianBlur stdDeviation="0.5" /></filter>
          <radialGradient id="mVig" cx="0.5" cy="0.5" r="0.75"><stop offset="0.58" stopColor="#000" stopOpacity="0" /><stop offset="1" stopColor="#0a0408" stopOpacity="0.5" /></radialGradient>
        </defs>
        <g filter="url(#mSoft)">{shot.draw(t, u, cam)}</g>
        <rect x={0} y={0} width={1280} height={720} fill="url(#mVig)" />
        <Grain seed={(frame % 6) + 1} amount={0.045} />
        <rect x={0} y={0} width={1280} height={45} fill="#000" /><rect x={0} y={675} width={1280} height={45} fill="#000" />
      </svg>
    </AbsoluteFill>
  );
};

export const Mistress30: React.FC<{ withAudio?: boolean }> = ({ withAudio = true }) => {
  const { fps } = useVideoConfig();
  const f = (x: number) => Math.round((x / 30) * fps);
  return (
    <AbsoluteFill style={{ background: "#000" }}>
      {SHOTS.map((s) => <Sequence key={s.id} from={f(s.from)} durationInFrames={f(s.to) - f(s.from)}><ShotView shot={s} /></Sequence>)}
      {withAudio && <Audio src={staticFile("audio/mistress30_mix.wav")} />}
    </AbsoluteFill>
  );
};
