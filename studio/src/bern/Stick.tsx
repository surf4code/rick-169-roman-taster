import React from "react";
import { Img, staticFile, interpolate, Easing } from "remotion";
import HEADS from "../../public/bern/heads/heads.json";

/** Bernard-style figure: thin black stick body + big AI head glued to the neck joint.
 *  Angles in degrees. Limb angle 0 = hanging straight down; positive = swings toward the facing side.
 *  Elbow/knee = extra bend relative to the upper segment (elbow bends forward, knee bends backward). */
export type Limb = [number, number];
export type Pose = {
  lean: number;            // spine tilt (deg, + = toward facing side)
  armF: Limb; armB: Limb;  // front / back arm [shoulder, elbow]
  legF: Limb; legB: Limb;  // front / back leg [hip, knee]
  tilt: number;            // head tilt (deg)
  sit?: number;            // 0..1 lowers the pelvis (sitting / crouching)
  bob?: number;            // px of vertical bounce (scaled)
};

export const P = {
  stand: { lean: 0, armF: [18, 14], armB: [-16, 12], legF: [4, 0], legB: [-4, 0], tilt: 0 } as Pose,
  wave: { lean: -2, armF: [105, 60], armB: [-16, 12], legF: [4, 0], legB: [-4, 0], tilt: -4 } as Pose,
  waveB: { lean: -2, armF: [100, 30], armB: [-16, 12], legF: [4, 0], legB: [-4, 0], tilt: -2 } as Pose,
  point: { lean: 2, armF: [85, 0], armB: [-16, 12], legF: [4, 0], legB: [-4, 0], tilt: 2 } as Pose,
  hipsHands: { lean: 0, armF: [40, -95], armB: [-40, 95], legF: [6, 0], legB: [-6, 0], tilt: -3 } as Pose,
  headHands: { lean: 4, armF: [150, 120], armB: [140, 115], legF: [4, 0], legB: [-4, 0], tilt: 6 } as Pose,
  shrug: { lean: 0, armF: [60, -70], armB: [-60, 70], legF: [5, 0], legB: [-5, 0], tilt: 5 } as Pose,
  holdOut: { lean: 3, armF: [70, 25], armB: [55, 30], legF: [4, 0], legB: [-4, 0], tilt: 3 } as Pose,
  sit: { lean: -4, armF: [35, 40], armB: [25, 45], legF: [85, -85], legB: [80, -80], tilt: 0, sit: 1 } as Pose,
  sad: { lean: 6, armF: [10, 6], armB: [-10, 6], legF: [3, 0], legB: [-3, 0], tilt: 10 } as Pose,
};

/** Walk cycle (phase in cycles). */
export const walkPose = (ph: number, amt = 1): Pose => {
  const s = Math.sin(ph * Math.PI * 2), c = Math.cos(ph * Math.PI * 2);
  return {
    lean: 3 * amt, tilt: 1.5 * s * amt,
    legF: [24 * s * amt, -Math.max(0, -c) * 30 * amt - 6 * amt],
    legB: [-24 * s * amt, -Math.max(0, c) * 30 * amt - 6 * amt],
    armF: [14 - 26 * s * amt, 22], armB: [-14 + 26 * s * amt, 22],
    bob: Math.abs(c) * 6 * amt,
  };
};

const L = (a: number, b: number, t: number) => a + (b - a) * t;
const LL = (a: Limb, b: Limb, t: number): Limb => [L(a[0], b[0], t), L(a[1], b[1], t)];
export const mix = (a: Pose, b: Pose, t: number): Pose => ({
  lean: L(a.lean, b.lean, t), tilt: L(a.tilt, b.tilt, t), sit: L(a.sit ?? 0, b.sit ?? 0, t), bob: L(a.bob ?? 0, b.bob ?? 0, t),
  armF: LL(a.armF, b.armF, t), armB: LL(a.armB, b.armB, t), legF: LL(a.legF, b.legF, t), legB: LL(a.legB, b.legB, t),
});

/** Keyframed pose track: [[frame, pose], ...] eased in/out between keys. */
export const track = (f: number, keys: [number, Pose][]): Pose => {
  if (f <= keys[0][0]) return keys[0][1];
  for (let i = 0; i < keys.length - 1; i++) {
    const [f0, p0] = keys[i], [f1, p1] = keys[i + 1];
    if (f <= f1) return mix(p0, p1, interpolate(f, [f0, f1], [0, 1], { easing: Easing.inOut(Easing.cubic) }));
  }
  return keys[keys.length - 1][1];
};

/** Expression index: 1 neutral, 2 talking, 3 happy, 4 sad, 5 shocked, 6 crying. While talking the mouth
 *  flaps between the base face and the open-mouth face on an irregular 4-8 frame rhythm (60 fps). */
