import React from "react";
import { AbsoluteFill } from "remotion";
import { TudorFigure } from "./tudorchars";
import { Beard } from "./chars";
const L = { fill: ["#FFF2E8", "#E6D6D6"] as [string, string] };
export const TudorCast: React.FC = () => (
  <AbsoluteFill style={{ background: "#7a5a44" }}>
    <svg width="100%" height="100%" viewBox="0 0 1280 720">
      <rect x={0} y={560} width={1280} height={160} fill="#5e3c2a" />
      <TudorFigure cx={170} cy={150} r={70} build={1.32} outfit="doublet" color={["#2E3A30", "#243028"]} accent="#C9A24A" legs="#2a2a34" hair="flatcap" hairColor="#15121C" head={{ eyes: "half", brows: "flat", mouth: "flat", curl: false, shape: "box", under: <Beard color="#6a4a3a" seed={7} />, light: L }} />
      <TudorFigure cx={420} cy={150} r={70} build={1.25} outfit="gown" color={["#8A6A54", "#7A5A46"]} accent="#E8DCCC" under="#B89A7A" hair="coif" head={{ eyes: "half", brows: "raised", mouth: "smile", curl: false, shape: "egg", light: L }} />
      <TudorFigure cx={640} cy={260} r={54} build={0.85} outfit="gown" color={["#6E8FB8", "#5C7AA6"]} accent="#E8DCCC" under="#C8D6EA" hair="girl" hairColor="#7A4A2A" head={{ eyes: "half", brows: "flat", mouth: "flat", curl: false, shape: "egg", light: L }} />
      <TudorFigure cx={860} cy={150} r={70} build={0.9} outfit="robe" color={["#2A2430", "#221E28"]} accent="#C9A24A" legs="#1e1a22" hair="flatcap" hairColor="#15121C" head={{ eyes: "half", brows: "raised", mouth: "flat", curl: false, shape: "box", light: L }} />
      <TudorFigure cx={1100} cy={150} r={70} build={1.5} outfit="doublet" color={["#7A1E2A", "#5E1620"]} accent="#D8AC3C" legs="#F2ECE2" royal={{ gown: "#3A2A4A", fur: "#C9A27A" }} hair="crown" hairColor="#C8955A" head={{ eyes: "half", brows: "flat", mouth: "smirk", curl: false, shape: "box", under: <Beard color="#C8955A" seed={3} />, light: L }} />
    </svg>
  </AbsoluteFill>
);
