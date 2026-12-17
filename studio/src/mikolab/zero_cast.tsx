import React from "react";
import { CAST, CastDef, DrawArgs, EXTRA_KINDS } from "./engine";
import { Beard } from "./chars";

/**
 * ZERO cast, redrawn in the Miko 2D character style (same TudorFigure rig / MikoHead as King's Mistress).
 * Outfits follow the locked Blender designs (world/previews/cast_child_outfits_v81.png):
 *  - Akira 10: patched brown tunic, rope belt, red "dad" scarf, round glasses, messy black hair, dark shorts
 *  - Akira 20: long black coat with red lining, grey waistcoat, orange tie, glasses
 *  - Garrick 10: crimson + gold Vane jacket, black waistcoat, polished boots, orange bob
 *  - Tobin (cream shirt, apron), Lyra (navy dress, silver cloak), Pell (green jacket), Dace (beige shirt), Sable (dark vest, red hair)
 * Skeletons, the skeleton ox + the mayor's cart, skeleton hounds and the dead mouse are custom 2D figures (CastDef.draw), drawn in
 * the TudorFigure space: head centre (640, 340), r = 42, feet on y = 556, 258 units = the cast height.
 */
const I = "#151230", BONE = "#ECE6D6", BONE2 = "#CFC8B6", HOLE = "#241c30";
const SKIN = { fill: ["#FFF2E8", "#E6D6D6"] as [string, string] };
const LADY = { fill: ["#FFF4EE", "#EEDCE0"] as [string, string] };
const DARK = { fill: ["#A87A58", "#8A6044"] as [string, string] };

// ------------------------------------------------------------------ face extras (unit space, r = 1, face centre)
const Glasses = <g><circle cx={-0.34} cy={-0.01} r={0.22} fill="#FFFFFF" opacity={0.14} /><circle cx={0.34} cy={-0.01} r={0.22} fill="#FFFFFF" opacity={0.14} />
  <g fill="none" stroke="#2a2440" strokeWidth={0.055}><circle cx={-0.34} cy={-0.01} r={0.22} /><circle cx={0.34} cy={-0.01} r={0.22} /><path d="M -0.12 -0.04 Q 0 -0.1 0.12 -0.04" /><path d="M -0.56 -0.04 L -0.86 -0.1 M 0.56 -0.04 L 0.86 -0.1" /></g></g>;
const MessyTufts = (c: string) => <g fill={c} stroke={I} strokeWidth={0.05} strokeLinejoin="round">
  <path d="M -0.55 -0.86 L -0.42 -1.24 L -0.22 -0.98 L -0.05 -1.3 L 0.14 -1.0 L 0.36 -1.22 L 0.48 -0.9 Z" />
  <path d="M -0.9 -0.42 Q -0.7 -0.62 -0.5 -0.5 Q -0.42 -0.36 -0.26 -0.5 Q -0.1 -0.32 0.06 -0.5 Q 0.2 -0.34 0.36 -0.52 Q 0.5 -0.38 0.62 -0.5 Q 0.8 -0.6 0.92 -0.4 L 0.9 -0.7 Q 0 -1.05 -0.9 -0.7 Z" /></g>;
const BobFringe = (c: string) => <path d="M -1.04 0.25 L -1.06 -0.4 Q -0.9 -1.12 0 -1.14 Q 0.9 -1.12 1.06 -0.4 L 1.04 0.25 L 0.86 0.25 L 0.84 -0.36 Q 0.4 -0.46 0.1 -0.36 Q -0.3 -0.5 -0.84 -0.36 L -0.86 0.25 Z" fill={c} stroke={I} strokeWidth={0.05} strokeLinejoin="round" />;
const Scarf = (c: string) => <g><path d="M -0.62 0.96 Q 0 1.2 0.62 0.96 L 0.6 1.18 Q 0 1.4 -0.6 1.18 Z" fill={c} stroke={I} strokeWidth={0.05} strokeLinejoin="round" />
  <path d="M 0.18 1.22 L 0.34 1.85 L 0.1 1.8 L 0.02 1.28 Z" fill={c} stroke={I} strokeWidth={0.05} strokeLinejoin="round" /></g>;
const Tie = <path d="M -0.08 1.08 L 0.08 1.08 L 0.12 1.7 L 0 1.84 L -0.12 1.7 Z" fill="#E08A2A" stroke={I} strokeWidth={0.045} strokeLinejoin="round" />;

const fig = (o: Partial<CastDef["fig"]> & Pick<CastDef["fig"], "outfit" | "color" | "head">): CastDef["fig"] => o as CastDef["fig"];
export const ZCAST: Record<string, CastDef> = {
  AKIRA10: { h: 1.18, speaker: "AKIRA", fig: fig({ outfit: "tunic", build: 0.88, color: ["#8E7656", "#7A644A"], accent: "#B89A6A", legs: "#2E2A34", shoes: "#1e1a1a", hair: "short", hairColor: "#16141c",
    head: { eyes: "open", brows: "flat", mouth: "flat", curl: false, shape: "round", light: SKIN, hair: MessyTufts("#16141c"), extra: <g>{Glasses}{Scarf("#C8303C")}</g> } }) },
  AKIRA4: { h: 0.86, fig: fig({ outfit: "tunic", build: 0.8, color: ["#8E7656", "#7A644A"], accent: "#C8A878", legs: "#2E2A34", shoes: "#1e1a1a", hair: "short", hairColor: "#16141c",
    head: { eyes: "open", brows: "raised", mouth: "smile", curl: false, shape: "round", light: SKIN, hair: MessyTufts("#16141c"), extra: Glasses } }) },
  AKIRA20: { h: 1.8, fig: fig({ outfit: "robe", build: 1.0, color: ["#1E1C26", "#16141C"], accent: "#A8202C", under: "#9A9AA4", legs: "#16141c", shoes: "#141014", hair: "short", hairColor: "#16141c",
    head: { eyes: "half", brows: "flat", mouth: "flat", curl: false, shape: "box", light: SKIN, hair: MessyTufts("#16141c"), extra: <g>{Glasses}{Tie}</g> } }) },
  GARRICK10: { h: 1.2, speaker: "GARRICK", fig: fig({ outfit: "doublet", build: 0.92, color: ["#B42030", "#961A28"], accent: "#E0B040", legs: "#16141c", shoes: "#0e0c10", hair: "short", hairColor: "#E0662A",
    head: { eyes: "sly", brows: "raised", mouth: "smirk", curl: false, shape: "round", light: SKIN, hair: BobFringe("#E0662A") } }) },
  BERTRAM: { h: 1.82, fig: fig({ outfit: "robe", build: 1.25, color: ["#7A1E2A", "#5E1620"], accent: "#D8AC3C", royal: { gown: "#2A1E24", fur: "#C9A27A" }, legs: "#1e1a22", hair: "short", hairColor: "#C8602A",
    head: { eyes: "half", brows: "angry", mouth: "smirk", curl: false, shape: "box", light: SKIN, under: <Beard color="#B85A2A" seed={4} /> } }) },
  NELL: { h: 1.6, fig: fig({ outfit: "gown", build: 1.2, color: ["#C8805A", "#B06E4C"], accent: "#F4EEE2", under: "#F4EEE2", hair: "coif", hairColor: "#6A3A2A",
    head: { eyes: "happy", brows: "flat", mouth: "smile", curl: false, shape: "egg", light: LADY } }) },
  MAYOR: { h: 1.72, fig: fig({ outfit: "robe", build: 1.35, color: ["#3A4A7A", "#2E3C66"], accent: "#D8AC3C", royal: { gown: "#2A2A44", fur: "#E8E0D0" }, legs: "#1e1a22", hair: "flatcap", hairColor: "#8A8A90",
    head: { eyes: "half", brows: "flat", mouth: "flat", curl: false, shape: "box", light: SKIN, under: <Beard color="#C8C4BC" seed={6} /> } }) },
  TOBIN10: { h: 1.08, speaker: "TOBIN", fig: fig({ outfit: "tunic", build: 1.0, color: ["#F0E8D8", "#DCD2C0"], accent: "#8A5A3A", apron: "#C8B08A", legs: "#3a2a20", shoes: "#2a1e1a", skin: "#A87A58", hair: "short", hairColor: "#1e1612",
    head: { eyes: "open", brows: "raised", mouth: "smile", curl: false, shape: "round", light: DARK } }) },
  LYRA10: { h: 1.12, speaker: "LYRA", fig: fig({ outfit: "dress", build: 0.82, color: ["#2A3A6A", "#22305A"], accent: "#D8DCE6", under: "#F2F2F6", hair: "parted", hairColor: "#16141c", backHair: "#16141c",
    head: { eyes: "lash", brows: "flat", mouth: "flat", curl: false, shape: "egg", light: LADY } }) },
  PELL10: { h: 1.26, speaker: "PELL & DACE", fig: fig({ outfit: "tunic", build: 0.8, color: ["#6E7E4E", "#5E6E42"], accent: "#C8B070", legs: "#3a3428", shoes: "#2a1e1a", hair: "short", hairColor: "#D8C080",
    head: { eyes: "half", brows: "flat", mouth: "grin", curl: false, shape: "round", light: SKIN } }) },
  DACE10: { h: 1.1, speaker: "PELL & DACE", fig: fig({ outfit: "tunic", build: 0.9, color: ["#C8B08A", "#B49C78"], accent: "#8A6A44", legs: "#2a2630", shoes: "#2a1e1a", hair: "short", hairColor: "#6A4A30",
    head: { eyes: "open", brows: "raised", mouth: "grin", curl: false, shape: "round", light: SKIN } }) },
  SABLE10: { h: 1.08, speaker: "SABLE", fig: fig({ outfit: "dress", build: 0.84, color: ["#24243A", "#1C1C30"], accent: "#D8AC3C", under: "#E8E0D0", hair: "girl", hairColor: "#B42A2A",
    head: { eyes: "sly", brows: "angry", mouth: "smirk", curl: false, shape: "egg", light: LADY } }) },
};
const KIDC: [string, string][] = [["#5A7A9A", "#4A6A8A"], ["#9A6A4A", "#8A5A3A"], ["#6A8A5A", "#5A7A4A"], ["#8A5A7A", "#7A4A6A"], ["#B89A5A", "#A08848"], ["#5A5A7A", "#4A4A6A"]];
const KHAIR = ["#2a1a14", "#6a4a30", "#C8A060", "#1a1218", "#8a4a2a", "#3a2a20"];
KIDC.forEach((c, k) => { ZCAST["KID" + k] = { h: 1.0 + (k % 3) * 0.07, fig: fig({ outfit: k % 2 ? "dress" : "tunic", build: 0.85, color: c, accent: "#E8DCCC", under: "#E8DCCC", legs: "#3a3040", hair: k % 2 ? "girl" : "short", hairColor: KHAIR[k],
  head: { eyes: (["open", "half", "open"] as const)[k % 3], brows: k % 2 ? "sad" : "flat", mouth: "flat", curl: false, shape: k % 2 ? "egg" : "round", light: k === 4 ? DARK : k % 2 ? LADY : SKIN } }) }; });

