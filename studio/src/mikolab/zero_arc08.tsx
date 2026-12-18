import React from "react";
import { Scene, Actor, V3, SetId } from "./engine";
import { Gold, rel, cam, ss } from "./zero_scenes";
import { Cue, C } from "./zero_audio";
import { skelShiver } from "./zero_cast_ag";
import "./zero_cast";
import "./zero_cast_ag";
import "./zero_acts_ag";
import "./zero_sets_ag";

/**
 * ZERO arc 8 (424.52-511.82 s; dur 87.3 s = 5238 frames; public/zero/a08/timeline.json).
 * The pit -> jump/slide/fingernails -> cold & dark -> vertical crane counting graves (91, 92) ->
 * midnight clay steps -> climbs out ("the rain") -> BOMB UNDER THE TABLE: four bony fingertips slide back into clay ("It's alive") ->
 * bone rebuilds every 10 years (x-ray palm + 10/teen/adult walk + Osric's RED MOON / TEN YEARS notice) ->
 * That winter: Lyra Thorne, Cassius courtyard drill (chains, orders, 50 soldiers flinch) ->
 * Row 4 bench dialogue ("Why is it so quiet here?" / "It's a cemetery." / "This one's quiet.") ->
 * pre-dawn white lily on grave 412 -> Squeak honey cake raid -> warm two-cakes button.
 */

// ------------------------------------------------------------------ 2D full-screen inserts & overlays
/** YouTube-safe clay clawing & fingernails crack: NO blood, NO red — fingers scrape wet clay and recoil into a fist */
const ClayHandsCrack: React.FC<{ t: number }> = ({ t }) => {
  const pull = ss((t - 0.15) / 0.55), snap = ss((t - 1.15) / 0.18);
  const sh = snap > 0.05 && snap < 0.95 ? Math.sin(t * 90) * 8 : 0;
  return <g transform={`translate(${sh} 0)`}>
    <rect x={-40} y={-40} width={1360} height={800} fill="#463428" />
    {[0, 1, 2, 3, 4, 5].map((i) => <rect key={i} x={-40} y={i * 130} width={1360} height={110} fill={i % 2 ? "#523D2E" : "#4A3629"} />)}
    {/* Wet clay drag streaks */}
    {[-80, -30, 20, 70].map((dx, i) => <path key={i} d={`M ${640 + dx} 160 L ${640 + dx} ${260 + pull * 220}`} stroke="#2E2018" strokeWidth={18} strokeLinecap="round" opacity={0.75} />)}
    {/* Hand gripping clay, then recoiling sharply into a tight fist */}
    <g transform={`translate(640 ${250 + pull * 200 - snap * 70}) scale(${1 - snap * 0.12})`}>
      <path d="M -95 40 C -100 -45 100 -45 95 40 L 84 115 C 36 135 -36 135 -84 115 Z" fill="#F2D6C0" stroke="#151230" strokeWidth={8} strokeLinejoin="round" />
      {[-60, -20, 20, 60].map((fx, i) => <rect key={i} x={fx - 17} y={snap > 0.5 ? -8 : -78} width={34} height={snap > 0.5 ? 54 : 92} rx={15} fill="#FFE8D6" stroke="#151230" strokeWidth={7} />)}
      {/* Impact flash lines on crack */}
      {snap > 0.05 && snap < 0.85 && <g opacity={1 - snap}>
        {[-120, -60, 60, 120].map((x, i) => <path key={i} d={`M ${x} -95 l ${x * 0.25} -45`} stroke="#FFF4DC" strokeWidth={6} strokeLinecap="round" />)}
      </g>}
    </g>
    {/* Falling clay crumbs */}
    {[0, 1, 2, 3, 4, 5].map((i) => <circle key={i} cx={520 + i * 48} cy={220 + ((t * 420 + i * 90) % 520)} r={6 + (i % 3) * 4} fill="#3A281E" />)}
  </g>;
};

