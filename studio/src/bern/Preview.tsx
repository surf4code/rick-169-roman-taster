import React from "react";
import { AbsoluteFill, Audio, Img, Sequence, staticFile, useCurrentFrame, interpolate, Easing } from "remotion";
import { Stick, P, walkPose, track, mix, Pose } from "./Stick";
import VO from "../../public/bern/audio/preview/vo_timing.json";

/** NPC-girl hook preview (~26 s): step 2 (plain staging) + step 3 (camera push/drift, cuts, white flash) + step 4 (VO, music, SFX). */
const FPS = 60;
const W = (VO as any).words as { w: string; start: number; end: number }[];
const at = (re: RegExp, after = 0) => (W.find((x) => x.start >= after && re.test(x.w)) ?? { start: after }).start;
const S = (VO as any).sentences as { start: number; end: number }[];
const T = {
  a: 0, b: S[1].start - 0.05, c: S[2].start - 0.05,
  job: at(/job/i), money: at(/money/i), dad: at(/dad/i), plan: at(/plan/i),
  d: S[3].start - 0.05, stranger: at(/stranger/i), second: at(/second/i),
  e: S[4].start - 0.05, f: S[5].start - 0.05, end: S[5].end + 2.6,
};
export const PREVIEW_FRAMES = Math.ceil(T.end * FPS);
const fr = (s: number) => Math.round(s * FPS);

/** step 3 camera: slow push-in toward a focus point with a slight drift */
const Cam: React.FC<{ f: number; len: number; fx: number; fy: number; z0?: number; z1?: number; children: React.ReactNode }> = ({ f, len, fx, fy, z0 = 1.0, z1 = 1.1, children }) => {
  const t = interpolate(f, [0, len], [0, 1], { extrapolateRight: "clamp", easing: Easing.inOut(Easing.sin) });
  const z = z0 + (z1 - z0) * t;
  return <AbsoluteFill style={{ transformOrigin: `${fx}px ${fy}px`, transform: `scale(${z}) translate(${(1 - t) * 6}px, 0px)` }}>{children}</AbsoluteFill>;
};
const BG: React.FC<{ id: string }> = ({ id }) => <Img src={staticFile(`bern/bg/${id}.jpg`)} style={{ position: "absolute", width: 1920, height: 1080 }} />;
const Label: React.FC<{ f: number; from: number; x: number; y: number; text: string }> = ({ f, from, x, y, text }) => {
  const o = interpolate(f, [from, from + 6], [0, 1], { extrapolateLeft: "clamp", extrapolateRight: "clamp" });
  return <div style={{ position: "absolute", left: x, top: y, opacity: o, fontFamily: "'Comic Neue', cursive", fontWeight: 700, fontSize: 54, color: "#fff", textShadow: "0 0 5px #000, 0 0 3px #000, 2px 2px 0 #000" }}>{text}</div>;
};
// simple flat props (bold outline, flat fill)
const Can: React.FC = () => <svg width={70} height={90} style={{ position: "absolute", left: -35, top: -45, overflow: "visible" }}><rect x={6} y={8} width={58} height={76} rx={6} fill="#B7B9BE" stroke="#111" strokeWidth={4} /><rect x={6} y={30} width={58} height={26} fill="#C8463C" stroke="#111" strokeWidth={3} /><ellipse cx={35} cy={9} rx={29} ry={6} fill="#D9DBDF" stroke="#111" strokeWidth={4} /></svg>;
const Ticket: React.FC = () => <svg width={90} height={50} style={{ position: "absolute", left: -10, top: -40, overflow: "visible", transform: "rotate(-12deg)" }}><rect x={0} y={0} width={90} height={46} rx={5} fill="#F6F1DE" stroke="#111" strokeWidth={4} /><line x1={62} y1={4} x2={62} y2={42} stroke="#111" strokeWidth={3} strokeDasharray="5 5" /><rect x={10} y={12} width={40} height={7} fill="#3E6AA8" /><rect x={10} y={26} width={30} height={6} fill="#999" /></svg>;
const Suitcase: React.FC = () => <svg width={120} height={110} style={{ position: "absolute", left: -60, top: -12, overflow: "visible" }}><path d="M45 14 L45 2 L75 2 L75 14" fill="none" stroke="#111" strokeWidth={6} strokeLinejoin="round" /><rect x={4} y={14} width={112} height={88} rx={10} fill="#8A5A3C" stroke="#111" strokeWidth={5} /><line x1={36} y1={16} x2={36} y2={100} stroke="#111" strokeWidth={4} /><line x1={84} y1={16} x2={84} y2={100} stroke="#111" strokeWidth={4} /></svg>;
const Coin: React.FC<{ t: number }> = ({ t }) => <svg width={30} height={30} style={{ position: "absolute", left: -15, top: -15 + t * 70, overflow: "visible", opacity: t < 1 ? 1 : 0 }}><circle cx={15} cy={15} r={11} fill="#E8C040" stroke="#111" strokeWidth={3} /></svg>;
const Baby: React.FC = () => <Img src={staticFile("bern/heads/G0_1.png")} style={{ position: "absolute", width: 120, height: 120, left: -70, top: -95 }} />;

