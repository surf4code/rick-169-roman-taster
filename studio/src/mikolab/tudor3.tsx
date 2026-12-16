import React from "react";
import { Rig, SetCam, LightDecal } from "./sets";
import { B, C, Emit, Leaded, InkW, Puff, Tree, rnd, Roof } from "./tudor";
import { SetLights, useRig, decalK } from "./lightrig";

/**
 * Even more Tudor sets (round 2 of the King's Mistress video: "new places, not the same room for 20 s").
 *  - GardenSet:   palace knot garden (hedge beds, fountain, roses, red-brick palace behind); spring blossoms option
 *  - ParkSet:     Greenwich deer park / an English country road (trees, rolling hills, fence, dirt road)
 *  - HarborSet:   Dover quay with a big Tudor warship moored behind (white cliffs) - or Calais (town walls)
 *  - StreetSet:   a London street of jettied timber houses, cobbles, shop signs, St Paul's at the end; plague crosses option
 *  - TiltyardSet: the jousting lists: tilt barrier, grandstand with the royal box, striped tents, banners
 *  - StudySet:    a panelled study: big desk + high-backed chair, bookshelves, a wall map, window, papers, coins, candle
 *  - PapalSet:    the Pope's hall in Rome: marble chequer, columns, red drapes, gold throne under a baldachin
 *  - StableSet:   a timber stable: stalls with half doors, hay bales, saddles, lantern, straw
 * Same conventions as the other sets: floor y = 0, back of the acting area z = 0, people at z 1.5..5, camera z 7..11.
 */
type V3 = [number, number, number];
const SKY_DAY = ["#6a9ad8", "#86b0e0", "#a6c6ea", "#cfe0f2"], SKY_DUSK = ["#4a3e7e", "#7a5890", "#b87a8a", "#ecb890"], SKY_NIGHT = ["#141838", "#1c2148", "#262a58", "#33346a"];
const skyOf = (time: string) => (time === "night" ? SKY_NIGHT : time === "dusk" ? SKY_DUSK : SKY_DAY);
const Sky: React.FC<{ time: string; z?: number }> = ({ time, z = -120 }) => useRig()?.sky ? null : (
  <>{skyOf(time).map((c, k) => <mesh key={"sky" + k} position={[0, 34 - k * 9, z]}><planeGeometry args={[420, 9.4, 120, 16]} /><meshBasicMaterial color={c} /></mesh>)}
    <mesh position={[0, -6, z + 0.5]}><planeGeometry args={[420, 20, 120, 8]} /><meshBasicMaterial color={skyOf(time)[3]} /></mesh></>
);
const Ground: React.FC<{ c: string; z?: number; w?: number; d?: number }> = ({ c, z = -20, w = 260, d = 220 }) => (
  <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0, z]}><planeGeometry args={[w, d, 110, 100]} /><meshLambertMaterial color={c} /></mesh>
);
const Flat: React.FC<{ p: V3; s: [number, number]; c: string; rot?: number; seg?: number }> = ({ p, s, c, rot = 0, seg }) => (
  <mesh rotation={[-Math.PI / 2, 0, rot]} position={p}><planeGeometry args={[s[0], s[1], seg ?? Math.max(1, Math.ceil(s[0] / 0.8)), seg ?? Math.max(1, Math.ceil(s[1] / 0.8))]} /><meshLambertMaterial color={c} /></mesh>
);
const Rose: React.FC<{ p: V3; k: number; c?: string }> = ({ p, k, c = "#C8303C" }) => (
  <group position={p}><Puff p={[0, 0.45, 0]} s={[0.55, 0.45, 0.45]} c="#3e5a3a" />
    {[0, 1, 2, 3, 4].map((i) => <mesh key={i} position={[(rnd(k * 9 + i) - 0.5) * 0.8, 0.45 + (rnd(k * 5 + i) - 0.3) * 0.5, 0.3 + rnd(k + i) * 0.15]}><sphereGeometry args={[0.07, 8, 6]} /><meshLambertMaterial color={i % 2 ? c : "#F2ECE2"} /></mesh>)}</group>
);
const Blossom: React.FC<{ p: V3; k: number; sc?: number }> = ({ p, k, sc = 1 }) => (
  <group position={p} scale={sc}><C p={[0, 0.9, 0]} r={0.16} r2={0.12} h={1.8} c="#5a3e30" />
    <Puff p={[0, 2.5, 0]} s={[1.3, 1.1, 1.3]} c={k % 2 ? "#F2B8C8" : "#F6CCD8"} /><Puff p={[-0.75, 2.1, 0.2]} s={[0.8, 0.7, 0.8]} c="#EAA4B8" /><Puff p={[0.8, 2.2, -0.1]} s={[0.85, 0.75, 0.85]} c="#F6CCD8" /></group>
);
/** red-brick Tudor palace front (Greenwich / Hampton Court look): two gate towers, white stone trim, rows of leaded windows */
const PalaceFront: React.FC<{ z: number; w?: number; french?: boolean }> = ({ z, w = 30, french = false }) => {
  // English: red-brick Tudor palace with crenels and a dark diaper pattern. French: pale limestone chateau, steep blue-grey
  // slate roof with dormers, tall pointed tower roofs, blue fleur-de-lis banners (so France never looks like England).
  const wall = french ? "#E6DCC8" : "#a8503a", tower = french ? "#DCD0BA" : "#b45a42", slate = "#4E5A70", trim = french ? "#F4ECDC" : "#e8dcc4";
  return (
  <group position={[0, 0, z]}>
    <B p={[0, 3.6, 0]} s={[w, 7.2, 1]} c={wall} />
    <B p={[0, 7.35, 0]} s={[w + 0.2, 0.3, 1.2]} c={trim} />
    {french ? <group><Roof p={[0, 7.5, -0.4]} w={w} d={2.4} h={2.2} c={slate} />
        {Array.from({ length: Math.floor(w / 4) }, (_, k) => { const x = -w / 2 + 2.6 + k * 4; return Math.abs(x) < 2.5 ? null : <group key={"dm" + k}><B p={[x, 8.3, 0.55]} s={[0.9, 1.1, 0.5]} c={trim} /><Roof p={[x, 8.85, 0.55]} w={0.5} d={1.1} h={0.6} c={slate} axis="z" /><Leaded p={[x, 8.25, 0.82]} w={0.5} h={0.7} glow="#d8e4f2" /></group>; })}</group>
      : Array.from({ length: Math.floor(w / 1.4) }, (_, k) => <B key={"cr" + k} p={[-w / 2 + 0.5 + k * 1.4, 7.8, 0]} s={[0.7, 0.7, 1.1]} c={wall} />)}
    {Array.from({ length: Math.floor(w / 3.2) }, (_, k) => { const x = -w / 2 + 2 + k * 3.2; return Math.abs(x) < 2.5 ? null : <group key={"w" + k}>
      <Leaded p={[x, 2.6, 0.52]} w={1.1} h={1.6} glow="#d8e4f2" /><Leaded p={[x, 5.4, 0.52]} w={1.1} h={1.5} glow="#d8e4f2" />
      {french && [-1, 1].map((sd) => <B key={sd} p={[x + sd * 0.78, 2.6, 0.53]} s={[0.38, 1.6, 0.05]} c="#3A5A92" e={false} />)}</group>; })}
    {[-3.2, 3.2].map((x) => <group key={"tw" + x}><B p={[x, 5, 0.6]} s={[2.2, 10, 2.2]} c={tower} />
      <B p={[x, 10.1, 0.6]} s={[2.4, 0.25, 2.4]} c={trim} />
      <mesh position={[x, french ? 12.0 : 11.0, 0.6]}><coneGeometry args={[french ? 1.45 : 1.25, french ? 3.6 : 1.8, french ? 16 : 8]} /><meshLambertMaterial color={french ? slate : "#3a3a4a"} /></mesh>
      <mesh position={[x, french ? 14.0 : 12.2, 0.6]}><sphereGeometry args={[0.16, 10, 8]} /><meshBasicMaterial color="#D8AC3C" /></mesh>
      <Leaded p={[x, 7.2, 1.72]} w={0.9} h={1.4} glow="#d8e4f2" /></group>)}
    <B p={[0, 1.9, 0.6]} s={[3.6, 3.8, 0.3]} c={trim} />
    <mesh position={[0, 1.7, 0.78]}><planeGeometry args={[2.0, 3.0, 3, 4]} /><meshBasicMaterial color="#2a1a14" /></mesh>
    {french ? [-6.4, 6.4].map((x) => <group key={"bn" + x}><B p={[x, 4.4, 0.56]} s={[1.3, 3.0, 0.04]} c="#2A4A92" e={false} />
        {[[0, 0.7], [-0.32, 0.1], [0.32, 0.1], [0, -0.5]].map(([dx, dy], k) => <mesh key={k} position={[x + dx, 4.4 + dy, 0.59]}><circleGeometry args={[0.13, 14]} /><meshBasicMaterial color="#E8C860" /></mesh>)}</group>)
      : <>{/* diaper pattern in darker brick */}
    {Array.from({ length: 40 }, (_, k) => { const x = -w / 2 + 1 + (k % 20) * (w / 20), y = 1.2 + Math.floor(k / 20) * 2.9; return Math.abs(x) < 4.6 ? null : <mesh key={"dp" + k} position={[x, y, 0.505]} rotation={[0, 0, Math.PI / 4]}><planeGeometry args={[0.3, 0.3]} /><meshBasicMaterial color="#7a3428" /></mesh>; })}</>}
    {/* chimneys */}
    {[-9, -6, 6, 9].map((x) => <group key={"chm" + x}><B p={[x, french ? 9.6 : 8.6, 0]} s={[0.5, 1.8, 0.5]} c={french ? "#CFC2AA" : "#9a4834"} /><C p={[x, french ? 10.6 : 9.6, 0]} r={0.2} h={0.3} c={french ? "#B8AA92" : "#8a3e2c"} /></group>)}
  </group>
  ); };

