import React from "react";
import { ShotDef, Reel, reelFrames, hold } from "./frame";
import { Toon, Battery, CamTitle, CharLights, Glow, talkAt, blinkAt, V3 } from "./toon";
import { BedroomDawn, BEDROOM_CAMS } from "./sets/Bedroom";
import { HallwayMorning, HALLWAY_CAMS } from "./sets/Hallway";
import { Classroom, CLASSROOM_CAMS } from "./sets/Classroom";
import { KitchenDawn, KITCHEN_CAMS, makeKitchen } from "./sets/Kitchen";
import { LivingRoomMorning, LivingRoomCatInsert, LIVINGROOM_CAMS } from "./sets/LivingRoom";

/** 20.8 s test of "What If You Could See Everyone's Battery?" — everything in three.js: sets (blurred layer) +
 *  smooth 3D characters, 3D batteries and title (sharp layer). Shots s01-s11 of plan.md. 30 fps acting (hold), 60 fps render. */
const pop = (t: number, at: number) => { const x = (t - at) * 30; return x < 0 ? 0 : x < 2 ? 1.18 : x < 4 ? 0.96 : 1; };
const roll = (t: number, a: number, b: number, s: number, d = 0.2) => (t < s ? a : t > s + d ? b : a + (b - a) * Math.round(((t - s) / d) * 4) / 4);
const KitchenMorning = makeKitchen({ light: "morning" });
const C = (c: { pos: [number, number, number]; look: [number, number, number]; fov?: number }, dp: V3 = [0, 0, 0]) =>
  ({ pos: [c.pos[0] + dp[0], c.pos[1] + dp[1], c.pos[2] + dp[2]] as V3, look: c.look, fov: c.fov });
const face = (from: V3, to: V3) => Math.atan2(to[0] - from[0], to[2] - from[2]);