// ------------------------------------------------------------------ skeletons
const ss = (x: number) => { const k = Math.min(1, Math.max(0, x)); return k * k * (3 - 2 * k); };
/** a bone: ink stroke under a bone-coloured stroke (Miko's thick tube limbs) */
const Bone: React.FC<{ d: string; w?: number; c?: string }> = ({ d, w = 9, c = BONE }) => <><path d={d} fill="none" stroke={I} strokeWidth={w + 5} strokeLinecap="round" strokeLinejoin="round" /><path d={d} fill="none" stroke={c} strokeWidth={w} strokeLinecap="round" strokeLinejoin="round" /></>;
const Skull: React.FC<{ x: number; y: number; back?: boolean; tilt?: number; turn?: number; jaw?: number; hat?: "cap" | "toque" }> = ({ x, y, back = false, tilt = 0, turn = 0, jaw = 0, hat }) => {
  const fx = turn * 12;
  return (
    <g transform={`translate(${x} ${y}) rotate(${tilt})`}>
      <path d="M -38 -2 C -40 -34 -20 -46 0 -46 C 20 -46 40 -34 38 -2 C 37 12 30 20 22 22 L -22 22 C -30 20 -37 12 -38 -2 Z" fill={BONE} stroke={I} strokeWidth={4.5} strokeLinejoin="round" />
      <path d="M -30 -14 C -26 -36 26 -36 30 -14" fill="none" stroke="#FFFFFF" strokeWidth={4} opacity={0.5} strokeLinecap="round" />
      {back ? <path d="M -4 -40 L 2 -26 L -3 -16" fill="none" stroke={BONE2} strokeWidth={2.5} /> : <g transform={`translate(${fx} 0)`}>
        <ellipse cx={-14} cy={-2} rx={10} ry={11} fill={HOLE} /><ellipse cx={14} cy={-2} rx={10} ry={11} fill={HOLE} />
        <circle cx={-12} cy={-4} r={2.6} fill="#BFE4FF" /><circle cx={16} cy={-4} r={2.6} fill="#BFE4FF" />
        <path d="M 0 8 L -4 15 L 4 15 Z" fill={HOLE} /></g>}
      {/* jaw (opens a little when it "talks" or works) */}
      <g transform={`translate(0 ${jaw * 6})`}><path d="M -20 21 L 20 21 C 20 33 12 38 0 38 C -12 38 -20 33 -20 21 Z" fill={BONE} stroke={I} strokeWidth={4} strokeLinejoin="round" />
        {!back && [-10, -3.5, 3.5, 10].map((tx) => <path key={tx} d={`M ${tx + fx * 0.6} 22 L ${tx + fx * 0.6} 29`} stroke={I} strokeWidth={2} />)}</g>
      {hat === "cap" && <path d="M -40 -14 C -40 -46 40 -46 40 -14 L 52 -10 C 40 -6 -40 -8 -40 -14 Z" fill="#6A5A44" stroke={I} strokeWidth={4} strokeLinejoin="round" />}
      {hat === "toque" && <g><path d="M -30 -30 C -50 -60 -30 -86 -10 -76 C 0 -96 26 -90 26 -72 C 48 -78 54 -50 32 -30 Z" fill="#F8F6F0" stroke={I} strokeWidth={4} strokeLinejoin="round" /><rect x={-33} y={-38} width={66} height={14} rx={4} fill="#F8F6F0" stroke={I} strokeWidth={4} /></g>}
    </g>
  );
};
const Ribs: React.FC<{ x: number; y: number; back?: boolean; w?: number }> = ({ x, y, back = false, w = 1 }) => (
  <g transform={`translate(${x} ${y}) scale(${w} 1)`}>
    <path d="M -34 2 C -38 26 -30 50 -14 54 L 14 54 C 30 50 38 26 34 2 C 24 -6 -24 -6 -34 2 Z" fill={BONE} stroke={I} strokeWidth={4.5} strokeLinejoin="round" />
    {[14, 26, 38].map((yy) => <path key={yy} d={`M -28 ${yy} C -16 ${yy + 7} -6 ${yy + 5} -3 ${yy + 1} M 3 ${yy + 1} C 6 ${yy + 5} 16 ${yy + 7} 28 ${yy}`} fill="none" stroke={HOLE} strokeWidth={4} strokeLinecap="round" />)}
    <path d="M 0 -2 L 0 54" stroke={back ? I : BONE2} strokeWidth={back ? 5 : 3} />
  </g>
);
const Pelvis: React.FC<{ x: number; y: number }> = ({ x, y }) => (
  <path transform={`translate(${x} ${y})`} d="M -26 -6 C -30 8 -18 18 -6 14 L 0 8 L 6 14 C 18 18 30 8 26 -6 C 14 0 -14 0 -26 -6 Z" fill={BONE} stroke={I} strokeWidth={4} strokeLinejoin="round" />
);
const Hand: React.FC<{ x: number; y: number }> = ({ x, y }) => <circle cx={x} cy={y} r={7.5} fill={BONE} stroke={I} strokeWidth={4} />;
type SkelPose = "stand" | "kneel" | "sweep" | "knead" | "walk" | "carry" | "cheer";
/** a Miko-style working skeleton; turn -1..1 squeezes it toward a 3/4 view, back = seen from behind */
export const SkelFig: React.FC<{ o: DrawArgs; pose: SkelPose; back?: boolean; hat?: "cap" | "toque"; apron?: boolean; soldier?: boolean }> = ({ o, pose, back = false, hat, apron, soldier }) => {
  const { t, seed } = o, tw = Math.max(-1, Math.min(1, o.turn * 1.6)), sx = 1 - 0.28 * Math.abs(tw), sway = Math.sin(t * 1.3 + seed) * 1.5;
  const kneel = pose === "kneel", dy = kneel ? 62 : 0, bow = kneel ? 14 : 0;
  const breath = Math.sin(t * 2 + seed) * 1.2;
  const st = pose === "walk" || pose === "carry" ? Math.sin(t * 8 + seed) : o.stride;
  // shoulders / hips
  const sh: [number, number][] = [[602, 400 + dy], [678, 400 + dy]], hip: [number, number][] = [[627, 490 + dy], [653, 490 + dy]];
  let aL: string, aR: string, hL: [number, number], hR: [number, number], extra: React.ReactNode = null, extraFront: React.ReactNode = null;
  if (pose === "sweep") {
    const k = Math.sin(t * 5 + seed);
    hR = [668 + k * 10, 470]; hL = [646 + k * 12, 430];
    aR = `M ${sh[1][0]} ${sh[1][1]} L ${688 + k * 4} 442 L ${hR[0]} ${hR[1]}`; aL = `M ${sh[0][0]} ${sh[0][1]} L ${612 + k * 4} 440 L ${hL[0]} ${hL[1]}`;
    const bx = 600 + k * 26;
    extraFront = <g><path d={`M ${hL[0]} ${hL[1] - 30} L ${bx} 540`} stroke={I} strokeWidth={10} strokeLinecap="round" /><path d={`M ${hL[0]} ${hL[1] - 30} L ${bx} 540`} stroke="#8A6A44" strokeWidth={6} strokeLinecap="round" />
      <path d={`M ${bx - 26} 560 L ${bx + 22} 560 L ${bx + 12} 534 L ${bx - 12} 534 Z`} fill="#D8B868" stroke={I} strokeWidth={4} strokeLinejoin="round" />
      {[0, 1, 2].map((i) => { const u = (t * 1.6 + i / 3) % 1; return <circle key={i} cx={bx - 30 - u * 40 * Math.sign(k || 1)} cy={556 - u * 30} r={6 + u * 10} fill="#D8CCB4" opacity={0.5 * (1 - u)} />; })}</g>;
  } else if (pose === "knead") {
    const k = Math.max(0, Math.sin(t * 6 + seed));
    hL = [612 + k * 6, 470 + k * 6]; hR = [668 - k * 6, 470 + k * 6];
    aL = `M ${sh[0][0]} ${sh[0][1]} L 596 444 L ${hL[0]} ${hL[1]}`; aR = `M ${sh[1][0]} ${sh[1][1]} L 684 444 L ${hR[0]} ${hR[1]}`;
    extraFront = <g>{/* the dough + the table front (hides the legs) */}
      <ellipse cx={640} cy={482 + k * 2} rx={34 + k * 6} ry={13 - k * 3} fill="#F2E2C0" stroke={I} strokeWidth={4} />
      <rect x={548} y={490} width={184} height={14} rx={3} fill="#A07A50" stroke={I} strokeWidth={4} />
      <rect x={556} y={502} width={168} height={54} fill="#8A6440" stroke={I} strokeWidth={4} /><path d="M 556 520 L 724 520" stroke="#6A4A30" strokeWidth={3} />
      {[0, 1].map((i) => { const u = (t * 0.9 + i * 0.5) % 1; return <circle key={i} cx={600 + i * 70} cy={470 - u * 40} r={3 + u * 4} fill="#FFFFFF" opacity={0.6 * (1 - u)} />; })}</g>;
  } else if (pose === "kneel") {
    hL = back ? [612, 486] : [628, 490 + 6]; hR = back ? [668, 486] : [652, 490 + 6];
    aL = `M ${sh[0][0]} ${sh[0][1]} L 596 ${452 + dy - 10} L ${hL[0]} ${hL[1]}`; aR = `M ${sh[1][0]} ${sh[1][1]} L 684 ${452 + dy - 10} L ${hR[0]} ${hR[1]}`;
  } else if (pose === "carry") {   // a plank on the shoulder
    hL = [612, 392]; hR = [668, 394];
    aL = `M ${sh[0][0]} ${sh[0][1]} L 588 424 L ${hL[0]} ${hL[1]}`; aR = `M ${sh[1][0]} ${sh[1][1]} L 692 424 L ${hR[0]} ${hR[1]}`;
    extra = <rect x={520} y={384} width={240} height={14} rx={3} fill="#A07A50" stroke={I} strokeWidth={4} transform={`rotate(${Math.sin(t * 8 + seed) * 1.5} 640 391)`} />;
  } else if (pose === "cheer") {
    const k = Math.sin(t * 9 + seed) * 6;
    hL = [600, 320 + k]; hR = [680, 320 - k];
    aL = `M ${sh[0][0]} ${sh[0][1]} L 590 360 L ${hL[0]} ${hL[1]}`; aR = `M ${sh[1][0]} ${sh[1][1]} L 690 360 L ${hR[0]} ${hR[1]}`;
  } else {
    const a = (pose === "walk" ? st * 14 : 0) + sway;
    hL = [604 - a, 492]; hR = [676 + a, 492];
    aL = `M ${sh[0][0]} ${sh[0][1]} L ${598 - a * 0.5} 448 L ${hL[0]} ${hL[1]}`; aR = `M ${sh[1][0]} ${sh[1][1]} L ${682 + a * 0.5} 448 L ${hR[0]} ${hR[1]}`;
  }
  const legs = kneel
    ? (back ? <g><Bone d={`M ${hip[0][0]} ${hip[0][1]} L 620 548 L 600 554`} /><Bone d={`M ${hip[1][0]} ${hip[1][1]} L 660 548 L 680 554`} /><ellipse cx={596} cy={552} rx={12} ry={6} fill={BONE} stroke={I} strokeWidth={4} /><ellipse cx={684} cy={552} rx={12} ry={6} fill={BONE} stroke={I} strokeWidth={4} /></g>
      : <g><Bone d="M 612 552 L 586 556" w={8} /><Bone d="M 668 552 L 694 556" w={8} /><Bone d={`M ${hip[0][0]} ${hip[0][1]} L 614 550`} /><Bone d={`M ${hip[1][0]} ${hip[1][1]} L 666 550`} /><circle cx={614} cy={550} r={10} fill={BONE} stroke={I} strokeWidth={4} /><circle cx={666} cy={550} r={10} fill={BONE} stroke={I} strokeWidth={4} /></g>)
    : <g><Bone d={`M ${hip[0][0]} ${hip[0][1]} L ${624 - st * 10} 524 L ${620 - st * 16} 552`} /><Bone d={`M ${hip[1][0]} ${hip[1][1]} L ${656 + st * 10} 524 L ${660 + st * 16} 552`} />
      <ellipse cx={614 - st * 16} cy={554} rx={13} ry={6} fill={BONE} stroke={I} strokeWidth={4} /><ellipse cx={666 + st * 16} cy={554} rx={13} ry={6} fill={BONE} stroke={I} strokeWidth={4} /></g>;
  return (
    <g transform={`translate(640 556) scale(${sx} 1) translate(-640 -556)`}>
      {legs}
      {pose !== "knead" && <Bone d={`M 640 ${452 + dy} L 640 ${486 + dy}`} w={8} />}
      <Pelvis x={640} y={490 + dy} />
      {back && <><Bone d={aL} /><Bone d={aR} /></>}
      <g transform={`translate(0 ${breath * 0.5})`}><Ribs x={640} y={402 + dy} back={back} /></g>
      {apron && !back && <path d={`M 612 ${420 + dy} L 668 ${420 + dy} L 676 ${500 + dy} L 604 ${500 + dy} Z`} fill="#F8F6F0" stroke={I} strokeWidth={4} strokeLinejoin="round" />}
      <path d={`M ${sh[0][0]} ${sh[0][1]} Q 640 ${394 + dy} ${sh[1][0]} ${sh[1][1]}`} fill="none" stroke={I} strokeWidth={12} strokeLinecap="round" /><path d={`M ${sh[0][0]} ${sh[0][1]} Q 640 ${394 + dy} ${sh[1][0]} ${sh[1][1]}`} fill="none" stroke={BONE} strokeWidth={7} strokeLinecap="round" />
      <Bone d={`M 640 ${386 + dy} L 640 ${400 + dy}`} w={8} />
      <Skull x={640 + (back ? 0 : tw * 3)} y={340 + dy + bow * 0.6} back={back} tilt={bow * (back ? 0 : 1) + sway * 0.6} turn={tw} jaw={pose === "knead" || pose === "cheer" ? Math.abs(Math.sin(t * 7)) : 0} hat={hat} />
      {extra}
      {!back && <><Bone d={aL} /><Bone d={aR} /><Hand x={hL[0]} y={hL[1]} /><Hand x={hR[0]} y={hR[1]} /></>}
      {back && <><Hand x={hL[0]} y={hL[1]} /><Hand x={hR[0]} y={hR[1]} /></>}
      {soldier && <g>{/* kettle helm, round bone shield on the left arm, spear in the right hand */}
        <path d={`M 596 ${322 + dy} C 598 ${276 + dy} 682 ${276 + dy} 684 ${322 + dy} Z`} fill="#9AA2AE" stroke={I} strokeWidth={5} strokeLinejoin="round" />
        <path d={`M 580 ${322 + dy} L 700 ${322 + dy} L 692 ${332 + dy} L 588 ${332 + dy} Z`} fill="#7E8694" stroke={I} strokeWidth={4} strokeLinejoin="round" />
        <path d={`M 612 ${296 + dy} Q 630 ${288 + dy} 648 ${292 + dy}`} fill="none" stroke="#FFFFFF" strokeWidth={4} opacity={0.6} strokeLinecap="round" />
        {!back && <g><ellipse cx={hL[0] - 4} cy={hL[1] - 30} rx={30} ry={34} fill="#D8CCB0" stroke={I} strokeWidth={5} /><circle cx={hL[0] - 4} cy={hL[1] - 30} r={9} fill="#9AA2AE" stroke={I} strokeWidth={3} />
          <path d={`M ${hL[0] - 4} ${hL[1] - 60} L ${hL[0] - 4} ${hL[1]}`} stroke="#B8AC90" strokeWidth={3} /></g>}
        <path d={`M ${hR[0] + 6} ${hR[1] + 50} L ${hR[0] + 6} ${hR[1] - 190}`} stroke={I} strokeWidth={10} strokeLinecap="round" /><path d={`M ${hR[0] + 6} ${hR[1] + 50} L ${hR[0] + 6} ${hR[1] - 190}`} stroke="#8A6A44" strokeWidth={5} strokeLinecap="round" />
        <path d={`M ${hR[0] + 6} ${hR[1] - 230} L ${hR[0] + 18} ${hR[1] - 190} L ${hR[0] - 6} ${hR[1] - 190} Z`} fill="#C8D0DA" stroke={I} strokeWidth={4} strokeLinejoin="round" />
        <Hand x={hR[0]} y={hR[1]} /></g>}
      {extraFront}
    </g>
  );
};

