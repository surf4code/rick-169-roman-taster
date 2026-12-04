import React from "react";
import { Rig, SetCam, LightDecal } from "./sets";
import { B, C, Emit, Leaded, InkW, Puff, Tree, rnd, Roof } from "./tudor";
import { SetLights, useRig, decalK } from "./lightrig";

/**
 * More Tudor sets for the full King's Mistress video (Miko look: flat albedo, unity light, painted glows, ink outlines).
 *  - CourtHallSet: one great hall, themed "french" (blue + gold fleurs-de-lis, Louis/Francis) or "english" (red + gold
 *    Tudor roses, Henry/Catherine). Options: throne dais, banquet table, the green pageant castle (Chateau Vert).
 *  - ChapelSet: stone chapel / Westminster Abbey nave (Catherine's prayers, Anne's coronation).
 *  - CastleExtSet: exteriors - "hever" (small moated castle), "calais" (garrison walls, harbour), "tower" (White Tower,
 *    scaffold), "rochford" (brick country house + chickens).
 * Units: floor y = 0, back wall z = 0, room x -9..9, camera usually at z 6..10.
 */
type V3 = [number, number, number];

export const CourtHallSet: React.FC<{ cam: SetCam; theme?: "french" | "english"; throne?: boolean; table?: boolean; feast?: boolean; castle?: boolean; candles?: number }> = ({ cam, theme = "english", throne = true, table = false, feast = true, castle = false, candles = 1 }) => {
  const fr = theme === "french";
  const wall = fr ? "#c8bca8" : "#c4ae94", hang = fr ? "#2A4A8A" : "#8A1E2A", hang2 = fr ? "#1E3A72" : "#6E1620", gold = "#D8AC3C";
  const floorA = fr ? "#8a7a62" : "#6e4a32", floorB = fr ? "#d8ccb4" : "#5e3e2a";
  const dk = decalK(useRig());
  return (
    <>
      <Rig cam={cam} />
      <SetLights><ambientLight intensity={Math.PI * 0.95} color="#fff2e6" /></SetLights>
      <color attach="background" args={["#140e0c"]} />
      {/* back wall, stone pilasters, tall windows, tapestries between them */}
      <B p={[0, 4, -0.05]} s={[22, 8, 0.1]} c={wall} e={false} />
      {[-8, -4, 0, 4, 8].map((x) => <B key={"pil" + x} p={[x, 4, 0.12]} s={[0.5, 8, 0.3]} c={fr ? "#b8ab96" : "#a89278"} />)}
      {[-6, -2, 2, 6].map((x, i) => (i === 1 || i === 2)
        ? <group key={"tap" + x}><B p={[x, 3.4, 0.08]} s={[2.4, 3.6, 0.04]} c={hang} /><B p={[x, 3.4, 0.11]} s={[2.0, 3.2, 0.02]} c={hang2} e={false} />
            {[0, 1, 2].map((r) => [0, 1].map((c) => (
              <group key={`fl${r}${c}`} position={[x - 0.5 + c, 2.4 + r, 0.13]}>
                {fr ? <>{/* fleur-de-lis: three petals + band */}<mesh position={[0, 0.07, 0]} scale={[0.45, 1, 1]}><circleGeometry args={[0.12, 16]} /><meshBasicMaterial color={gold} /></mesh>
                  {[-1, 1].map((sd) => <mesh key={sd} position={[sd * 0.08, 0.02, 0]} rotation={[0, 0, sd * 0.6]} scale={[0.35, 0.9, 1]}><circleGeometry args={[0.1, 16]} /><meshBasicMaterial color={gold} /></mesh>)}
                  <mesh position={[0, -0.05, 0.001]}><planeGeometry args={[0.2, 0.035]} /><meshBasicMaterial color={gold} /></mesh></>
                : <>{/* Tudor rose: five white petals over red, gold heart */}{[0, 1, 2, 3, 4].map((k) => <mesh key={k} position={[Math.cos(k * 1.2566) * 0.08, Math.sin(k * 1.2566) * 0.08, 0]}><circleGeometry args={[0.075, 14]} /><meshBasicMaterial color="#B8202C" /></mesh>)}
                  <mesh position={[0, 0, 0.001]}><circleGeometry args={[0.08, 14]} /><meshBasicMaterial color="#F2ECE2" /></mesh><mesh position={[0, 0, 0.002]}><circleGeometry args={[0.035, 10]} /><meshBasicMaterial color={gold} /></mesh></>}
              </group>)))}</group>
        : <Leaded key={"win" + x} p={[x, 4.4, 0.06]} w={1.6} h={3.4} glow={fr ? "#cfe0ff" : "#ffe2b0"} />)}
      {/* beamed ceiling */}
      <B p={[0, 8.1, 3]} s={[22, 0.25, 7]} c="#3e2618" e={false} />
      {[-7, -3.5, 0, 3.5, 7].map((x) => <B key={"bm" + x} p={[x, 7.85, 3]} s={[0.35, 0.35, 7]} c="#4e3020" />)}
      {/* floor: chequer (french) or boards (english) + long carpet */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0, 5]}><planeGeometry args={[24, 12, 40, 20]} /><meshLambertMaterial color={floorA} /></mesh>
      {fr && Array.from({ length: 12 * 6 }, (_, k) => { const i = k % 12, j = Math.floor(k / 12); return (i + j) % 2 ? <mesh key={"tl" + k} rotation={[-Math.PI / 2, 0, 0]} position={[-11 + i * 2 + 1, 0.02, j * 2 + 1]}><planeGeometry args={[2, 2, 3, 3]} /><meshLambertMaterial color={floorB} /></mesh> : null; })}
      {!fr && Array.from({ length: 30 }, (_, k) => <B key={"fb" + k} p={[-11 + k * 0.75, 0.004, 5]} s={[0.02, 0.005, 12]} c="#3e2618" e={false} />)}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.05, 4.5]}><planeGeometry args={[3.2, 9, 6, 15]} /><meshLambertMaterial color={fr ? "#3a5aa0" : "#a02a34"} /></mesh>
      {/* window light on the floor */}
      {[-6, 6].map((x) => <LightDecal key={"wl" + x} p={[x * 0.8, 0.012, 3.2]} size={[2.8, 4.2]} color={fr ? [190, 210, 255] : [255, 220, 170]} strength={0.32} kind="patch" rot={[-Math.PI / 2, 0, x > 0 ? -0.3 : 0.3]} />)}
      {/* candle chandeliers */}
      {[-4, 4].map((x) => (
        <group key={"ch" + x} position={[x, 6.2, 3]}>
          <C p={[0, 0.9, 0]} r={0.03} h={1.8} c="#2a1a14" e={false} />
          <mesh rotation={[Math.PI / 2, 0, 0]}><torusGeometry args={[0.8, 0.05, 6, 24]} /><meshLambertMaterial color="#3a2a1a" /></mesh>
          {Array.from({ length: 8 }, (_, k) => { const a = (k / 8) * Math.PI * 2; return <mesh key={k} position={[Math.cos(a) * 0.8, 0.18, Math.sin(a) * 0.8]}><sphereGeometry args={[0.06 * candles, 8, 6]} /><meshBasicMaterial color="#ffd27a" toneMapped={false} /></mesh>; })}
        </group>
      ))}
      <LightDecal p={[0, 4.6, 0.04]} size={[14, 6]} color={[255, 190, 120]} strength={0.18 * candles * dk} kind="cone" />
      {/* throne dais under a cloth of estate */}
      {throne && (
        <group position={[0, 0, 0.9]}>
          <B p={[0, 0.15, 0]} s={[4, 0.3, 1.6]} c="#5a3420" />
          <B p={[0, 0.4, 0.3]} s={[3, 0.2, 1.0]} c="#6a3e26" />
          <B p={[0, 3.2, -0.6]} s={[2.6, 3.6, 0.06]} c={hang} />
          <B p={[0, 5.1, -0.2]} s={[2.9, 0.25, 0.9]} c={hang2} />
          <B p={[0, 1.0, -0.1]} s={[1.1, 0.9, 0.7]} c="#7a4a2a" />
          <B p={[0, 1.95, -0.4]} s={[1.1, 1.8, 0.14]} c="#7a4a2a" />
          <B p={[0, 1.6, -0.3]} s={[0.8, 1.0, 0.04]} c={hang} e={false} />
          {[-0.55, 0.55].map((x) => <mesh key={x} position={[x, 2.9, -0.4]}><sphereGeometry args={[0.1, 10, 8]} /><meshBasicMaterial color={gold} /></mesh>)}
          {fr ? <group position={[0, 3.4, -0.55]}><mesh><circleGeometry args={[0.42, 40]} /><meshBasicMaterial color="#24448A" /></mesh><mesh position={[0, 0, 0.005]}><ringGeometry args={[0.35, 0.42, 40]} /><meshBasicMaterial color={gold} /></mesh>
              {[[0, 0.1], [-0.13, -0.1], [0.13, -0.1]].map(([x, y], k) => <mesh key={k} position={[x, y, 0.01]}><circleGeometry args={[0.07, 16]} /><meshBasicMaterial color={gold} /></mesh>)}</group>
            : <group position={[0, 3.4, -0.55]}>{Array.from({ length: 5 }, (_, k) => { const a = Math.PI / 2 + (k / 5) * Math.PI * 2; return <mesh key={k} position={[Math.cos(a) * 0.24, Math.sin(a) * 0.24, 0]}><circleGeometry args={[0.2, 24]} /><meshBasicMaterial color="#B21E2E" /></mesh>; })}
              <mesh position={[0, 0, 0.005]}><circleGeometry args={[0.3, 32]} /><meshBasicMaterial color="#B21E2E" /></mesh><mesh position={[0, 0, 0.01]}><circleGeometry args={[0.19, 32]} /><meshBasicMaterial color="#F2ECE2" /></mesh>
              <mesh position={[0, 0, 0.015]}><circleGeometry args={[0.08, 20]} /><meshBasicMaterial color={gold} /></mesh></group>}
        </group>
      )}
      {/* banquet table with cloth, plates, goblets */}
      {table && (
        <group position={[0, 0, 4.2]}>
          <B p={[0, 0.8, 0]} s={[7, 0.1, 1.2]} c="#6a3e26" />
          <B p={[0, 0.84, 0]} s={[7.1, 0.04, 1.3]} c="#efe6d6" e={false} />
          {[-3.2, 3.2].map((x) => <B key={x} p={[x, 0.4, 0]} s={[0.15, 0.8, 1.0]} c="#4a2a1a" />)}
          {feast ? <>
            {Array.from({ length: 8 }, (_, k) => <group key={k}><C p={[-3 + k * 0.85, 0.87, 0.2]} r={0.16} h={0.02} c="#C9A24A" e={false} /><C p={[-3 + k * 0.85 + 0.25, 0.95, -0.15]} r={0.05} r2={0.07} h={0.18} c="#D8AC3C" /></group>)}
            {/* a roast bird on a silver platter (golden-brown body, two drumsticks with bone tips), a loaf and apples - not an orange ball */}
            <group position={[0, 0.87, 0.05]}>
              <C p={[0, 0.01, 0]} r={0.34} h={0.02} c="#C8C8D0" e={false} />
              <mesh position={[0, 0.12, 0]} scale={[1.25, 0.72, 0.95]}><sphereGeometry args={[0.17, 16, 12]} /><meshLambertMaterial color="#B8662E" /></mesh>
              <mesh position={[0.02, 0.19, 0.02]} scale={[1.0, 0.4, 0.7]}><sphereGeometry args={[0.13, 14, 10]} /><meshLambertMaterial color="#D08A44" /></mesh>
              {[-1, 1].map((sd) => <group key={sd} position={[0.17, 0.1, sd * 0.09]} rotation={[0, 0, -0.9]}><mesh scale={[0.7, 1.2, 0.7]}><sphereGeometry args={[0.06, 10, 8]} /><meshLambertMaterial color="#A85A28" /></mesh>
                <mesh position={[0, 0.09, 0]}><cylinderGeometry args={[0.014, 0.014, 0.07, 8]} /><meshLambertMaterial color="#F2ECE0" /></mesh></group>)}
            </group>
            <mesh position={[-0.75, 0.93, 0.1]} scale={[1.6, 0.8, 0.9]}><sphereGeometry args={[0.1, 12, 8]} /><meshLambertMaterial color="#D8A050" /></mesh>
            {[[0.7, 0.05], [0.82, 0.12], [0.76, -0.06]].map(([x, z], k) => <mesh key={k} position={[x, 0.92, z]}><sphereGeometry args={[0.05, 10, 8]} /><meshLambertMaterial color={k === 1 ? "#7AA03A" : "#C0303A"} /></mesh>)}
          </> : <>
            {/* the judges' bench: papers, an inkwell and quills, no food */}
            {Array.from({ length: 6 }, (_, k) => <B key={k} p={[-2.6 + k * 1.05, 0.865, 0.15 + (k % 2) * 0.06]} s={[0.42, 0.01, 0.3]} c="#F2ECE0" e={false} rot={[0, (k % 3 - 1) * 0.15, 0]} />)}
            {[-1.2, 1.2].map((x) => <group key={x}><C p={[x, 0.9, -0.2]} r={0.05} h={0.08} c="#1c1424" /><B p={[x + 0.04, 1.0, -0.2]} s={[0.012, 0.2, 0.012]} c="#F2ECE0" e={false} rot={[0, 0, -0.35]} /></group>)}
          </>}
        </group>
      )}
      {/* Chateau Vert: green wooden pageant castle with three towers */}
      {castle && (
        <group position={[0, 0, 2.4]}>
          <B p={[0, 1.1, 0]} s={[3.6, 2.2, 1.4]} c="#3e8a4a" />
          {[-1.8, 0, 1.8].map((x, i) => <group key={x}><C p={[x, 1.6 + (i === 1 ? 0.5 : 0), 0]} r={0.55} h={3.2 + (i === 1 ? 1 : 0)} c="#4a9a56" seg={10} />
            <mesh position={[x, 3.5 + (i === 1 ? 1 : 0), 0]}><coneGeometry args={[0.65, 0.9, 10]} /><meshLambertMaterial color="#2e6a3a" /></mesh></group>)}
          <B p={[0, 0.7, 0.72]} s={[0.9, 1.4, 0.04]} c="#2a1a14" e={false} />
          {[-1.2, 1.2].map((x) => <B key={"bn" + x} p={[x, 2.4, 0.71]} s={[0.4, 0.5, 0.02]} c={gold} e={false} />)}
        </group>
      )}
    </>
  );
};