/** BOMB UNDER THE TABLE: empty moonlit pit steps, then four clean stylized white skeleton fingertips retract into the clay on "alive" */
const BonyFingersRetract: React.FC<{ t: number; retractAt: number }> = ({ t, retractAt }) => {
  const ret = ss((t - retractAt) / 0.7);
  const sink = ss((t - retractAt - 0.15) / 0.85);
  return <g>
    <defs><radialGradient id="bfBg" cx="0.5" cy="0.35" r="0.85">
      <stop offset="0" stopColor="#2A385C" /><stop offset="1" stopColor="#0C1022" /></radialGradient></defs>
    <rect x={-40} y={-40} width={1360} height={800} fill="url(#bfBg)" />
    {/* Pit clay wall */}
    <rect x={160} y={0} width={960} height={720} fill="#463834" stroke="#151230" strokeWidth={8} />
    {/* Clay steps along the wall */}
    {[0, 1, 2].map((i) => {
      const y = 180 + i * 185, x = i % 2 ? 720 : 540;
      const sx = 1 - sink * 0.45;
      return <g key={i} transform={`translate(${x} ${y})`}>
        <ellipse cx={0} cy={10} rx={125 * sx} ry={46} fill="#5E4A42" stroke="#151230" strokeWidth={7} />
        {/* On the middle step: four clean stylized bone fingertips retracting back into the clay */}
        {i === 1 && ret < 0.98 && <g clipPath="url(#bfClip)">
          <defs><clipPath id="bfClip"><rect x={-140} y={-80} width={280} height={95} /></clipPath></defs>
          <g transform={`translate(0 ${ret * 78})`}>
            {[-42, -14, 14, 42].map((fx, j) => <g key={j}>
              <rect x={fx - 10} y={-52 + (j % 2) * 8} width={20} height={58} rx={9} fill="#F2ECE0" stroke="#151230" strokeWidth={5} />
              <line x1={fx - 7} y1={-22 + (j % 2) * 8} x2={fx + 7} y2={-22 + (j % 2) * 8} stroke="#B8B0A0" strokeWidth={3} />
            </g>)}
          </g>
        </g>}
      </g>;
    })}
    {/* Moonlight beam + falling pebble */}
    <rect x={160} y={0} width={960} height={720} fill="#88A8F0" opacity={0.14} style={{ mixBlendMode: "screen" }} />
    {ret > 0.2 && <circle cx={750} cy={380 + (ret - 0.2) * 420} r={7} fill="#2A201E" />}
  </g>;
};

/** Stylized frost-blue x-ray hand (clean, non-medical) showing bone rebuilding */
const XRayHand: React.FC<{ t: number }> = ({ t }) => {
  const push = 1 + t * 0.035, pulse = 0.65 + 0.35 * Math.sin(t * 4);
  return <g transform={`translate(640 360) scale(${push}) translate(-640 -360)`}>
    <defs><radialGradient id="xrBg" cx="0.5" cy="0.5" r="0.72">
      <stop offset="0" stopColor="#26406E" /><stop offset="1" stopColor="#090E1E" /></radialGradient></defs>
    <rect x={-40} y={-40} width={1360} height={800} fill="url(#xrBg)" />
    {/* Soft translucent hand silhouette */}
    <g transform="translate(640 420)">
      <path d="M -92 220 L -92 10 C -92 -40 -145 -80 -132 -120 C -118 -150 -78 -110 -65 -55 L -65 -210 C -65 -240 -26 -240 -26 -210 L -26 -70 L -16 -245 C -16 -275 24 -275 24 -245 L 24 -70 L 38 -230 C 38 -260 76 -260 76 -230 L 76 -55 L 92 -185 C 92 -215 128 -215 128 -185 L 114 40 C 110 110 85 150 75 220 Z"
        fill="#7EB8F2" opacity={0.28} stroke="#B8E4FF" strokeWidth={5} />
      {/* Stylized white-blue finger & palm bones */}
      {[[-46, -198, -32, 35], [4, -230, 0, 30], [56, -214, 32, 35], [108, -172, 62, 48], [-110, -106, -54, 48]].map(([x1, y1, x2, y2], i) => (
        <g key={i} opacity={0.85 * pulse + 0.15}>
          <line x1={x1} y1={y1} x2={x2} y2={y2} stroke="#E8F6FF" strokeWidth={15} strokeLinecap="round" />
          <circle cx={x1} cy={y1} r={9} fill="#FFFFFF" /><circle cx={(x1 + x2) / 2} cy={(y1 + y2) / 2} r={8} fill="#D8F0FF" />
        </g>
      ))}
      <ellipse cx={8} cy={78} rx={68} ry={34} fill="#D8F0FF" opacity={0.7} />
      {/* Drifting luminous bone motes (tearing down & rebuilding) */}
      {Array.from({ length: 18 }, (_, i) => {
        const u = (t * 0.6 + i / 18) % 1, a = i * 1.9;
        return <circle key={i} cx={Math.cos(a) * (90 + u * 160)} cy={-40 + Math.sin(a) * (110 + u * 130)} r={3 + (i % 4)} fill="#B8E8FF" opacity={Math.sin(u * Math.PI) * 0.85} />;
      })}
    </g>
  </g>;
};

/** Fast graphic insert: iron chains jerking taut in the Thorne courtyard */
const ChainsInsert: React.FC<{ t: number }> = ({ t }) => {
  const taut = ss(t / 0.16), vib = (1 - taut) * Math.sin(t * 70) * 16;
  return <g>
    <rect x={-40} y={-40} width={1360} height={800} fill="#141A2E" />
    {Array.from({ length: 11 }, (_, i) => (
      <g key={i} transform={`translate(${110 + i * 106} ${360 + (i % 2 ? -6 : 6) + vib * Math.sin(i)}) rotate(${i % 2 ? 12 : -12})`}>
        <rect x={-52} y={-28} width={104} height={56} rx={26} fill="none" stroke="#0C0E18" strokeWidth={24} />
        <rect x={-52} y={-28} width={104} height={56} rx={26} fill="none" stroke="#8C96A8" strokeWidth={13} />
        <path d="M -32 -22 L 26 -22" stroke="#D8E4F4" strokeWidth={4} strokeLinecap="round" opacity={0.6} />
      </g>
    ))}
  </g>;
};

