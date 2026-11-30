import React from "react";
import { AbsoluteFill, Audio, Sequence, staticFile, useCurrentFrame, useVideoConfig, delayRender, continueRender } from "remotion";
import { ThreeCanvas } from "@remotion/three";
import { MK, Grain, RimDefs } from "./kit";
import { Eyes } from "./chars";
import { RomanFigure, RomanBust, Baby } from "./roman";
import { QuartersSet, CorridorSet, HallSet, RomeNightSet, SetCam } from "./sets";
import { RomeCitySet } from "./romecity";

/**
 * 30 s preview of "Why It Sucks to Be a Royal Food Taster" in the Miko look, built only from what the
 * frame recreations taught: 3D sets with baked-style light, flat 2D library characters with rim light,
 * glowing white words, slow push-ins, soft DOF, grain, letterbox, hard cuts on the voice pauses.
 * Everything is authored in 1280x720 space and scaled to the output size.
 */
const I = MK.ink;
// Miko's words/numbers are a heavy round sans: load Poppins Bold (OFL, public/fonts) before any frame renders
if (typeof document !== "undefined" && !(document as any).__mikoNum) {
  (document as any).__mikoNum = true;
  const h = delayRender("MikoNum font");
  const ff = new FontFace("MikoNum", `url(${staticFile("fonts/Poppins-Bold.ttf")})`, { weight: "700" });
  ff.load().then((f) => { (document as any).fonts.add(f); continueRender(h); }).catch(() => continueRender(h));
}
const ss = (x: number) => { const k = Math.min(1, Math.max(0, x)); return k * k * (3 - 2 * k); };
const lerp = (a: number, b: number, u: number) => a + (b - a) * u;
const lerp3 = (a: [number, number, number], b: [number, number, number], u: number): [number, number, number] => [lerp(a[0], b[0], u), lerp(a[1], b[1], u), lerp(a[2], b[2], u)];
/** blink: eyes shut for ~0.12 s every ~3.4 s, phase per character */
const blink = (t: number, seed: number, base: Eyes): Eyes => ((t + seed * 1.37) % 3.4 > 3.28 ? "closed" : base);


/** project a world point through the shot camera into 1280x720 space; ppu = pixels per world unit at that depth */
type V3 = [number, number, number];
const sub = (a: V3, b: V3): V3 => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
const dot = (a: V3, b: V3) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const cross = (a: V3, b: V3): V3 => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const norm = (a: V3): V3 => { const l = Math.hypot(a[0], a[1], a[2]) || 1; return [a[0] / l, a[1] / l, a[2] / l]; };
const project = (cam: SetCam, P: V3) => {
  const f = norm(sub(cam.look, cam.pos)), r = norm(cross(f, [0, 1, 0])), u = cross(r, f);
  const v = sub(P, cam.pos), z = dot(v, f), th = Math.tan(((cam.fov ?? 32) / 2) * Math.PI / 180);
  return { x: 640 + (dot(v, r) / (z * th * (16 / 9))) * 640, y: 360 - (dot(v, u) / (z * th)) * 360, ppu: 360 / (z * th) };
};
/** Anchor flat 2D art (drawn at a canonical size/place) to a spot on the 3D floor, so it stays glued to the set
 *  while the camera moves. canon = canonical head centre x, foot y and head radius of the drawing; h = real height. */
const Anchored: React.FC<{ cam: SetCam; at: V3; h: number; canon: { cx: number; foot: number; r: number }; children: React.ReactNode }> = ({ cam, at, h, canon, children }) => {
  const p = project(cam, at);
  const k = (h * p.ppu) / 6.15 / canon.r;
  return <g transform={`translate(${p.x} ${p.y}) scale(${k}) translate(${-canon.cx} ${-canon.foot})`}>{children}</g>;
};