// ------------------------------------------------------------------ the skeleton ox pulling the mayor's cart (side view)
/** cart seat offset behind the ox in metres (the mayor actor rides here) */
export const OX_SEAT = 1.42;
const OxCart: React.FC<{ o: DrawArgs }> = ({ o }) => {
  const { t, walk } = o, sd = o.turn < -0.05 ? -1 : 1, ph = t * 7.5 * (walk > 0.05 ? 1 : 0), lg = (k: number) => Math.sin(ph + k) * 12 * Math.min(1, walk * 1.5);
  const wheelA = (t * 3 * walk) % (Math.PI * 2);
  return (
    <g transform={`translate(640 0) scale(${sd} 1) translate(-640 0)`}>
      {/* cart behind the ox */}
      <g>
        <path d="M 520 446 L 690 424" stroke={I} strokeWidth={10} strokeLinecap="round" /><path d="M 520 446 L 690 424" stroke="#8A6440" strokeWidth={6} strokeLinecap="round" />
        <rect x={330} y={404} width={200} height={70} rx={6} fill="#8A6440" stroke={I} strokeWidth={4.5} />
        <path d="M 330 426 L 530 426 M 330 450 L 530 450" stroke="#6A4A30" strokeWidth={3} />
        <rect x={322} y={398} width={216} height={12} rx={4} fill="#D8AC3C" stroke={I} strokeWidth={4} />
        <g transform={`translate(430 500) rotate(${(wheelA * 180) / Math.PI})`}><circle r={54} fill="none" stroke={I} strokeWidth={14} /><circle r={54} fill="none" stroke="#6A4A30" strokeWidth={9} />
          {[0, 1, 2, 3, 4, 5].map((i) => <path key={i} d={`M 0 0 L ${Math.cos(i * 1.047) * 50} ${Math.sin(i * 1.047) * 50}`} stroke="#6A4A30" strokeWidth={5} />)}<circle r={9} fill="#D8AC3C" stroke={I} strokeWidth={3.5} /></g>
      </g>
      {/* the ox: a heavy skeleton bull - jointed legs with hooves, deep ribcage, knobbly spine, hips + tail, broad horned skull, yoke */}
      {(() => { const bob = Math.abs(Math.sin(ph)) * 4 * Math.min(1, walk * 1.5);
        const oxLeg = (x: number, k: number, back: boolean) => { const sw = lg(k), kx = x + sw * 0.35 + (back ? -8 : 6), ky = back ? 496 : 492;
          return <g key={x}><Bone d={`M ${x} ${back ? 432 : 440} L ${kx} ${ky} L ${x + sw} 546`} w={11} /><path d={`M ${x + sw - 11} 546 L ${x + sw + 13} 546 L ${x + sw + 9} 556 L ${x + sw - 9} 556 Z`} fill="#3A3036" stroke={I} strokeWidth={3.5} strokeLinejoin="round" /><circle cx={kx} cy={ky} r={7} fill={BONE} stroke={I} strokeWidth={3.5} /></g>; };
        return <g transform={`translate(0 ${-bob})`}>
          {oxLeg(596, Math.PI, true)}{oxLeg(726, 0, false)}
          {/* tail */}
          <path d={`M 560 414 Q 538 440 ${544 + Math.sin(ph * 0.7) * 6} 482`} fill="none" stroke={I} strokeWidth={8} strokeLinecap="round" /><path d={`M 560 414 Q 538 440 ${544 + Math.sin(ph * 0.7) * 6} 482`} fill="none" stroke={BONE} strokeWidth={4.5} strokeLinecap="round" strokeDasharray="7 3" />
          {/* hips */}
          <path d="M 556 420 C 556 396 610 392 618 414 C 620 434 600 446 580 444 C 566 442 556 434 556 420 Z" fill={BONE} stroke={I} strokeWidth={4.5} strokeLinejoin="round" />
          <circle cx={586} cy={420} r={7} fill={HOLE} />
          {/* spine with vertebra knobs */}
          <path d="M 566 404 C 610 380 700 378 770 394" fill="none" stroke={I} strokeWidth={15} strokeLinecap="round" /><path d="M 566 404 C 610 380 700 378 770 394" fill="none" stroke={BONE} strokeWidth={10} strokeLinecap="round" />
          {[0, 1, 2, 3, 4, 5, 6, 7].map((i) => { const x = 580 + i * 24, y = 396 - Math.sin((i / 7) * Math.PI) * 14; return <circle key={i} cx={x} cy={y - 6} r={5.5} fill={BONE} stroke={I} strokeWidth={3} />; })}
          {/* deep ribcage */}
          <path d="M 630 398 C 626 440 640 480 690 486 C 740 482 760 440 752 400 Z" fill={BONE} stroke={I} strokeWidth={4.5} strokeLinejoin="round" />
          {[0, 1, 2, 3, 4].map((i) => <path key={i} d={`M ${642 + i * 22} 402 Q ${636 + i * 22} ${444} ${650 + i * 20} ${474 - Math.abs(i - 2) * 4}`} fill="none" stroke={HOLE} strokeWidth={6} strokeLinecap="round" />)}
          <path d="M 650 482 L 736 480" stroke={BONE2} strokeWidth={4} />
          {oxLeg(620, 0, true)}{oxLeg(744, Math.PI, false)}
          {/* neck vertebrae */}
          {[0, 1, 2].map((i) => <circle key={"nv" + i} cx={772 + i * 14} cy={398 + i * 6} r={9} fill={BONE} stroke={I} strokeWidth={3.5} />)}
          {/* broad bull skull with wide horns, nodding as it walks */}
          <g transform={`translate(822 420) rotate(${Math.sin(ph) * 4 * Math.min(1, walk * 1.5) + 8})`}>
            <path d="M -22 -26 C 0 -34 30 -26 40 -6 L 58 26 C 62 38 52 46 40 44 L 6 40 C -14 36 -30 16 -30 -2 C -30 -14 -28 -22 -22 -26 Z" fill={BONE} stroke={I} strokeWidth={4.5} strokeLinejoin="round" />
            <path d="M -10 -24 C 10 -30 28 -22 34 -8" fill="none" stroke="#FFFFFF" strokeWidth={4} opacity={0.6} strokeLinecap="round" />
            <ellipse cx={2} cy={-4} rx={11} ry={10} fill={HOLE} /><circle cx={4} cy={-5} r={3} fill="#BFE4FF" />
            <ellipse cx={46} cy={30} rx={6} ry={4} fill={HOLE} /><ellipse cx={34} cy={34} rx={5} ry={3.5} fill={HOLE} />
            <path d="M 6 40 L 44 44" stroke={I} strokeWidth={3} />{[16, 26, 36].map((x) => <path key={x} d={`M ${x} 38 L ${x} 46`} stroke={I} strokeWidth={2.5} />)}
            {/* horns: thick at the root, sweeping out and up */}
            <path d="M -18 -26 C -40 -30 -62 -40 -66 -66 C -54 -52 -38 -46 -10 -38 Z" fill="#F4EEDC" stroke={I} strokeWidth={4} strokeLinejoin="round" />
            <path d="M 10 -32 C 30 -46 52 -50 62 -74 C 64 -52 48 -36 26 -24 Z" fill="#F4EEDC" stroke={I} strokeWidth={4} strokeLinejoin="round" />
          </g>
          {/* wooden yoke over the neck with a strap */}
          <path d="M 776 378 L 790 448" stroke={I} strokeWidth={13} strokeLinecap="round" /><path d="M 776 378 L 790 448" stroke="#7A5A3A" strokeWidth={8} strokeLinecap="round" />
          <path d="M 762 386 L 806 380" stroke={I} strokeWidth={10} strokeLinecap="round" /><path d="M 762 386 L 806 380" stroke="#8A6A44" strokeWidth={6} strokeLinecap="round" />
        </g>; })()}
    </g>
  );
};
// ------------------------------------------------------------------ skeleton hound (side view, running / climbing out of the floor)
const Hound: React.FC<{ o: DrawArgs; rise?: number }> = ({ o, rise }) => {
  const { t, seed } = o, sd = o.turn < -0.05 ? -1 : 1, ph = t * 11 + seed, run = rise === undefined ? 1 : 0.4;
  const up = rise === undefined ? 0 : (1 - ss((o.T - rise) / 0.7)) * 150;
  if (rise !== undefined && o.T < rise) return null;
  const lg = (k: number) => Math.sin(ph + k) * 18 * run, bob = Math.abs(Math.sin(ph)) * 6 * run, jaw = Math.max(0, Math.sin(ph * 0.5 + seed)) * 7;
  const leg = (x: number, k: number, back: boolean) => { const sw = lg(k), kx = x + sw * 0.45 + (back ? -9 : 7);
    return <g key={x}><Bone d={`M ${x} 468 L ${kx} 510 L ${x + sw} 550`} w={8} /><ellipse cx={x + sw + 5} cy={552} rx={9} ry={4} fill={BONE} stroke={I} strokeWidth={3} /></g>; };
  const id = `hc${seed}`;
  return (
    <g transform={`translate(640 0) scale(${sd} 1) translate(-640 0)`}>
      {rise !== undefined && <defs><clipPath id={id}><rect x={400} y={0} width={480} height={558} /></clipPath></defs>}
      <g clipPath={rise !== undefined ? `url(#${id})` : undefined}><g transform={`translate(0 ${up - bob}) rotate(${rise !== undefined ? -14 * (up / 150) : Math.sin(ph) * 2} 640 500)`}>
        {leg(586, 0, true)}{leg(676, 0.6, false)}
        {/* tail curling up */}
        <path d={`M 568 452 C 540 440 536 414 ${552 + Math.sin(ph * 1.3) * 8} 396`} fill="none" stroke={I} strokeWidth={7} strokeLinecap="round" /><path d={`M 568 452 C 540 440 536 414 ${552 + Math.sin(ph * 1.3) * 8} 396`} fill="none" stroke={BONE} strokeWidth={4} strokeLinecap="round" strokeDasharray="6 3" />
        <path d="M 562 456 C 562 440 596 438 600 452 C 600 466 584 470 572 468 Z" fill={BONE} stroke={I} strokeWidth={4} strokeLinejoin="round" />
        <path d="M 572 452 C 610 436 660 434 706 442" fill="none" stroke={I} strokeWidth={12} strokeLinecap="round" /><path d="M 572 452 C 610 436 660 434 706 442" fill="none" stroke={BONE} strokeWidth={8} strokeLinecap="round" />
        {[0, 1, 2, 3, 4, 5].map((i) => <circle key={i} cx={588 + i * 21} cy={441 - Math.sin((i / 5) * Math.PI) * 6} r={4.5} fill={BONE} stroke={I} strokeWidth={2.5} />)}
        <path d="M 622 446 C 618 476 640 494 666 492 C 690 488 700 466 694 446 Z" fill={BONE} stroke={I} strokeWidth={4} strokeLinejoin="round" />
        {[0, 1, 2, 3].map((i) => <path key={i} d={`M ${630 + i * 17} 450 Q ${626 + i * 17} 470 ${636 + i * 16} 486`} fill="none" stroke={HOLE} strokeWidth={5} strokeLinecap="round" />)}
        {leg(606, Math.PI, true)}{leg(694, Math.PI + 0.6, false)}
        {[0, 1].map((i) => <circle key={"nv" + i} cx={712 + i * 11} cy={438 - i * 8} r={7} fill={BONE} stroke={I} strokeWidth={3} />)}
        {/* wolf skull: long snout, swept-back ears, ember eye, snapping jaw */}
        <g transform={`translate(736 418) rotate(${Math.sin(ph) * 5 - 4})`}>
          <path d="M -8 -10 C -20 -26 -12 -40 -2 -44 L 2 -22 Z M 8 -14 C 6 -32 16 -44 26 -44 L 18 -16 Z" fill={BONE} stroke={I} strokeWidth={3.5} strokeLinejoin="round" />
          <path d="M -18 -8 C -14 -24 10 -24 24 -16 L 62 -6 C 68 -4 68 4 62 6 L 20 8 C 4 10 -16 8 -18 -8 Z" fill={BONE} stroke={I} strokeWidth={4} strokeLinejoin="round" />
          <path d="M -6 -18 C 6 -22 18 -18 26 -12" fill="none" stroke="#FFFFFF" strokeWidth={3} opacity={0.6} strokeLinecap="round" />
          <ellipse cx={8} cy={-8} rx={7} ry={5.5} fill={HOLE} /><circle cx={9} cy={-8} r={3.2} fill="#D46A22" /><circle cx={9} cy={-8} r={8} fill="#D46A22" opacity={0.28} />
          <ellipse cx={60} cy={-2} rx={3} ry={2.4} fill={HOLE} />
          {[24, 34, 44, 54].map((x) => <path key={x} d={`M ${x} 6 L ${x + 2} 12 L ${x + 4} 6`} fill="#FFFFFF" stroke={I} strokeWidth={1.8} strokeLinejoin="round" />)}
          <g transform={`rotate(${jaw} 0 6)`}><path d="M -10 8 L 56 8 C 58 16 52 20 44 20 L 4 18 C -6 16 -10 12 -10 8 Z" fill={BONE2} stroke={I} strokeWidth={3.5} strokeLinejoin="round" />
            {[26, 36, 46].map((x) => <path key={x} d={`M ${x} 8 L ${x + 2} 3 L ${x + 4} 8`} fill="#FFFFFF" stroke={I} strokeWidth={1.6} strokeLinejoin="round" />)}</g>
        </g>
      </g></g>
      {rise !== undefined && up > 4 && <g>{[0, 1, 2, 3, 4].map((i) => { const u = ((o.T - rise) * 1.4 + i * 0.2) % 1; return <circle key={i} cx={600 + i * 22 + u * (i - 2) * 20} cy={552 - u * 50} r={6 + u * 12} fill="#B8B0C0" opacity={0.5 * (1 - u)} />; })}</g>}
    </g>
  );
};
// ------------------------------------------------------------------ the dead mouse Akira can't raise (lying on its side, eyes shut)
const Mouse: React.FC<{ o: DrawArgs }> = ({ o }) => (
  <g>
    <ellipse cx={640} cy={556} rx={120} ry={14} fill="#1a1020" opacity={0.25} />
    <path d="M 742 536 C 800 530 820 500 790 486 C 770 478 762 500 780 506" fill="none" stroke={I} strokeWidth={9} strokeLinecap="round" /><path d="M 742 536 C 800 530 820 500 790 486 C 770 478 762 500 780 506" fill="none" stroke="#E8B0B0" strokeWidth={5} strokeLinecap="round" />
    <path d="M 540 540 C 530 480 600 440 680 450 C 740 456 760 500 750 540 Z" fill="#9A94A2" stroke={I} strokeWidth={6} strokeLinejoin="round" />
    <path d="M 560 520 C 600 500 680 498 740 520" fill="none" stroke="#B8B2C0" strokeWidth={8} strokeLinecap="round" opacity={0.6} />
    <path d="M 552 520 C 520 520 500 532 506 544 L 556 548 Z" fill="#9A94A2" stroke={I} strokeWidth={6} strokeLinejoin="round" />
    <circle cx={504} cy={540} r={7} fill="#E89AA0" stroke={I} strokeWidth={3} />
    <circle cx={574} cy={466} r={30} fill="#9A94A2" stroke={I} strokeWidth={6} /><circle cx={574} cy={466} r={16} fill="#E8B0B0" />
    <path d="M 528 516 Q 538 524 548 516" fill="none" stroke={I} strokeWidth={4} strokeLinecap="round" />
    {[0, 1].map((i) => <path key={i} d={`M 600 ${548 - i * 4} L 610 ${556}`} stroke={I} strokeWidth={5} strokeLinecap="round" />)}
    <path d="M 690 548 L 700 556 M 712 546 L 722 556" stroke={I} strokeWidth={5} strokeLinecap="round" />
    {/* a fly circling (comic beat) */}
    <g transform={`translate(${600 + Math.cos(o.t * 5) * 50} ${400 + Math.sin(o.t * 7) * 18})`}><ellipse rx={6} ry={4} fill={I} /><ellipse cx={-2} cy={-6} rx={5} ry={3} fill="#FFFFFF" opacity={0.7} /></g>
  </g>
);