const Shot: React.FC<{ from: number; to: number; children: (f: number, len: number) => React.ReactNode }> = ({ from, to, children }) => {
  const g = useCurrentFrame();
  const a = fr(from), b = fr(to);
  if (g < a || g >= b) return null;
  return <AbsoluteFill>{children(g - a, b - a)}</AbsoluteFill>;
};

export const Preview: React.FC = () => {
  const g = useCurrentFrame();
  const flash = interpolate(g, [fr(T.second) - 2, fr(T.second) + 4, fr(T.e) - 6, fr(T.e) + 10], [0, 1, 1, 0], { extrapolateLeft: "clamp", extrapolateRight: "clamp" });
  return (
    <AbsoluteFill style={{ background: "#000" }}>
      {/* A: born in a hospital */}
      <Shot from={T.a} to={T.b}>{(f, len) => (
        <Cam f={f} len={len} fx={760} fy={560} z1={1.12}>
          <BG id="BG01" />
          <Stick f={f} x={560} y={800} seatY={618} size={340} head="ROSA" face={-1} expr={3} pose={{ ...P.sit, armF: [70, 35], armB: [60, 45], tilt: -6 }} seed={1} hold={<Baby />} />
          <Stick f={f} x={1120} y={960} size={380} head="FRANK" face={1} expr={f > 60 ? 3 : 5} pose={track(f, [[0, P.stand], [70, P.headHands], [130, P.shrug], [len, P.shrug]])} seed={4} />
        </Cam>
      )}</Shot>
      {/* B: trying to fix things - 8 yrs at the stove */}
      <Shot from={T.b} to={T.c}>{(f, len) => (
        <Cam f={f} len={len} fx={820} fy={600} z1={1.1}>
          <BG id="BG09" />
          <Stick f={f} x={1000} y={950} size={250} headScale={0.8} head="G8" face={1} expr={1}
            pose={mix(P.holdOut, { ...P.holdOut, armF: [95, 50] }, (Math.sin(f / 9) + 1) / 2)} seed={7} />
          <Label f={f} from={10} x={60} y={40} text="8 YEARS OLD" />
        </Cam>
      )}</Shot>
      {/* C: job / money / dad / way out - quick list shots */}
      <Shot from={T.c} to={T.money - 0.05}>{(f, len) => (
        <Cam f={f} len={len} fx={900} fy={560} z1={1.08}>
          <BG id="BG11" />
          <Stick f={f} x={1100} y={930} size={300} headScale={0.7} head="G15" face={1} expr={1} pose={track(f, [[0, P.stand], [20, P.holdOut], [len, P.holdOut]])} seed={3} />
          <Label f={f} from={fr(T.job - T.c)} x={1250} y={380} text="- GET A JOB" />
        </Cam>
      )}</Shot>
      <Shot from={T.money - 0.05} to={T.dad - 0.05}>{(f, len) => (
        <Cam f={f} len={len} fx={700} fy={700} z1={1.1}>
          <BG id="BG12" />
          <Stick f={f} x={820} y={980} size={300} headScale={0.7} head="G15" face={1} expr={3} pose={{ ...P.holdOut, armF: [60, 20] }} seed={3}
            hold={<><Can />{f > 8 && <Coin t={Math.min(1, (f - 8) / 18)} />}</>} />
          <Label f={f} from={4} x={1150} y={380} text="- SAVE MONEY" />
        </Cam>
      )}</Shot>
      <Shot from={T.dad - 0.05} to={T.plan - 0.05}>{(f, len) => (
        <Cam f={f} len={len} fx={560} fy={640} z1={1.1}>
          <BG id="BG04b" />
          <Stick f={f} x={330} y={900} seatY={702} size={320} head="FRANK-D" face={-1} expr={1} pose={{ ...P.sit, lean: -12, tilt: 12 }} seed={6} rim />
          <Stick f={f} x={1150} y={1010} size={330} headScale={0.66} head="G19" face={1} expr={4} pose={P.sad} seed={8} rim />
          <Label f={f} from={4} x={1250} y={360} text="- LOOK AFTER DAD" />
        </Cam>
      )}</Shot>
      <Shot from={T.plan - 0.05} to={T.d}>{(f, len) => (
        <Cam f={f} len={len} fx={1050} fy={560} z1={1.1}>
          <BG id="BG15" />
          <Stick f={f} x={1050} y={830} size={300} headScale={0.66} head="G24" face={1} expr={3} pose={track(f, [[0, P.stand], [16, { ...P.holdOut, armF: [75, 35] }], [len, { ...P.holdOut, armF: [80, 30] }]])} seed={9} hold={<Ticket />} />
          <Label f={f} from={4} x={120} y={380} text="- PLAN A WAY OUT" />
        </Cam>
      )}</Shot>
      {/* D: the crosswalk morning */}
      <Shot from={T.d} to={T.e}>{(f, len) => {
        const walk = Math.min(1, f / (fr(T.second - T.d) - 10));
        const glow = interpolate(f, [fr(T.stranger - T.d), fr(T.second - T.d)], [0, 1], { extrapolateLeft: "clamp", extrapolateRight: "clamp" });
        return (
          <Cam f={f} len={len} fx={900} fy={700} z1={1.14}>
            <BG id="BG21" />
            <Stick f={f} x={520 + walk * 360} y={1000} size={330} headScale={0.66} head="G24" face={-1}
              expr={glow > 0.6 ? 5 : 3} pose={glow > 0.6 ? P.stand : mix(P.stand, walkPose(f / 36), Math.min(1, f / 10))} seed={9} holdBack={<Suitcase />} />
            <AbsoluteFill style={{ background: `radial-gradient(circle at 1920px 760px, rgba(255,250,220,${0.95 * glow}) 0px, rgba(255,240,200,${0.6 * glow}) ${200 + 700 * glow}px, rgba(255,240,200,0) ${400 + 1100 * glow}px)` }} />
          </Cam>
        );
      }}</Shot>
      {/* E: the player on his couch */}
      <Shot from={T.e} to={T.f}>{(f, len) => (
        <Cam f={f} len={len} fx={1300} fy={600} z1={1.1}>
          <BG id="BG22" />
          <AbsoluteFill style={{ clipPath: "inset(0px 0px 125px 0px)" }}><Stick f={f} x={1350} y={1120} seatY={1010} size={360} rim head="GAMER" face={1} expr={3} talking={false} pose={{ ...P.sit, armF: [60, 70], armB: [50, 75], tilt: Math.sin(f / 5) * 4 }} seed={2} /></AbsoluteFill>
        </Cam>
      )}</Shot>
      {/* F: title over the respawn corner */}
      <Shot from={T.f} to={T.end}>{(f, len) => {
        const ti = interpolate(f, [fr(1.1), fr(1.5)], [0, 1], { extrapolateLeft: "clamp", extrapolateRight: "clamp", easing: Easing.out(Easing.back(1.6)) });
        return (
          <Cam f={f} len={len} fx={960} fy={600} z0={1.06} z1={1.0}>
            <BG id="BG08_BG23" />
            <Stick f={f} x={760} y={1000} size={330} headScale={0.66} head="G24" face={-1} expr={3}
              pose={track(f, [[0, P.stand], [18, P.wave], [36, P.waveB], [54, P.wave], [72, P.waveB], [90, P.wave], [120, P.stand], [len, P.stand]])} seed={11} />
            <div style={{ position: "absolute", left: 40, width: 1100, top: 50, textAlign: "center", transform: `scale(${ti})`, opacity: ti,
              fontFamily: "'Comic Neue', cursive", fontWeight: 700, fontSize: 104, lineHeight: 1.05, color: "#FFF", WebkitTextStroke: "4px #111", textShadow: "6px 6px 0 #111" }}>
              WHY IT SUCKS TO BE<br />AN NPC IN GTA 6
            </div>
          </Cam>
        );
      }}</Shot>
      {/* white flash for the hit (non-graphic) */}
      <AbsoluteFill style={{ background: "#fff", opacity: flash, pointerEvents: "none" }} />

      {/* step 4: audio */}
      <Audio src={staticFile("bern/audio/preview/vo.mp3")} />
      <Audio src={staticFile("bern/audio/preview/m_playful.mp3")} endAt={fr(T.d + 0.6)}
        volume={(f) => interpolate(f, [0, 20, fr(T.d - 0.4), fr(T.d + 0.6)], [0, 0.13, 0.13, 0], { extrapolateLeft: "clamp", extrapolateRight: "clamp" })} />
      <Sequence from={fr(T.d - 0.2)}>
        <Audio src={staticFile("bern/audio/preview/m_sorrow.mp3")}
          volume={(f) => interpolate(f, [0, 40, fr(T.second - T.d) - 4, fr(T.second - T.d), fr(T.e - T.d), fr(T.e - T.d) + 30, fr(T.end - T.d) - 60, fr(T.end - T.d)], [0, 0.14, 0.14, 0, 0, 0.14, 0.14, 0], { extrapolateLeft: "clamp", extrapolateRight: "clamp" })} />
      </Sequence>
      <Sequence from={fr(0.2)} durationInFrames={fr(3)}><Audio src={staticFile("bern/audio/preview/sfx_baby.mp3")} volume={0.35} /></Sequence>
      <Sequence from={fr(T.job)} durationInFrames={fr(1.5)}><Audio src={staticFile("bern/audio/preview/sfx_register.mp3")} volume={0.5} /></Sequence>
      <Sequence from={fr(T.money + 0.2)} durationInFrames={fr(1.5)}><Audio src={staticFile("bern/audio/preview/sfx_coins.mp3")} volume={0.5} /></Sequence>
      <Sequence from={fr(T.dad)} durationInFrames={fr(1.5)}><Audio src={staticFile("bern/audio/preview/sfx_cans.mp3")} volume={0.4} /></Sequence>
      <Sequence from={fr(T.d)} durationInFrames={fr(T.second - T.d)}><Audio src={staticFile("bern/audio/preview/sfx_birds.mp3")} volume={0.3} /></Sequence>
      <Sequence from={fr(T.second - 2.6)} durationInFrames={fr(2.6)}><Audio src={staticFile("bern/audio/preview/sfx_engine.mp3")} volume={(f) => interpolate(f, [0, fr(2.4), fr(2.6)], [0.15, 0.6, 0], { extrapolateRight: "clamp" })} /></Sequence>
      <Sequence from={fr(T.second)} durationInFrames={fr(3)}><Audio src={staticFile("bern/audio/preview/sfx_ring.mp3")} volume={0.25} /></Sequence>
      <Sequence from={fr(T.e)} durationInFrames={fr(2)}><Audio src={staticFile("bern/audio/preview/sfx_controller.mp3")} volume={0.45} /></Sequence>
      <Sequence from={fr(T.f + 1.1)} durationInFrames={fr(2)}><Audio src={staticFile("bern/audio/preview/sfx_sting.mp3")} volume={0.55} /></Sequence>
    </AbsoluteFill>
  );
};