/** Miko's signature light shaft: from the window down to the floor, cool moonlight with drifting dust motes. */
const MoonShaft: React.FC<{ cam: SetCam; t: number; o?: number }> = ({ cam, t, o = 0.38 }) => {
  const pts = ([[-2.95, 3.05, 0.05], [-1.65, 3.05, 0.05], [-0.2, 0, 2.9], [-1.9, 0, 2.5]] as V3[]).map((P) => project(cam, P));
  const d = pts.map((p, i) => `${i ? "L" : "M"} ${p.x} ${p.y}`).join(" ") + " Z";
  const motes = Array.from({ length: 14 }, (_, i) => {
    const a = (i * 0.618) % 1, b = (i * 0.414 + 0.2) % 1;
    const top = { x: lerp(pts[0].x, pts[1].x, a), y: lerp(pts[0].y, pts[1].y, a) }, bot = { x: lerp(pts[3].x, pts[2].x, a), y: lerp(pts[3].y, pts[2].y, a) };
    const k = (b + t * 0.03 * (1 + (i % 3))) % 1;
    return { x: lerp(top.x, bot.x, k) + Math.sin(t * 0.7 + i) * 6, y: lerp(top.y, bot.y, k), r: 1.6 + (i % 3) * 0.7 };
  });
  return (
    <g style={{ mixBlendMode: "screen" }}>
      <path d={d} fill="url(#pvShaftG)" opacity={o} filter="url(#pvShaftB)" />
      {motes.map((m, i) => <circle key={i} cx={m.x} cy={m.y} r={m.r} fill="#E8ECFF" opacity={0.7} />)}
    </g>
  );
};

type SetKind = "quarters" | "corridor" | "hall" | "rome" | "city";
type Shot = {
  id: string; from: number; to: number; set: SetKind; cam0: SetCam; cam1: SetCam;
  /** optional continuous camera path (Catmull-Rom through key cams), overrides cam0/cam1 */
  path?: SetCam[]; pathEase?: (u: number) => number; whipIn?: boolean; blur?: number; window?: string;
  /** 2D overlay for this shot: (local t, shot u 0..1) -> SVG in 1280x720 */
  draw: (t: number, u: number, cam: SetCam) => React.ReactNode;
  /** characters push-in (2D) to match the camera push */
  push?: { s: number; x: number; y: number };
};

/** glowing white word (Miko's floating numbers) with a quick pop-in */
const GlowWord: React.FC<{ x: number; y: number; text: string; size: number; t: number; at: number; small?: string }> = ({ x, y, text, size, t, at, small }) => {
  const a = ss((t - at) / 0.18);
  if (a <= 0) return null;
  const pop = 1 + 0.18 * (1 - a);
  return (
    <g transform={`translate(${x} ${y}) scale(${pop})`} opacity={a}>
      <text x={0} y={0} textAnchor="middle" fontFamily="MikoNum, Poppins, 'Arial Black', sans-serif" fontWeight={700} fontSize={size} fill="#FFFEFC" filter="url(#pvGlow)" letterSpacing={size * 0.02}>{text}</text>
      {small && <text x={0} y={size * 0.42} textAnchor="middle" fontFamily="MikoNum, Poppins, Arial, sans-serif" fontWeight={700} fontSize={size * 0.24} fill="#F2EEF6" opacity={0.9} letterSpacing={2}>{small}</text>}
    </g>
  );
};

/** painted light: soft additive pool */
const Pool: React.FC<{ x: number; y: number; rx: number; ry: number; color: string; o: number }> = ({ x, y, rx, ry, color, o }) => (
  <ellipse cx={x} cy={y} rx={rx} ry={ry} fill={color} opacity={o} filter="url(#pvPool)" style={{ mixBlendMode: "screen" }} />
);

const MOTHER = { outfit: "stola" as const, color: ["#6E8FB8", "#5C7AA6"] as [string, string], accent: "#C9B08A", hair: "bun" as const, hairColor: "#4A2E26" };
const MOM_HEAD = (t: number, base: Eyes = "lash") => ({ eyes: blink(t, 1, base), brows: "raised" as const, mouth: "smile" as const, blush: true, curl: false as const, shape: "egg" as const, light: { fill: ["#FFF6F2", "#E9DDEA"] as [string, string], angle: 20 } });