// ------------------------------------------------------------------ Squeak, Tobin's skeleton rat (side view, ~14 cm). sniffs, tail flicks
const Squeak: React.FC<{ o: DrawArgs; held?: boolean }> = ({ o, held }) => {
  const { t } = o, sd = o.turn < -0.05 ? -1 : 1, sn = Math.sin(t * 9) * 3, tl = Math.sin(t * 4) * 10;
  return <g transform={`translate(640 0) scale(${sd} 1) translate(-640 0)`}>
    {!held && <ellipse cx={640} cy={556} rx={150} ry={12} fill="#1a1020" opacity={0.25} />}
    <path d={`M 520 520 C 470 510 440 ${480 + tl} 410 ${470 + tl * 1.4}`} fill="none" stroke={I} strokeWidth={11} strokeLinecap="round" /><path d={`M 520 520 C 470 510 440 ${480 + tl} 410 ${470 + tl * 1.4}`} fill="none" stroke={BONE} strokeWidth={5} strokeLinecap="round" />
    {[0, 1, 2, 3, 4, 5].map((i) => <path key={i} d={`M ${545 + i * 24} 470 Q ${552 + i * 24} 500 ${545 + i * 24} 528`} fill="none" stroke={I} strokeWidth={10} strokeLinecap="round" />)}
    {[0, 1, 2, 3, 4, 5].map((i) => <path key={"b" + i} d={`M ${545 + i * 24} 470 Q ${552 + i * 24} 500 ${545 + i * 24} 528`} fill="none" stroke={BONE} strokeWidth={5} strokeLinecap="round" />)}
    <path d="M 520 470 Q 600 440 690 466" fill="none" stroke={I} strokeWidth={12} strokeLinecap="round" /><path d="M 520 470 Q 600 440 690 466" fill="none" stroke={BONE} strokeWidth={6} strokeLinecap="round" />
    {[[560, 0], [600, 1], [660, 0.5], [700, 1.5]].map(([x, ph], i) => <path key={"l" + i} d={`M ${x} 520 L ${x + 6 + Math.sin(t * 8 + ph) * 4} 552`} stroke={I} strokeWidth={9} strokeLinecap="round" />)}
    {[[560, 0], [600, 1], [660, 0.5], [700, 1.5]].map(([x, ph], i) => <path key={"m" + i} d={`M ${x} 520 L ${x + 6 + Math.sin(t * 8 + ph) * 4} 552`} stroke={BONE} strokeWidth={4} strokeLinecap="round" />)}
    <g transform={`rotate(${sn} 700 460)`}>
      <path d="M 690 430 C 740 420 800 440 830 470 C 800 490 740 494 700 486 C 680 476 676 444 690 430 Z" fill={BONE} stroke={I} strokeWidth={6} strokeLinejoin="round" />
      <circle cx={712} cy={428} r={22} fill={BONE} stroke={I} strokeWidth={6} /><circle cx={712} cy={428} r={10} fill={HOLE} />
      <circle cx={760} cy={452} r={12} fill={HOLE} /><circle cx={757} cy={449} r={3.5} fill="#FFFFFF" />
      <circle cx={828} cy={470} r={6} fill={HOLE} />
      {[0, 1, 2].map((i) => <path key={i} d={`M 800 ${470 + i * 4} L ${850 + Math.sin(t * 9 + i) * 3} ${460 + i * 10}`} stroke={I} strokeWidth={2.5} opacity={0.7} />)}
      <path d="M 790 484 L 794 494 L 800 484" fill="#FFFFFF" stroke={I} strokeWidth={2} /></g>
  </g>;
};