// ------------------------------------------------------------------------------------------------ garden
export const GardenSet: React.FC<{ cam: SetCam; time?: "day" | "dusk" | "night"; spring?: boolean; t?: number; french?: boolean }> = ({ cam, time = "day", spring = false, t = 0, french = false }) => {
  const hedge = "#2e5a34", gravel = "#d8ccae";
  return (
    <InkW.Provider value={0.035}>
      <Rig cam={cam} />
      <SetLights><ambientLight intensity={Math.PI * (time === "night" ? 0.62 : 0.92)} color={time === "night" ? "#b8c4ff" : "#fff4e8"} /></SetLights>
      <color attach="background" args={[skyOf(time)[0]]} />
      <Sky time={time} />
      {[-30, -18, 18, 30].map((x, k) => <Tree key={"bt" + k} p={[x, 0, -22 - (k % 2) * 4]} k={k + 3} sc={2.2} />)}
      <PalaceFront z={-9} french={french} />
      <Ground c="#5e8a4e" />
      {/* gravel walks: a cross through the knot + the walk along the palace */}
      <Flat p={[0, 0.01, 2.5]} s={[3.0, 16]} c={gravel} />
      <Flat p={[0, 0.012, 2.6]} s={[22, 2.2]} c={gravel} />
      <Flat p={[0, 0.01, -6.5]} s={[30, 2.4]} c={gravel} />
      {/* knot beds: low box hedges in squares with diagonals and a clipped cone in each corner */}
      {[-1, 1].map((sx) => [-1, 1].map((sz) => {
        const cx = sx * 5.2, cz = 2.6 + sz * 3.0;
        return (
          <group key={`kn${sx}${sz}`} position={[cx, 0, cz]}>
            <Flat p={[0, 0.008, 0]} s={[5.6, 3.6]} c="#4e7a40" />
            <B p={[0, 0.18, -1.75]} s={[5.6, 0.36, 0.25]} c={hedge} /><B p={[0, 0.18, 1.75]} s={[5.6, 0.36, 0.25]} c={hedge} />
            <B p={[-2.75, 0.18, 0]} s={[0.25, 0.36, 3.6]} c={hedge} /><B p={[2.75, 0.18, 0]} s={[0.25, 0.36, 3.6]} c={hedge} />
            <B p={[0, 0.15, 0]} s={[6.2, 0.3, 0.2]} c="#3a6a3e" rot={[0, 0.55, 0]} /><B p={[0, 0.15, 0]} s={[6.2, 0.3, 0.2]} c="#3a6a3e" rot={[0, -0.55, 0]} />
            {[0, 1, 2, 3].map((i) => <mesh key={i} position={[(i % 2 ? 1 : -1) * 0.9, 0.01, (i > 1 ? 1 : -1) * 0.9]}><circleGeometry args={[0.35, 16]} /><meshLambertMaterial color={["#C8303C", "#E8C860", "#F2ECE2", "#B86AC8"][(i + (sx > 0 ? 1 : 0)) % 4]} /></mesh>)}
            {[-1, 1].map((ex) => <group key={ex}><mesh position={[ex * 2.75, 0.75, -1.75]}><coneGeometry args={[0.32, 1.2, 10]} /><meshLambertMaterial color="#2a4e30" /></mesh>
              <mesh position={[ex * 2.75, 0.75, -1.75]}><coneGeometry args={[0.36, 1.28, 10]} /><meshBasicMaterial color="#1c100c" side={1} /></mesh></group>)}
          </group>
        );
      }))}
      {/* fountain in the middle of the cross (behind the acting spot) */}
      <group position={[0, 0, -1.2]}>
        <C p={[0, 0.3, 0]} r={1.3} h={0.6} c="#cfc4b0" seg={28} />
        <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.58, 0]}><circleGeometry args={[1.15, 28]} /><meshLambertMaterial color="#6a9ac8" /></mesh>
        {[0, 1, 2].map((k) => { const ph = ((t * 0.6 + k / 3) % 1); return <mesh key={k} rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.59 + k * 0.001, 0]}><ringGeometry args={[0.2 + ph * 0.9, 0.24 + ph * 0.9, 28]} /><meshBasicMaterial color="#cfe4f6" transparent opacity={0.7 * (1 - ph)} /></mesh>; })}
        <C p={[0, 1.1, 0]} r={0.14} h={1.2} c="#cfc4b0" />
        <C p={[0, 1.7, 0]} r={0.55} r2={0.2} h={0.25} c="#cfc4b0" />
        <C p={[0, 2.1, 0]} r={0.1} h={0.6} c="#cfc4b0" />
        <mesh position={[0, 2.5, 0]}><sphereGeometry args={[0.16, 12, 8]} /><meshLambertMaterial color="#D8AC3C" /></mesh>
        {[0, 1, 2, 3, 4, 5].map((k) => { const a = k * 1.047 + t * 0.4; return <mesh key={"sp" + k} position={[Math.cos(a) * 0.5, 1.4 + 0.1 * Math.sin(t * 6 + k), Math.sin(a) * 0.5]}><sphereGeometry args={[0.06, 6, 5]} /><meshBasicMaterial color="#e8f4ff" /></mesh>; })}
      </group>
      {/* rose borders along the palace walk, clipped yews, and (spring) blossom trees */}
      {Array.from({ length: 14 }, (_, k) => <Rose key={"ro" + k} p={[-13 + k * 2, 0, -4.6]} k={k} c={k % 3 ? "#C8303C" : "#E87A9A"} />)}
      {[-11, 11].map((x) => <group key={"yew" + x}><mesh position={[x, 1.4, 1]}><coneGeometry args={[0.8, 2.8, 12]} /><meshLambertMaterial color="#2a4e30" /></mesh><mesh position={[x, 1.4, 1]}><coneGeometry args={[0.86, 2.92, 12]} /><meshBasicMaterial color="#1c100c" side={1} /></mesh></group>)}
      {spring ? [-9.5, 9.5, -14, 14].map((x, k) => <Blossom key={"bl" + k} p={[x, 0, -2 + (k > 1 ? 3 : 0)]} k={k} sc={1.2} />)
        : [-9.5, 9.5, -14, 14].map((x, k) => <Tree key={"gt" + k} p={[x, 0, -2 + (k > 1 ? 3 : 0)]} k={k + 1} sc={1.1} />)}
      {/* stone benches at the sides */}
      {[-7.6, 7.6].map((x) => <group key={"bn" + x} position={[x, 0, 6.4]}><B p={[0, 0.42, 0]} s={[1.8, 0.14, 0.55]} c="#d8cdb8" /><B p={[-0.7, 0.2, 0]} s={[0.2, 0.4, 0.45]} c="#c4b8a2" /><B p={[0.7, 0.2, 0]} s={[0.2, 0.4, 0.45]} c="#c4b8a2" /></group>)}
      {spring && Array.from({ length: 30 }, (_, k) => { const y = 4 - ((t * 0.5 + rnd(k) * 4) % 4), x = (rnd(k * 3) - 0.5) * 16 + Math.sin(t + k) * 0.4; return <mesh key={"pt" + k} position={[x, y, 1 + rnd(k * 7) * 5]} rotation={[0, 0, t + k]}><circleGeometry args={[0.05, 6]} /><meshBasicMaterial color="#F6C4D2" side={2} /></mesh>; })}
      <LightDecal p={[0, 0.02, 3]} size={[10, 8]} color={[255, 236, 190]} strength={0.16} kind="patch" rot={[-Math.PI / 2, 0, 0]} />
    </InkW.Provider>
  );
};