/** Cold winter snow vignette + warm honey-cake button */
/** moonlight lift: screen-blends the crushed blacks of the night pit up to a readable navy */
const NightLift: React.FC<{ c?: string }> = ({ c = "#34406A" }) => <rect x={0} y={0} width={1280} height={720} fill={c} style={{ mixBlendMode: "screen" }} />;
const ColdVignette: React.FC = () => <g><NightLift />
  <defs><radialGradient id="cv8" cx="0.5" cy="0.5" r="0.78">
    <stop offset="0.58" stopColor="#0A1432" stopOpacity={0} /><stop offset="1" stopColor="#0A1432" stopOpacity={0.3} /></radialGradient></defs>
  <rect x={0} y={0} width={1280} height={720} fill="url(#cv8)" />
</g>;

// ------------------------------------------------------------------ Scenes
const RIM = 1.95;
const PIT_NIGHT: Scene = {
  id: "a8_pit", set: "pit" as SetId,
  setProps: { mode: "drain", drainRange: [1.5, 12.2], hideLadder: true, clayStepsAt: 21.8, lunchboxInPit: true }, light: [-6, 10, -4],
  wide: cam([0, 6.8, 3.6], [0, 0.5, 0], 42),
  actors: [
    { id: "akira", cast: "AKIRA14", at: [0.0, 0, 0.2], turn: 0.1, expr: "sad" },
    { id: "garrick", cast: "GARRICK14", at: [0.0, RIM, -1.95], turn: 0, expr: "smug" },
    { id: "pell", cast: "PELL14", at: [-1.05, RIM, -2.1], turn: 0.3, expr: "grin" },
    { id: "dace", cast: "DACE14", at: [1.05, RIM, -2.1], turn: -0.3, expr: "laugh" },
    { id: "sable", cast: "SABLE14", at: [-0.55, RIM, -2.2], turn: 0.2, expr: "smug" },
  ],
  beats: [
    // Handoff from Arc 7 ("forget dinner") -> crew walks off the rim as the sun goes down
    { line: 0, act: { garrick: { do: "walk", to: [-4.5, RIM, -4.5], walk: 2.2, at: 0.65 }, pell: { do: "walk", to: [-5.5, RIM, -4.5], walk: 2.1, at: 0.75 },
        dace: { do: "walk", to: [-3.8, RIM, -4.8], walk: 2.3, at: 0.8 }, sable: { do: "walk", to: [-5.0, RIM, -4.2], walk: 2.0, at: 0.7 } }, hide: ["akira"],
      frame: { kind: "cam", cam: cam([0, 0.7, 1.0], [0, 2.75, -1.95], 48), cam1: cam([0, 0.6, 1.1], [0, 2.95, -2.1], 50) },
      overlay: (t, _c, ctx) => <><NightLift c="#3E3446" /><Gold text="THEY LEAVE." x={640} y={620} t={t} at={rel(ctx, t, 1.7)} size={54} white /></> },
    // High diagonal creep down into the wet clay trap
    { line: 3, act: { akira: "look_down" }, hide: ["garrick", "pell", "dace", "sable"],
      frame: { kind: "cam", cam: cam([2.0, 4.4, 2.6], [0, 0.55, 0.0], 42), cam1: cam([1.5, 3.4, 2.0], [0, 0.5, 0.0], 38) },
      overlay: (t, _c, ctx) => <><NightLift c="#2E2A30" /><Gold text="6 FEET OF WET CLAY" x={640} y={102} t={t} at={rel(ctx, t, 3.8)} size={54} white /></> },
    // Jump / slide / jump again
    { line: 4, act: { akira: [{ do: "jump_wall", at: 0.1 }, { do: "slump", at: 1.1 }, { do: "jump_wall", at: 2.1 }] }, expr: { akira: "angry" },
      hide: ["garrick", "pell", "dace", "sable"], shake: [[6.2, 0.28], [8.1, 0.34]],
      frame: { kind: "cam", cam: cam([0.85, 0.95, 1.35], [0.0, 1.15, -0.5], 44), cam1: cam([0.85, 1.25, 1.35], [0.0, 1.45, -0.6], 44) },
      overlay: (t, _c, ctx) => <><NightLift c="#302C3A" /><Gold text="JUMP" x={320} y={180} t={t} at={rel(ctx, t, 6.08)} size={58} white until={rel(ctx, t, 6.85)} />
        <Gold text="SLIDE" x={960} y={560} t={t} at={rel(ctx, t, 6.94)} size={58} white until={rel(ctx, t, 7.85)} /></> },
    // Two fingernails crack (YouTube-safe insert)
    { line: 7, hide: ["garrick", "pell", "dace", "sable"], shake: [[10.05, 0.4]],
      frame: { kind: "cam", cam: cam([0, 3, 4], [0, 0, 0]) },
      overlay: (t, _c, ctx) => <><ClayHandsCrack t={t - rel(ctx, t, 8.6)} /><Gold text="TWO FINGERNAILS CRACK" x={640} y={620} t={t} at={rel(ctx, t, 9.38)} size={48} white /></> },
    // Cold & dark -> sitting with knees up
    { line: 8, act: { akira: "hug_knees" }, expr: { akira: "sad" }, hide: ["garrick", "pell", "dace", "sable"],
      frame: { kind: "cam", cam: cam([0.55, 1.55, 1.3], [0, 0.65, 0.0], 42), cam1: cam([0.35, 0.95, 1.15], [0, 0.55, 0.1], 36) },
      overlay: (t, _c, ctx) => <><ColdVignette />
        <Gold text="COLD" x={350} y={180} t={t} at={rel(ctx, t, 11.25)} size={56} white until={rel(ctx, t, 12.2)} />
        <Gold text="DARK" x={930} y={180} t={t} at={rel(ctx, t, 12.45)} size={56} white /></> },
    // Vertical CRANE straight up out of the pit while counting graves: 91, 92
    { line: 10, act: { akira: "hug_knees" }, hide: ["garrick", "pell", "dace", "sable"],
      frame: { kind: "cam", cam: cam([0, 1.3, 1.3], [0, 0.55, 0.15], 38), cam1: cam([0, 5.2, 2.4], [0, 0.5, 0.0], 44), cam2: cam([0, 10.5, 3.8], [0, 0.4, -0.5], 48), mid: 0.45 },
      overlay: (t, _c, ctx) => <><ColdVignette />
        <Gold text="91" x={480} y={180} t={t} at={rel(ctx, t, 16.38)} size={82} until={rel(ctx, t, 17.1)} />
        <Gold text="92" x={800} y={180} t={t} at={rel(ctx, t, 17.16)} size={82} /></> },
    // Midnight: clay wall shifts (near silence, wind only) — full shocked face framed cleanly
    { line: 13, act: { akira: "hug_knees" }, expr: { akira: "shock" }, hide: ["garrick", "pell", "dace", "sable"], shake: [[21.45, 0.35]],
      frame: { kind: "cam", cam: cam([-0.55, 1.0, 1.38], [0.02, 0.68, -0.35], 40), cam1: cam([-0.38, 0.96, 1.05], [0.02, 0.66, -0.35], 38) },
      overlay: (t, _c, ctx) => <><ColdVignette /><Gold text="MIDNIGHT" x={640} y={115} t={t} at={rel(ctx, t, 19.54)} size={56} white /></> },
    // Tilt up following the clay lumps pushing out like steps!
    { line: 14, hide: ["akira", "garrick", "pell", "dace", "sable"],
      frame: { kind: "cam", cam: cam([0, 0.65, 0.5], [0, 0.45, -1.55], 42), cam1: cam([0, 1.15, 0.45], [0, 1.65, -1.55], 44) },
      overlay: (t, _c, ctx) => <><ColdVignette /><Gold text="LIKE STEPS" x={640} y={620} t={t} at={rel(ctx, t, 25.4)} size={62} /></> },
    // Climbs out -> deadpan check for rain under a clear starry sky
    { line: 17, act: { akira: [{ do: "walk", to: [0.0, RIM, -2.2], walk: 1.0, at: -0.1 }, { do: "palm_out", at: 1.1 }] }, expr: { akira: "flat" },
      hide: ["garrick", "pell", "dace", "sable"],
      frame: { kind: "cam", cam: cam([0.4, 2.75, 0.8], [0, 2.95, -2.2], 38), cam1: cam([0.4, 2.8, 0.5], [0, 3.0, -2.2], 36) },
      overlay: (t, _c, ctx) => <><ColdVignette /><Gold text="IT WAS THE RAIN." x={640} y={620} t={t} at={rel(ctx, t, 28.4)} size={48} white /></> },
    // BOMB UNDER THE TABLE: empty pit hold, four bony fingers slide back into the clay on "alive"
    { line: 19, hide: ["akira", "garrick", "pell", "dace", "sable"],
      frame: { kind: "cam", cam: cam([0, 4, 2], [0, 0, 0]) },
      overlay: (t, _c, ctx) => <>
        <BonyFingersRetract t={t - rel(ctx, t, 29.25)} retractAt={rel(ctx, t, 32.5) - rel(ctx, t, 29.25)} />
        <Gold text="IT ISN'T STONE." x={640} y={96} t={t} at={rel(ctx, t, 31.4)} size={54} white until={rel(ctx, t, 32.45)} />
        <Gold text="IT'S ALIVE." x={640} y={102} t={t} at={rel(ctx, t, 32.7)} size={78} />
      </> },
  ],
};