const OPEN: Record<number, number> = { 1: 2, 3: 2, 4: 5, 5: 2, 6: 5, 2: 1 };
export const talkFace = (f: number, base: number, talking: boolean, seed = 0) => {
  if (!talking) return base;
  const r = (n: number) => { const x = Math.sin((n + seed * 31) * 12.9898) * 43758.5453; return x - Math.floor(x); };
  let k = 0, acc = 0;
  while (acc <= f) { acc += 4 + Math.floor(r(k) * 5); k++; }
  return k % 2 ? OPEN[base] ?? 2 : base;
};

type HeadMeta = { w: number; h: number; neck: [number, number] };

export const Stick: React.FC<{
  f: number;            // frame (for idle motion)
  x: number; y: number; // foot (ground) point
  size: number;         // body length neck->feet in px (adult ~330 at full-body wide shot)
  head: string;         // head id, e.g. "G6"
  expr?: number;        // 1..6
  talking?: boolean;
  face?: 1 | -1;        // 1 = faces left (heads are drawn facing left), -1 = faces right
  pose: Pose;
  headScale?: number;   // head height / body length (Bernard adult ~0.62, kid ~0.8)
  seed?: number;
  stroke?: number;
  seatY?: number;             // sit ON something real: pelvis rests at this y (bed, couch, bench); legs hang from it
  rim?: boolean;              // light halo under the black lines (dark scenes)
  hold?: React.ReactNode;     // drawn at the front hand (prop: can, ticket, baby...)
  holdBack?: React.ReactNode; // drawn at the back hand (suitcase...)
}> = ({ f, x, y, size: B, head: headIn, expr = 1, talking = false, face = 1, pose, headScale = 0.62, seed = 0, stroke, hold, holdBack, rim, seatY }) => {
  let head = headIn;
  const dir = -face; // +x screen direction the figure faces
  const sw = stroke ?? Math.max(4, B * 0.03);
  const thigh = B * 0.3, shin = B * 0.28, spine = B * 0.42, upper = B * 0.27, fore = B * 0.25;
  const rad = (d: number) => (d * Math.PI) / 180;
  // limb end from a start point, angle from straight down, toward facing side
  const seg = (x0: number, y0: number, ang: number, len: number) => [x0 + Math.sin(rad(ang)) * len * dir, y0 + Math.cos(rad(ang)) * len] as const;
  // idle breathing / sway
  const breathe = Math.sin((f + seed * 17) / 38) * B * 0.006;
  const sway = Math.sin((f + seed * 23) / 53) * 1.2;
  // pelvis height from legs (use the straighter leg) and sitting
  const legH = (l: Limb) => Math.cos(rad(l[0])) * thigh + Math.cos(rad(l[0] + l[1])) * shin;
  const stand = Math.max(legH(pose.legF), legH(pose.legB));
  const sit = pose.sit ?? 0;
  const px = x, py = seatY !== undefined ? seatY + breathe * 0.5 : y - L(stand, B * 0.32, sit) + (pose.bob ?? 0) * (B / 330) + breathe;
  const leanA = pose.lean + sway * 0.3;
  const [nx, ny] = [px + Math.sin(rad(leanA)) * spine * dir, py - Math.cos(rad(leanA)) * spine];
  const sh = [L(px, nx, 0.97), L(py, ny, 0.97)] as const; // shoulders right at the jaw: no visible neck (Bernard)
  const limb = (x0: number, y0: number, l: Limb, a: number, b: number, knee = false) => {
    const [ex, ey] = seg(x0, y0, l[0], a);
    const [hx, hy] = seg(ex, ey, l[0] + (knee ? l[1] : l[1]), b);
    return `M${x0},${y0} L${ex},${ey} L${hx},${hy}`;
  };
  const hand = (l: Limb) => { const [ex, ey] = seg(sh[0], sh[1], l[0], upper); return seg(ex, ey, l[0] + l[1], fore); };
  const hF = hand(pose.armF), hB = hand(pose.armB);
  const HM = HEADS as unknown as Record<string, HeadMeta[]>;
  // stand-ins until the user's redo sheets arrive (picked up automatically once the real sheet is cut)
  const ALIAS: Record<string, string> = { PLAYER: "ROBBER", PATEL: "OLDMAN", "FRANK-OLD": "FRANK" };
  if (!HM[head] && ALIAS[head]) head = ALIAS[head];
  const grey = head.startsWith("GREY");
  const ink = grey ? "#4A4A50" : "#111";
  const meta = HM[head];
  const idx = talkFace(f, expr, talking, seed);
  const hm = meta?.[idx - 1] ?? meta?.[0];
  const hh = B * headScale, hw = hm ? (hh * hm.w) / hm.h : hh;
  const ax = hm ? hm.neck[0] * hw : hw / 2, ay = hm ? hm.neck[1] * hh : hh;
  const tilt = pose.tilt + sway + (talking ? Math.sin(f / 7 + seed) * 1.5 : 0);
  return (
    <>
      {holdBack && <div style={{ position: "absolute", left: hB[0], top: hB[1] }}>{holdBack}</div>}
      <svg style={{ position: "absolute", left: 0, top: 0, overflow: "visible" }} width={1} height={1}>
        {rim && <g stroke="rgba(235,235,245,0.55)" strokeWidth={sw * 2.4} strokeLinecap="round" strokeLinejoin="round" fill="none">
          <path d={limb(px, py, pose.legB, thigh, shin, true)} /><path d={limb(sh[0], sh[1], pose.armB, upper, fore)} />
          <path d={`M${px},${py} L${nx},${ny}`} /><path d={limb(px, py, pose.legF, thigh, shin, true)} /><path d={limb(sh[0], sh[1], pose.armF, upper, fore)} />
        </g>}
        <g stroke={ink} strokeWidth={sw} strokeLinecap="round" strokeLinejoin="round" fill="none">
          <path d={limb(px, py, pose.legB, thigh, shin, true)} />
          <path d={limb(sh[0], sh[1], pose.armB, upper, fore)} />
          <path d={`M${px},${py} L${nx},${ny}`} />
          <path d={limb(px, py, pose.legF, thigh, shin, true)} />
          <path d={limb(sh[0], sh[1], pose.armF, upper, fore)} />
        </g>
      </svg>
      {grey && (() => { const r = B * 0.2; return (
        <svg style={{ position: "absolute", left: 0, top: 0, overflow: "visible" }} width={1} height={1}>
          <circle cx={nx} cy={ny - r * 0.92} r={r} fill={head === "GREY2" ? "#9C9AA4" : "#8C8A92"} stroke="#4A4A50" strokeWidth={sw * 0.8} />
        </svg>); })()}
      {hm && !grey && (
        <Img
          src={staticFile(`bern/heads/${head}_${idx}.png`)}
          style={{
            position: "absolute", width: hw, height: hh,
            left: nx - ax, top: ny - ay + sw * 0.6 + hh * 0.02,
            transformOrigin: `${ax}px ${ay}px`,
            transform: `scaleX(${face}) rotate(${tilt * face}deg)`,
          }}
        />
      )}
      {hold && <div style={{ position: "absolute", left: hF[0], top: hF[1] }}>{hold}</div>}
    </>
  );
};