// ------------------------------------------------------------------------------------------------ park / road
export const ParkSet: React.FC<{ cam: SetCam; time?: "day" | "dusk" | "night"; road?: boolean; fence?: boolean; t?: number }> = ({ cam, time = "day", road = true, fence = true }) => (
  <InkW.Provider value={0.045}>
    <Rig cam={cam} />
    <SetLights><ambientLight intensity={Math.PI * (time === "night" ? 0.65 : 0.9)} color={time === "night" ? "#b8c4ff" : "#fff2e6"} /></SetLights>
    <color attach="background" args={[skyOf(time)[0]]} />
    <Sky time={time} />
    {/* rolling hills, far tree line, a church spire in the distance */}
    {[[-40, -70, 26, "#6a8a58"], [10, -80, 34, "#5e7e4e"], [50, -66, 24, "#729262"], [-8, -55, 18, "#668656"]].map(([x, z, r, c], k) =>
      <mesh key={"hl" + k} position={[x as number, -(r as number) * 0.78, z as number]} scale={[1.6, 1, 1]}><sphereGeometry args={[r as number, 32, 16]} /><meshLambertMaterial color={c as string} /></mesh>)}
    <group position={[24, 0, -48]}><B p={[0, 2.5, 0]} s={[2, 5, 2]} c="#b8ac94" /><mesh position={[0, 7, 0]}><coneGeometry args={[1.2, 4, 4]} /><meshLambertMaterial color="#5a5a6a" /></mesh></group>
    <Ground c="#6a9a58" />
    {Array.from({ length: 22 }, (_, k) => <Tree key={"ft" + k} p={[-46 + k * 4.4 + rnd(k) * 2, 0, -26 - rnd(k * 3) * 10]} k={k} sc={1.6 + rnd(k * 5) * 0.8} />)}
    {[[-11, -3], [-14, 3], [12, -4], [15, 2.5], [-7.5, -9], [8, -10], [-18, -6], [19, -7]].map(([x, z], k) => <Tree key={"nt" + k} p={[x, 0, z]} k={k + 7} sc={1.25 + rnd(k) * 0.4} />)}
    {/* the road: from the far left down to the front right */}
    {road && <>
      <Flat p={[0, 0.012, 3.2]} s={[60, 3.2]} c="#b89a6a" />
      <Flat p={[0, 0.016, 3.2]} s={[60, 0.5]} c="#c8ac7c" />
      {Array.from({ length: 24 }, (_, k) => <mesh key={"rt" + k} rotation={[-Math.PI / 2, 0, 0]} position={[-28 + k * 2.4 + rnd(k) * 1.2, 0.02, 2.0 + rnd(k * 2) * 2.4]}><circleGeometry args={[0.08 + rnd(k * 7) * 0.08, 8]} /><meshLambertMaterial color="#8a7050" /></mesh>)}
    </>}
    {/* split-rail fence behind the road */}
    {fence && Array.from({ length: 16 }, (_, k) => <group key={"fc" + k}><B p={[-22 + k * 3, 0.6, 0.6]} s={[0.14, 1.2, 0.14]} c="#7a5a3e" />
      <B p={[-20.5 + k * 3, 0.95, 0.6]} s={[3, 0.1, 0.08]} c="#8a6a4a" e={false} /><B p={[-20.5 + k * 3, 0.55, 0.6]} s={[3, 0.1, 0.08]} c="#8a6a4a" e={false} /></group>)}
    {/* tufts of long grass and wild flowers */}
    {Array.from({ length: 70 }, (_, k) => { const x = (rnd(k * 11) - 0.5) * 40, z = -8 + rnd(k * 13) * 18; if (z > 1.2 && z < 5.2) return null;
      return <mesh key={"gr" + k} position={[x, 0.1, z]}><coneGeometry args={[0.12, 0.3, 5]} /><meshLambertMaterial color={k % 7 === 0 ? "#E8C860" : k % 9 === 0 ? "#F2ECE2" : "#4e7a40"} /></mesh>; })}
  </InkW.Provider>
);