const NOFIG = { outfit: "doublet", color: ["#000", "#000"], head: { light: SKIN, eyes: "none", mouth: "none" } } as CastDef["fig"];
const SK = (pose: SkelPose, extra: { back?: boolean; hat?: "cap" | "toque"; apron?: boolean } = {}, h = 1.7): CastDef => ({ h, fig: NOFIG, draw: (o) => <SkelFig o={o} pose={pose} {...extra} /> });
Object.assign(ZCAST, {
  SKEL_KB: SK("kneel", { back: true }), SKEL_KF: SK("kneel"), SKEL_STAND: SK("stand"), SKEL_WALK: SK("walk"), SKEL_CARRY: SK("carry"),
  SKEL_SWEEP: SK("sweep", { hat: "cap" }), SKEL_BAKER: SK("knead", { hat: "toque", apron: true }), SKEL_CHEER: SK("cheer"),
  OXCART: { h: 1.75, headK: 0.62, fig: NOFIG, draw: (o: DrawArgs) => <OxCart o={o} /> },
  HOUND: { h: 1.45, headK: 0.6, fig: NOFIG, draw: (o: DrawArgs) => <Hound o={o} /> },
  MOUSE: { h: 0.17, headK: 0.6, fig: NOFIG, draw: (o: DrawArgs) => <Mouse o={o} /> },
  SQUEAK: { h: 0.16, headK: 0.6, fig: NOFIG, draw: (o: DrawArgs) => <Squeak o={o} /> },
  SQUEAK_HELD: { h: 0.16, headK: 0.6, fig: NOFIG, draw: (o: DrawArgs) => <Squeak o={o} held /> },
  // Akira's parents (cast_sheet_v8): Mara - long auburn hair, green dress with a white collar, a silver hairpin; Rowan - shaggy black hair,
  // short black beard, brown leather coat with a white fleece collar, dark trousers. Both: the strongest necromancers in Hollowmere.
  MARA: { h: 1.64, speaker: "MOM", fig: fig({ outfit: "dress", build: 0.92, color: ["#2E7A4A", "#24663C"], accent: "#F2EEE4", under: "#F2EEE4", hair: "parted", hairColor: "#B8542A", backHair: "#B8542A",
    head: { eyes: "lash", brows: "flat", mouth: "smile", curl: false, shape: "egg", light: LADY, extra: <g><circle cx={0.62} cy={-0.78} r={0.09} fill="#D8DEE8" stroke={I} strokeWidth={0.04} /><path d="M 0.56 -0.84 L 0.9 -1.02" stroke="#C8D0DA" strokeWidth={0.06} strokeLinecap="round" /></g> } }) },
  ROWAN: { h: 1.78, speaker: "DAD", fig: fig({ outfit: "tunic", build: 1.18, color: ["#5A3E2C", "#4A3222"], accent: "#EEE8DC", legs: "#1e1a1e", shoes: "#141014", hair: "short", hairColor: "#16141c",
    head: { eyes: "half", brows: "flat", mouth: "flat", curl: false, shape: "box", light: SKIN, hair: MessyTufts("#16141c"), under: <Beard color="#16141c" seed={12} /> } }) },
  OSRIC: { h: 1.7, speaker: "OSRIC", fig: fig({ outfit: "robe", build: 1.05, color: ["#24222C", "#1A1820"], accent: "#E8E0CC", under: "#2E2C36", legs: "#1e1a22", hair: "short", hairColor: "#EEEAE2",
    lean: -5, pitch: 0.1, head: { eyes: "half", brows: "flat", mouth: "flat", curl: false, shape: "box", light: SKIN, hair: <g>{[-1, 1].map((sd) => <path key={sd} d={`M ${sd * 0.86} -0.3 Q ${sd * 1.18} -0.05 ${sd * 0.98} 0.36 Q ${sd * 1.06} 0.04 ${sd * 0.9} -0.02 Z`} fill="#EEEAE2" stroke={I} strokeWidth={0.045} />)}</g>,
      under: <Beard color="#EEEAE2" seed={9} /> } }) },
});
/** skeleton soldiers that climb out of the floor at `at` (Lyra's 50) and sink back at `sink` */
export const soldierRise = (at: number, sink = 1e9) => { const id = `SOLDIER_${Math.round(at * 100)}_${Math.round(Math.min(sink, 9999) * 100)}`; if (!CAST[id]) CAST[id] = { h: 1.62, headK: 0.6, hideUntil: at, fig: NOFIG, draw: (o: DrawArgs) => {
  if (o.T < at || o.T > sink + 0.8) return null;
  const up = (1 - ss((o.T - at) / 0.6)) * 240 + ss((o.T - sink) / 0.7) * 240, cid = `sclip${id}`;
  return <g><defs><clipPath id={cid}><rect x={380} y={0} width={520} height={558} /></clipPath></defs>
    <g clipPath={`url(#${cid})`}><g transform={`translate(0 ${up})`}><SkelFig o={o} pose="stand" soldier /></g></g>
    {up > 6 && <g>{[0, 1, 2, 3].map((i) => { const u = ((o.T - at) * 1.6 + i * 0.25) % 1; return <circle key={i} cx={590 + i * 34 + u * (i - 1.5) * 24} cy={552 - u * 44} r={6 + u * 12} fill="#B8B0C0" opacity={0.55 * (1 - u)} />; })}</g>}</g>; } }; return id; };