const SHOTS: Shot[] = [
  // S01 hook: wide quarters at night, mother cradling the baby, slow push; "YOU" pops over the baby
  // S00 Miko-style opening (measured from Miko 0-3 s): a fast drone run down a Roman street at night, rising over the
  // rooftops while ROME lands, then a hard push into one lit palace window -> whip cut inside. Fast, never still.
  { id: "S00", from: 0, to: 93, set: "city", blur: 0.6, cam0: { pos: [0, 1.6, 9], look: [0, 2.2, -10] }, cam1: { pos: [0, 1.6, 9], look: [0, 2.2, -10] },
    path: [
      { pos: [0.0, 1.5, 9], look: [0.3, 2.0, -6], fov: 62 },
      { pos: [0.6, 1.7, -6], look: [0.2, 2.6, -22], fov: 62 },
      { pos: [-0.4, 2.6, -20], look: [0, 5.5, -40], fov: 60 },
      { pos: [0.0, 9.0, -38], look: [0, 9.5, -80], fov: 55 },
      { pos: [0.0, 10.4, -62], look: [0, 10.0, -90], fov: 48 },
      { pos: [0.0, 10.1, -84.5], look: [0, 9.95, -92], fov: 40 },
    ],
    pathEase: (u) => u < 0.8 ? u * 0.85 / 0.8 : 0.85 + 0.15 * (1 - Math.pow(1 - (u - 0.8) / 0.2, 2)),
    draw: (t) => (
      <>
        <GlowWord x={640} y={300} text="ROME" size={92 + 40 * ss((t - 1.2) / 1.4)} t={t} at={1.15} small="31 AD" />
        <rect x={0} y={0} width={1280} height={720} fill="#FFD8A0" opacity={Math.max(0, (t - 2.75) / 0.35) * 0.85} />
      </>
    ) },
  { id: "S01", from: 93, to: 179, whipIn: true, set: "quarters", blur: 0.8, cam0: { pos: [-0.35, 1.62, 6.7], look: [-0.35, 1.38, 0] }, cam1: { pos: [-0.42, 1.56, 5.9], look: [-0.42, 1.34, 0] },
    draw: (t, _u, cam) => (
      <>
        <Pool x={250} y={430} rx={220} ry={160} color="#ffb870" o={0.14} />
        <MoonShaft cam={cam} t={t} />
        <Anchored cam={cam} at={[-1.2, 0, 1.6]} h={1.5} canon={{ cx: 470, foot: 588, r: 42 }}>
        <g filter="url(#pvRimWarm)" transform={`rotate(${Math.sin(t * 1.6) * 1.2} 470 590)`}>
          <RomanFigure cx={470} cy={372} r={42} outfit={MOTHER.outfit} color={MOTHER.color} accent={MOTHER.accent} hair={MOTHER.hair} hairColor={MOTHER.hairColor} turn={-0.25}
            head={MOM_HEAD(t)} armL={[[434, 436], [424, 486], [466, 498]]} armR={[[506, 436], [522, 478], [494, 498]]}
            holding={<Baby x={480} y={482} r={23} />} />
        </g>
        <GlowWord x={560} y={455} text="YOU" size={38} t={t} at={0.35} />
        </Anchored>
        <g filter="url(#pvFg)"><path d="M 1150 720 C 1120 600 1150 520 1200 500 C 1260 480 1300 560 1290 720 Z" fill="#1a0e14" /></g>
      </>
    ) },
  // S02 "It isn't your mother": close-up, soft sad look down
  { id: "S02", from: 179, to: 216, set: "quarters", blur: 8, cam0: { pos: [-1.2, 1.8, 4.2], look: [-1.6, 1.8, 0] }, cam1: { pos: [-1.2, 1.78, 4.0], look: [-1.6, 1.78, 0] }, push: { s: 0.03, x: 640, y: 400 },
    draw: (t) => (
      <>
        <Pool x={200} y={500} rx={300} ry={260} color="#ffb870" o={0.35} />
        <g filter="url(#pvRimWarm)">
          <RomanBust cx={660} cy={440} r={150} turn={-0.18} outfit="stola" color={MOTHER.color} accent={MOTHER.accent} hair="bun" hairColor={MOTHER.hairColor}
            head={{ ...MOM_HEAD(t, "lash"), brows: "sad", mouth: "flat", look: 0.04 + 0.08 * ss(t / 0.8) }} />
        </g>
        <GlowWord x={640} y={150} text="NOT YOUR MOTHER" size={58} t={t} at={0.08} />
      </>
    ) },
  // S03 "It isn't your father": father in the night colonnade
  { id: "S03", from: 216, to: 264, set: "corridor", blur: 4, cam0: { pos: [0.6, 1.7, 6.2], look: [0.2, 1.6, -6] }, cam1: { pos: [0.6, 1.7, 5.7], look: [0.2, 1.6, -6] }, push: { s: 0.03, x: 640, y: 420 },
    draw: (t) => (
      <>
        <Pool x={640} y={300} rx={180} ry={220} color="#e8c090" o={0.3} />
        <g filter="url(#pvRimCool)">
          <RomanBust cx={620} cy={410} r={145} turn={0.15 - 0.3 * ss((t - 0.7) / 0.4)} outfit="tunic" color={["#8A6A4A", "#7A5A3E"]} hair="short" hairColor="#3A2A24"
            head={{ eyes: blink(t, 2, "half"), brows: "sad", mouth: "flat", curl: false, light: { fill: ["#C9CCEB", "#A9AEDA"], streak: { x: 0.7, color: "#F0C8A0", width: 0.16, opacity: 0.6 } } }} />
        </g>
        <GlowWord x={640} y={150} text="NOT YOUR FATHER" size={58} t={t} at={0.08} />
      </>
    ) },
  // S04 "It's the emperor": warm hall, low push toward the couch
  { id: "S04", from: 264, to: 330, set: "hall", blur: 1.2, cam0: { pos: [0, 1.1, 8.4], look: [0, 1.6, 0] }, cam1: { pos: [0, 1.05, 7.4], look: [0, 1.6, 0] },
    draw: (t, _u, cam) => (
      <>
        <Pool x={380} y={470} rx={160} ry={140} color="#ffa040" o={0.45} />
        <Pool x={900} y={470} rx={160} ry={140} color="#ffa040" o={0.45} />
        <Anchored cam={cam} at={[0, 0, 2.5]} h={1.5} canon={{ cx: 640, foot: 575, r: 50 }}>
        <g filter="url(#pvRimWarm)">
          <RomanFigure cx={640} cy={318} r={50} outfit="toga" color={["#F2ECEA", "#DCD2D6"]} accent="#6A2A8A" hair="laurel" hairColor="#5A3A2A"
            head={{ eyes: blink(t, 3, "half"), brows: "flat", mouth: "smile", curl: false, look: -0.05, light: { fill: ["#FFF4EA", "#EAD8D6"], angle: 0 } }}
            armR={(() => { const k = ss((t - 1.0) / 0.35); return [[690, 398], [742 + 20 * k, 428 - 50 * k], [756 + 50 * k, 472 - 120 * k]] as [number, number][]; })()} armL={[[590, 398], [566, 448], [580, 488]]} />
        </g>
        </Anchored>
        <GlowWord x={640} y={150} text="THE EMPEROR" size={66} t={t} at={0.35} />
      </>
    ) },
  // S05 "Your mother is a slave in the imperial household": she carries a jar down the colonnade
  { id: "S05", from: 330, to: 426, set: "corridor", blur: 1.0, cam0: { pos: [0, 1.6, 7.2], look: [0, 1.5, -10] }, cam1: { pos: [0, 1.6, 6.4], look: [0, 1.5, -10] },
    draw: (t, _u, cam) => {
      const step = Math.sin(t * 5.2);
      return (
        <>
          <Pool x={640} y={330} rx={110} ry={160} color="#e8c090" o={0.45} />
          <Anchored cam={cam} at={[0.35, 0, -5.5 + t * 1.15]} h={1.55} canon={{ cx: 700, foot: 527, r: 44 }}>
          <g filter="url(#pvRimCool)" transform={`translate(0 ${Math.abs(step) * -3})`}>
            <RomanFigure cx={700} cy={300} r={44} outfit={MOTHER.outfit} color={MOTHER.color} accent={MOTHER.accent} hair="bun" hairColor={MOTHER.hairColor} turn={-0.5}
              head={{ ...MOM_HEAD(t, "lash"), mouth: "flat", brows: "flat" }}
              armR={[[734, 362], [756, 330], [742, 300]]} armL={[[668, 362], [650, 410], [660 + step * 4, 450]]}
              holding={<g><path d="M 722 302 C 700 270 790 270 770 302 C 790 330 780 370 746 372 C 712 370 704 330 722 302 Z" fill="#9A5A3E" stroke={I} strokeWidth={3.5} /><rect x={736} y={262} width={20} height={14} fill="#8A4A34" stroke={I} strokeWidth={3} /></g>} />
          </g>
          </Anchored>
          <GlowWord x={640} y={140} text="IMPERIAL SLAVE" size={58} t={t} at={0.5} />
        </>
      );
    } },
  // S06 "which makes you one too": baby in the cot, top light
  { id: "S06", from: 426, to: 502, set: "quarters", blur: 6.5, cam0: { pos: [0.6, 2.4, 3.6], look: [0.6, 0.6, 0.6] }, cam1: { pos: [0.6, 2.3, 3.3], look: [0.6, 0.6, 0.6] }, push: { s: 0.05, x: 640, y: 420 },
    draw: (t) => (
      <>
        <Pool x={640} y={420} rx={330} ry={220} color="#ffc080" o={0.35} />
        <g filter="url(#pvRimWarm)"><Baby x={640} y={440} r={95} eyes={(t % 2.2) > 2.0 ? "open" : "closed"} /></g>
        <GlowWord x={640} y={170} text="YOU TOO" size={70} t={t} at={0.4} />
      </>
    ) },
  // S07 "The Romans have a word for a baby like you: verna": mother bust holding the baby, word appears
  { id: "S07", from: 502, to: 616, set: "quarters", blur: 7.5, cam0: { pos: [-0.6, 1.9, 4.6], look: [-0.9, 1.8, 0] }, cam1: { pos: [-0.6, 1.85, 4.2], look: [-0.9, 1.78, 0] }, push: { s: 0.04, x: 640, y: 420 },
    draw: (t) => (
      <>
        <Pool x={250} y={460} rx={300} ry={250} color="#ffb870" o={0.4} />
        <g filter="url(#pvRimWarm)" transform={`rotate(${Math.sin(t * 1.4) * 1.0} 600 700)`}>
          <RomanBust cx={600} cy={360} r={120} turn={-0.12} outfit="stola" color={MOTHER.color} accent={MOTHER.accent} hair="bun" hairColor={MOTHER.hairColor}
            head={{ ...MOM_HEAD(t, "lash"), look: 0.12 }}
            holding={<><Baby x={590} y={575} r={56} /><path d="M 470 690 C 500 640 560 640 600 660" fill="none" stroke={I} strokeWidth={44} strokeLinecap="round" /><path d="M 470 690 C 500 640 560 640 600 660" fill="none" stroke="#6E8FB8" strokeWidth={34} strokeLinecap="round" /></>} />
        </g>
        <g filter="url(#pvFg)"><rect x={-40} y={40} width={150} height={700} fill="#3a1820" /></g>
        <GlowWord x={960} y={300} text="VERNA" size={96} t={t} at={1.75} small="A SLAVE BORN IN THE HOUSE" />
      </>
    ) },
  // S08 "A slave born in the house": pull back, the whole little room
  { id: "S08", from: 616, to: 692, set: "quarters", blur: 0.8, cam0: { pos: [-0.4, 1.6, 5.6], look: [-0.4, 1.38, 0] }, cam1: { pos: [-0.3, 1.66, 6.7], look: [-0.3, 1.42, 0] },
    draw: (t, _u, cam) => (
      <>
        <Pool x={250} y={430} rx={220} ry={160} color="#ffb870" o={0.14} />
        <MoonShaft cam={cam} t={t} />
        <Anchored cam={cam} at={[-1.35, 0, 1.5]} h={1.5} canon={{ cx: 540, foot: 568, r: 38 }}>
        <g filter="url(#pvRimWarm)">
          <RomanFigure cx={540} cy={372} r={38} outfit={MOTHER.outfit} color={MOTHER.color} accent={MOTHER.accent} hair="bun" hairColor={MOTHER.hairColor} turn={-0.35}
            head={{ ...MOM_HEAD(t), look: 0.1 }} armL={[[508, 432], [498, 474], [532, 486]]} armR={[[572, 432], [586, 468], [560, 486]]}
            holding={<Baby x={546} y={472} r={20} />} />
        </g>
        </Anchored>
      </>
    ) },
  // S09 "In the eyes of the law, you're property": scribe at the lamp table writes it down
  { id: "S09", from: 692, to: 783, set: "quarters", blur: 2.5, cam0: { pos: [-2.6, 1.5, 5.4], look: [-2.6, 1.1, 0] }, cam1: { pos: [-2.5, 1.5, 4.9], look: [-2.5, 1.1, 0] },
    draw: (t, _u, cam) => (
      <>
        <Pool x={560} y={420} rx={240} ry={180} color="#ffb870" o={0.22} />
        <Anchored cam={cam} at={[-3.0, 0, 0.55]} h={1.55} canon={{ cx: 470, foot: 558, r: 52 }}>
        <g filter="url(#pvRimWarm)">
          <RomanFigure cx={470} cy={290} r={52} outfit="tunic" color={["#9A8A6A", "#887858"]} hair="tufts" hairColor="#4A3A30" turn={0.35}
            head={{ eyes: blink(t, 4, "half"), brows: "flat", mouth: "flat", curl: false, look: 0.15, light: { fill: ["#FFF2E6", "#E6D8DA"], angle: 0 } }}
            armR={[[516, 366], [552, 410], [590 + Math.sin(t * 9) * 3, 424]]} armL={[[426, 366], [452, 412], [500, 428]]}
            holding={<rect x={520} y={420} width={86} height={58} rx={4} fill="#D8C8A8" stroke={I} strokeWidth={4} transform="rotate(-6 563 449)" />} />
        </g>
        </Anchored>
        <Anchored cam={cam} at={[-1.85, 0, 0.75]} h={1.5} canon={{ cx: 900, foot: 527, r: 44 }}>
        <g filter="url(#pvRimWarm)">
          <RomanFigure cx={900} cy={300} r={44} outfit={MOTHER.outfit} color={MOTHER.color} accent={MOTHER.accent} hair="bun" hairColor={MOTHER.hairColor} turn={-0.4}
            head={{ ...MOM_HEAD(t), brows: "sad", mouth: "flat" }} armL={[[864, 368], [852, 414], [890, 428]]} armR={[[936, 368], [952, 410], [922, 428]]}
            holding={<Baby x={906} y={416} r={22} />} />
        </g>
        <GlowWord x={906} y={228} text="PROPERTY" size={48} t={t} at={0.9} />
        </Anchored>
        <g filter="url(#pvFg)"><path d="M 1130 720 C 1090 620 1110 540 1170 520 C 1230 500 1290 560 1290 720 Z" fill="#24121a" /></g>
      </>
    ) },
  // S10 "the same as the furniture": insert, glowing labels on a stool, a jar and the baby
  { id: "S10", from: 783, to: 840, set: "quarters", blur: 3, cam0: { pos: [2.8, 1.3, 4.2], look: [2.8, 0.7, 0] }, cam1: { pos: [2.7, 1.28, 3.9], look: [2.7, 0.7, 0] }, push: { s: 0.04, x: 640, y: 450 },
    draw: (t) => (
      <>
        <Pool x={640} y={460} rx={420} ry={200} color="#ffb870" o={0.3} />
        <g filter="url(#pvRimWarm)"><Baby x={360} y={470} r={62} /></g>
        <GlowWord x={360} y={330} text="1" size={84} t={t} at={0.15} />
        <GlowWord x={900} y={190} text="2" size={84} t={t} at={0.55} />
        <GlowWord x={1085} y={245} text="3" size={84} t={t} at={0.95} />
      </>
    ) },
  // S11 "Nobody asks what you think": baby looks up, alone
  { id: "S11", from: 840, to: 900, set: "quarters", blur: 8, cam0: { pos: [0.6, 2.4, 3.3], look: [0.6, 0.6, 0.6] }, cam1: { pos: [0.6, 2.35, 3.1], look: [0.6, 0.6, 0.6] }, push: { s: 0.04, x: 640, y: 420 },
    draw: (t) => (
      <>
        <Pool x={640} y={420} rx={300} ry={200} color="#9aa8f0" o={0.25} />
        <g filter="url(#pvRimCool)"><Baby x={640} y={450} r={110} eyes="open" light={["#EEF0FF", "#C8CCEE"]} /></g>
        <GlowWord x={640} y={190} text="?" size={110} t={t} at={0.7} />
      </>
    ) },
];