// ------------------------------------------------------------------------------------------------ harbour + warship
const Ship: React.FC<{ p: V3; t: number; s?: number; flag?: string }> = ({ p, t, s = 1, flag = "#C8303C" }) => {
  const bob = Math.sin(t * 1.1) * 0.06, roll = Math.sin(t * 0.8) * 0.012;
  return (
    <group position={[p[0], p[1] + bob, p[2]]} rotation={[0, 0, roll]} scale={s} userData={{ noCast: true }}>
      {/* hull: dark wood with a yellow wale, gun ports, high castles fore and aft */}
      <B p={[0, 0.9, 0]} s={[12, 2.2, 2.8]} c="#5a3a24" />
      <B p={[0, 1.6, 1.42]} s={[12.1, 0.22, 0.06]} c="#D8AC3C" e={false} />
      <B p={[0, 0.4, 1.42]} s={[12.1, 0.16, 0.06]} c="#3a2418" e={false} />
      {Array.from({ length: 8 }, (_, k) => <group key={"gp" + k}><B p={[-4.2 + k * 1.2, 1.05, 1.43]} s={[0.42, 0.36, 0.04]} c="#C8303C" e={false} /><B p={[-4.2 + k * 1.2, 1.05, 1.45]} s={[0.28, 0.22, 0.02]} c="#1a1210" e={false} /></group>)}
      <B p={[-5, 2.6, 0]} s={[3.2, 1.6, 2.6]} c="#6a4428" /><B p={[-5, 3.5, 0]} s={[3.4, 0.2, 2.8]} c="#D8AC3C" />
      <B p={[5.2, 2.4, 0]} s={[2.6, 1.2, 2.4]} c="#6a4428" /><B p={[5.2, 3.05, 0]} s={[2.8, 0.18, 2.6]} c="#D8AC3C" />
      {Array.from({ length: 5 }, (_, k) => <B key={"cw" + k} p={[-6.1 + k * 0.55, 2.7, 1.32]} s={[0.3, 0.5, 0.04]} c={k % 2 ? "#2a6a3a" : "#F2ECE2"} e={false} />)}
      <B p={[7.2, 1.4, 0]} s={[2.4, 0.3, 0.3]} c="#5a3a24" rot={[0, 0, 0.25]} />{/* bowsprit */}
      {/* three masts with square sails (St George's cross on the main course) and pennants */}
      {[[-2.6, 7.5, 2.6], [1.2, 9, 3.2], [4.6, 6.5, 2.2]].map(([x, h, w], k) => {
        const swell = Math.sin(t * 1.4 + k) * 0.04;
        return (
          <group key={"m" + k}>
            <C p={[x, 2 + h / 2, 0]} r={0.12} r2={0.09} h={h} c="#6a4a2e" />
            {[0.45, 0.78].map((f, j) => <group key={j}>
              <B p={[x, 2 + h * f + w * 0.35, 0.1]} s={[w * 1.25, 0.1, 0.1]} c="#6a4a2e" e={false} />
              <mesh position={[x, 2 + h * f, 0.18 + swell]} scale={[1, 1, 1]}><planeGeometry args={[w * (j ? 0.85 : 1.15), w * (j ? 0.55 : 0.7), 6, 4]} /><meshLambertMaterial color="#F2ECDC" side={2} /></mesh>
              <mesh position={[x, 2 + h * f, 0.17 + swell]}><planeGeometry args={[w * (j ? 0.85 : 1.15) + 0.08, w * (j ? 0.55 : 0.7) + 0.08]} /><meshBasicMaterial color="#1c100c" side={2} /></mesh>
              {k === 1 && j === 0 && <><mesh position={[x, 2 + h * f, 0.2 + swell]}><planeGeometry args={[0.3, w * 0.7]} /><meshBasicMaterial color={flag} side={2} /></mesh><mesh position={[x, 2 + h * f, 0.2 + swell]}><planeGeometry args={[w * 1.15, 0.3]} /><meshBasicMaterial color={flag} side={2} /></mesh></>}
            </group>)}
            <mesh position={[x + 0.6 + Math.sin(t * 3 + k) * 0.05, 2.1 + h, 0]}><planeGeometry args={[1.2, 0.22, 2, 1]} /><meshBasicMaterial color={k === 1 ? "#F2ECE2" : "#2a6a3a"} side={2} /></mesh>
          </group>
        );
      })}
      {/* rigging lines */}
      {[[-2.6, 9.5], [1.2, 11], [4.6, 8.5]].map(([x, y], k) => <group key={"rg" + k}>
        <mesh position={[x - 1.2, (y + 1.8) / 2, 1.0]} rotation={[0, 0, Math.atan2(1.2, y - 1.8)]}><planeGeometry args={[0.03, y - 1.6]} /><meshBasicMaterial color="#2a1a14" side={2} /></mesh>
        <mesh position={[x + 1.2, (y + 1.8) / 2, 1.0]} rotation={[0, 0, -Math.atan2(1.2, y - 1.8)]}><planeGeometry args={[0.03, y - 1.6]} /><meshBasicMaterial color="#2a1a14" side={2} /></mesh></group>)}
    </group>
  );
};
export const HarborSet: React.FC<{ cam: SetCam; kind?: "dover" | "calais"; time?: "day" | "dusk" | "night"; ship?: boolean; t?: number }> = ({ cam, kind = "dover", time = "day", ship = true, t = 0 }) => (
  <InkW.Provider value={0.04}>
    <Rig cam={cam} />
    <SetLights><ambientLight intensity={Math.PI * (time === "night" ? 0.65 : 0.9)} color={time === "night" ? "#b8c4ff" : "#fff2e6"} /></SetLights>
    <color attach="background" args={[skyOf(time)[0]]} />
    <Sky time={time} />
    {/* the sea, with drifting wave strokes */}
    <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -0.9, -40]}><planeGeometry args={[300, 80, 100, 40]} /><meshLambertMaterial color={time === "dusk" ? "#4a5a8a" : "#3e72a8"} /></mesh>
    {Array.from({ length: 34 }, (_, k) => { const z = -2 - rnd(k) * 40, x = ((rnd(k * 3) * 60 + t * (0.6 + rnd(k) * 0.4)) % 60) - 30;
      return <mesh key={"wv" + k} rotation={[-Math.PI / 2, 0, 0]} position={[x, -0.88, z]}><planeGeometry args={[1.2 + rnd(k * 5), 0.08]} /><meshBasicMaterial color="#a8cce8" /></mesh>; })}
    {kind === "dover" ? <>
      {/* white cliffs of Dover with green tops + the castle on the hill */}
      {[[-34, -46, 18], [-12, -52, 14], [16, -50, 16], [40, -44, 20]].map(([x, z, w], k) => <group key={"cl" + k}><B p={[x, 4, z]} s={[w, 10, 6]} c="#ece6da" /><B p={[x, 9.3, z]} s={[w + 0.4, 0.8, 6.4]} c="#6a9a58" /></group>)}
      <group position={[-12, 10, -54]}><B p={[0, 2, 0]} s={[5, 4, 3]} c="#b8ac94" />{[-2.2, 2.2].map((x) => <B key={x} p={[x, 3, 0]} s={[1.2, 6, 1.2]} c="#a89a86" />)}</group>
    </> : <>
      {/* Calais: town walls, a gate tower and the English flag */}
      <B p={[0, 2.2, -40]} s={[70, 4.4, 2]} c="#b8ac94" />
      {Array.from({ length: 30 }, (_, k) => <B key={"cr" + k} p={[-35 + k * 2.4, 4.8, -40]} s={[1.2, 0.8, 2]} c="#b8ac94" />)}
      {[-14, 10].map((x) => <group key={x}><B p={[x, 4, -39]} s={[4, 8, 4]} c="#a89a86" /><mesh position={[x, 9, -39]}><coneGeometry args={[2.8, 3, 4]} /><meshLambertMaterial color="#5a4a5a" /></mesh></group>)}
    </>}
    {/* the quay: plank deck, edge beam, bollards, crates, barrels, coiled rope, lantern posts */}
    <Flat p={[0, 0, 5]} s={[40, 10]} c="#8a6a4a" />
    {Array.from({ length: 28 }, (_, k) => <mesh key={"pl" + k} rotation={[-Math.PI / 2, 0, 0]} position={[-20 + k * 1.45, 0.004, 5]}><planeGeometry args={[0.03, 10, 1, 12]} /><meshBasicMaterial color="#5a4030" /></mesh>)}
    <B p={[0, -0.45, 0]} s={[40, 0.9, 0.3]} c="#6a4a32" />
    {Array.from({ length: 9 }, (_, k) => <C key={"pile" + k} p={[-16 + k * 4, -0.6, 0.1]} r={0.18} h={1.6} c="#5a4030" />)}
    {[-7, -2.8, 5.5, 9].map((x) => <C key={"bol" + x} p={[x, 0.3, 0.5]} r={0.16} r2={0.2} h={0.6} c="#3a3a3e" />)}
    <group position={[-8.6, 0, 2.4]}><B p={[0, 0.4, 0]} s={[0.8, 0.8, 0.8]} c="#a8844e" /><B p={[0.9, 0.35, 0.2]} s={[0.7, 0.7, 0.7]} c="#b8945e" /><B p={[0.4, 1.1, 0.1]} s={[0.6, 0.6, 0.6]} c="#a8844e" /></group>
    {[[7.6, 2.2], [8.4, 2.6], [8.0, 1.6]].map(([x, z], k) => <group key={"br" + k}><C p={[x, 0.45, z]} r={0.32} h={0.9} c="#8a5a32" /><C p={[x, 0.2, z]} r={0.335} h={0.06} c="#3a3a3e" e={false} /><C p={[x, 0.7, z]} r={0.335} h={0.06} c="#3a3a3e" e={false} /></group>)}
    <mesh rotation={[-Math.PI / 2, 0, 0]} position={[-4.4, 0.06, 1.6]}><torusGeometry args={[0.3, 0.07, 6, 18]} /><meshLambertMaterial color="#c8b48a" /></mesh>
    {[-11, 11].map((x) => <group key={"lp" + x}><C p={[x, 1.4, 1.0]} r={0.07} h={2.8} c="#3a2a1e" /><B p={[x, 2.9, 1.0]} s={[0.3, 0.38, 0.3]} c="#2a2a2e" /><mesh position={[x, 2.9, 1.17]}><planeGeometry args={[0.2, 0.26]} /><meshBasicMaterial color="#ffd27a" toneMapped={false} /></mesh></group>)}
    {/* gangplank up to the ship */}
    {ship && <B p={[2.2, 0.75, -1.6]} s={[0.9, 0.08, 3.4]} c="#7a5a3e" rot={[0.42, 0, 0]} />}
    {ship && <Ship p={[1.5, -0.6, -4.8]} t={t} />}
  </InkW.Provider>
);

