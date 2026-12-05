import React from "react";
import { AbsoluteFill, Sequence, useCurrentFrame, useVideoConfig } from "remotion";
import { ThreeCanvas } from "@remotion/three";
import { Rig, SetCam } from "../mikolab/sets";
import { project as projectCam } from "../mikolab/engine";
import { Grain, RimDefs } from "../mikolab/kit";

/**
 * ORIGINAL Miko-style film framework (MIKO_PLAYBOOK.md rules, measured from Miko):
 *  - set = three.js scene (unity ambient light = the albedo you pick IS the on-screen colour; paint light with LightDecal/Glow),
 *    rendered in a blurred layer: bgBlur = Miko defocus sigma in px at 1280x720 (close-ups 8-15, mids 3-6, wides 2-3)
 *  - optional near-set layer (sharp) for props in the focus plane, same camera
 *  - fg = SVG overlay in a 1280x720 viewBox (characters, numbers, painted light, foreground occluders)
 *  - comp: warm or cool rim on characters (filter ids "oRim" / "oRimCool"), vignette (corner/centre ~0.3-0.55), grain ~0.09, letterbox 45 px
 *  - 30 fps feel: pass `t30` (time snapped to 1/30 s) to anything that animates, holds of 2-3 frames come from `hold()`
 */
export type V3 = [number, number, number];
export type ShotCtx = { t: number; t30: number; dur: number; u: number; cam: SetCam; project: (P: V3) => { x: number; y: number; ppu: number; z: number } };
export type ShotDef = {
  id: string;
  dur: number;                                  // seconds
  vo?: string;                                  // narration for this shot (for the VO pass later)
  set?: React.FC<{ t: number }>;               // three.js scene content (inside ThreeCanvas)
  near?: React.FC<{ t: number }>;              // three.js content drawn sharp (focus plane), optional
  cam: [SetCam, SetCam];                        // camera at shot start / end (eased)
  bgBlur: number;                               // defocus sigma at 1280x720 for the set layer
  fg?: (c: ShotCtx) => React.ReactNode;        // SVG in 1280x720 space
  flat?: string;                                // plain background colour when there is no 3D set (graphic shots)
  rim?: "warm" | "cool" | "none";
  vig?: number;                                 // vignette opacity at the corners (0.35-0.75)
  grade?: string;                               // CSS filter for the whole frame (e.g. "saturate(0.9) brightness(0.95)")
};
const ease = (x: number) => (x <= 0 ? 0 : x >= 1 ? 1 : x * x * (3 - 2 * x));
const lerp3 = (a: V3, b: V3, k: number): V3 => [a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k, a[2] + (b[2] - a[2]) * k];
export const hold = (t: number, frames = 2) => Math.floor(t * 30 / frames) * frames / 30;   // Miko's 2-3 frame holds

export const ShotView: React.FC<{ s: ShotDef }> = ({ s }) => {
  const frame = useCurrentFrame(); const { fps, width: W, height: H } = useVideoConfig();
  const t = frame / fps, u = Math.min(1, t / s.dur), k = ease(u);
  const cam: SetCam = { pos: lerp3(s.cam[0].pos as V3, s.cam[1].pos as V3, k), look: lerp3(s.cam[0].look as V3, s.cam[1].look as V3, k), fov: (s.cam[0].fov ?? 32) + ((s.cam[1].fov ?? 32) - (s.cam[0].fov ?? 32)) * k };
  const ctx: ShotCtx = { t, t30: hold(t, 1), dur: s.dur, u, cam, project: (P) => projectCam(cam, P) };
  const px = W / 1280;
  return (
    <AbsoluteFill style={{ background: s.flat ?? "#000", filter: s.grade }}>
      {s.set && (
        <div style={{ position: "absolute", inset: 0, filter: `blur(${(s.bgBlur * 0.5 * px).toFixed(2)}px)` }}>
          <ThreeCanvas width={W} height={H} gl={{ antialias: true }} camera={{ fov: cam.fov ?? 32, near: 0.05, far: 200 }}>
            <Rig cam={cam} />
            <s.set t={t} />
          </ThreeCanvas>
        </div>
      )}
      {s.near && (
        <div style={{ position: "absolute", inset: 0 }}>
          <ThreeCanvas width={W} height={H} gl={{ antialias: true, alpha: true }} camera={{ fov: cam.fov ?? 32, near: 0.05, far: 200 }}>
            <Rig cam={cam} />
            <s.near t={t} />
          </ThreeCanvas>
        </div>
      )}
      <svg width={W} height={H} viewBox="0 0 1280 720" style={{ position: "absolute", inset: 0 }}>
        <defs>
          <RimDefs id="oRim" dx={-4} dy={-2} color="#FFF0D0" strength={0.9} halo={5} edge={2} />
          <RimDefs id="oRimCool" dx={-4} dy={-1} color="#C8D8FF" strength={0.85} halo={4} edge={1.8} />
          <filter id="oGlow" x="-60%" y="-60%" width="220%" height="220%"><feGaussianBlur stdDeviation="9" result="b" /><feMerge><feMergeNode in="b" /><feMergeNode in="b" /><feMergeNode in="SourceGraphic" /></feMerge></filter>
          <filter id="oSoft" x="-30%" y="-30%" width="160%" height="160%"><feGaussianBlur stdDeviation="14" /></filter>
          <filter id="oBlur4" x="-20%" y="-20%" width="140%" height="140%"><feGaussianBlur stdDeviation="4" /></filter>
          <filter id="oBlur8" x="-20%" y="-20%" width="140%" height="140%"><feGaussianBlur stdDeviation="8" /></filter>
          <radialGradient id="oVig" cx="0.5" cy="0.5" r="0.75"><stop offset="0.5" stopColor="#000" stopOpacity="0" /><stop offset="1" stopColor="#0A0612" stopOpacity={s.vig ?? 0.6} /></radialGradient>
        </defs>
        <g filter={s.rim === "none" ? undefined : s.rim === "cool" ? "url(#oRimCool)" : "url(#oRim)"}>{s.fg?.(ctx)}</g>
        <rect x={0} y={0} width={1280} height={720} fill="url(#oVig)" />
        <Grain seed={(frame % 6) + 1} amount={0.09} />
        <rect x={0} y={0} width={1280} height={45} fill="#000" /><rect x={0} y={675} width={1280} height={45} fill="#000" />
      </svg>
    </AbsoluteFill>
  );
};

export const Reel: React.FC<{ shots: ShotDef[] }> = ({ shots }) => {
  const { fps } = useVideoConfig(); let at = 0;
  return (
    <AbsoluteFill style={{ background: "#000" }}>
      {/* cumulative rounding (no 1-frame gaps) + premount so a new three.js canvas is warm before its first visible frame (no black flash at cuts) */}
      {shots.map((s) => { const from = Math.round(at * fps); at += s.dur; const d = Math.max(1, Math.round(at * fps) - from); return <Sequence key={s.id} from={from} durationInFrames={d} premountFor={Math.round(fps * 0.5)}><ShotView s={s} /></Sequence>; })}
    </AbsoluteFill>
  );
};
export const reelFrames = (shots: ShotDef[], fps = 60) => Math.round(shots.reduce((a, s) => a + s.dur, 0) * fps);