const cr = (p0: number, p1: number, p2: number, p3: number, t: number) => 0.5 * (2 * p1 + (-p0 + p2) * t + (2 * p0 - 5 * p1 + 4 * p2 - p3) * t * t + (-p0 + 3 * p1 - 3 * p2 + p3) * t * t * t);
const spline = (pts: V3[], u: number): V3 => {
  const n = pts.length - 1, f = Math.min(n - 1e-6, Math.max(0, u * n)), i = Math.floor(f), t = f - i;
  const P = (k: number) => pts[Math.max(0, Math.min(n, k))];
  return [0, 1, 2].map((a) => cr(P(i - 1)[a], P(i)[a], P(i + 1)[a], P(i + 2)[a], t)) as V3;
};
const camAt = (shot: Shot, u: number): SetCam => {
  if (shot.path) { const e = (shot.pathEase ?? ((x: number) => x))(u); return { pos: spline(shot.path.map((c) => c.pos), e), look: spline(shot.path.map((c) => c.look), e), fov: lerp(shot.path[0].fov ?? 32, shot.path[shot.path.length - 1].fov ?? 32, e) }; }
  const e = ss(u); return { pos: lerp3(shot.cam0.pos, shot.cam1.pos, e), look: lerp3(shot.cam0.look, shot.cam1.look, e), fov: shot.cam0.fov };
};
const SetView: React.FC<{ shot: Shot; u: number; W: number; H: number }> = ({ shot, u, W, H }) => {
  const cam = camAt(shot, u);
  return (
    <div style={{ position: "absolute", inset: 0, filter: `blur(${(shot.blur ?? 1) * (W / 1280)}px) saturate(0.9)` }}>
      <ThreeCanvas width={W} height={H} gl={{ antialias: true }} camera={{ fov: 32, near: 0.1, far: 140 }}>
        {shot.set === "quarters" && <QuartersSet cam={cam} window={shot.window} />}
        {shot.set === "corridor" && <CorridorSet cam={cam} />}
        {shot.set === "hall" && <HallSet cam={cam} />}
        {shot.set === "rome" && <RomeNightSet cam={cam} />}
        {shot.set === "city" && <RomeCitySet cam={cam} />}
      </ThreeCanvas>
    </div>
  );
};