// ------------------------------------------------------------------------------------------------ London street
export const House: React.FC<{ p: V3; w: number; side: 1 | -1; k: number; plague?: boolean }> = ({ p, w, side, k, plague }) => {
  const plaster = ["#efe4cc", "#e8dcc0", "#f2e8d4", "#e4d6b8"][k % 4], beam = "#3a2418", roof = ["#7a4a3a", "#6a3e30", "#8a5a44"][k % 3];
  const fx = -side;   // facade faces the street centre
  return (
    <group position={p}>
      <B p={[0, 1.6, 0]} s={[3, 3.2, w]} c={plaster} />
      <B p={[fx * 0.4, 4.6, 0]} s={[3.8, 2.8, w + 0.1]} c={plaster} />{/* jettied upper floor */}
      <B p={[fx * 0.4, 6.4, 0]} s={[3.9, 0.9, w + 0.2]} c={roof} />
      <mesh position={[fx * 0.4, 7.4, 0]} rotation={[Math.PI / 2, 0, Math.PI / 2]}><cylinderGeometry args={[0.01, 2.4, w + 0.25, 3, 1]} /><meshLambertMaterial color={roof} /></mesh>
      {/* half-timbering on the facade */}
      {[-w / 2 + 0.1, 0, w / 2 - 0.1].map((z, i) => <B key={"vb" + i} p={[fx * 1.51, 1.6, z]} s={[0.04, 3.2, 0.16]} c={beam} e={false} />)}
      {[-w / 2 + 0.1, -w / 6, w / 6, w / 2 - 0.1].map((z, i) => <B key={"ub" + i} p={[fx * 2.31, 4.6, z]} s={[0.04, 2.8, 0.14]} c={beam} e={false} />)}
      <B p={[fx * 1.51, 3.15, 0]} s={[0.05, 0.16, w]} c={beam} e={false} /><B p={[fx * 2.31, 3.25, 0]} s={[0.05, 0.16, w + 0.1]} c={beam} e={false} />
      {[-1, 1].map((d) => <B key={"db" + d} p={[fx * 2.31, 4.6, d * w / 4]} s={[0.04, 2.6, 0.12]} c={beam} e={false} rot={[d * 0.5, 0, 0]} />)}
      <Leaded p={[fx * 2.35, 4.8, -w / 4]} w={0.8} h={1.0} glow="#f2e2b0" rotY={fx * Math.PI / 2} />
      <Leaded p={[fx * 2.35, 4.8, w / 4]} w={0.8} h={1.0} glow="#f2e2b0" rotY={fx * Math.PI / 2} />
      {/* door + shop window with an awning; a hanging sign */}
      <mesh position={[fx * 1.53, 1.0, -w / 4]} rotation={[0, fx * Math.PI / 2, 0]}><planeGeometry args={[0.9, 2.0, 2, 3]} /><meshBasicMaterial color={plague ? "#3a2418" : "#4a3020"} /></mesh>
      {plague && <group position={[fx * 1.54, 1.2, -w / 4]} rotation={[0, fx * Math.PI / 2, 0]}><mesh><planeGeometry args={[0.12, 0.8]} /><meshBasicMaterial color="#C8202C" /></mesh><mesh><planeGeometry args={[0.6, 0.12]} /><meshBasicMaterial color="#C8202C" /></mesh></group>}
      <mesh position={[fx * 1.53, 1.5, w / 4]} rotation={[0, fx * Math.PI / 2, 0]}><planeGeometry args={[1.1, 0.9]} /><meshBasicMaterial color="#2a2a3a" /></mesh>
      <B p={[fx * 1.9, 2.1, w / 4]} s={[0.8, 0.06, 1.3]} c={["#C8303C", "#2a6a5a", "#D8AC3C", "#3a5a9a"][k % 4]} rot={[0, 0, fx * 0.3]} />
      <B p={[fx * 2.2, 2.9, 0]} s={[0.9, 0.05, 0.05]} c="#2a1a14" e={false} />
      <B p={[fx * 2.5, 2.55, 0]} s={[0.04, 0.55, 0.45]} c={["#D8AC3C", "#C8303C", "#2a6a5a"][k % 3]} />
      <B p={[0, 7.6, w / 3]} s={[0.5, 1.4, 0.5]} c="#9a4834" />
    </group>
  );
};
export const StreetSet: React.FC<{ cam: SetCam; time?: "day" | "dusk" | "night"; plague?: boolean; banners?: boolean; t?: number }> = ({ cam, time = "day", plague = false, banners = false, t = 0 }) => (
  <InkW.Provider value={0.03}>
    <Rig cam={cam} />
    <SetLights><ambientLight intensity={Math.PI * (time === "night" ? 0.6 : plague ? 0.78 : 0.9)} color={time === "night" ? "#b8c4ff" : plague ? "#e8e6d8" : "#fff2e6"} /></SetLights>
    <color attach="background" args={[skyOf(time)[0]]} />
    <Sky time={time} />
    <Ground c="#8a8478" />
    {/* cobbles + the gutter down the middle */}
    <Flat p={[0, 0.008, -6]} s={[8, 30]} c="#9a9488" />
    {Array.from({ length: 90 }, (_, k) => <mesh key={"cb" + k} rotation={[-Math.PI / 2, 0, 0]} position={[(rnd(k * 3) - 0.5) * 7.4, 0.012, 6 - rnd(k * 7) * 26]}><circleGeometry args={[0.12 + rnd(k) * 0.06, 7]} /><meshLambertMaterial color={k % 2 ? "#7a746a" : "#aaa498"} /></mesh>)}
    <Flat p={[0, 0.014, -6]} s={[0.35, 30]} c="#5a5a5a" />
    {/* two rows of houses down the street */}
    {Array.from({ length: 6 }, (_, k) => <House key={"hl" + k} p={[-5.5, 0, 5 - k * 4.6]} w={4.4} side={-1} k={k} plague={plague && k % 2 === 0} />)}
    {Array.from({ length: 6 }, (_, k) => <House key={"hr" + k} p={[5.5, 0, 5 - k * 4.6 - 1.2]} w={4.4} side={1} k={k + 2} plague={plague && k % 2 === 1} />)}
    {/* old St Paul's spire at the end of the street */}
    <group position={[0, 0, -36]}><B p={[0, 5, 0]} s={[9, 10, 4]} c="#b8ac94" /><B p={[0, 13, 0]} s={[3, 7, 3]} c="#a89a86" /><mesh position={[0, 22, 0]}><coneGeometry args={[1.6, 12, 4]} /><meshLambertMaterial color="#6a6a7a" /></mesh></group>
    {/* the parish well, a hand cart, barrels */}
    <group position={[-2.6, 0, 3.2]}><C p={[0, 0.45, 0]} r={0.6} h={0.9} c="#a89a86" seg={16} /><mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.91, 0]}><circleGeometry args={[0.48, 16]} /><meshBasicMaterial color="#2a2a30" /></mesh>
      {[-0.55, 0.55].map((x) => <B key={x} p={[x, 1.4, 0]} s={[0.1, 1.1, 0.1]} c="#5a3e2a" />)}<B p={[0, 1.95, 0]} s={[1.3, 0.1, 0.1]} c="#5a3e2a" /><mesh position={[0, 2.25, 0]}><coneGeometry args={[0.95, 0.6, 4]} /><meshLambertMaterial color="#6a3e30" /></mesh></group>
    <group position={[2.9, 0, -2]} rotation={[0, -0.4, 0]}><B p={[0, 0.7, 0]} s={[1.6, 0.4, 0.9]} c="#8a6a4a" /><C p={[0, 0.4, 0.5]} r={0.4} h={0.08} c="#5a3e2a" /><B p={[-1.2, 0.6, 0]} s={[1.2, 0.08, 0.08]} c="#5a3e2a" rot={[0, 0, -0.3]} /></group>
    {[[3.0, 3.6], [3.4, 4.3]].map(([x, z], k) => <C key={"sb" + k} p={[x, 0.42, z]} r={0.3} h={0.84} c="#8a5a32" />)}
    {banners && Array.from({ length: 7 }, (_, k) => { const z = 4 - k * 4; return <group key={"bu" + k}>
      <mesh position={[0, 5.4 + Math.sin(t * 2 + k) * 0.04, z]} rotation={[0, 0, 0]}><planeGeometry args={[9.5, 0.04, 12, 1]} /><meshBasicMaterial color="#2a1a14" /></mesh>
      {Array.from({ length: 9 }, (_, j) => <mesh key={j} position={[-4.2 + j * 1.05, 5.15, z]} rotation={[0, 0, Math.PI]}><circleGeometry args={[0.26, 3]} /><meshBasicMaterial color={j % 2 ? "#F2ECE2" : "#2a6a3a"} side={2} /></mesh>)}</group>; })}
  </InkW.Provider>
);