// Fact beat: x-ray hand rebuild + 10 -> teen -> adult walk through daytime cemetery + Osric's notice
const BONE_FACT: Scene = {
  id: "a8_bone_fact", set: "cem_ag" as SetId, setProps: { mode: "day" }, light: [-8, 16, 10],
  wide: cam([0, 1.4, 5.2], [0, 1.0, 0.5], 38),
  actors: [
    { id: "a10", cast: "AKIRA10", at: [-4.4, 0, 0.8], turn: 0.45, expr: "flat", walk: [[-4.4, 0, 0.8], [-2.2, 0, 0.8], 36.8, 38.4] },
    { id: "a14", cast: "AKIRA14", at: [-1.4, 0, 0.8], turn: 0.45, expr: "flat", walk: [[-1.4, 0, 0.8], [0.8, 0, 0.8], 38.2, 39.7] },
    { id: "a20", cast: "AKIRA20", at: [1.6, 0, 0.8], turn: 0.45, expr: "flat", walk: [[1.6, 0, 0.8], [3.8, 0, 0.8], 39.5, 41.2] },
  ],
  beats: [
    { line: 22, hide: ["a10", "a14", "a20"], frame: { kind: "cam", cam: cam([0, 2, 5], [0, 1, 0]) },
      overlay: (t, _c, ctx) => <><XRayHand t={t - rel(ctx, t, 33.6)} /><Gold text="TEARS IT DOWN & REBUILDS IT" x={640} y={625} t={t} at={rel(ctx, t, 34.4)} size={42} white /></> },
    { line: 23, act: { a10: "shovel", a14: "shovel", a20: "shovel" },
      frame: { kind: "cam", cam: cam([-2.4, 1.25, 4.9], [-2.4, 0.95, 0.8], 38), cam1: cam([2.4, 1.35, 5.1], [2.4, 1.05, 0.8], 38) },
      overlay: (t, _c, ctx) => <><Gold text="EVERY 10 YEARS" x={640} y={115} t={t} at={rel(ctx, t, 37.5)} size={64} />
        <Gold text="BRAND NEW SKELETON" x={640} y={625} t={t} at={rel(ctx, t, 39.5)} size={50} white /></> },
  ],
};

