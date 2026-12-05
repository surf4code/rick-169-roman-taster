import React from "react";
import { AbsoluteFill, Audio, staticFile } from "remotion";
import { ShotDef, Reel } from "../original/frame";
import { Toon, CharLights, Arm, Expr } from "../original/toon";
import { Beach, BEACH_CAMS, OceanDrive, DRIVE_CAMS, TaxiInside, TAXI_CAMS, Store, STORE_CAMS, Swamp, SWAMP_CAMS, Hideout, HIDEOUT_CAMS, Yacht, YACHT_CAMS, Hospital, HOSP_CAMS, LimoInside, LIMO_CAMS } from "./sets";
import { Car, Bx, Glow, V3 } from "./kit3d";
import { Stars, MiniMap, Pop, Health, SkyLoader, SkyController } from "./hud";
import TL from "./timeline.json";

/** "What If You Woke Up Inside GTA 6?" — shots generated from the voice timeline. Everything is three.js:
 *  set layer (blurred per framing), sharp character/HUD layer. 60 fps, continuous motion (no holds), eased camera moves. */
type Cam = { pos: V3; look: V3; fov?: number };
type Who = "you" | "dex" | "mia" | "ray" | "tony" | "npc1" | "npc2" | "npc3" | "nurse" | "pyjama";
type Actor = { who: Who; p: V3; ry?: number | "cam"; sit?: boolean; lie?: boolean; arm?: [Arm, Arm]; e?: Expr; walk?: [V3, V3]; hide?: boolean };
type Scene = { from: number; to: number; set: React.FC<{ t: number }>; cams: Cam[]; spk?: Partial<Record<string, Cam>>; cast: Actor[]; blur?: [number, number]; tone?: "warm" | "cool"; hud?: boolean; extra?: (t: number, T: number) => React.ReactNode };
type Line = { i: number; speaker: string; s: number; e: number };
const LINES: Line[] = (TL as { lines: Line[] }).lines;
const DUR: number = (TL as { dur: number }).dur;

const SPEAKER: Record<string, Who> = { DEX: "dex", MIA: "mia", "OFFICER RAY": "ray", "BIG TONY": "tony", NPC: "npc3" };
const starsAt = (i: number) => (i >= 97 ? 0 : i >= 95 ? 5 : i >= 86 ? 4 : i >= 83 ? 3 : i >= 40 && i <= 44 ? 1 : 0);
// eslint-disable-next-line @typescript-eslint/no-explicit-any
const set = (C: React.FC<any>, props: Record<string, unknown>): React.FC<{ t: number }> => ({ t }) => <C {...props} t={t} />;
const Scooter: React.FC<{ p: V3; ry?: number }> = ({ p, ry = 0 }) => (
  <group position={p} rotation={[0, ry, 0]}><Bx p={[0, 0.12, 0]} s={[0.2, 0.06, 0.8]} c="#5FD6C8" rr={0.02} /><Bx p={[0, 0.55, 0.38]} s={[0.05, 0.9, 0.05]} c="#3A3548" /><Bx p={[0, 0.98, 0.38]} s={[0.5, 0.05, 0.05]} c="#3A3548" />
    {[-0.35, 0.35].map((z) => <mesh key={z} position={[0, 0.08, z]} rotation={[0, 0, Math.PI / 2]}><cylinderGeometry args={[0.08, 0.08, 0.06, 16]} /><meshLambertMaterial color="#1C1838" /></mesh>)}</group>
);

