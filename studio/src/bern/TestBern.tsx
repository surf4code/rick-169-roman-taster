import React from "react";
import { AbsoluteFill, Img, staticFile, useCurrentFrame, interpolate } from "remotion";
import { Stick, P, walkPose, track, mix, Bubble, AgeLabel } from "./Stick";

/** Step-2 test (plain: no camera, no cuts). BG06 street, Rosa + 6-year-old you.
 *  0-110 you wave + "Have a nice day!", 110-230 Rosa answers, 230-360 you walk to her. */
export const BERN_TEST_FRAMES = 360;

export const TestBern: React.FC = () => {
  const f = useCurrentFrame();
  const G = 1010;
  // you (6 yrs): faces right
  const walkT = interpolate(f, [235, 345], [0, 1], { extrapolateLeft: "clamp", extrapolateRight: "clamp" });
  const kidX = 700 + walkT * 260;
  const kidPose =
    f < 235
      ? track(f, [[0, P.stand], [14, P.wave], [30, P.waveB], [46, P.wave], [62, P.waveB], [78, P.wave], [100, P.stand], [235, P.stand]])
      : f < 345
        ? mix(P.stand, walkPose((f - 235) / 34), Math.min(1, (f - 235) / 10, (345 - f) / 10))
        : P.stand;
  // Rosa: faces left
  const rosaPose = track(f, [[0, P.stand], [110, P.stand], [130, P.holdOut], [175, P.point], [215, P.hipsHands], [300, P.hipsHands], [330, P.stand]]);
  return (
    <AbsoluteFill style={{ background: "#000" }}>
      <Img src={staticFile("bern/bg/BG06.jpg")} style={{ position: "absolute", width: 1920, height: 1080 }} />
      <AgeLabel text="6 YEARS OLD" />
      <Stick f={f} x={1240} y={G} size={360} head="ROSA" face={1} pose={rosaPose}
        expr={f < 110 ? 3 : f < 230 ? 3 : 1} talking={f >= 112 && f < 226} seed={2} />
      <Stick f={f} x={kidX} y={G} size={210} headScale={0.82} head="G6" face={-1} pose={kidPose}
        expr={f < 110 ? 3 : 1} talking={f >= 14 && f < 92} seed={5} />
      <Bubble f={f} from={14} to={96} x={560} y={480} w={330} text="Have a nice day!" tail={[680, 600]} />
      <Bubble f={f} from={114} to={228} x={1420} y={330} w={400} text="That's my girl. Nice people get nice days." tail={[1300, 430]} />
    </AbsoluteFill>
  );
};

/** Rig check: every preset pose side by side. */
export const BernPoses: React.FC = () => {
  const f = useCurrentFrame();
  const names = Object.keys(P) as (keyof typeof P)[];
  return (
    <AbsoluteFill style={{ background: "#8FA88A" }}>
      {names.map((n, i) => (
        <React.Fragment key={n}>
          <Stick f={f} x={110 + i * 190} y={980} size={300} head="FRANK" face={i % 2 ? -1 : 1} pose={P[n]} />
          <div style={{ position: "absolute", left: 60 + i * 190, top: 1010, width: 100, textAlign: "center", fontSize: 24, fontFamily: "sans-serif" }}>{n}</div>
        </React.Fragment>
      ))}
      <Stick f={f} x={1800} y={980} size={300} head="G8" face={1} pose={walkPose(f / 34)} headScale={0.8} />
    </AbsoluteFill>
  );
};