const NOTICE_S: Scene = {
  id: "a8_notice", set: "cem_ag" as SetId, setProps: { mode: "winter", showNotice: true }, light: [0, 5, 4],
  wide: cam([0, 1.5, 0.85], [0, 1.45, -1.9], 34), actors: [],
  beats: [
    { line: 24, frame: { kind: "cam", cam: cam([0, 1.5, 0.85], [0, 1.45, -1.9], 34), cam1: cam([0, 1.48, 0.35], [0, 1.45, -1.9], 32) },
      overlay: (t, _c, ctx) => <><ColdVignette /><Gold text="10 YEARS." x={640} y={102} t={t} at={rel(ctx, t, 40.9)} size={76} />
        <Gold text="THAT'S HOW LONG YOU'VE GOT." x={640} y={645} t={t} at={rel(ctx, t, 42.1)} size={42} white /></> },
  ],
};

// Winter arrival: Lyra enters the snowy cemetery at night
const WINTER_INTRO: Scene = {
  id: "a8_winter_intro", set: "cem_ag" as SetId, setProps: { mode: "winter", showBench: true, lanternAt: [-1.05, 0.52, 0.8] }, light: [-1.1, 1.2, 1.2],
  wide: cam([0, 4.2, 6.2], [0, 0.9, 0], 42),
  actors: [
    { id: "akira", cast: "AKIRA14", at: [-1.2, 0, 1.0], turn: 0.35, expr: "flat" },
    { id: "lyra", cast: "LYRA14", at: [1.0, 0, -0.8], turn: -0.25, expr: "flat" },
  ],
  beats: [
    { line: 26, act: { akira: "lantern_hold", lyra: { do: "walk", to: [0.85, 0, 0.6], walk: 3.1, at: 0.2 } },
      frame: { kind: "cam", cam: cam([0, 4.8, 6.4], [0, 0.8, 0.2], 44), cam1: cam([-0.1, 3.2, 5.2], [0, 0.9, 0.4], 40) },
      overlay: (t, _c, ctx) => <><ColdVignette /><Gold text="THAT WINTER" x={640} y={150} t={t} at={rel(ctx, t, 43.8)} size={58} white /></> },
    { line: 27, hide: ["akira"],
      frame: { kind: "cam", cam: cam([0.75, 1.18, 2.8], [0.85, 1.12, 0.6], 30), cam1: cam([0.78, 1.18, 2.55], [0.85, 1.12, 0.6], 28) },
      overlay: (t, _c, ctx) => <><ColdVignette /><Gold text="LYRA THORNE" x={400} y={170} t={t} at={rel(ctx, t, 47.06)} size={66} /></> },
  ],
};