export const TEST20: ShotDef[] = [
  { id: "s01", dur: 1.5, vo: "What if one morning", set: BedroomDawn, bgBlur: 10, rim: "none", vig: 0.55,
    cam: [{ pos: [-1.05, 1.95, 1.05], look: [-1.05, 0.8, 0.42], fov: 40 }, { pos: [-1.05, 1.9, 0.98], look: [-1.05, 0.8, 0.42], fov: 40 }],
    near: ({ t }) => { const T = hold(t); return (<>
      <CharLights tone="cool" from={[-2, 3, 2]} />
      <Toon who="pyjama" t={T} p={[-1.05, 0.78, 1.62]} lying e={{ eyes: T < 0.3 ? "closed" : "open", lid: T < 0.36 ? 0.5 : 0, gaze: T > 0.75 ? [0, 0.35] : [0, 0], brow: T > 1.1 ? 0.6 : 0, mouth: "flat" }} />
      {T > 0.45 && <Battery p={[-1.05, 1.08, 0.36]} v={T < 0.9 ? Math.min(100, (T - 0.45) / 0.45 * 100) : 100} w={0.36} pop={T > 0.9 ? pop(T, 0.9) : 1} />}
    </>); } },
  { id: "s02", dur: 1.3, vo: "you could see how much energy", set: HallwayMorning, bgBlur: 5, rim: "none", vig: 0.45,
    cam: [HALLWAY_CAMS.s02, C(HALLWAY_CAMS.s02, [0, 0, -0.12])],
    near: ({ t }) => { const T = hold(t); return (<>
      <CharLights tone="cool" from={[2, 3, 3]} />
      <Toon who="friend" t={T} p={[0, 0, 0.45]} e={{ eyes: T > 0.7 ? "happy" : "open", mouth: "grin" }} armR={T > 0.5 ? "wave" : "down"} tilt={-0.06} blink={blinkAt(T, [0.2])} />
      <Battery p={[0, 1.6, 0.45]} v={roll(T, 79, 82, 0.1)} w={0.34} pop={pop(T, 0.1)} />
    </>); } },
  { id: "s03", dur: 1.3, vo: "everyone had left...", set: Classroom, bgBlur: 5, rim: "none", vig: 0.45,
    cam: [CLASSROOM_CAMS.s03_board, C(CLASSROOM_CAMS.s03_board, [0, 0, -0.1])],
    near: ({ t }) => { const T = hold(t); const fl = [1, 1, 1, 0.55, 0.55][Math.floor(T * 30) % 5]; return (<>
      <CharLights tone="warm" from={[3, 3, 2]} />
      <Toon who="teacher" t={T} p={[0.55, 0, 0.6]} ry={-0.3} e={{ lid: 0.55, brow: -0.3, mouth: T > 0.8 ? "yawn" : "flat" }} armR="up" nod={T > 0.8 ? -0.15 : 0} />
      <Battery p={[0.55, 1.95, 0.6]} v={14} w={0.34} on={fl > 0.6} />
    </>); } },
  { id: "s04", dur: 1.8, vo: "...and your dad was at one percent?", set: KitchenDawn, bgBlur: 3, rim: "none", vig: 0.6,
    cam: [KITCHEN_CAMS.s04a, KITCHEN_CAMS.s04b],
    near: ({ t }) => { const T = hold(t); return (<>
      <CharLights tone="warm" from={[0, 4, 1.5]} />
      <Toon who={{ ...SPEC_DAD, size: 1.02 }} t={T} p={[0.25, 0.08, 1.85]} ry={0.2} sitting e={{ lid: 0.6, brow: -0.8, mouth: "flat" }} blink={blinkAt(T, [1.2])} armR="chin" nod={0.3} tilt={-0.22} bob={T > 1.2 ? -0.03 : 0} />
      <Battery p={[0.25, 1.78, 1.95]} v={1} w={0.3} on={Math.floor(T / 0.25) % 2 === 0} />
      {[0, 1, 2].map((i) => { const k = ((T + i * 0.2) % 0.6) / 0.6; return <Glow key={i} p={[0.27 + k * 0.05, 1.9 + k * 0.25, 1.95]} s={0.08 + k * 0.08} c="#B8B4C8" o={0.5 * (1 - k)} />; })}
    </>); } },
  { id: "s05", dur: 1.6, vo: "(title)", set: KitchenDawn, bgBlur: 15, rim: "none", vig: 0.65,
    cam: [KITCHEN_CAMS.s05, C(KITCHEN_CAMS.s05, [0, 0, -0.08])],
    near: ({ t }) => { const T = hold(t); const dip = T > 1.4 ? 1 - (T - 1.4) / 0.2 : 1; return (<>
      <CharLights />
      <Battery p={[0, 2.0, 2.4]} v={1} w={0.62} on={Math.floor(T / 0.25) % 2 === 0 && dip > 0.1} />
      {T > 0.4 && <CamTitle lines={["WHAT IF YOU COULD SEE", "EVERYONE'S BATTERY?"]} d={1.5} y={-0.22} o={Math.min(1, (T - 0.4) / 0.15) * dip} />}
    </>); } },
  { id: "s06", dur: 2.6, vo: "Starting with yours: a full hundred percent.", set: BedroomDawn, bgBlur: 5, rim: "none", vig: 0.5,
    cam: [{ ...BEDROOM_CAMS.s06_bedFoot, look: [-1.05, 1.42, 0.5] }, { ...C(BEDROOM_CAMS.s06_bedFoot, [0.02, 0, -0.1]), look: [-1.05, 1.42, 0.5] }],
    near: ({ t }) => { const T = hold(t); const pk = T > 0.8 && T < 1.6; const wob = T > 0.95 ? Math.sin((T - 0.95) * 30) * 0.1 * Math.exp(-(T - 0.95) * 6) : 0; return (<>
      <CharLights tone="cool" from={[-3, 3, 2]} />
      <Toon who="pyjama" t={T} p={[-1.05, 0.22, 0.75]} ry={0.39} sitting e={{ eyes: T > 1.6 ? "happy" : "open", gaze: T < 0.8 ? [0, 0.45] : [0, 0.2], mouth: talkAt(T, 1.6, 2.5) ?? (T > 1.6 ? "grin" : "o"), brow: T < 0.8 ? 0.5 : 0.2 }} armR={pk ? "poke" : T > 1.6 ? "up" : "down"} blink={blinkAt(T, [0.5])} />
      <Battery p={[-1.05, 1.66, 0.75]} v={100} w={0.32} pop={T > 0.95 && T < 1.02 ? 0.88 : 1} wob={wob} />
    </>); } },
  { id: "s07", dur: 2.8, vo: "Your sister? Sixty-two... then juice happens.", set: KitchenMorning, bgBlur: 4, rim: "none", vig: 0.45,
    cam: [KITCHEN_CAMS.s07, C(KITCHEN_CAMS.s07, [0, 0, -0.12])],
    near: ({ t }) => { const T = hold(t); const b = T > 1.0 ? Math.sign(Math.sin(T * 24)) * 0.02 : 0; return (<>
      <CharLights tone="warm" from={[2, 3, 3]} />
      <Toon who="sister" t={T} p={[-0.38, 0.3, 1.92]} ry={0.48} sitting e={{ eyes: T > 1.0 ? "happy" : "open", gaze: T < 0.9 ? [0, -0.3] : [0, 0], mouth: T < 0.9 ? "o" : "grin", blush: true }} armL={T > 1.0 ? "up" : "hold"} armR={T > 1.0 ? "up" : "hold"} bob={b} />
      <Battery p={[-0.38, 1.55, 1.92]} v={roll(T, 62, 97, 1.0)} w={0.3} pop={pop(T, 1.0)} />
      {T > 1.0 && T < 1.6 && [0, 1, 2, 3, 4].map((i) => <Glow key={i} p={[-0.38 + (i - 2) * 0.08, 1.6 + (T - 1.0) * (0.4 + i * 0.05), 1.92]} s={0.07} c="#6CF0B0" o={0.9} />)}
    </>); } },
  { id: "s08", dur: 1.8, vo: "Ten minutes later: forty.", set: KitchenMorning, bgBlur: 3, rim: "none", vig: 0.5,
    cam: [KITCHEN_CAMS.s08, C(KITCHEN_CAMS.s08, [0, 0, -0.06])],
    near: ({ t }) => { const T = hold(t, 4); return (<>
      <CharLights tone="warm" from={[1, 3, 3]} />
      <Toon who="sister" t={T} p={[0.0, 0.12, 3.25]} lying e={{ eyes: "squeeze", mouth: "grit", brow: -1 }} armL="fists" armR="fists" />
      <Battery p={[0.0, 0.62, 2.25]} v={T < 0.3 ? 97 : T < 0.7 ? 90 : T < 1.1 ? 76 : T < 1.4 ? 58 : 40} w={0.26} wob={Math.sin(T * 40) * 0.05} />
    </>); } },
  { id: "s09", dur: 1.9, vo: "Then she crashes. Hard.", set: LivingRoomMorning, bgBlur: 4, rim: "none", vig: 0.5,
    cam: [LIVINGROOM_CAMS.s09, C(LIVINGROOM_CAMS.s09, [0, 0, -0.08])],
    near: ({ t }) => { const T = hold(t, 3); return (<>
      <CharLights tone="warm" from={[2, 3, 3]} />
      <Toon who="sister" t={T} p={[-0.55, 0.5, -0.05]} prone e={{ eyes: "closed", mouth: "frown" }} bob={T > 0.9 && T < 1.3 ? 0.02 : 0} />
      <Battery p={[-0.3, 1.2, 0.75]} v={9} w={0.26} wob={0.1} />
    </>); } },
  { id: "s10", dur: 2.2, vo: "The cat? A hundred percent. Always.", set: LivingRoomCatInsert, bgBlur: 6, rim: "none", vig: 0.5,
    cam: [LIVINGROOM_CAMS.s10, C(LIVINGROOM_CAMS.s10, [0.04, 0, -0.04])],
    near: ({ t }) => { const T = hold(t); return (<>
      <CharLights tone="warm" />
      <Battery p={[2.8, 1.08, 1.82]} v={100} w={0.09} pop={pop(T, 0.1)} />
      {[0, 1, 2, 3, 4, 5].map((i) => { const a = i * 1.05 + T * 3; return <Glow key={i} p={[2.95 + Math.cos(a) * 0.08 - 0.15, 1.08 + Math.sin(a) * 0.03, 1.82 + Math.sin(a) * 0.04]} s={0.04} c="#F2D45C" o={0.9} />; })}
    </>); } },
  { id: "s11", dur: 2.0, vo: "And you? Full charge, every single day.", set: HallwayMorning, bgBlur: 4, rim: "none", vig: 0.45,
    cam: [HALLWAY_CAMS.s11, C(HALLWAY_CAMS.s11, [0, 0, -0.1])],
    near: ({ t }) => { const T = hold(t); const P: V3 = [0.95, 0, 1.6]; return (<>
      <CharLights tone="cool" from={[2, 3, 3]} />
      <Toon who="you" t={T} p={P} ry={face(P, HALLWAY_CAMS.s11.pos as V3)} e={{ lid: T < 0.9 ? 0.4 : 0, eyes: T > 0.9 ? "happy" : "open", mouth: T < 0.9 ? "smile" : "grin" }} armL={T > 0.9 ? "flex" : "down"} armR={T > 0.9 ? "flex" : "hips"} tilt={T < 0.9 ? 0.08 : 0} />
      <Battery p={[0.95, 1.62, 1.6]} v={100} w={0.32} pop={pop(T, 0.9)} />
    </>); } },
];
import { SPECS } from "./toon";
const SPEC_DAD = SPECS.dad;
export const Test20: React.FC = () => <Reel shots={TEST20} />;
export const TEST20_FRAMES = reelFrames(TEST20);