const SCENES: Scene[] = [
  { from: 0, to: 5, set: Beach, cams: [BEACH_CAMS.wakeTop, BEACH_CAMS.ocean, BEACH_CAMS.wakeTop, BEACH_CAMS.close, BEACH_CAMS.wakeTop, BEACH_CAMS.wide], blur: [3, 6], tone: "warm", hud: true,
    cast: [{ who: "you", p: [0, 0.12, 6.4], lie: true, e: { eyes: "open", brow: 0.4 } }] },
  { from: 6, to: 10, set: Beach, cams: [BEACH_CAMS.wide, BEACH_CAMS.med, BEACH_CAMS.low, BEACH_CAMS.med], spk: { NPC: BEACH_CAMS.close }, blur: [2, 5], tone: "warm", hud: true,
    cast: [{ who: "you", p: [0, 0, 6], ry: "cam", e: { brow: 0.3, mouth: "o" } }, { who: "npc1", p: [-6, 0, 8.5], walk: [[-8, 0, 8.5], [6, 0, 8.5]], ry: Math.PI / 2, arm: ["hold", "down"] }, { who: "npc3", p: [1.6, 0, 7.2], ry: -0.8, arm: ["wave", "down"], e: { mouth: "grin", brow: 0.6 } }] },
  { from: 11, to: 11, set: set(OceanDrive, {}), cams: [DRIVE_CAMS.side], blur: [2, 4], hud: true,
    cast: [{ who: "you", p: [6.5, 0.16, 11.5], ry: -Math.PI / 2, e: { eyes: "open", mouth: "o", brow: 0.8 } }], extra: () => <Car p={[3.6, 0, 11.5]} c="#F2C84B" kind="taxi" /> },
  { from: 12, to: 18, set: TaxiInside, cams: [TAXI_CAMS.dash, TAXI_CAMS.side, TAXI_CAMS.dash], spk: { DEX: TAXI_CAMS.dash }, blur: [3, 6], tone: "warm",
    cast: [{ who: "dex", p: [-0.5, 0.05, -0.35], ry: Math.PI, sit: true, arm: ["hold", "chin"] }, { who: "you", p: [0.5, 0.15, 0.85], ry: Math.PI, sit: true, e: { brow: 0.4 } }] },
  { from: 19, to: 24, set: Beach, cams: [BEACH_CAMS.med, BEACH_CAMS.close, BEACH_CAMS.med, BEACH_CAMS.wide, BEACH_CAMS.low, BEACH_CAMS.med], blur: [2, 5], tone: "warm", hud: true,
    cast: [{ who: "you", p: [-5.6, 0, 10.4], ry: "cam", arm: ["down", "poke"], e: { eyes: "happy", mouth: "smile" } }, { who: "npc2", p: [-8.6, 0, 9.4], ry: 0.6, arm: ["hold", "down"] }] },
  { from: 25, to: 28, set: set(OceanDrive, {}), cams: [DRIVE_CAMS.side, DRIVE_CAMS.wide, DRIVE_CAMS.side, DRIVE_CAMS.wide], spk: { RADIO: DRIVE_CAMS.wide }, blur: [2, 4], hud: true,
    cast: [{ who: "you", p: [-6.4, 0.16, 9.4], ry: Math.PI / 2, arm: ["down", "poke"], e: { brow: 0.5, mouth: "grit" } }, { who: "npc1", p: [8, 0.16, 6], ry: -1.2 }, { who: "npc2", p: [8.6, 0.16, 9], ry: -1.6 }, { who: "npc3", p: [-8.4, 0.16, 4], ry: 1.1 }] },
  { from: 29, to: 34, set: Store, cams: [STORE_CAMS.door, STORE_CAMS.counter, STORE_CAMS.you], spk: { MIA: STORE_CAMS.mia }, blur: [2, 6], tone: "cool",
    cast: [{ who: "mia", p: [4.3, 0, 4.25], ry: 0.25, arm: ["hold", "down"], e: { lid: 0.45, brow: -0.2 } }, { who: "you", p: [2.9, 0, 6.6], ry: 2.6, e: { brow: 0.3 } }] },
  { from: 35, to: 37, set: set(OceanDrive, {}), cams: [DRIVE_CAMS.side, DRIVE_CAMS.store, DRIVE_CAMS.wide], blur: [2, 4], hud: true,
    cast: [{ who: "npc2", p: [7.4, 0.16, 7.2], ry: -2.2, arm: ["hold", "wave"], e: { mouth: "grin" } }, { who: "you", p: [6, 0.16, 9], ry: 2.4, e: { brow: -0.2 } }] },
  { from: 38, to: 48, set: set(OceanDrive, {}), cams: [DRIVE_CAMS.scooter, DRIVE_CAMS.scooter, DRIVE_CAMS.side, DRIVE_CAMS.cop, DRIVE_CAMS.scooter, DRIVE_CAMS.cop, DRIVE_CAMS.ramp, DRIVE_CAMS.cop], spk: { "OFFICER RAY": DRIVE_CAMS.cop }, blur: [2, 5], hud: true,
    cast: [{ who: "you", p: [0.8, 0.16, 4.6], ry: -0.4, arm: ["hold", "hold"], e: { mouth: "grit", brow: -0.4 } }, { who: "ray", p: [3.6, 0.16, 4.2], ry: -1.2, arm: ["hips", "down"], e: { lid: 0.5, brow: -0.6 } }],
    extra: (t, T) => <><Scooter p={[0.8, 0.16, 5.1]} ry={-0.4} /><Car p={[5.4, 0, 1]} c="#F4F2F8" kind="police" t={T} /></> },
  { from: 49, to: 53, set: set(TaxiInside, { night: true }), cams: [TAXI_CAMS.back, TAXI_CAMS.dash, TAXI_CAMS.side], spk: { DEX: TAXI_CAMS.dash }, blur: [3, 6], tone: "cool",
    cast: [{ who: "dex", p: [-0.5, 0.05, -0.35], ry: Math.PI, sit: true, arm: ["hold", "hold"] }, { who: "you", p: [0.5, 0.15, 0.85], ry: Math.PI, sit: true, e: { lid: 0.25 } }] },
  { from: 54, to: 60, set: Swamp, cams: [SWAMP_CAMS.wide, SWAMP_CAMS.boat, SWAMP_CAMS.gator, SWAMP_CAMS.gator, SWAMP_CAMS.shack, SWAMP_CAMS.boat], spk: { DEX: SWAMP_CAMS.boat }, blur: [2, 5], tone: "warm", hud: true,
    cast: [{ who: "dex", p: [0.4, 0.55, 3.4], ry: 0.2, arm: ["hold", "chin"] }, { who: "you", p: [-0.5, 0.55, 5], ry: 0.6, e: { brow: 0.5, mouth: "o" } }] },
  { from: 61, to: 62, set: set(OceanDrive, {}), cams: [DRIVE_CAMS.aerial, DRIVE_CAMS.wide], blur: [1, 3], hud: true,
    cast: [{ who: "npc1", p: [8.5, 0.16, 0], walk: [[8.5, 0.16, -6], [8.5, 0.16, 10]], ry: 0 }, { who: "npc2", p: [-8.5, 0.16, 0], walk: [[-8.5, 0.16, 10], [-8.5, 0.16, -6]], ry: Math.PI }, { who: "npc3", p: [9.5, 0.16, 6], walk: [[9.5, 0.16, 12], [9.5, 0.16, 0]], ry: Math.PI }] },
  { from: 63, to: 66, set: set(Store, { flicker: false }), cams: [STORE_CAMS.crate, STORE_CAMS.you], spk: { MIA: STORE_CAMS.crate }, blur: [2, 6], tone: "warm",
    cast: [{ who: "mia", p: [2.8, 0.2, 6.3], ry: 0.5, sit: true, arm: ["hold", "chin"], e: { lid: 0.3 } }, { who: "you", p: [1.6, 0, 6.9], ry: 2.3, e: { brow: 0.3 } }] },
  { from: 67, to: 67, set: set(OceanDrive, {}), cams: [DRIVE_CAMS.side], blur: [2, 4], hud: true,
    cast: [{ who: "you", p: [6.5, 0.16, 11.5], ry: -Math.PI / 2, e: { brow: 0.7, mouth: "o" } }], extra: (t) => <Car p={[4.2, 0, 11.5 - Math.max(0, 1 - t / 1.5) * 12]} c="#F28AB8" kind="limo" /> },
  { from: 68, to: 71, set: LimoInside, cams: [LIMO_CAMS.tony, LIMO_CAMS.back, LIMO_CAMS.tony], spk: { "BIG TONY": LIMO_CAMS.tony }, blur: [3, 6], tone: "warm",
    cast: [{ who: "tony", p: [-0.75, 0.3, 0.6], ry: Math.PI / 2, sit: true, arm: ["hold", "wave"], e: { mouth: "grin" } }, { who: "you", p: [0.75, 0.3, 0.9], ry: -Math.PI / 2, sit: true, e: { brow: 0.5 } }] },
  { from: 72, to: 79, set: Hideout, cams: [HIDEOUT_CAMS.wide, HIDEOUT_CAMS.wall, HIDEOUT_CAMS.tony, HIDEOUT_CAMS.you, HIDEOUT_CAMS.tony, HIDEOUT_CAMS.you, HIDEOUT_CAMS.you, HIDEOUT_CAMS.you], spk: { "BIG TONY": HIDEOUT_CAMS.tony }, blur: [2, 6], tone: "warm",
    cast: [{ who: "tony", p: [0.6, 0, 1.9], ry: 0.3, arm: ["wave", "hips"], e: { mouth: "grin" } }, { who: "you", p: [-0.6, 0, 3.7], ry: 2.8, e: { brow: -0.2, lid: 0.2 } }] },
  { from: 80, to: 84, set: set(Yacht, {}), cams: [YACHT_CAMS.wide, YACHT_CAMS.flamingo, YACHT_CAMS.party, YACHT_CAMS.alarm, YACHT_CAMS.party], spk: { "BIG TONY": YACHT_CAMS.party }, blur: [2, 5], tone: "cool", hud: true,
    cast: [{ who: "you", p: [1.6, 0.1, -1.4], ry: 2.6, arm: ["hold", "poke"], e: { mouth: "grit", brow: -0.5 } }, { who: "tony", p: [-1, 0.1, 1.2], ry: 0.6, arm: ["up", "up"], e: { mouth: "laugh" } }, { who: "npc2", p: [-2.4, 0.1, -1], ry: 1, e: { mouth: "o" } }, { who: "npc1", p: [2.8, 0.1, 1.6], ry: -2 }] },
  { from: 85, to: 91, set: LimoInside, cams: [LIMO_CAMS.back, LIMO_CAMS.rear, LIMO_CAMS.tony, LIMO_CAMS.rear, LIMO_CAMS.tony, LIMO_CAMS.back, LIMO_CAMS.rear], spk: { "BIG TONY": LIMO_CAMS.tony }, blur: [2, 4], tone: "cool", hud: true,
    cast: [{ who: "tony", p: [-0.75, 0.3, 0.6], ry: Math.PI / 2, sit: true, arm: ["up", "wave"], e: { mouth: "laugh", eyes: "squeeze" } }, { who: "you", p: [0.3, 0.3, -1.05], ry: Math.PI, sit: true, arm: ["hold", "hold"], e: { mouth: "grit", brow: -0.8 } }] },
  { from: 92, to: 96, set: set(OceanDrive, { night: true, chase: true }), cams: [DRIVE_CAMS.chase, DRIVE_CAMS.chase, DRIVE_CAMS.chase, DRIVE_CAMS.chase, DRIVE_CAMS.aerial], blur: [1, 3], tone: "cool", hud: true, cast: [],
    extra: (t, T) => <><Car p={[0, 0, 4 - (T % 6) * 2]} c="#F28AB8" kind="limo" lights />{[0, 1, 2].map((i) => <Car key={i} p={[(i - 1) * 3.4, 0, 12 + i * 2 - (T % 6) * 2]} c="#F4F2F8" kind="police" t={T + i * 0.3} lights />)}
      <SkyLoader p={[0, 22, -60]} t={T} s={4} /><SkyController p={[10, 26, -70]} t={T} s={14} o={0.18} /></> },
  { from: 97, to: 99, set: set(Hospital, {}), cams: [HOSP_CAMS.front, HOSP_CAMS.wake, HOSP_CAMS.front], blur: [2, 5], tone: "warm",
    cast: [{ who: "you", p: [0.4, 0, 4], ry: "cam", e: { brow: 0.6, mouth: "o" } }], extra: (t, T) => <SkyController p={[0, 18, -40]} t={T} s={10} o={0.12} /> },
  { from: 100, to: 102, set: set(Hospital, { inside: true }), cams: [HOSP_CAMS.mop, HOSP_CAMS.desk, HOSP_CAMS.lobby], blur: [2, 5], tone: "cool",
    cast: [{ who: "nurse", p: [-1.1, 0, 4.6], ry: 0.6, arm: ["hold", "hold"], e: { lid: 0.4 } }, { who: "npc3", p: [1, 0, 2.3], ry: Math.PI, arm: ["down", "poke"] }, { who: "you", p: [3, 0, 5.4], ry: -1.3, e: { brow: -0.4, lid: 0.2 } }] },
  { from: 103, to: 107, set: set(Hospital, {}), cams: [HOSP_CAMS.wake, HOSP_CAMS.front, HOSP_CAMS.wake, HOSP_CAMS.front, HOSP_CAMS.wake], blur: [2, 6], tone: "warm",
    cast: [{ who: "you", p: [0.4, 0, 4], ry: "cam", e: { brow: 0.6, gaze: [0, 0.5] } }], extra: (t, T) => <><SkyController p={[0, 16, -30]} t={T} s={12} o={0.3} /><SkyLoader p={[-6, 14, -30]} t={T} s={2} /></> },
  { from: 108, to: 112, set: Store, cams: [STORE_CAMS.door, STORE_CAMS.mia, STORE_CAMS.you, STORE_CAMS.counter, STORE_CAMS.mia], spk: { MIA: STORE_CAMS.mia }, blur: [2, 6], tone: "cool",
    cast: [{ who: "mia", p: [4.3, 0, 4.25], ry: 0.25, arm: ["hold", "down"], e: { brow: 0.2 } }, { who: "you", p: [2.9, 0, 6.6], ry: 2.6, arm: ["wave", "down"], e: { brow: 0.6, mouth: "o" } }] },
  { from: 113, to: 120, set: Beach, cams: [BEACH_CAMS.wide, BEACH_CAMS.med, BEACH_CAMS.close, BEACH_CAMS.med, BEACH_CAMS.wide, BEACH_CAMS.med, BEACH_CAMS.low, BEACH_CAMS.med], spk: { "OFFICER RAY": BEACH_CAMS.close }, blur: [2, 5], tone: "warm",
    cast: [{ who: "you", p: [-0.8, 0, 6], ry: 0.4 }, { who: "dex", p: [0.9, 0, 5.4], ry: -0.4, arm: ["hips", "wave"] }, { who: "mia", p: [-2.2, 0, 5.2], ry: 0.6, arm: ["wave", "down"] }, { who: "ray", p: [0.2, 0, 7.4], ry: -0.1, arm: ["hold", "down"], e: { lid: 0.5 } }] },
  { from: 121, to: 131, set: Beach, cams: [BEACH_CAMS.wide, BEACH_CAMS.wide, BEACH_CAMS.close, BEACH_CAMS.med, BEACH_CAMS.ocean, BEACH_CAMS.wide, BEACH_CAMS.ocean, BEACH_CAMS.med, BEACH_CAMS.close, BEACH_CAMS.close, BEACH_CAMS.med], spk: { MIA: BEACH_CAMS.close }, blur: [2, 5], tone: "warm", hud: true,
    cast: [{ who: "you", p: [-0.8, 0, 6], ry: "cam", arm: ["down", "wave"], e: { eyes: "happy", mouth: "smile" } }, { who: "dex", p: [1.4, 0, 6.6], ry: -0.5, arm: ["down", "wave"], e: { mouth: "grin" } }, { who: "mia", p: [-2.4, 0, 5.4], ry: 0.6, arm: ["wave", "down"], e: { mouth: "smile" } },
      { who: "ray", p: [0.4, 0, 8], ry: 0, arm: ["wave", "hold"], e: { mouth: "smile", lid: 0.3 } }, { who: "npc1", p: [3, 0, 9], ry: -0.8, arm: ["hold", "wave"] }, { who: "npc2", p: [-4, 0, 8.6], ry: 0.9, arm: ["wave", "down"] }, { who: "npc3", p: [5, 0, 2], walk: [[7, 0, 1], [-4, 0, 1]], ry: -Math.PI / 2 }],
    extra: (t, T) => <SkyController p={[0, 24, -80]} t={T} s={16} o={0.2} /> },
];
const sceneOf = (i: number) => SCENES.find((s) => i >= s.from && i <= s.to)!;