/** Bernard speech bubble: white oval, thin black outline, tail toward the speaker, fades in/out. */
export const Bubble: React.FC<{ f: number; from: number; to: number; x: number; y: number; w?: number; text: string; tail?: [number, number] }> = ({ f, from, to, x, y, w = 360, text, tail }) => {
  if (f < from - 1 || f > to + 8) return null;
  const o = interpolate(f, [from, from + 8, to, to + 8], [0, 1, 1, 0], { extrapolateLeft: "clamp", extrapolateRight: "clamp" });
  const h = w * 0.55;
  const [tx, ty] = tail ?? [x - w * 0.25, y + h * 0.85];
  return (
    <div style={{ position: "absolute", left: 0, top: 0, opacity: o }}>
      <svg style={{ position: "absolute", overflow: "visible" }} width={1} height={1}>
        <path d={`M${x - w * 0.12},${y + h * 0.3} L${tx},${ty} L${x + w * 0.02},${y + h * 0.36} Z`} fill="#fff" stroke="#222" strokeWidth={2.5} strokeLinejoin="round" />
        <ellipse cx={x} cy={y} rx={w / 2} ry={h / 2} fill="#fff" stroke="#222" strokeWidth={2.5} />
        <path d={`M${x - w * 0.1},${y + h * 0.36} L${x + w * 0.0},${y + h * 0.36}`} stroke="#fff" strokeWidth={5} />
      </svg>
      <div style={{ position: "absolute", left: x - w * 0.4, top: y - h * 0.38, width: w * 0.8, height: h * 0.76, display: "flex", alignItems: "center", justifyContent: "center", textAlign: "center", fontFamily: "'Comic Neue', 'Comic Sans MS', cursive", fontWeight: 700, fontSize: w * 0.085, lineHeight: 1.2, color: "#111" }}>
        {text}
      </div>
    </div>
  );
};

export const AgeLabel: React.FC<{ text: string }> = ({ text }) => (
  <div style={{ position: "absolute", left: 40, top: 30, fontFamily: "'Comic Neue', 'Comic Sans MS', cursive", fontWeight: 700, fontSize: 44, color: "#fff", letterSpacing: 2, textShadow: "0 0 4px #000, 0 0 2px #000" }}>{text}</div>
);