/** hounds that climb out of the floor at absolute time `at` */
export const houndRise = (at: number) => { const id = "HOUND_R" + Math.round(at * 100); if (!CAST[id]) CAST[id] = { h: 1.45, headK: 0.6, hideUntil: at, fig: NOFIG, draw: (o: DrawArgs) => <Hound o={o} rise={at} /> }; return id; };
// ------------------------------------------------------------------ ZERO crowd (world/previews/crowd_pack_v81.png): plain tunics + white
// work aprons, long simple dresses, curly / braided / bowl-cut hair, bald elders with white tufts, white-capped grannies, every skin tone;
// Vane (crimson) and Thorne (navy) guards in steel kettle helmets + breastplates. No Tudor ruffs, puffs or hoods.
const H = (d: string, c: string) => <path d={d} fill={c} stroke={I} strokeWidth={0.05} strokeLinejoin="round" />;
const ZH = {
  curly: (c: string) => <g fill={c} stroke={I} strokeWidth={0.05}>{[[-0.86, -0.3], [-0.7, -0.72], [-0.32, -0.98], [0.1, -1.04], [0.5, -0.9], [0.82, -0.58], [0.95, -0.15], [-0.98, 0.1], [0.98, 0.25], [-0.9, 0.45]].map(([x, y], i) => <circle key={i} cx={x} cy={y} r={0.3} />)}</g>,
  braids: (c: string) => <g>{H("M -1.0 0.1 C -1.06 -0.78 -0.5 -1.14 0 -1.14 C 0.5 -1.14 1.06 -0.78 1.0 0.1 C 0.86 -0.4 0.5 -0.62 0 -0.62 C -0.5 -0.62 -0.86 -0.4 -1.0 0.1 Z", c)}
    {[-1, 1].map((sd) => <g key={sd} fill={c} stroke={I} strokeWidth={0.05}>{[0.2, 0.52, 0.84, 1.16].map((y) => <ellipse key={y} cx={sd * 0.98} cy={y} rx={0.17} ry={0.2} />)}</g>)}</g>,
  bowl: (c: string) => H("M -1.04 0.05 C -1.1 -0.86 -0.5 -1.16 0 -1.16 C 0.5 -1.16 1.1 -0.86 1.04 0.05 L 0.9 0.05 L 0.88 -0.38 L -0.88 -0.38 L -0.9 0.05 Z", c),
  part: (c: string) => H("M -1.03 -0.02 C -1.08 -0.82 -0.5 -1.16 0.04 -1.16 C 0.62 -1.14 1.08 -0.8 1.03 -0.02 C 0.92 -0.42 0.5 -0.64 0.2 -0.66 L 0.12 -0.86 C -0.2 -0.62 -0.7 -0.56 -1.03 -0.02 Z", c),
  bald: (c: string) => <g>{[-1, 1].map((sd) => <path key={sd} d={`M ${sd * 0.86} -0.3 Q ${sd * 1.16} -0.05 ${sd * 0.98} 0.32 Q ${sd * 1.06} 0.04 ${sd * 0.9} -0.02 Z`} fill={c} stroke={I} strokeWidth={0.045} />)}
    <path d="M -0.36 -0.72 Q 0 -0.78 0.36 -0.72" fill="none" stroke="#E8C8B0" strokeWidth={0.05} opacity={0.7} /></g>,
  granny: (c: string) => <g fill={c} stroke={I} strokeWidth={0.05}>{[-0.9, -0.62, -0.3, 0, 0.3, 0.62, 0.9].map((x, i) => <circle key={i} cx={x} cy={-0.62 - Math.cos(x * 1.4) * 0.38} r={0.27} />)}{[-1, 1].map((sd) => <circle key={sd} cx={sd * 1.0} cy={-0.1} r={0.24} />)}</g>,
  bun: (c: string) => <g>{H("M -1.02 0.0 C -1.08 -0.8 -0.5 -1.14 0 -1.14 C 0.5 -1.14 1.08 -0.8 1.02 0.0 C 0.9 -0.36 0.5 -0.56 0 -0.56 C -0.5 -0.56 -0.9 -0.36 -1.02 0.0 Z", c)}<circle cx={0} cy={-1.24} r={0.3} fill={c} stroke={I} strokeWidth={0.05} /></g>,
  helmet: (c: string) => <g><path d="M -1.12 -0.28 C -1.1 -1.12 1.1 -1.12 1.12 -0.28 Z" fill="#B8BEC8" stroke={I} strokeWidth={0.06} strokeLinejoin="round" />
    <path d="M -1.34 -0.26 L 1.34 -0.26 L 1.22 -0.12 L -1.22 -0.12 Z" fill="#9AA0AC" stroke={I} strokeWidth={0.05} strokeLinejoin="round" />
    <path d="M -0.6 -0.88 Q -0.2 -1.0 0.1 -0.92" fill="none" stroke="#FFFFFF" strokeWidth={0.08} opacity={0.6} strokeLinecap="round" />
    {[-1, 1].map((sd) => <path key={sd} d={`M ${sd * 1.02} -0.14 L ${sd * 1.06} 0.42 L ${sd * 0.86} 0.42 L ${sd * 0.84} -0.14 Z`} fill="#A8AEB8" stroke={I} strokeWidth={0.05} />)}
    <circle cx={0} cy={-1.0} r={0.08} fill={c} stroke={I} strokeWidth={0.04} /></g>,
};
const ZSKIN: { fill: [string, string] }[] = [SKIN, SKIN, LADY, { fill: ["#F2D2B8", "#DEBCA0"] }, { fill: ["#C89670", "#B07E5A"] }, DARK, { fill: ["#7A5038", "#634030"] }];
const ZTUNIC: [string, string][] = [["#6A4630", "#573826"], ["#3E6A48", "#32583A"], ["#2E566E", "#24465C"], ["#8A3A2E", "#722E24"], ["#5E4A6E", "#4C3C5A"], ["#4A4A54", "#3C3C46"], ["#7A6A4A", "#66583C"], ["#9A5A3A", "#824A2E"]];
const ZHAIRC = ["#2a1a14", "#5a3a22", "#8a5a2a", "#1a1218", "#C8A060", "#D86A2A", "#6a4a3a", "#3a2a20"];
EXTRA_KINDS.zero = (k, seed) => {
  const r = (i: number) => { const x = Math.sin((seed * 31 + k * 7 + i) * 127.1 + 311.7) * 43758.5453; return x - Math.floor(x); };
  const age = r(1), fem = r(2) < 0.5, old = age < 0.16, kid = age > 0.86, sk = ZSKIN[Math.floor(r(3) * ZSKIN.length)], col = ZTUNIC[Math.floor(r(4) * ZTUNIC.length)];
  const hc = old ? "#EEEAE2" : ZHAIRC[Math.floor(r(5) * ZHAIRC.length)], apron = r(6) < 0.45 ? "#EEE8DA" : undefined;
  const hair = old ? (fem ? ZH.granny(hc) : ZH.bald(hc)) : fem ? [ZH.braids, ZH.curly, ZH.bun, ZH.part][Math.floor(r(7) * 4)](hc) : [ZH.bowl, ZH.curly, ZH.part, ZH.bowl][Math.floor(r(7) * 4)](hc);
  const head = { eyes: (["open", "half", "open", "happy"] as const)[Math.floor(r(8) * 4)], brows: old ? "flat" as const : (["flat", "raised", "flat"] as const)[Math.floor(r(9) * 3)], mouth: (["flat", "smile", "flat"] as const)[Math.floor(r(10) * 3)],
    curl: false as const, shape: (fem ? "egg" : r(11) < 0.5 ? "box" : "round") as "egg" | "box" | "round", light: sk, hair,
    ...(!fem && !kid && r(12) < 0.35 ? { under: <Beard color={hc} seed={k + seed} /> } : {}) };
  const h = kid ? 1.02 + r(13) * 0.16 : old ? 1.5 + r(13) * 0.12 : fem ? 1.52 + r(13) * 0.14 : 1.64 + r(13) * 0.2;
  return { h, fig: fig({ outfit: fem ? "dress" : "tunic", build: kid ? 0.84 : 0.88 + r(14) * 0.45, color: col, accent: r(15) < 0.5 ? "#C8A878" : "#5A3E2A", apron, legs: r(16) < 0.5 ? "#2a2a34" : "#4a3a2e", shoes: "#2a1e1a", hair: "none", head,
    ...(old ? { lean: fem ? 4 : -4, pitch: 0.12 } : {}) }) };
};
EXTRA_KINDS.zguard = (k, seed) => {
  const vane = (k + seed) % 2 === 0, sk = ZSKIN[(k * 3 + seed) % ZSKIN.length];
  return { h: 1.82, fig: fig({ outfit: "tunic", build: 1.12, color: vane ? ["#A8202C", "#8A1A24"] : ["#22305A", "#1A2648"], accent: vane ? "#D8AC3C" : "#C8D0E0", apron: "#B8BEC8", legs: "#16141c", shoes: "#0e0c10", hair: "none",
    head: { eyes: "half", brows: "angry", mouth: "flat", curl: false, shape: "box", light: sk, hair: ZH.helmet(vane ? "#D8AC3C" : "#C8D0E0") } }) };
};
// ------------------------------------------------------------------ arc 4+ townsfolk with names (cast_sheet_v8)
/** a dark wool shawl worn over the head (Hetta, mourners) */
const Shawl = (c: string, hair?: string) => <g>{hair && <path d="M -0.7 -0.5 Q 0 -0.74 0.7 -0.5" fill="none" stroke={hair} strokeWidth={0.16} strokeLinecap="round" />}
  <path d="M -1.16 0.5 C -1.3 -0.6 -0.7 -1.26 0 -1.26 C 0.7 -1.26 1.3 -0.6 1.16 0.5 L 0.96 0.62 C 1.02 -0.2 0.72 -0.66 0 -0.7 C -0.72 -0.66 -1.02 -0.2 -0.96 0.62 Z" fill={c} stroke={I} strokeWidth={0.05} strokeLinejoin="round" />
  <path d="M -0.6 -1.0 Q 0 -1.16 0.5 -1.04" fill="none" stroke="#FFFFFF" strokeWidth={0.05} opacity={0.18} strokeLinecap="round" /></g>;