// ------------------------------------------------------------------------------------------------ tiltyard
export const TiltyardSet: React.FC<{ cam: SetCam; empty?: boolean; t?: number }> = ({ cam, empty = false, t = 0 }) => (
  <InkW.Provider value={0.04}>
    <Rig cam={cam} />
    <SetLights><ambientLight intensity={Math.PI * 0.92} color="#fff4e8" /></SetLights>
    <color attach="background" args={[SKY_DAY[0]]} />
    <Sky time="day" />
    {Array.from({ length: 14 }, (_, k) => <Tree key={"tt" + k} p={[-40 + k * 6.2, 0, -30 - rnd(k) * 6]} k={k} sc={2} />)}
    <Ground c="#6a9a58" />
    <Flat p={[0, 0.01, 2.2]} s={[40, 7]} c="#b8a070" />
    {/* the tilt barrier: painted wooden fence the jousters ride along */}
    <B p={[0, 0.65, 1.6]} s={[34, 1.3, 0.16]} c="#F2ECE2" />
    {Array.from({ length: 17 }, (_, k) => <B key={"tb" + k} p={[-16 + k * 2, 0.65, 1.69]} s={[1, 1.32, 0.02]} c="#2a6a3a" e={false} />)}
    {/* grandstand: three tiers of benches under a striped canopy, the royal box in the middle */}
    <group position={[0, 0, -4.5]}>
      {[0, 1, 2].map((k) => <B key={"tier" + k} p={[0, 0.5 + k * 0.7, 1.2 - k * 0.9]} s={[22, 0.3, 0.9]} c="#8a6a4a" />)}
      <B p={[0, 1.6, -1.3]} s={[22, 3.2, 0.3]} c="#7a5a3e" />
      {Array.from({ length: 12 }, (_, k) => <C key={"pst" + k} p={[-10.5 + k * 1.9, 2.4, 1.6]} r={0.08} h={4.8} c="#6a4a2e" />)}
      {Array.from({ length: 22 }, (_, k) => <B key={"cn" + k} p={[-10.5 + k, 4.9, 0.2]} s={[1, 0.12, 3.4]} c={k % 2 ? "#F2ECE2" : "#2a6a3a"} e={false} rot={[0.18, 0, 0]} />)}
      {Array.from({ length: 22 }, (_, k) => <mesh key={"vl" + k} position={[-10.5 + k, 4.45, 1.95]}><planeGeometry args={[0.9, 0.5]} /><meshBasicMaterial color={k % 2 ? "#2a6a3a" : "#F2ECE2"} side={2} /></mesh>)}
      {/* royal box */}
      <B p={[0, 2.2, 0.6]} s={[3.2, 0.2, 1.6]} c="#8A1E2A" />
      <B p={[0, 3.6, -1.1]} s={[3.2, 2.8, 0.06]} c="#8A1E2A" />
      <group position={[0, 3.8, -1.05]}>{Array.from({ length: 5 }, (_, k) => { const a = Math.PI / 2 + (k / 5) * Math.PI * 2; return <mesh key={k} position={[Math.cos(a) * 0.270, Math.sin(a) * 0.270, 0]}><circleGeometry args={[0.225, 20]} /><meshBasicMaterial color="#B21E2E" /></mesh>; })}<mesh position={[0, 0, 0.004]}><circleGeometry args={[0.324, 28]} /><meshBasicMaterial color="#B21E2E" /></mesh><mesh position={[0, 0, 0.008]}><circleGeometry args={[0.207, 24]} /><meshBasicMaterial color="#F2ECE2" /></mesh><mesh position={[0, 0, 0.012]}><circleGeometry args={[0.090, 16]} /><meshBasicMaterial color="#D8AC3C" /></mesh></group>
      <B p={[0, 1.4, 1.42]} s={[3.2, 1.4, 0.06]} c="#8A1E2A" />
      {[-1.2, 1.2].map((x) => <group key={x}><group position={[x, 1.4, 1.46]}>{Array.from({ length: 5 }, (_, k) => { const a = Math.PI / 2 + (k / 5) * Math.PI * 2; return <mesh key={k} position={[Math.cos(a) * 0.168, Math.sin(a) * 0.168, 0]}><circleGeometry args={[0.140, 20]} /><meshBasicMaterial color="#B21E2E" /></mesh>; })}<mesh position={[0, 0, 0.004]}><circleGeometry args={[0.202, 28]} /><meshBasicMaterial color="#B21E2E" /></mesh><mesh position={[0, 0, 0.008]}><circleGeometry args={[0.129, 24]} /><meshBasicMaterial color="#F2ECE2" /></mesh><mesh position={[0, 0, 0.012]}><circleGeometry args={[0.056, 16]} /><meshBasicMaterial color="#D8AC3C" /></mesh></group></group>)}
    </group>
    {/* striped pavilions on both sides + pennants */}
    {[-14, -10.5, 10.5, 14].map((x, k) => <group key={"tent" + k} position={[x, 0, -1.5 + (k % 2) * 1.5]}>
      <C p={[0, 1.1, 0]} r={1.3} h={2.2} c={k % 2 ? "#F2ECE2" : "#C8303C"} seg={16} />
      {Array.from({ length: 8 }, (_, j) => <mesh key={j} position={[Math.cos(j * 0.785) * 1.31, 1.1, Math.sin(j * 0.785) * 1.31]} rotation={[0, -j * 0.785 + Math.PI / 2, 0]}><planeGeometry args={[0.35, 2.2, 1, 3]} /><meshBasicMaterial color={k % 2 ? "#C8303C" : "#F2ECE2"} side={2} /></mesh>)}
      <mesh position={[0, 2.8, 0]}><coneGeometry args={[1.55, 1.4, 16]} /><meshLambertMaterial color={k % 2 ? "#C8303C" : "#2a6a3a"} /></mesh>
      <C p={[0, 3.9, 0]} r={0.03} h={1} c="#3a2a1e" e={false} />
      <mesh position={[0.35 + Math.sin(t * 4 + k) * 0.03, 4.25, 0]}><planeGeometry args={[0.7, 0.2]} /><meshBasicMaterial color="#D8AC3C" side={2} /></mesh>
    </group>)}
    {/* lances in a rack and a shield on a post */}
    {!empty && <group position={[7.8, 0, 3.6]}><B p={[0, 0.8, 0]} s={[1.4, 0.1, 0.1]} c="#5a3e2a" />{[0, 1, 2, 3].map((k) => <B key={k} p={[-0.5 + k * 0.33, 1.6, 0]} s={[0.08, 3.2, 0.08]} c={k % 2 ? "#F2ECE2" : "#2a6a3a"} rot={[0, 0, 0.08]} />)}</group>}
    {empty && <group position={[-6, 0, 4.2]} rotation={[0, 0.3, 0]}>{[0, 1, 2].map((k) => <B key={k} p={[k * 0.25, 0.05 + k * 0.1, k * 0.1]} s={[3, 0.08, 0.08]} c={k % 2 ? "#F2ECE2" : "#2a6a3a"} />)}</group>}
  </InkW.Provider>
);