const ShotView: React.FC<{ shot: Shot }> = ({ shot }) => {
  const frame = useCurrentFrame();
  const { fps, width: W, height: H } = useVideoConfig();
  const t = frame / fps;
  const dur = (shot.to - shot.from) / 30;
  const u = Math.min(1, t / dur);
  const p = shot.push ?? { s: 0, x: 640, y: 360 };
  const k = 1 + p.s * ss(u);
  const whip = shot.id === "S04" || shot.whipIn ? Math.max(0, 1 - t / 0.22) : 0;
  return (
    <AbsoluteFill style={{ background: "#000", transform: whip ? `translateX(${-whip * whip * 140}px)` : undefined, filter: whip ? `url(#whipBlur)` : undefined }}>
      {whip > 0 && <svg width={0} height={0} style={{ position: "absolute" }}><filter id="whipBlur"><feGaussianBlur stdDeviation={`${whip * 38} 0`} /></filter></svg>}
      <SetView shot={shot} u={u} W={W} H={H} />
      <svg width={W} height={H} viewBox="0 0 1280 720" style={{ position: "absolute", inset: 0 }}>
        <defs>
          <RimDefs id="pvRimWarm" dx={-4} dy={-2} color="#F8C766" strength={0.95} halo={5} edge={2.2} />
          <RimDefs id="pvRimCool" dx={4} dy={-1} color="#BFD2FF" strength={0.85} halo={5} edge={1.8} />
          <filter id="pvGlow" x="-50%" y="-50%" width="200%" height="200%"><feGaussianBlur stdDeviation="7" result="b" /><feMerge><feMergeNode in="b" /><feMergeNode in="b" /><feMergeNode in="SourceGraphic" /></feMerge></filter>
          <filter id="pvPool" x="-50%" y="-50%" width="200%" height="200%"><feGaussianBlur stdDeviation="40" /></filter>
          <filter id="pvFg" x="-30%" y="-30%" width="160%" height="160%"><feGaussianBlur stdDeviation="14" /></filter>
          <filter id="pvShaftB" x="-30%" y="-30%" width="160%" height="160%"><feGaussianBlur stdDeviation="12" /></filter>
          <linearGradient id="pvShaftG" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#C8D0FF" /><stop offset="1" stopColor="#C8D0FF" stopOpacity="0.2" /></linearGradient>
          <filter id="pvSoft"><feGaussianBlur stdDeviation="0.5" /></filter>
          <radialGradient id="pvVig" cx="0.5" cy="0.5" r="0.75"><stop offset="0.58" stopColor="#000" stopOpacity="0" /><stop offset="1" stopColor="#06030c" stopOpacity="0.5" /></radialGradient>
        </defs>
        <g transform={`translate(${p.x} ${p.y}) scale(${k}) translate(${-p.x} ${-p.y})`} filter="url(#pvSoft)">{shot.draw(t, u, camAt(shot, u))}</g>
        <rect x={0} y={0} width={1280} height={720} fill="url(#pvVig)" />
        <Grain seed={(frame % 6) + 1} amount={0.045} />
        <rect x={0} y={0} width={1280} height={45} fill="#000" />
        <rect x={0} y={675} width={1280} height={45} fill="#000" />
      </svg>
    </AbsoluteFill>
  );
};

export const Preview30Miko: React.FC = () => {
  const { fps } = useVideoConfig();
  const f = (x: number) => Math.round((x / 30) * fps);
  return (
    <AbsoluteFill style={{ background: "#000" }}>
      {SHOTS.map((s) => (
        <Sequence key={s.id} from={f(s.from)} durationInFrames={f(s.to) - f(s.from)}><ShotView shot={s} /></Sequence>
      ))}
      <Audio src={staticFile("audio/voice.wav")} />
    </AbsoluteFill>
  );
};