// Thorne courtyard drill at night: Cassius on balcony, Lyra + 50 soldiers flinching
const DRILL_SOLDIERS: Actor[] = [];
for (let r = 0; r < 3; r++) for (let c = 0; c < 6; c++) {
  DRILL_SOLDIERS.push({ id: `ds${r}_${c}`, cast: skelShiver(999, 59.45 + r * 0.1), at: [-3.0 + c * 1.2, 0, -0.5 + r * 1.1], turn: 0.05 });
}
const COURTYARD: Scene = {
  id: "a8_courtyard", set: "courtyard" as SetId, light: [-4, 10, 6],
  wide: cam([0, 6.5, 8.2], [0, 1.2, -1.8], 44),
  actors: [
    { id: "cassius", cast: "CASSIUS", at: [0, 3.22, -5.65], turn: 0, expr: "angry" },
    { id: "lyra", cast: "LYRA14", at: [0, 0.4, -3.9], turn: 0, expr: "sad" },
    ...DRILL_SOLDIERS,
  ],
  beats: [
    // Low angle on Lord Cassius Thorne on the balcony
    { line: 28, act: { cassius: "arms_crossed" }, hide: ["lyra", ...DRILL_SOLDIERS.map((s) => s.id)],
      frame: { kind: "cam", cam: cam([0.3, 1.4, -1.0], [0, 4.1, -5.65], 36), cam1: cam([0.2, 1.65, -1.7], [0, 4.2, -5.65], 34) },
      overlay: (t, _c, ctx) => <Gold text="LORD CASSIUS THORNE" x={640} y={102} t={t} at={rel(ctx, t, 49.95)} size={56} /> },
    // Very high angle on Lyra trapped inside her father's drill (echoes Akira's pit!)
    { line: 28, atWord: "drills", act: { lyra: "ready", cassius: "point" },
      frame: { kind: "cam", cam: cam([0, 7.6, 5.2], [0, 0.8, -1.5], 46), cam1: cam([0, 6.2, 4.4], [0, 0.8, -1.8], 44) },
      overlay: (t, _c, ctx) => <Gold text="THE COURTYARD DRILL" x={640} y={620} t={t} at={rel(ctx, t, 51.9)} size={48} white /> },
    // Fast graphic inserts: "Chains." / "Orders."
    { line: 30, shake: [[55.58, 0.4]], frame: { kind: "cam", cam: cam([0, 4, 6], [0, 1, 0]) },
      overlay: (t, _c, ctx) => <><ChainsInsert t={t - rel(ctx, t, 55.5)} /><Gold text="CHAINS." x={640} y={165} t={t} at={rel(ctx, t, 55.54)} size={80} /></> },
    { line: 31, act: { cassius: "point" }, expr: { cassius: "angry" }, hide: ["lyra", ...DRILL_SOLDIERS.map((s) => s.id)],
      frame: { kind: "cam", cam: cam([-0.55, 2.75, -1.55], [0, 4.2, -5.65], 36) },
      overlay: (t, _c, ctx) => <Gold text="ORDERS." x={640} y={625} t={t} at={rel(ctx, t, 56.36)} size={80} /> },
    // 50 soldiers flinch every time she lifts her hand
    { line: 32, act: { lyra: { do: "drill_hand", at: 2.2 } }, expr: { lyra: "sad" },
      frame: { kind: "cam", cam: cam([0.4, 1.35, 3.6], [0, 1.15, -2.4], 40), cam1: cam([0.2, 1.25, 1.4], [0, 1.15, -3.5], 36) },
      overlay: (t, _c, ctx) => <Gold text="50 SOLDIERS FLINCH" x={640} y={96} t={t} at={rel(ctx, t, 57.1)} size={62} /> },
  ],
};