// ------------------------------------------------------------------------------------------------ study
export const StudySet: React.FC<{ cam: SetCam; theme?: "boleyn" | "cromwell" | "scholar"; t?: number; papers?: number }> = ({ cam, theme = "boleyn", t = 0, papers = 1 }) => {
  const panel = theme === "cromwell" ? "#3e2a20" : "#5a3a28", wall = theme === "cromwell" ? "#8a7a68" : "#c8b49a", cloth = theme === "cromwell" ? "#1E3A2A" : "#7A1E2A";
  return (
    <InkW.Provider value={0.018}>
      <Rig cam={cam} />
      <SetLights><ambientLight intensity={Math.PI * 0.88} color="#fff0e0" /></SetLights>
      <color attach="background" args={["#140e0c"]} />
      <B p={[0, 2.8, -0.05]} s={[14, 5.6, 0.1]} c={wall} e={false} />
      <B p={[0, 0.9, 0.02]} s={[14, 1.8, 0.06]} c={panel} e={false} />
      {Array.from({ length: 20 }, (_, k) => <mesh key={"lf" + k} position={[-6.6 + k * 0.7, 0.9, 0.06]}><planeGeometry args={[0.03, 1.5, 1, 2]} /><meshBasicMaterial color="#2a1a12" /></mesh>)}
      {[-7, 7].map((x) => <B key={"sw" + x} p={[x, 2.8, 4]} s={[0.1, 5.6, 8]} c={wall} e={false} />)}
      <B p={[0, 5.6, 4]} s={[14, 0.1, 8]} c="#3a2418" e={false} />
      {[-4.5, -1.5, 1.5, 4.5].map((x) => <B key={"cb" + x} p={[x, 5.45, 3]} s={[0.25, 0.25, 6]} c="#4a2e1e" />)}
      <Flat p={[0, 0, 4]} s={[14, 8]} c="#5e3c2a" />
      <Flat p={[0, 0.012, 2.4]} s={[4.6, 3]} c={theme === "cromwell" ? "#2a4a3a" : "#8a3a3a"} />
      {/* bookshelves left: books in coloured spines */}
      <group position={[-4.6, 0, 0.35]}>
        <B p={[0, 1.8, 0]} s={[2.6, 3.6, 0.6]} c="#4a2e1e" />
        {[0, 1, 2, 3].map((r) => <group key={r}><B p={[0, 0.35 + r * 0.85, 0.05]} s={[2.4, 0.06, 0.55]} c="#3a2418" e={false} />
          {Array.from({ length: 14 }, (_, k) => <B key={k} p={[-1.1 + k * 0.17, 0.35 + r * 0.85 + 0.32, 0.12]} s={[0.13, 0.55 + rnd(k + r * 20) * 0.12, 0.4]} c={["#7A1E2A", "#2A4A3A", "#3A3A6A", "#8A6A2A", "#5A3A2A"][(k + r) % 5]} e={false} />)}</group>)}
      </group>
      {/* window right, the map of Europe beside it */}
      <Leaded p={[4.4, 3.0, 0.06]} w={1.3} h={2.2} glow={theme === "cromwell" ? "#c8d4e8" : "#f2e2b0"} />
      <LightDecal p={[3.4, 0.015, 2.4]} size={[2.2, 3.4]} color={[255, 230, 180]} strength={0.25} kind="patch" rot={[-Math.PI / 2, 0, 0.3]} />
      <group position={[0, 3.3, 0.08]}>
        <mesh><planeGeometry args={[2.6, 1.7, 4, 3]} /><meshBasicMaterial color="#1c100c" /></mesh>
        <mesh position={[0, 0, 0.01]}><planeGeometry args={[2.45, 1.55, 4, 2]} /><meshBasicMaterial color="#E8D8B0" /></mesh>
        <mesh position={[-0.5, 0.2, 0.02]} scale={[0.35, 0.55, 1]}><circleGeometry args={[1, 9]} /><meshBasicMaterial color="#9ab07a" /></mesh>
        <mesh position={[0.45, -0.25, 0.02]} scale={[0.6, 0.45, 1]}><circleGeometry args={[1, 7]} /><meshBasicMaterial color="#a8b880" /></mesh>
        <mesh position={[0.9, 0.45, 0.02]} scale={[0.3, 0.25, 1]}><circleGeometry args={[1, 6]} /><meshBasicMaterial color="#9ab07a" /></mesh>
      </group>
      {/* the desk (cloth over it), papers, ledger, inkwell + quill, coin stacks, candle, seal */}
      <group position={[0, 0, 1.6]}>
        <B p={[0, 0.82, 0]} s={[2.4, 0.1, 1.1]} c="#5a3420" />
        <B p={[0, 0.45, 0.5]} s={[2.4, 0.75, 0.06]} c={cloth} />
        {[-1.1, 1.1].map((x) => <B key={x} p={[x, 0.45, 0]} s={[0.12, 0.8, 1.0]} c="#4a2a1a" />)}
        {papers > 0 && Array.from({ length: 4 + Math.round(papers * 4) }, (_, k) => <B key={"pp" + k} p={[-0.7 + (k % 4) * 0.4 + rnd(k) * 0.1, 0.875 + Math.floor(k / 4) * 0.012, -0.1 + rnd(k * 3) * 0.3]} s={[0.36, 0.008, 0.48]} c="#F2E8D4" e={false} rot={[0, (rnd(k * 5) - 0.5) * 0.6, 0]} />)}
        <B p={[0.75, 0.9, -0.2]} s={[0.5, 0.08, 0.36]} c="#6A2A1A" />
        <C p={[-0.95, 0.92, -0.25]} r={0.07} h={0.12} c="#1a1a22" />
        <B p={[-0.9, 1.05, -0.25]} s={[0.02, 0.3, 0.02]} c="#F2ECE2" e={false} rot={[0, 0, -0.4]} />
        {[0, 1, 2].map((k) => <C key={"cs" + k} p={[0.35 + k * 0.14, 0.9 + k * 0.02, 0.25]} r={0.06} h={0.06 + k * 0.04} c="#D8AC3C" />)}
        <C p={[1.0, 1.0, 0.2]} r={0.04} h={0.28} c="#F2ECE2" />
        <mesh position={[1.0, 1.2 + Math.sin(t * 9) * 0.005, 0.2]} scale={[0.6, 1, 0.6]}><sphereGeometry args={[0.05, 8, 6]} /><meshBasicMaterial color="#ffd27a" toneMapped={false} /></mesh>
      </group>
      {/* high-backed chair behind the desk */}
      <group position={[0, 0, 0.42]}>
        <B p={[0, 0.5, 0]} s={[0.8, 0.1, 0.6]} c="#5a3420" />
        <B p={[0, 1.35, -0.28]} s={[0.8, 1.6, 0.1]} c="#5a3420" />
        <B p={[0, 1.4, -0.22]} s={[0.6, 1.2, 0.04]} c={cloth} e={false} />
        {[-0.35, 0.35].map((x) => <B key={x} p={[x, 0.25, 0.25]} s={[0.08, 0.5, 0.08]} c="#4a2a1a" />)}
        {[-0.35, 0.35].map((x) => <mesh key={"f" + x} position={[x, 2.2, -0.28]}><sphereGeometry args={[0.07, 8, 6]} /><meshLambertMaterial color="#D8AC3C" /></mesh>)}
      </group>
      {/* a chest and a globe on the right */}
      <group position={[5.2, 0, 1.6]}><B p={[0, 0.3, 0]} s={[1.2, 0.6, 0.6]} c="#6a4428" /><B p={[0, 0.62, 0]} s={[1.24, 0.06, 0.64]} c="#3a2418" /></group>
      <group position={[-2.6, 0, 1.0]}><C p={[0, 0.4, 0]} r={0.06} h={0.8} c="#4a2a1a" /><mesh position={[0, 1.0, 0]}><sphereGeometry args={[0.28, 16, 12]} /><meshLambertMaterial color="#8aa0b8" /></mesh>
        <mesh position={[0, 1.0, 0]} rotation={[0.4, 0, 0]}><torusGeometry args={[0.31, 0.015, 6, 24]} /><meshLambertMaterial color="#D8AC3C" /></mesh></group>
    </InkW.Provider>
  );
};