/** a flat cloth cap */
const Cap = (c: string) => <g transform="translate(0 -0.22)"><path d="M -1.06 -0.3 C -1.0 -1.12 1.0 -1.12 1.06 -0.3 Z" fill={c} stroke={I} strokeWidth={0.05} strokeLinejoin="round" /><path d="M 0.3 -0.32 L 1.4 -0.22 L 1.06 -0.1 L 0.3 -0.16 Z" fill={c} stroke={I} strokeWidth={0.05} strokeLinejoin="round" /></g>;
Object.assign(ZCAST, {
  /** Widow Hetta: small, old, black dress + black shawl over white hair */
  HETTA: { h: 1.48, speaker: "HETTA", fig: fig({ outfit: "dress", build: 0.95, color: ["#26242C", "#1C1A22"], accent: "#3A3842", under: "#3A3842", hair: "none", lean: 5, pitch: 0.12,
    head: { eyes: "half", brows: "sad", mouth: "flat", curl: false, shape: "egg", light: LADY, hair: Shawl("#22202A", "#EEEAE2") } }) },
  /** Bram the blacksmith: big, brown skin, huge arms, brown work coat + white apron, a grey cloth cap, short dark beard */
  BRAM: { h: 1.86, speaker: "BRAM", fig: fig({ outfit: "tunic", build: 1.5, color: ["#5A3E2C", "#4A3222"], accent: "#2A1E18", apron: "#EEE8DA", legs: "#1e1a1e", shoes: "#141014", skin: "#8A5A3C", hair: "none",
    head: { eyes: "half", brows: "flat", mouth: "flat", curl: false, shape: "box", light: { fill: ["#9A6A48", "#7E5438"] }, hair: Cap("#6A6A74"), under: <Beard color="#1e1612" seed={21} /> } }) },
  BRAM_NOCAP: { h: 1.86, speaker: "BRAM", fig: fig({ outfit: "tunic", build: 1.5, color: ["#5A3E2C", "#4A3222"], accent: "#2A1E18", apron: "#EEE8DA", legs: "#1e1a1e", shoes: "#141014", skin: "#8A5A3C", hair: "short", hairColor: "#1e1612",
    head: { eyes: "half", brows: "sad", mouth: "flat", curl: false, shape: "box", light: { fill: ["#9A6A48", "#7E5438"] }, hair: ZH.bowl("#1e1612"), under: <Beard color="#1e1612" seed={21} /> } }) },
  /** Grandpa Aldrich Hale (LOCKED design, cast_sheet_v7): white hair, long white beard, long grey coat/robe */
  GRANDPA: { h: 1.62, speaker: "GRANDPA", fig: fig({ outfit: "robe", build: 1.0, color: ["#8A8E98", "#767A84"], accent: "#5A5E68", under: "#6A6E78", legs: "#2a2a30", shoes: "#1a1618", hair: "none", lean: 3, pitch: 0.08,
    head: { eyes: "half", brows: "flat", mouth: "flat", curl: false, shape: "box", light: SKIN, hair: <g>{[-1, 1].map((sd) => <path key={sd} d={`M ${sd * 0.84} -0.42 Q ${sd * 1.2} -0.1 ${sd * 1.0} 0.38 Q ${sd * 1.08} 0.0 ${sd * 0.9} -0.08 Z`} fill="#F2EEE6" stroke={I} strokeWidth={0.045} />)}
        <path d="M -0.62 -0.84 Q -0.2 -1.02 0.3 -0.92 Q -0.1 -0.86 -0.5 -0.7 Z" fill="#F2EEE6" stroke={I} strokeWidth={0.04} /></g>,
      extra: <g><path d="M -0.86 0.12 C -0.9 0.9 -0.45 1.75 0 2.1 C 0.45 1.75 0.9 0.9 0.86 0.12 C 0.62 0.48 0.3 0.66 0 0.66 C -0.3 0.66 -0.62 0.48 -0.86 0.12 Z" fill="#F2EEE6" stroke={I} strokeWidth={0.05} strokeLinejoin="round" />
        {[-0.3, 0, 0.3].map((x) => <path key={x} d={`M ${x} 0.9 Q ${x * 1.1} 1.4 ${x * 0.6} 1.8`} stroke="#D8D2C6" strokeWidth={0.04} fill="none" />)}</g> } }) },
});
/** mourners at the funeral: townsfolk in dark wool, hoods or shawls up */
EXTRA_KINDS.zmourn = (k, seed) => {
  const base = EXTRA_KINDS.zero(k, seed), r = (i: number) => { const x = Math.sin((seed * 17 + k * 11 + i) * 127.1 + 311.7) * 43758.5453; return x - Math.floor(x); };
  const dk: [string, string][] = [["#2A2A34", "#22222C"], ["#33303A", "#2A2830"], ["#2A3036", "#22282E"], ["#3A3230", "#302826"]];
  const f = base.fig as CastDef["fig"] & { head: Record<string, unknown> };
  return { ...base, fig: { ...f, color: dk[Math.floor(r(1) * dk.length)], apron: undefined, accent: "#4A4650", head: { ...f.head, brows: "sad", mouth: "flat", eyes: r(2) < 0.5 ? "half" : "closed", hair: r(3) < 0.7 ? Shawl(["#1E1E28", "#2A2632", "#24282E"][Math.floor(r(4) * 3)]) : f.head.hair } } as CastDef["fig"] };
};
Object.assign(CAST, ZCAST);