// Row 4 winter bench dialogue: soldiers stop rattling one by one on "This one's quiet."
const ROW4_SOLDIERS: Actor[] = Array.from({ length: 8 }, (_, i) => ({
  id: `rs${i}`, cast: skelShiver(72.25 + i * 0.18), at: [-1.4 + i * 0.55, 0, -1.6 - (i % 2) * 0.4], turn: 0.05,
}));
const WINTER_BENCH: Scene = {
  id: "a8_winter_bench", set: "cem_ag" as SetId, setProps: { mode: "winter", showBench: true, lanternAt: [-1.05, 0.52, 0.8] }, light: [-1.25, 1.2, 1.2],
  wide: cam([0, 1.5, 4.8], [0, 0.9, 0.2], 38),
  actors: [
    { id: "akira", cast: "AKIRA14", at: [-1.15, 0, 1.05], turn: 0.42, expr: "flat" },
    { id: "lyra", cast: "LYRA14", at: [0.55, 0, 0.95], turn: -0.38, expr: "sad" },
    ...ROW4_SOLDIERS,
  ],
  beats: [
    // Lyra walks from the back wall and sits on the bench by row 4
    { line: 33, act: { lyra: [{ do: "walk", to: [0.55, 0, 0.95], walk: 2.3, at: -0.1 }, { do: "roof_sit", at: 2.25 }] }, hide: ROW4_SOLDIERS.map((s) => s.id),
      frame: { kind: "cam", cam: cam([1.2, 1.4, 3.8], [0.55, 1.1, -1.8], 38), cam1: cam([0.4, 1.25, 4.1], [0.35, 0.95, 0.85], 36) },
      overlay: (t, _c, ctx) => <><ColdVignette /><Gold text="ROW 4" x={920} y={165} t={t} at={rel(ctx, t, 63.0)} size={56} white /></> },
    // Soldiers stand behind her, rattling; sets 180 line (Akira left, Lyra right)
    { line: 34, act: { lyra: "roof_sit", akira: "lantern_hold" },
      frame: { kind: "cam", cam: cam([-0.15, 1.25, 4.5], [-0.15, 1.0, 0.4], 38), cam1: cam([-0.15, 1.2, 3.9], [-0.15, 1.0, 0.4], 36) },
      overlay: (t, _c, ctx) => <><ColdVignette /><Gold text="RATTLING" x={640} y={640} t={t} at={rel(ctx, t, 65.8)} size={52} white /></> },
    // LYRA: "Why is it so quiet here?" (OTS over Akira)
    { line: 35, act: { lyra: "roof_sit" }, expr: { lyra: "worried" },
      frame: { kind: "cam", cam: cam([-1.4, 1.15, 2.75], [0.55, 0.95, 0.95], 34), cam1: cam([-1.35, 1.14, 2.55], [0.55, 0.95, 0.95], 33) },
      overlay: () => <ColdVignette /> },
    // AKIRA: "It's a cemetery." (deadpan locked MCU)
    { line: 36, act: { akira: "lantern_hold", lyra: "roof_sit" }, expr: { akira: "flat" }, hide: ["lyra"],
      frame: { kind: "cam", cam: cam([-0.3, 1.18, 2.8], [-1.15, 1.12, 1.05], 30) },
      overlay: () => <ColdVignette /> },
    // LYRA: "All cemeteries are cemeteries. This one's quiet." — soldiers stop rattling behind her one by one!
    { line: 37, act: { lyra: "roof_sit" }, expr: { lyra: "flat" }, hide: ["akira"],
      frame: { kind: "cam", cam: cam([0.4, 1.08, 3.05], [0.55, 0.98, 0.95], 32), cam1: cam([0.45, 1.06, 2.55], [0.55, 0.98, 0.95], 28) },
      overlay: (t, _c, ctx) => <><ColdVignette /><Gold text="THIS ONE'S QUIET." x={640} y={620} t={t} at={rel(ctx, t, 72.34)} size={58} /></> },
  ],
};

// Pre-dawn: white lily on grave 412, Squeak honey cake raid, warm button
const PREDAWN_SQUEAK: Scene = {
  id: "a8_predawn", set: "cem_ag" as SetId, setProps: { mode: "predawn", showBench: true, showLily: true, lanternAt: [-1.05, 0.52, 0.8] }, light: [-1.25, 1.2, 1.2],
  wide: cam([0, 1.4, 4.4], [0, 0.9, 0.2], 38),
  actors: [
    { id: "akira", cast: "AKIRA14", at: [-1.15, 0, 1.05], turn: 0.4, expr: "happy" },
    { id: "lyra", cast: "LYRA14", at: [0.65, 0, -0.4], turn: -0.35, expr: "happy" },
    { id: "squeak", cast: "SQUEAK", at: [-0.3, 0, 0.95], turn: 1 },
    { id: "squeakC", cast: "SQUEAK_CAKE", at: [0.2, 0, 0.95], turn: -1 },
    { id: "squeakS", cast: "SQUEAK_SIT", at: [0.05, 0.48, 0.92], turn: -1 },
  ],
  beats: [
    // She leaves before dawn
    { line: 39, act: { lyra: { do: "walk", to: [0.65, 0, -2.5], walk: 1.5, at: 0 } }, hide: ["squeak", "squeakC", "squeakS"],
      frame: { kind: "cam", cam: cam([0.2, 1.55, 3.6], [0.4, 1.0, -1.4], 38) },
      overlay: (t, _c, ctx) => <Gold text="BEFORE DAWN" x={640} y={150} t={t} at={rel(ctx, t, 75.4)} size={52} white /> },
    // White lily on Grave 412 (framed to show both 412 stone and lily clearly, labels clear of stone)
    { line: 40, hide: ["akira", "lyra", "squeak", "squeakC", "squeakS"],
      frame: { kind: "cam", cam: cam([2.1, 0.72, 2.15], [2.1, 0.34, 0.08], 32), cam1: cam([2.1, 0.68, 1.78], [2.1, 0.32, 0.08], 30) },
      overlay: (t, _c, ctx) => <><Gold text="GRAVE 412" x={640} y={96} t={t} at={rel(ctx, t, 78.1)} size={62} />
        <Gold text="A WHITE LILY" x={640} y={635} t={t} at={rel(ctx, t, 78.35)} size={46} white /></> },
    // Squeak scurries after her to the wall
    { line: 41, act: { squeak: { do: "walk", to: [0.55, 0, -1.9], walk: 1.5, at: 0 } }, hide: ["akira", "lyra", "squeakC", "squeakS"],
      frame: { kind: "cam", cam: cam([-0.1, 0.28, 2.0], [0.0, 0.14, 0.2], 36), cam1: cam([0.2, 0.28, 0.4], [0.45, 0.14, -1.4], 36) },
      overlay: (t, _c, ctx) => <Gold text="SQUEAK" x={640} y={160} t={t} at={rel(ctx, t, 79.35)} size={64} /> },
    // Comes back with a corner of honey cake (ground-level comedy lock!)
    { line: 42, act: { squeakC: { do: "walk", to: [-0.45, 0, 1.05], walk: 1.4, at: 0 } }, hide: ["akira", "lyra", "squeak", "squeakS"],
      frame: { kind: "cam", cam: cam([-0.15, 0.24, 2.05], [-0.15, 0.12, 1.0], 28) },
      overlay: (t, _c, ctx) => <Gold text="HONEY CAKE" x={640} y={165} t={t} at={rel(ctx, t, 82.8)} size={62} /> },
    // Raids her cloak pocket every time she visits -> warm button on the bench (clean left/right margins!)
    { line: 43, act: { lyra: [{ do: "walk", to: [0.55, 0, 0.95], walk: 0.01, at: -1 }, { do: "roof_sit", at: 0 }], akira: "lantern_hold" },
      expr: { lyra: "happy", akira: "happy" }, hide: ["squeak", "squeakC"],
      frame: { kind: "cam", cam: cam([-0.25, 1.15, 4.25], [-0.25, 0.92, 0.95], 38), cam1: cam([-0.25, 1.12, 3.85], [-0.25, 0.92, 0.95], 36) },
      overlay: (t, _c, ctx) => <Gold text="EVERY TIME SHE VISITS" x={640} y={625} t={t} at={rel(ctx, t, 85.6)} size={46} white /> },
  ],
};