// ------------------------------------------------------------------------------------------------ the Pope's hall
export const PapalSet: React.FC<{ cam: SetCam; t?: number }> = ({ cam, t = 0 }) => { const dk = decalK(useRig()); return (
  <InkW.Provider value={0.02}>
    <Rig cam={cam} />
    <SetLights><ambientLight intensity={Math.PI * 0.95} color="#fff4ea" /></SetLights>
    <color attach="background" args={["#140e0c"]} />
    <B p={[0, 5, -0.05]} s={[24, 10, 0.1]} c="#e8dccc" e={false} />
    <B p={[0, 10.1, 4]} s={[24, 0.2, 9]} c="#c8b896" e={false} />
    {[-9, 9].map((x) => <B key={"sw" + x} p={[x, 5, 4]} s={[0.1, 10, 9]} c="#e2d4c0" e={false} />)}
    {/* marble chequer */}
    <Flat p={[0, 0, 5]} s={[24, 10]} c="#e8e0d4" />
    {Array.from({ length: 12 * 5 }, (_, k) => { const i = k % 12, j = Math.floor(k / 12); return (i + j) % 2 ? <Flat key={"tl" + k} p={[-11 + i * 2, 0.01, 1 + j * 2]} s={[2, 2]} c="#a83a3a" seg={2} /> : null; })}
    {/* columns + arches + red drapes */}
    {[-7.5, -4.5, 4.5, 7.5].map((x) => <group key={"col" + x}><C p={[x, 4, 1.2]} r={0.42} h={8} c="#efe6da" seg={16} /><B p={[x, 8.2, 1.2]} s={[1.1, 0.4, 1.1]} c="#d8ccb8" /><B p={[x, 0.2, 1.2]} s={[1.1, 0.4, 1.1]} c="#d8ccb8" /></group>)}
    {[-6, 6].map((x) => <group key={"dr" + x}><B p={[x, 5, 0.3]} s={[2.4, 6.5, 0.08]} c="#9A1A22" /><B p={[x, 8.4, 0.35]} s={[2.6, 0.5, 0.12]} c="#D8AC3C" /></group>)}
    {[-2.4, 2.4].map((x) => <Leaded key={"pw" + x} p={[x, 6.4, 0.06]} w={1.1} h={2.6} glow="#fff0c8" />)}
    {/* the papal throne on a dais under a baldachin, crossed keys above */}
    <group position={[0, 0, 0.9]}>
      <B p={[0, 0.2, 0]} s={[4.4, 0.4, 2]} c="#8a2a2a" /><B p={[0, 0.5, 0.3]} s={[3.2, 0.2, 1.2]} c="#9a3030" />
      <B p={[0, 1.05, -0.1]} s={[1.2, 0.9, 0.8]} c="#D8AC3C" /><B p={[0, 2.1, -0.45]} s={[1.3, 2.2, 0.16]} c="#D8AC3C" />
      <B p={[0, 2.0, -0.36]} s={[0.9, 1.6, 0.04]} c="#9A1A22" e={false} />
      {[-1.6, 1.6].map((x) => <C key={x} p={[x, 2.7, 0.6]} r={0.1} h={5.4} c="#D8AC3C" />)}
      <B p={[0, 5.5, 0.1]} s={[3.8, 0.5, 1.6]} c="#9A1A22" />
      {Array.from({ length: 9 }, (_, k) => <mesh key={"fr" + k} position={[-1.8 + k * 0.45, 5.15, 0.92]} rotation={[0, 0, Math.PI]}><circleGeometry args={[0.2, 3]} /><meshBasicMaterial color="#D8AC3C" side={2} /></mesh>)}
      <group position={[0, 3.9, -0.52]}>{[-1, 1].map((s) => <group key={s} rotation={[0, 0, s * 0.6]}><mesh><planeGeometry args={[0.12, 1.1]} /><meshBasicMaterial color={s > 0 ? "#D8AC3C" : "#E8E8F0"} /></mesh><mesh position={[0, 0.55, 0]}><ringGeometry args={[0.08, 0.16, 14]} /><meshBasicMaterial color={s > 0 ? "#D8AC3C" : "#E8E8F0"} /></mesh></group>)}</group>
    </group>
    {/* candlesticks */}
    {[-3, 3].map((x) => <group key={"cd" + x}><C p={[x, 0.9, 2.2]} r={0.06} h={1.8} c="#D8AC3C" /><C p={[x, 1.95, 2.2]} r={0.05} h={0.3} c="#F2ECE2" /><mesh position={[x, 2.18 + Math.sin(t * 8 + x) * 0.006, 2.2]} scale={[0.6, 1, 0.6]}><sphereGeometry args={[0.06, 8, 6]} /><meshBasicMaterial color="#ffd27a" toneMapped={false} /></mesh></group>)}
    <LightDecal p={[0, 5, 0.03]} size={[12, 8]} color={[255, 210, 150]} strength={0.2 * dk} kind="cone" />
  </InkW.Provider>
); };

// ------------------------------------------------------------------------------------------------ stable
export const StableSet: React.FC<{ cam: SetCam; t?: number }> = ({ cam, t = 0 }) => { const dk = decalK(useRig()); return (
  <InkW.Provider value={0.02}>
    <Rig cam={cam} />
    <SetLights><ambientLight intensity={Math.PI * 0.86} color="#fff0dc" /></SetLights>
    <color attach="background" args={["#140e0c"]} />
    <B p={[0, 2.6, -0.05]} s={[16, 5.2, 0.1]} c="#7a5a3e" e={false} />
    {Array.from({ length: 22 }, (_, k) => <mesh key={"bd" + k} position={[-7.7 + k * 0.73, 2.6, 0.01]}><planeGeometry args={[0.03, 5.2, 1, 7]} /><meshBasicMaterial color="#4a3424" /></mesh>)}
    {[-8, 8].map((x) => <B key={"sw" + x} p={[x, 2.6, 4]} s={[0.1, 5.2, 8]} c="#7a5a3e" e={false} />)}
    <B p={[0, 5.2, 4]} s={[16, 0.1, 8]} c="#3a2418" e={false} />
    {[-5, -1.7, 1.7, 5].map((x) => <B key={"bm" + x} p={[x, 4.9, 3]} s={[0.3, 0.3, 6]} c="#4a2e1e" />)}
    <B p={[0, 4.6, 0.4]} s={[16, 0.3, 0.3]} c="#4a2e1e" />
    <Flat p={[0, 0, 4]} s={[16, 8]} c="#7a6040" />
    {Array.from({ length: 50 }, (_, k) => <mesh key={"st" + k} rotation={[-Math.PI / 2, 0, rnd(k) * 3]} position={[(rnd(k * 3) - 0.5) * 14, 0.01 + k * 0.0002, 0.6 + rnd(k * 7) * 6]}><planeGeometry args={[0.5, 0.04]} /><meshBasicMaterial color="#d8b860" /></mesh>)}
    {/* three stalls with half doors along the back */}
    {[-4.2, 0, 4.2].map((x, k) => <group key={"stall" + k} position={[x, 0, 0.9]}>
      <mesh position={[0, 1.6, -0.8]}><planeGeometry args={[3.6, 3.2, 5, 4]} /><meshBasicMaterial color="#2a1a12" /></mesh>
      {[-1.9, 1.9].map((sx) => <B key={sx} p={[sx, 1.4, -0.3]} s={[0.2, 2.8, 1.4]} c="#6a4a2e" />)}
      <B p={[0, 0.65, 0.35]} s={[3.6, 1.3, 0.12]} c="#8a6a4a" />
      <B p={[0, 0.65, 0.42]} s={[3.4, 0.1, 0.02]} c="#4a3424" e={false} rot={[0, 0, 0.35]} /><B p={[0, 0.65, 0.42]} s={[3.4, 0.1, 0.02]} c="#4a3424" e={false} rot={[0, 0, -0.35]} />
      <B p={[0, 2.9, 0.3]} s={[3.8, 0.2, 0.2]} c="#4a2e1e" />
    </group>)}
    {/* hay bales, a saddle on a rail, bridles on hooks, a lantern, a pitchfork */}
    {[[-6.6, 2.6], [-6.4, 3.6], [-6.5, 3.1, 1]].map(([x, z, up], k) => <B key={"hay" + k} p={[x, 0.3 + (up ? 0.6 : 0), z]} s={[1.0, 0.6, 0.7]} c="#d8b860" />)}
    <group position={[6.4, 0, 2.6]}><B p={[0, 0.9, 0]} s={[0.1, 0.1, 1.2]} c="#4a2e1e" /><B p={[0, 1.08, 0]} s={[0.7, 0.3, 0.6]} c="#6A2A1A" /><B p={[0, 0.45, 0.55]} s={[0.1, 0.9, 0.1]} c="#4a2e1e" /><B p={[0, 0.45, -0.55]} s={[0.1, 0.9, 0.1]} c="#4a2e1e" /></group>
    <group position={[2.1, 3.3, 0.5]}><C p={[0, 0, 0]} r={0.12} h={0.3} c="#2a2a2e" /><mesh position={[0, 0, 0.13]}><circleGeometry args={[0.08, 10]} /><meshBasicMaterial color="#ffd27a" toneMapped={false} /></mesh></group>
    <LightDecal p={[2.1, 3.0, 0.02]} size={[3, 3]} color={[255, 200, 120]} strength={(0.3 + 0.03 * Math.sin(t * 7)) * dk} kind="cone" />
    <B p={[-5.6, 1.2, 4.6]} s={[0.05, 2.4, 0.05]} c="#6a4a2e" rot={[0, 0, 0.2]} />
  </InkW.Provider>
); };

/** stall door tops (for drawing horse heads over the half doors): world points */
export const STALLS: V3[] = [[-4.2, 1.3, 1.3], [0, 1.3, 1.3], [4.2, 1.3, 1.3]];