export const ChapelSet: React.FC<{ cam: SetCam; abbey?: boolean; dark?: boolean; french?: boolean }> = ({ cam, abbey = false, dark = false, french = false }) => {
  // French royal chapel (the France years): pale limestone, a round rose window, a gilded altarpiece, blue fleur-de-lis hangings.
  // English chapel: warmer grey stone, two pointed lancets.
  const stone = french ? "#E2D8C4" : abbey ? "#cfc4b2" : "#b8ab98", stone2 = french ? "#CFC4AE" : abbey ? "#b4a894" : "#9e927e";
  const H = abbey ? 12 : 7;
  const dk = decalK(useRig());
  return (
    <>
      <Rig cam={cam} />
      <SetLights><ambientLight intensity={Math.PI * (dark ? 0.47 : 0.92)} color={dark ? "#8e98d8" : "#f4eef8"} /></SetLights>
      <color attach="background" args={[dark ? "#2a2634" : "#6e6458"]} />
      <B p={[0, H / 2, -0.05]} s={[22, H, 0.1]} c={stone} e={false} />
      {/* side walls + vault: the nave is closed, never a black void at the frame edge */}
      {[-1, 1].map((sd) => <group key={"sw" + sd}>
        <B p={[sd * (abbey ? 6.6 : 5.4), H / 2, 6]} s={[0.1, H, 13]} c={stone} e={false} />
        {Array.from({ length: 4 }, (_, k) => <group key={"lw" + k}>
          <B p={[sd * (abbey ? 6.54 : 5.34), H * 0.52, 2.2 + k * 2.4]} s={[0.03, H * 0.3, 0.9]} c="#1c100c" e={false} />
          <B p={[sd * (abbey ? 6.5 : 5.3), H * 0.52, 2.2 + k * 2.4]} s={[0.02, H * 0.27, 0.72]} c={dark ? "#2a3050" : "#7a98c8"} e={false} />
        </group>)}
      </group>)}
      <B p={[0, H + 0.05, 6]} s={[abbey ? 13.4 : 11, 0.1, 13]} c={stone2} e={false} />
      <B p={[0, H / 2, 12.5]} s={[abbey ? 13.4 : 11, H, 0.1]} c={stone} e={false} />{/* west wall behind the pews: no void when the camera looks back */}
      {dark && [-1, 1].map((sd) => <LightDecal key={"cg" + sd} p={[sd * 1.0, 1.7, 0.1]} size={[2.6, 2.6]} color={[255, 190, 110]} strength={0.55 * dk} kind="cone" />)}
      {dark && <LightDecal p={[0, 0.065, 2.6]} size={[4, 3]} color={[255, 180, 100]} strength={0.35 * dk} kind="patch" rot={[-Math.PI / 2, 0, 0]} />}
      {french && !abbey && <group>
        {/* rose window: rings of coloured glass around a gold centre */}
        <group position={[0, H * 0.66, 0.07]}>
          <mesh><circleGeometry args={[1.25, 40]} /><meshBasicMaterial color="#1c100c" /></mesh>
          {Array.from({ length: 12 }, (_, k) => { const a = (k / 12) * Math.PI * 2; return <mesh key={"ro" + k} position={[Math.cos(a) * 0.82, Math.sin(a) * 0.82, 0.01]}><circleGeometry args={[0.26, 20]} /><meshBasicMaterial color={dark ? ["#1c2250", "#3a1c3a"][k % 2] : ["#3A5AC8", "#C83A4A", "#E8B040"][k % 3]} toneMapped={false} /></mesh>; })}
          {Array.from({ length: 6 }, (_, k) => { const a = (k / 6) * Math.PI * 2 + 0.26; return <mesh key={"ri" + k} position={[Math.cos(a) * 0.42, Math.sin(a) * 0.42, 0.01]}><circleGeometry args={[0.17, 16]} /><meshBasicMaterial color={dark ? "#22283e" : ["#5AA0D8", "#7A3AA8"][k % 2]} toneMapped={false} /></mesh>; })}
          <mesh position={[0, 0, 0.02]}><circleGeometry args={[0.2, 20]} /><meshBasicMaterial color="#E8C860" toneMapped={false} /></mesh>
        </group>
        {/* gilded altarpiece (three panels) behind the altar */}
        <group position={[0, 2.35, 0.1]}>
          {[-1, 0, 1].map((k) => <group key={"tp" + k}><B p={[k * 0.75, k ? 0 : 0.15, 0]} s={[0.68, k ? 1.1 : 1.4, 0.06]} c="#D8AC3C" /><B p={[k * 0.75, k ? 0 : 0.15, 0.04]} s={[0.52, k ? 0.9 : 1.2, 0.02]} c="#2A4A92" e={false} />
            <mesh position={[k * 0.75, (k ? 0 : 0.15) + 0.1, 0.06]}><circleGeometry args={[0.14, 18]} /><meshBasicMaterial color="#F2D878" /></mesh></group>)}
        </group>
        {/* blue fleur-de-lis hangings on the side walls */}
        {[-1, 1].map((sd) => <group key={"fh" + sd} position={[sd * 3.6, 3.6, 0.08]}><B p={[0, 0, 0]} s={[1.2, 2.6, 0.03]} c="#24448A" e={false} />
          {[[0, 0.7], [-0.3, 0.1], [0.3, 0.1], [0, -0.5]].map(([x, y], k) => <mesh key={k} position={[x, y, 0.02]}><circleGeometry args={[0.1, 14]} /><meshBasicMaterial color="#E8C860" /></mesh>)}</group>)}
      </group>}
      {/* stained-glass east window (pointed) */}
      {!(french && !abbey) && <group position={[0, H * 0.55, 0.06]}>
        <mesh><planeGeometry args={[abbey ? 4 : 2.6, abbey ? 6 : 3.6]} /><meshBasicMaterial color="#1c100c" /></mesh>
        {/* leaded glass: two lancets of small diamond panes in muted jewel tones, a saint's halo in each */}
        {[-1, 1].map((sd) => Array.from({ length: 30 }, (_, k) => { const s = abbey ? 0.38 : 0.25, cx = sd * s * 2.6 + ((k % 3) - 1) * s * 1.02, cy = (Math.floor(k / 3) - 4.5) * s * 1.02; const pal = dark ? ["#1c2250", "#2a1c3a", "#22283e", "#1a2c2a"] : ["#3a5a9a", "#8a2a36", "#c8a048", "#3a7a5a", "#6a4a8a", "#2a4a7a"];
          return <mesh key={`g${sd}${k}`} position={[cx, cy, 0.01]} rotation={[0, 0, Math.PI / 4]}><planeGeometry args={[s * 0.68, s * 0.68]} /><meshBasicMaterial color={pal[(k * 7 + (sd > 0 ? 3 : 0)) % pal.length]} toneMapped={false} /></mesh>; }))}
        {[-1, 1].map((sd) => <mesh key={"halo" + sd} position={[sd * (abbey ? 1.0 : 0.65), (abbey ? 1.2 : 0.8), 0.015]}><circleGeometry args={[abbey ? 0.32 : 0.22, 20]} /><meshBasicMaterial color={dark ? "#4a4030" : "#e8c060"} toneMapped={false} /></mesh>)}
        <mesh position={[0, (abbey ? 3 : 1.8) + 0.02, 0.02]}><circleGeometry args={[abbey ? 2 : 1.3, 32, 0, Math.PI]} /><meshBasicMaterial color="#e8b040" toneMapped={false} /></mesh>
      </group>}
      {!dark && <LightDecal p={[0, 0.06, 4]} size={[5, 7]} color={[210, 180, 255]} strength={0.35} kind="patch" rot={[-Math.PI / 2, 0, 0]} />}
      {/* columns + arches down both sides */}
      {[-1, 1].map((sd) => Array.from({ length: 4 }, (_, k) => (
        <group key={`col${sd}${k}`} position={[sd * (abbey ? 4.5 : 3.6), 0, 1 + k * 2.4]}>
          <C p={[0, H * 0.35, 0]} r={0.38} h={H * 0.7} c={stone2} seg={12} />
          <B p={[0, H * 0.72, 0]} s={[0.9, 0.3, 0.9]} c={stone} />
        </group>
      )))}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0, 5]}><planeGeometry args={[24, 14, 40, 24]} /><meshLambertMaterial color={abbey ? "#9a8e7c" : "#7e7262"} /></mesh>
      {abbey && <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.05, 5]}><planeGeometry args={[2.6, 12, 5, 20]} /><meshLambertMaterial color="#9a2a34" /></mesh>}
      {/* altar with candles + cross */}
      <B p={[0, 0.55, 0.8]} s={[2.6, 1.1, 0.9]} c="#e8e0d0" />
      <B p={[0, 1.12, 0.8]} s={[2.7, 0.06, 1.0]} c="#D8AC3C" e={false} />
      {[-1, 1].map((sd) => <group key={sd}><C p={[sd * 1.0, 1.4, 0.8]} r={0.05} h={0.5} c="#f2ece0" e={false} /><mesh position={[sd * 1.0, 1.7, 0.8]}><sphereGeometry args={[0.05, 8, 6]} /><meshBasicMaterial color="#ffd27a" toneMapped={false} /></mesh></group>)}
      <B p={[0, 1.6, 0.6]} s={[0.08, 0.8, 0.08]} c="#D8AC3C" /><B p={[0, 1.75, 0.6]} s={[0.45, 0.08, 0.08]} c="#D8AC3C" />
      {/* pews (chapel) */}
      {/* real pews: seat, back with a lighter top rail, carved end panels; warm wood that stays readable in the dark chapel (never a black void) */}
      {!abbey && [0, 1, 2].map((k) => [-1, 1].map((sd) => { const wood = dark ? "#9A6440" : "#6A4028", rail = dark ? "#B87C52" : "#8A5636";
        return <group key={`pw${k}${sd}`}><B p={[sd * 1.8, 0.45, 3 + k * 1.3]} s={[2.2, 0.1, 0.5]} c={wood} /><B p={[sd * 1.8, 0.75, 3.25 + k * 1.3]} s={[2.2, 0.6, 0.08]} c={wood} />
          <B p={[sd * 1.8, 1.07, 3.25 + k * 1.3]} s={[2.26, 0.06, 0.12]} c={rail} />
          {[-1.12, 1.12].map((ex) => <B key={ex} p={[sd * 1.8 + ex, 0.42, 3.1 + k * 1.3]} s={[0.07, 0.84, 0.62]} c={rail} />)}</group>; }))}
    </>
  );
};