/** smooth talk amount (0..1): syllable-rate wobble with a soft envelope */
const talkAmt = (t: number, s: number, e: number) => (t < s || t > e ? 0 : Math.min(1, (t - s) / 0.08, (e - t) / 0.08) * (0.35 + 0.65 * Math.abs(Math.sin(t * 17.5) * Math.cos(t * 6.3))));
const blinkSmooth = (t: number, seed: number) => { const per = 3.1 + (seed % 4) * 0.45, x = (t + seed * 1.3) % per; return x < 0.06 ? x / 0.06 : x < 0.12 ? 1 : x < 0.2 ? 1 - (x - 0.12) / 0.08 : 0; };

const shotsFrom = (): ShotDef[] => {
  const out: ShotDef[] = []; let camIx = 0, lastScene: Scene | null = null;
  LINES.forEach((L, li) => {
    const sc = sceneOf(L.i); if (sc !== lastScene) { camIx = 0; lastScene = sc; }
    const next = LINES[li + 1], end = next ? next.s : DUR, len = end - L.s;
    const parts = len > 4.6 ? 2 : 1;
    for (let k = 0; k < parts; k++) {
      const s0 = L.s + (len / parts) * k, dur = len / parts;
      const spkCam = sc.spk?.[L.speaker] ?? (L.speaker === "NARRATOR" || L.speaker === "THE PLAYER" || L.speaker === "RADIO" ? undefined : undefined);
      const base = spkCam && k === 0 ? spkCam : sc.cams[camIx++ % sc.cams.length];
      const close = (base.fov ?? 40) <= 32;
      const drift: V3 = [(camIx % 2 ? 1 : -1) * 0.12, 0.03, 0];
      const fwd: V3 = [(base.look[0] - base.pos[0]) * 0.06, (base.look[1] - base.pos[1]) * 0.06, (base.look[2] - base.pos[2]) * 0.06];
      const c1: Cam = { pos: [base.pos[0] + fwd[0] + drift[0], base.pos[1] + fwd[1] + drift[1], base.pos[2] + fwd[2]], look: base.look, fov: base.fov };
      const lineIx = L.i, stars = starsAt(lineIx);
      out.push({
        id: `l${L.i}_${k}`, dur, vo: L.speaker, set: sc.set, bgBlur: close ? (sc.blur?.[1] ?? 6) : (sc.blur?.[0] ?? 2), cam: [base, c1], rim: "none", vig: 0.45,
        near: ({ t }) => {
          const T = s0 + t; // global time
          const cur = LINES.filter((x) => T >= x.s && T < (LINES[LINES.indexOf(x) + 1]?.s ?? DUR))[0] ?? L;
          return (<>
            <CharLights tone={sc.tone ?? "warm"} from={[-3, 4, 4]} />
            {sc.extra?.(t, T)}
            {sc.cast.map((a, ai) => {
              if (a.hide) return null;
              const talking = SPEAKER[cur.speaker] === a.who, amt = talking ? talkAmt(T, cur.s + 0.05, (LINES[LINES.indexOf(cur) + 1]?.s ?? DUR) - 0.25) : 0;
              const wk = a.walk ? ((T * 0.12 + ai * 0.3) % 1) : 0;
              const p: V3 = a.walk ? [a.walk[0][0] + (a.walk[1][0] - a.walk[0][0]) * wk, a.walk[0][1], a.walk[0][2] + (a.walk[1][2] - a.walk[0][2]) * wk] : a.p;
              const ry = a.ry === "cam" ? Math.atan2(base.pos[0] - p[0], base.pos[2] - p[2]) : a.ry ?? 0;
              const waveAll = lineIx >= 122 && lineIx <= 124;
              const e: Expr = { ...(a.e ?? {}), ...(amt > 0 ? { mouth: amt > 0.55 ? "o" : amt > 0.25 ? "grin" : "flat" } : {}) };
              const step = a.walk ? Math.sin(T * 9 + ai) * 0.03 : 0;
              return <Toon key={ai} who={a.who} t={T} p={[p[0], p[1] + Math.abs(step), p[2]]} ry={ry} sitting={a.sit} lying={a.lie} e={e}
                blink={blinkSmooth(T, ai + 1)} armL={waveAll ? "wave" : a.arm?.[0] ?? "down"} armR={waveAll ? "up" : talking ? (Math.sin(T * 1.7) > 0 ? "chin" : "hold") : a.arm?.[1] ?? "down"}
                yaw={Math.sin(T * 0.7 + ai) * 0.08 + (talking ? Math.sin(T * 2.3) * 0.06 : 0)} tilt={Math.sin(T * 0.9 + ai * 2) * 0.05} nod={talking ? Math.sin(T * 3.1) * 0.04 : 0} />;
            })}
            {sc.hud && lineIx >= 3 && <><MiniMap t={T} /><Stars n={stars} t={T} /><Health v={lineIx === 23 ? 0.78 : 1} /></>}
            {lineIx === 20 && <Pop txt="+5 RESPECT" t={T} at={L.s + 0.6} />}
            {lineIx === 47 && (() => { const u = Math.min(1, t / Math.max(0.5, dur)); return <Car p={[-3 + u * 2, 0.8 + Math.sin(u * Math.PI) * 6, -55 + u * 30]} ry={Math.PI} c="#E85A4A" />; })()}
            {lineIx === 96 && t > dur * 0.55 && <mesh position={[0, 0, 0]}><sphereGeometry args={[60, 16, 12]} /><meshBasicMaterial color="#FFFFFF" side={1} transparent opacity={Math.min(1, (t - dur * 0.55) / (dur * 0.4))} toneMapped={false} /></mesh>}
          </>);
        },
      });
    }
  });
  return out;
};
export const GTA_SHOTS = shotsFrom();
export const GTA_FRAMES = Math.round(DUR * 60);
export const GtaFilm: React.FC = () => (
  <AbsoluteFill>
    <Reel shots={GTA_SHOTS} />
    <Audio src={staticFile("gta/vo_full.mp3")} />
  </AbsoluteFill>
);