export const ZERO_A08: Scene[] = [PIT_NIGHT, BONE_FACT, NOTICE_S, WINTER_INTRO, COURTYARD, WINTER_BENCH, PREDAWN_SQUEAK]
  .map((sc) => ({ ...sc, soft: [0, 0] as [number, number] }));

export const A08: Cue[] = [
  C("vo", 0, 87.3, 1), C("auto", 0, 87.3, 1),
  // BGM: low sad cello under pit struggle -> drops out at midnight (18.2..29.2 = wind & clay only!) ->
  // choir swell on "It's alive" -> curious quirky motif on bone fact -> soft sad theme for winter Lyra ->
  // hard tension for Cassius courtyard -> thin warm sad theme on bench & pre-dawn -> quirky pizzicato for Squeak
  C("bgm:sad_tragic_grief", 0.5, 18.1, 0.72, { from: 4, fin: 0.4, fout: 0.8 }),
  C("bgm:choir_temple_dark_side", 29.5, 33.8, 0.82, { from: 12, fin: 0.6, fout: 0.5 }),
  C("bgm:quirky_spooky_atmosphere", 33.8, 43.3, 0.72, { from: 10, fin: 0.4, fout: 0.6 }),
  C("bgm:sad_tragic_grief", 43.5, 48.4, 0.78, { from: 26, fin: 0.6, fout: 0.3 }),
  C("bgm:tension_suspense", 48.3, 60.4, 0.88, { from: 28, fin: 0.2, fout: 0.6 }),
  C("bgm:sad_tragic_grief", 60.4, 79.2, 0.76, { from: 32, fin: 0.6, fout: 0.5 }),
  C("bgm:quirky_spooky_atmosphere", 79.2, 87.3, 0.82, { from: 2, fin: 0.3, fout: 0.9 }),
  // SFX matched to visuals
  C("footstep", 0.7, 2.5, 0.2, { fout: 0.4 }),
  C("thud", 6.1, 6.5, 0.32), C("thud", 8.0, 8.4, 0.35), C("crack", 9.95, 10.45, 0.36),
  C("wind", 10.5, 29.2, 0.22, { fin: 0.6, fout: 0.5 }),
  C("creak", 21.3, 25.5, 0.25, { fin: 0.3, fout: 0.4 }),
  C("bones", 32.5, 33.5, 0.32, { fout: 0.2 }),
  C("footstep", 37.0, 40.6, 0.18, { fout: 0.3 }),
  C("wind", 43.5, 48.2, 0.18, { fin: 0.4, fout: 0.3 }),
  C("chains", 55.4, 56.3, 0.55),
  C("bones", 59.3, 60.3, 0.38, { fout: 0.2 }),
  C("bones", 64.0, 72.4, 0.24, { fin: 0.4, fout: 0.8 }),
  C("squeak", 79.4, 80.2, 0.35), C("squeak", 81.8, 82.6, 0.3, { from: 2 }), C("squeak", 84.5, 85.4, 0.28, { from: 4 }),
];