export const CastleExtSet: React.FC<{ cam: SetCam; kind: "hever" | "calais" | "tower" | "rochford"; time?: "day" | "dusk" | "night"; bridge?: number; t?: number }> = ({ cam, kind, time = "day", bridge = 1, t = 0 }) => {
  const sky = time === "night" ? ["#141838", "#1c2148", "#262a58", "#33346a"] : time === "dusk" ? ["#4a3e7e", "#7a5890", "#b87a8a", "#ecb890"] : ["#6a9ad8", "#86b0e0", "#a6c6ea", "#cfe0f2"];
  const grass = kind === "calais" ? "#8a9a6a" : "#5a7a5a", stone = kind === "tower" ? "#d8d0c0" : kind === "calais" ? "#b8ac94" : "#a89a86";
  const rig = useRig();   // a LightRig brings its own gradient sky dome + fog
  return (
    <InkW.Provider value={0.05}>
      <Rig cam={cam} />
      <SetLights><ambientLight intensity={Math.PI * (time === "night" ? 0.7 : 0.85)} color={time === "night" ? "#b8c4ff" : "#fff2e6"} /></SetLights>
      <color attach="background" args={[sky[0]]} />
      {!rig?.sky && sky.map((c, k) => <mesh key={"sky" + k} position={[0, 40 - k * 10, -140]}><planeGeometry args={[400, 10.4, 120, 18]} /><meshBasicMaterial color={c} fog={false} /></mesh>)}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0, -20]}><planeGeometry args={[300, 300, 120, 120]} /><meshLambertMaterial color={grass} /></mesh>
      {kind === "hever" && (
        <group position={[0, 0, -24]}>
          <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.1, 0]}><planeGeometry args={[26, 22, 44, 37]} /><meshLambertMaterial color="#6a7aa8" /></mesh>
          <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.2, -1]}><planeGeometry args={[17, 14, 29, 24]} /><meshLambertMaterial color={grass} /></mesh>
          <B p={[0, 3, -2]} s={[12, 6, 8]} c={stone} />
          {[-6, 6].map((x) => <C key={x} p={[x, 3.6, 2]} r={1.1} h={7.2} c={stone} seg={10} />)}
          <B p={[0, 4, 2.4]} s={[5, 8, 2]} c={stone} />
          {Array.from({ length: 9 }, (_, k) => <B key={"cr" + k} p={[-4.8 + k * 1.2, 6.3, -2 + 4]} s={[0.6, 0.6, 0.4]} c={stone} />)}
          {Array.from({ length: 4 }, (_, k) => <B key={"gc" + k} p={[-1.8 + k * 1.2, 8.3, 3.4]} s={[0.6, 0.6, 0.4]} c={stone} />)}
          <Emit p={[0, 1.6, 3.42]} s={[1.6, 3.0]} c="#2a1a14" />
          {/* the moat: ripples + lily pads */}
          {Array.from({ length: 14 }, (_, k) => { const a = (k / 14) * Math.PI * 2, R = 9.2 + (k % 3) * 0.7; return <mesh key={"rp" + k} rotation={[-Math.PI / 2, 0, a]} position={[Math.cos(a) * R + Math.sin(t * 0.8 + k) * 0.15, 0.15, Math.sin(a) * R * 0.85 + 0.8]}><planeGeometry args={[1.1, 0.06]} /><meshBasicMaterial color="#9ab0d8" /></mesh>; })}
          {[[-7.5, 6.2], [-8.6, 5.1], [7.8, 5.6], [8.8, 4.2], [-9.2, -3], [9.4, -1]].map(([x, z], k) => <mesh key={"ly" + k} rotation={[-Math.PI / 2, 0, k]} position={[x, 0.175, z]}><circleGeometry args={[0.38, 12, 0.3, 5.6]} /><meshLambertMaterial color="#5a8a4a" /></mesh>)}
          {/* drawbridge on its hinge at the gate (bridge = 1 down, 0 raised), with chains to the gatehouse */}
          <group position={[0, 0.32, 3.5]} rotation={[-(1 - bridge) * 1.35, 0, 0]} userData={{ noCast: true }}>
            <B p={[0, 0, 3]} s={[2.4, 0.25, 6]} c="#6a4a32" />
            {Array.from({ length: 7 }, (_, k) => <B key={"pl" + k} p={[0, 0.13, 0.4 + k * 0.85]} s={[2.3, 0.02, 0.05]} c="#3e2a1c" e={false} />)}
          </group>
          {bridge < 0.97 && [-1.1, 1.1].map((x) => Array.from({ length: 18 }, (_, k) => { const f = (k + 0.5) / 18, a = -(1 - bridge) * 1.35, ex = 0.32 - 5.8 * Math.sin(a), ez = 3.5 + 5.8 * Math.cos(a);
            return <mesh key={`ch${x}${k}`} position={[x, 3.4 + (ex - 3.4) * f, 3.5 + (ez - 3.5) * f]} userData={{ noCast: true }}><sphereGeometry args={[0.085, 6, 4]} /><meshLambertMaterial color="#2a2a30" /></mesh>; }))}
          <Leaded p={[-1.4, 5.2, 3.42]} w={0.8} h={1.0} glow="#E8B070" /><Leaded p={[1.4, 5.2, 3.42]} w={0.8} h={1.0} glow="#3a3a5a" />
          {/* --- detail pass: stone courses, more windows, arrow slits, tower crenels, portcullis, inner Tudor house roofs + chimneys, banner, hedges, path --- */}
          {Array.from({ length: 6 }, (_, k) => <B key={"sc" + k} p={[0, 0.8 + k * 0.95, 2.02]} s={[11.9, 0.04, 0.02]} c="#8e8270" e={false} />)}
          {Array.from({ length: 7 }, (_, k) => <B key={"gc2" + k} p={[0, 0.9 + k * 1.05, 3.43]} s={[4.9, 0.035, 0.02]} c="#8e8270" e={false} />)}
          {[[-4.2, 3.4], [-2.6, 3.4], [2.6, 3.4], [4.2, 3.4], [-3.4, 1.5], [3.4, 1.5]].map(([x, y], k) => <Leaded key={"lw" + k} p={[x, y, 2.03]} w={0.7} h={0.9} glow={k % 3 === 0 ? "#E8B070" : "#3a3a5a"} />)}
          {[-1.6, 1.6].map((x) => <Leaded key={"gw" + x} p={[x, 3.2, 3.43]} w={0.55} h={0.8} glow="#3a3a5a" />)}
          {[-6, 6].map((x) => [1.8, 3.6, 5.4].map((y) => <B key={`as${x}${y}`} p={[x, y, 3.12]} s={[0.12, 0.6, 0.04]} c="#2a2220" e={false} />))}
          {[-6, 6].map((x) => Array.from({ length: 8 }, (_, k) => { const a = (k / 8) * Math.PI * 2; return <B key={`tc${x}${k}`} p={[x + Math.cos(a) * 1.05, 7.45, 2 + Math.sin(a) * 1.05]} s={[0.42, 0.5, 0.42]} c={stone} rot={[0, -a, 0]} />; }))}
          {[-6, 6].map((x) => <B key={"tb" + x} p={[x, 7.18, 2]} s={[2.5, 0.12, 2.5]} c="#8e8270" e={false} />)}
          {Array.from({ length: 5 }, (_, k) => <B key={"pc" + k} p={[-0.6 + k * 0.3, 2.1, 3.46]} s={[0.05, 1.9, 0.04]} c="#2a2a30" e={false} />)}
          {Array.from({ length: 5 }, (_, k) => <B key={"pr" + k} p={[0, 1.0 + k * 0.42, 3.46]} s={[1.3, 0.05, 0.04]} c="#2a2a30" e={false} />)}
          {[-3.2, 3.2].map((x) => <group key={"rf" + x}><Roof p={[x, 6.2, -3.2]} w={5.5} d={3.6} h={2.7} c="#7a3a2e" axis="z" />
            <B p={[x + 0.9, 8.2, -3.8]} s={[0.4, 1.6, 0.4]} c="#9a5a44" /><B p={[x + 0.9, 9.05, -3.8]} s={[0.55, 0.15, 0.55]} c="#8a4a36" /></group>)}
          <C p={[0, 9.6, 2.4]} r={0.05} h={2.6} c="#3a2a1a" e={false} />
          <B p={[0.55, 10.4, 2.4]} s={[1.1, 0.7, 0.02]} c="#2a3a6a" /><B p={[0.55, 10.4, 2.42]} s={[0.5, 0.36, 0.01]} c="#D8AC3C" e={false} />
          <B p={[0, 0.25, 14.2]} s={[2.4, 0.05, 6]} c="#b8ab98" e={false} />
          {/* clipped box-hedge borders: one long hedge each side with a soft, slightly lumpy rounded top (not a row of cubes) */}
          {[-1, 1].map((sd) => <group key={`hd${sd}`}><B p={[sd * 2.1, 0.42, 15.05]} s={[0.84, 0.64, 7.6]} c="#3f6a3a" />
            {Array.from({ length: 12 }, (_, k) => <mesh key={k} position={[sd * 2.1, 0.74, 11.55 + k * 0.636]} scale={[0.92, 0.5, 1]}><sphereGeometry args={[0.46, 16, 10]} /><meshLambertMaterial color={k % 3 === 1 ? "#4a7a44" : "#44703e"} /></mesh>)}</group>)}
          {[-1, 1].map((sd) => [12.6, 15.2].map((z) => <group key={`tp${sd}${z}`}><C p={[sd * 3.4, 0.5, z]} r={0.12} h={1.0} c="#5a3a24" e={false} /><mesh position={[sd * 3.4, 1.5, z]}><sphereGeometry args={[0.6, 14, 10]} /><meshLambertMaterial color="#3f6a3a" /></mesh></group>))}
          {[-1, 1].map((sd) => Array.from({ length: 5 }, (_, k) => <mesh key={`fl${sd}${k}`} position={[sd * (2.75 + (k % 2) * 0.25), 0.35, 12 + k * 1.2]}><sphereGeometry args={[0.16, 8, 6]} /><meshLambertMaterial color={["#d85a6a", "#e8c050", "#c86ad0"][k % 3]} /></mesh>))}
        </group>
      )}
      {kind === "calais" && (
        <group position={[0, 0, -26]}>
          <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.15, -14]}><planeGeometry args={[300, 30, 120, 50]} /><meshLambertMaterial color="#4a6a98" /></mesh>
          <B p={[0, 2.5, 0]} s={[40, 5, 2.4]} c={stone} />
          {Array.from({ length: 20 }, (_, k) => <B key={"cr" + k} p={[-19 + k * 2, 5.3, 0.8]} s={[1, 0.6, 0.6]} c={stone} />)}
          {[-12, 0, 12].map((x) => <group key={x}><C p={[x, 4, 0]} r={1.6} h={8} c={stone} seg={10} /><mesh position={[x, 8.6, 0]}><coneGeometry args={[1.8, 1.4, 10]} /><meshLambertMaterial color="#5a3a3a" /></mesh></group>)}
          {/* English flag (St George) */}
          <C p={[0, 10, 0]} r={0.05} h={3} c="#3a2a1a" e={false} />
          <B p={[0.6, 11, 0]} s={[1.2, 0.8, 0.02]} c="#f2ece2" /><B p={[0.6, 11, 0.02]} s={[1.2, 0.16, 0.01]} c="#c0202a" e={false} /><B p={[0.6, 11, 0.02]} s={[0.16, 0.8, 0.01]} c="#c0202a" e={false} />
          {/* lodgings with the ladies' door */}
          <B p={[-6, 1.6, 6]} s={[6, 3.2, 3]} c="#c8b8a0" />
          <Roof p={[-6, 3.2, 6]} w={6.3} d={3.4} h={1.5} c="#6a3a30" />
          <B p={[-6, 1.0, 7.52]} s={[1.0, 2.0, 0.06]} c="#5e3a24" />
          <Leaded p={[-7.8, 1.8, 7.52]} w={0.7} h={0.8} glow="#E8B070" /><Leaded p={[-4.2, 1.8, 7.52]} w={0.7} h={0.8} glow="#E8B070" />
        </group>
      )}
      {kind === "tower" && (
        <group position={[0, 0, -28]}>
          {/* Tower Green: lawn + cobbled paths */}
          <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.1, 10]}><planeGeometry args={[30, 18, 50, 30]} /><meshLambertMaterial color="#6a8a5a" /></mesh>
          <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.15, 10]}><planeGeometry args={[3.2, 18, 6, 30]} /><meshLambertMaterial color="#a8a090" /></mesh>
          {/* curtain wall with battlements + round drum towers, left and right */}
          {[-1, 1].map((sd) => (
            <group key={"cw" + sd}>
              <B p={[sd * 15, 3, 2]} s={[10, 6, 1.6]} c="#c8bca8" />
              {Array.from({ length: 8 }, (_, k) => <B key={k} p={[sd * (10.6 + k * 1.25), 6.35, 2]} s={[0.6, 0.7, 1.7]} c="#c8bca8" />)}
              <C p={[sd * 10, 4, 2.2]} r={1.5} h={8} c="#c0b4a0" seg={14} />
              {Array.from({ length: 7 }, (_, k) => { const ang = (k / 7) * Math.PI - Math.PI / 2; return <B key={"m" + k} p={[sd * 10 + Math.sin(ang) * 1.4, 8.3, 2.2 + Math.cos(ang) * 1.4]} s={[0.5, 0.6, 0.5]} c="#c0b4a0" />; })}
              <Leaded p={[sd * 10, 4.5, 3.72]} w={0.5} h={0.9} glow={time === "night" ? "#E8B070" : "#3a3a5a"} />
            </group>
          ))}
          {/* THE WHITE TOWER: pale stone keep, pilaster buttresses, 3 rows of round-headed windows, battlements, 4 corner turrets with lead cupolas + weather vanes */}
          <group position={[0, 0, -4]}>
            <B p={[0, 7.5, 0]} s={[13, 15, 12]} c="#e6dfd0" />
            {[-6.5, -3.25, 0, 3.25, 6.5].map((x) => <B key={"pl" + x} p={[x, 7.5, 6.05]} s={[0.55, 15, 0.25]} c="#d8d0c0" />)}
            <B p={[0, 0.6, 6.1]} s={[13.4, 1.2, 0.4]} c="#cfc6b4" />
            {[3.5, 7.5, 11.5].map((y, r) => [-4.9, -1.6, 1.6, 4.9].map((x, c) => (
              <group key={`w${r}${c}`} position={[x, y, 6.07]}>
                <mesh position={[0, 0, 0.01]}><planeGeometry args={[0.95, 1.5, 2, 2]} /><meshBasicMaterial color="#1c100c" /></mesh>
                <mesh position={[0, 0.75, 0.011]}><circleGeometry args={[0.475, 16, 0, Math.PI]} /><meshBasicMaterial color="#1c100c" /></mesh>
                <mesh position={[0, -0.1, 0.02]}><planeGeometry args={[0.7, 1.2, 1, 2]} /><meshBasicMaterial color={time === "night" || (r + c) % 3 === 0 ? "#E8B070" : "#3a3a5a"} toneMapped={false} /></mesh>
              </group>
            )))}
            {Array.from({ length: 13 }, (_, k) => <B key={"bt" + k} p={[-6.2 + k * 1.03, 15.4, 5.75]} s={[0.55, 0.8, 0.6]} c="#e6dfd0" />)}
            {[[-6.2, 5.6], [6.2, 5.6], [-6.2, -5.6], [6.2, -5.6]].map(([x, z], k) => (
              <group key={"tu" + k} position={[x, 0, z]}>
                {k === 0 ? <C p={[0, 9.5, 0]} r={1.4} h={19} c="#e6dfd0" seg={16} /> : <B p={[0, 9.5, 0]} s={[2.6, 19, 2.6]} c="#e6dfd0" />}
                <mesh position={[0, 19.9, 0]}><sphereGeometry args={[1.45, 16, 10, 0, Math.PI * 2, 0, Math.PI / 2]} /><meshLambertMaterial color="#6a7a88" /></mesh>
                <mesh position={[0, 21.6, 0]}><coneGeometry args={[0.35, 1.8, 10]} /><meshLambertMaterial color="#6a7a88" /></mesh>
                <C p={[0, 23, 0]} r={0.03} h={1.4} c="#2a2a2a" e={false} />
                <B p={[0.25, 23.5, 0]} s={[0.5, 0.25, 0.02]} c="#D8AC3C" e={false} />
              </group>
            ))}
            <B p={[0, 1.6, 6.1]} s={[1.8, 3.2, 0.1]} c="#3a2418" />
            <B p={[0, 1.8, 7.2]} s={[2.6, 3.6, 2.2]} c="#c8bca8" />
          </group>
          {/* the Queen's House: half-timbered Tudor lodging on the green */}
          <group position={[10.5, 0, 9]} rotation={[0, -0.6, 0]}>
            <B p={[0, 2.4, 0]} s={[6, 4.8, 3.4]} c="#f0e8d8" />
            {[-2.6, -1.3, 0, 1.3, 2.6].map((x) => <B key={x} p={[x, 2.4, 1.72]} s={[0.18, 4.8, 0.06]} c="#2a1a14" e={false} />)}
            {[1.6, 3.2].map((y) => <B key={y} p={[0, y, 1.72]} s={[6, 0.16, 0.06]} c="#2a1a14" e={false} />)}
            <Roof p={[0, 4.8, 0]} w={6.3} d={3.8} h={1.7} c="#5a3a3a" />
            {[-1.95, 1.95].map((x) => <Leaded key={x} p={[x, 2.6, 1.74]} w={0.8} h={1.0} glow={time === "night" ? "#E8B070" : "#ffe2b0"} />)}
          </group>
          {/* the scaffold: timber platform draped in black, rails, steps */}
          <group position={[0, 0, 12]}>
            <B p={[0, 0.6, 0]} s={[4.5, 1.2, 4.5]} c="#3a2a22" />
            <B p={[0, 1.22, 0]} s={[4.6, 0.04, 4.6]} c="#141014" e={false} />
            <B p={[0, 0.65, 2.27]} s={[4.6, 1.1, 0.04]} c="#1a1418" e={false} />
            {[-2.2, 2.2].map((x) => <group key={x}><B p={[x, 1.65, 0]} s={[0.1, 0.9, 4.4]} c="#4a3426" /></group>)}
            {[0, 1, 2].map((k) => <B key={k} p={[0, 0.2 + k * 0.32, 2.6 + (2 - k) * 0.35]} s={[1.4, 0.12, 0.4]} c="#4a3426" />)}
          </group>
          {/* ravens on the wall */}
          {[[-12, 6.9, 2], [-10.6, 6.9, 2.3], [13, 6.9, 2]].map((q, k) => <group key={"rv" + k} position={q as V3}><Puff p={[0, 0.2, 0]} s={[0.25, 0.18, 0.15]} c="#141018" /><Puff p={[0.2, 0.32, 0]} s={[0.1, 0.1, 0.1]} c="#141018" /></group>)}
        </group>
      )}
      {kind === "rochford" && (
        <group position={[0, 0, -18]}>
          <B p={[0, 2.4, 0]} s={[14, 4.8, 6]} c="#9a5244" />
          <Roof p={[0, 4.8, 0]} w={14.4} d={6.6} h={2.4} c="#5a3a3a" />
          {[-4, 4].map((x) => <C key={x} p={[x, 7, -1]} r={0.3} h={3} c="#a45a48" seg={8} />)}
          {[-4.5, -1.5, 1.5, 4.5].map((x, i) => <Leaded key={i} p={[x, 2.6, 3.02]} w={1.1} h={1.3} glow={i % 2 ? "#E8B070" : "#3a3a5a"} />)}
          <B p={[0, 1.1, 3.04]} s={[1.2, 2.2, 0.06]} c="#5e3a24" />
          {/* the hens are drawn by the engine (hens.tsx henYard), behind the people */}
        </group>
      )}
      {Array.from({ length: 30 }, (_, k) => { const sd = k % 2 ? 1 : -1; return <Tree key={"tr" + k} k={k + 200} p={[sd * (12 + rnd(k) * 30), 0, -10 - rnd(k + 1) * 50]} sc={1 + rnd(k + 2) * 0.6} />; })}
    </InkW.Provider>
  );
};
