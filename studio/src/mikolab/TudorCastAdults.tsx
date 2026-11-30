import React from "react";
import { AbsoluteFill } from "remotion";
import { TudorFigure } from "./tudorchars";
import { Beard } from "./chars";
const L = { fill: ["#FFF2E8", "#E6D6D6"] as [string, string] };
const LADY = { fill: ["#FFF4EE", "#EEDCE0"] as [string, string] };
/** grown-up cast (age ~20-35): Mary, Anne, Henry VIII, Francis I, Queen Catherine, William Carey, William Stafford */
export const TudorCastAdults: React.FC = () => (
  <AbsoluteFill style={{ background: "#7a5a44" }}>
    <svg width="100%" height="100%" viewBox="0 0 1400 720">
      <rect x={0} y={590} width={1400} height={130} fill="#5e3c2a" />
      {/* MARY: soft auburn waves, French hood, rose gown, lashes + blush */}
      <TudorFigure cx={110} cy={260} r={62} build={0.92} outfit="gown" color={["#C8506A", "#A83E58"]} accent="#E8C878" under="#F2D8C8" hair="frenchhood" hairColor="#9A4E2A" backHair="#9A4E2A"
        head={{ eyes: "lash", brows: "flat", mouth: "smile", blush: true, curl: false, shape: "egg", light: LADY }} />
      {/* ANNE: black hair, French hood, black/green gown, the famous B pendant */}
      <TudorFigure cx={300} cy={260} r={62} build={0.86} outfit="gown" color={["#1E3A34", "#16302A"]} accent="#D8AC3C" under="#E8DCCC" hair="frenchhood" hairColor="#1A1218" backHair="#1A1218" pendant="B"
        head={{ eyes: "sly", brows: "raised", mouth: "smirk", curl: false, shape: "egg", light: LADY }} />
      {/* HENRY VIII: golden-red beard, crown, royal overgown */}
      <TudorFigure cx={520} cy={200} r={70} build={1.42} outfit="doublet" color={["#7A1E2A", "#5E1620"]} accent="#D8AC3C" legs="#F2ECE2" royal={{ gown: "#3A2A4A", fur: "#C9A27A" }} hair="crown" hairColor="#C8955A"
        head={{ eyes: "half", brows: "flat", mouth: "grin", curl: false, shape: "box", under: <Beard color="#C8955A" seed={3} />, light: L }} />
      {/* FRANCIS I: long-nosed charmer, dark beard, plumed cap, blue + gold */}
      <TudorFigure cx={740} cy={230} r={64} build={1.0} outfit="doublet" color={["#2A4A8A", "#1E3A72"]} accent="#E8C860" legs="#E8DCCC" hair="feathercap" hairColor="#1A1218"
        head={{ eyes: "sly", brows: "raised", mouth: "smirk", curl: false, shape: "egg", under: <Beard color="#2a1e1a" seed={11} />, light: L }} />
      {/* QUEEN CATHERINE: gable hood, deep crimson, cross */}
      <TudorFigure cx={940} cy={250} r={62} build={1.15} outfit="gown" color={["#6A1A2A", "#561420"]} accent="#D8AC3C" under="#2A1A24" hair="gable" hairColor="#5A3A2A"
        head={{ eyes: "half", brows: "sad", mouth: "flat", curl: false, shape: "egg", light: L }} pendant="+" />
      {/* WILLIAM CAREY: neat young courtier, clean-shaven, grey + silver */}
      <TudorFigure cx={1120} cy={260} r={60} build={0.95} outfit="doublet" color={["#5A6070", "#4A5060"]} accent="#D8D8E0" legs="#2a2a34" hair="flatcap" hairColor="#3A2A20"
        head={{ eyes: "open", brows: "raised", mouth: "flat", curl: false, shape: "box", light: L }} />
      {/* WILLIAM STAFFORD: soldier, leather jerkin, stubble, warm smile */}
      <TudorFigure cx={1300} cy={255} r={62} build={1.05} outfit="doublet" color={["#7A5232", "#62422A"]} accent="#B89060" legs="#4A4A3A" shoes="#3a2418" hair="soldiercap" hairColor="#4A3020"
        head={{ eyes: "happy", brows: "flat", mouth: "smile", curl: false, shape: "box", under: <Beard color="#5a4030" seed={5} />, light: L }} />
    </svg>
  </AbsoluteFill>
);
