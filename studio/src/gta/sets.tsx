import React from "react";
import { Bx, Cy, Sph, Plane, Sky, Cloud, Palm, Deco, Car, Ocean, Glow, ctex, signTex, rnd, INK, V3 } from "./kit3d";

type Cam = { pos: V3; look: V3; fov?: number };
const Amb: React.FC = () => <ambientLight intensity={Math.PI} />;

/* ---------- shared props ---------- */
const Umbrella: React.FC<{ p: V3; c: string; c2: string }> = ({ p, c, c2 }) => (
  <group position={p}><Cy p={[0, 1.2, 0]} r={0.04} h={2.4} c="#EDE6DA" e={false} />
    {Array.from({ length: 8 }, (_, i) => <mesh key={i} position={[0, 2.35, 0]} rotation={[0, (i * Math.PI) / 4, 0]}><coneGeometry args={[1.4, 0.5, 4, 1, true, 0, Math.PI / 4]} /><meshLambertMaterial color={i % 2 ? c : c2} side={2} /></mesh>)}</group>
);
const Towel: React.FC<{ p: V3; c: string; ry?: number }> = ({ p, c, ry = 0 }) => (
  <group position={p} rotation={[0, ry, 0]}><Bx p={[0, 0.02, 0]} s={[0.9, 0.03, 1.8]} c={c} e={false} />{[-0.5, 0, 0.5].map((z) => <Bx key={z} p={[0, 0.04, z]} s={[0.9, 0.01, 0.12]} c="#FFFFFF" e={false} />)}</group>
);
const HotDogCart: React.FC<{ p: V3; ry?: number }> = ({ p, ry = 0 }) => (
  <group position={p} rotation={[0, ry, 0]}>
    <Bx p={[0, 0.75, 0]} s={[1.6, 0.8, 0.8]} c="#E85A4A" rr={0.06} /><Bx p={[0, 1.18, 0]} s={[1.6, 0.06, 0.8]} c="#D8D4DE" />
    {[-0.6, 0.6].map((x) => <Cy key={x} p={[x, 0.3, 0.3]} r={0.22} h={0.1} c="#2B2A3A" rot={[Math.PI / 2, 0, 0]} />)}
    <Umbrella p={[0, 0.2, 0]} c="#F2C84B" c2="#E85A4A" />
    <Plane p={[0, 0.8, 0.41]} s={[1.2, 0.4]} map={signTex("HOT DOGS", "#FFE07A")} basic />
  </group>
);
const Bin: React.FC<{ p: V3 }> = ({ p }) => <group position={p}><Cy p={[0, 0.45, 0]} r={0.28} r2={0.3} h={0.9} c="#3E7A6A" /><Cy p={[0, 0.92, 0]} r={0.31} h={0.06} c="#2E5A4E" /></group>;
const Lamp: React.FC<{ p: V3; on?: boolean }> = ({ p, on }) => (
  <group position={p}><Cy p={[0, 2, 0]} r={0.06} h={4} c="#2E2A40" e={false} /><Bx p={[0.3, 4, 0]} s={[0.7, 0.08, 0.08]} c="#2E2A40" e={false} /><Sph p={[0.6, 3.9, 0]} r={0.16} c={on ? "#FFE6A8" : "#E8E4F0"} />{on && <Glow p={[0.6, 3.9, 0]} s={2.6} c="#FFD88A" o={0.7} />}</group>
);
const Bird: React.FC<{ p: V3; t: number; c?: string }> = ({ p, t, c = "#F4F0F6" }) => (
  <group position={[p[0] + Math.sin(t * 0.4 + p[2]) * 2, p[1] + Math.sin(t * 2 + p[0]) * 0.3, p[2]]}>{[-1, 1].map((sd) => <mesh key={sd} position={[sd * 0.25, 0, 0]} rotation={[0, 0, sd * (0.3 + 0.4 * Math.sin(t * 9 + p[0]))]}><boxGeometry args={[0.5, 0.04, 0.16]} /><meshBasicMaterial color={c} /></mesh>)}</group>
);

/* ---------- 1. BEACH (Vice City, orange morning sky) ---------- */
export const Beach: React.FC<{ t: number }> = ({ t }) => (
  <>
    <Amb /><Sky top="#5A6FC8" mid="#F59A6A" bot="#FFD49A" sun={[30, 8, -90]} sunC="#FFE2A0" />
    {[[-40, 22, -80, 3], [10, 26, -90, 4], [55, 20, -70, 2.6], [-15, 30, -100, 3.5]].map(([x, y, z, s], i) => <Cloud key={i} p={[x, y, z]} s={s} c={i % 2 ? "#FFD2C0" : "#FFC2B8"} />)}
    <Ocean t={t} p={[0, 0.02, -60]} d={110} c1="#3E9CC0" c2="#8ED8DC" />
    <Bx p={[0, -0.1, 14]} s={[200, 0.2, 40]} c="#F2D7A8" e={false} />
    <Bx p={[0, 0.0, -5.2]} s={[200, 0.05, 1.2]} c="#FFF4E6" e={false} />
    {Array.from({ length: 30 }, (_, i) => <Sph key={"sh" + i} p={[-30 + rnd(i) * 60, 0.03, -2 + rnd(i + 9) * 18]} r={0.06 + rnd(i + 3) * 0.06} c={rnd(i + 4) > 0.5 ? "#E8C49A" : "#F4E2C8"} s={[1, 0.4, 1]} />)}
    {/* boardwalk + skyline behind */}
    <Bx p={[0, 0.15, 18]} s={[120, 0.3, 3]} c="#C89A6E" />
    {Array.from({ length: 40 }, (_, i) => <Bx key={"pl" + i} p={[-60 + i * 3, 0.31, 18]} s={[0.06, 0.02, 3]} c="#9A7652" e={false} />)}
    {[["#F7B6C8", "#5FD6C8", -26, "OCEAN"], ["#F7E2A0", "#E86A8A", -12, ""], ["#BFE6E0", "#F28A5A", 4, "HOTEL"], ["#E6C8F2", "#4AB8E0", 18, ""], ["#FFD0B0", "#5FD6C8", 32, "VICE"]].map(([c, b, x, sg], i) =>
      <Deco key={i} p={[x as number, 0, 26]} ry={Math.PI} w={12} h={10 + (i % 3) * 4} c={c as string} band={b as string} neon={b as string} seed={i} sign={(sg as string) || undefined} />)}
    {[-30, -20, -9, 0, 9, 20, 30].map((x, i) => <Palm key={i} p={[x, 0, 15 + (i % 2) * 2]} h={6 + rnd(i) * 2} seed={i + 1} t={t} />)}
    {/* lifeguard tower */}
    <group position={[9, 0, 4]}>{[[-0.8, -0.8], [0.8, -0.8], [-0.8, 0.8], [0.8, 0.8]].map(([x, z], i) => <Bx key={i} p={[x, 1.2, z]} s={[0.15, 2.4, 0.15]} c="#F4F0F0" />)}
      <Bx p={[0, 2.8, 0]} s={[2.2, 1.4, 2.2]} c="#5FC8D8" rr={0.08} /><Bx p={[0, 3.6, 0]} s={[2.6, 0.2, 2.6]} c="#E85A4A" /><Bx p={[0, 2.9, 1.11]} s={[1.4, 0.7, 0.04]} c="#2A3550" e={false} />
      <Bx p={[0, 1.2, 1.6]} s={[1, 0.06, 1.8]} r={[0.9, 0, 0]} c="#F4F0F0" /></group>
    {[[-6, 2, "#E85A4A", "#FFFFFF"], [-2, 5, "#5FD6C8", "#F2C84B"], [4, 1.5, "#F28AB8", "#FFFFFF"], [14, 3, "#F2C84B", "#5FD6C8"]].map(([x, z, c, c2], i) => <group key={i}><Umbrella p={[x as number, 0, z as number]} c={c as string} c2={c2 as string} /><Towel p={[(x as number) + 1.1, 0, (z as number) + 0.4]} c={c2 === "#FFFFFF" ? (c as string) : (c2 as string)} ry={0.2 * i} /></group>)}
    <HotDogCart p={[-9, 0, 10]} ry={0.3} /><Bin p={[-6.5, 0, 11]} /><Bin p={[5, 0, 12]} />
    {/* pier on the right */}
    <Bx p={[26, 1.2, -18]} s={[3, 0.3, 40]} c="#B88A5E" />{Array.from({ length: 10 }, (_, i) => <Cy key={i} p={[26 + ((i % 2) * 2 - 1) * 1.3, 0.6, -2 - i * 4]} r={0.15} h={1.4} c="#7A5A3A" e={false} />)}
    {[0, 1, 2, 3].map((i) => <Bird key={i} p={[-10 + i * 7, 9 + i, -20 - i * 5]} t={t + i} />)}
    {/* sandcastle + bucket */}
    <group position={[-3.5, 0, 6.5]}><Cy p={[0, 0.25, 0]} r={0.5} h={0.5} c="#E8C894" /><Cy p={[0, 0.65, 0]} r={0.32} h={0.4} c="#E8C894" />{[0, 1, 2, 3].map((i) => <Cy key={i} p={[Math.cos(i * 1.57) * 0.45, 0.6, Math.sin(i * 1.57) * 0.45]} r={0.12} h={0.3} c="#E2BE88" />)}</group>
    <group position={[-2.6, 0, 7]}><Cy p={[0, 0.18, 0]} r={0.16} r2={0.2} h={0.36} c="#F25A8A" /></group>
  </>
);
export const BEACH_CAMS: Record<string, Cam> = {
  wakeTop: { pos: [0.4, 3.2, 6.8], look: [0, 0, 5.2], fov: 38 },
  wide: { pos: [-6, 2.4, -6], look: [2, 1.4, 12], fov: 46 },
  med: { pos: [1.8, 1.4, 1.5], look: [0, 1.2, 6], fov: 34 },
  close: { pos: [0.7, 1.3, 3.2], look: [0, 1.25, 6], fov: 28 },
  ocean: { pos: [0, 1.6, 12], look: [0, 1.6, -10], fov: 42 },
  low: { pos: [2, 0.4, 1], look: [-1, 1.6, 8], fov: 40 },
};

/* ---------- 2. OCEAN DRIVE (street, day or night) ---------- */
export const OceanDrive: React.FC<{ t: number; night?: boolean; chase?: boolean }> = ({ t, night, chase }) => (
  <>
    <Amb />{night ? <Sky top="#141238" mid="#3A2A6A" bot="#B04A8A" /> : <Sky top="#6A8AE0" mid="#F0A07A" bot="#FFD8A8" sun={[-40, 18, -80]} />}
    <Bx p={[0, -0.05, 0]} s={[16, 0.1, 400]} c={night ? "#2A2840" : "#4A4860"} e={false} />
    {Array.from({ length: 60 }, (_, i) => <Bx key={"ln" + i} p={[0, 0.01, -150 + i * 5]} s={[0.15, 0.02, 2.2]} c="#F2E6B0" e={false} />)}
    {[-1, 1].map((sd) => <Bx key={"sw" + sd} p={[sd * 10, 0.08, 0]} s={[4, 0.16, 400]} c={night ? "#5A5478" : "#D8CDE0"} e={false} />)}
    {Array.from({ length: 14 }, (_, i) => { const z = -120 + i * 18, pal = [["#F7B6C8", "#5FD6C8"], ["#BFE6E0", "#F28A5A"], ["#F7E2A0", "#E86A8A"], ["#E6C8F2", "#4AB8E0"], ["#FFD0B0", "#5FD6C8"]][i % 5];
      return <group key={i}>
        <Deco p={[-17, 0, z]} ry={Math.PI / 2} w={14} h={9 + (i % 3) * 4} c={pal[0]} band={pal[1]} neon={pal[1]} night={night} seed={i} sign={i % 3 === 0 ? ["CAFE", "HOTEL", "DINER", "CLUB", "MOTEL"][i % 5] : undefined} />
        <Deco p={[17, 0, z + 9]} ry={-Math.PI / 2} w={14} h={8 + ((i + 1) % 3) * 4} c={pal[(i + 1) % 2]} band={pal[i % 2]} neon={pal[0]} night={night} seed={i + 40} /></group>; })}
    {Array.from({ length: 16 }, (_, i) => <Palm key={"p" + i} p={[(i % 2 ? 1 : -1) * 9.2, 0.16, -120 + i * 16]} h={7} seed={i + 3} t={t} />)}
    {Array.from({ length: 8 }, (_, i) => <Lamp key={"l" + i} p={[(i % 2 ? -1 : 1) * 8.6, 0.16, -100 + i * 25]} on={night} />)}
    {!chase && [["#E85A4A", -5.2, 8], ["#5FD6C8", -5.2, -6], ["#F2C84B", 5.2, 2], ["#B48FCB", 5.2, -14]].map(([c, x, z], i) => <Car key={i} p={[x as number, 0, z as number]} c={c as string} kind={i === 2 ? "taxi" : "sedan"} />)}
    {/* fruit stand + quikmart front */}
    <group position={[7.6, 0.16, 12]}><Bx p={[0, 0.5, 0]} s={[2.4, 1, 1]} c="#9A7652" />{Array.from({ length: 18 }, (_, i) => <Sph key={i} p={[-1 + (i % 6) * 0.4, 1.1, -0.3 + Math.floor(i / 6) * 0.3]} r={0.14} c={["#F2A03A", "#F2C84B", "#E85A4A"][i % 3]} />)}
      <Bx p={[0, 2, 0]} s={[2.8, 0.1, 1.4]} c="#5FD6C8" /></group>
    <group position={[12, 0.16, 20]} rotation={[0, -Math.PI / 2, 0]}><Bx p={[0, 2, 0]} s={[8, 4, 0.3]} c="#E8E4F0" /><Bx p={[0, 1.3, 0.2]} s={[6, 2.2, 0.06]} c={night ? "#FFE8B8" : "#8FC6D8"} emissive={night} /><Plane p={[0, 3.4, 0.2]} s={[5, 0.9]} map={signTex("QUIKMART", "#5FFFB0")} basic /></group>
    {/* billboard + ramp */}
    <group position={[-12, 0, -40]}><Cy p={[0, 4, 0]} r={0.2} h={8} c="#3A3550" /><Bx p={[0, 8.5, 0]} s={[10, 4, 0.3]} c="#F2E6D8" /><Plane p={[0, 8.5, 0.2]} s={[9.4, 3.4]} map={billTex()} basic /></group>
    <Bx p={[-3, 0.6, -55]} s={[3, 0.15, 5]} r={[-0.25, 0, 0]} c="#C8C0D8" />
    {night && Array.from({ length: 12 }, (_, i) => <Glow key={"ng" + i} p={[(i % 2 ? -1 : 1) * 10, 3.5, -110 + i * 20]} s={7} c={["#FF5FA8", "#5FD6FF", "#B47AFF"][i % 3]} o={0.35} />)}
  </>
);
const billTex = () => ctex("bill", 512, 192, (g, w, h) => { const l = g.createLinearGradient(0, 0, w, 0); l.addColorStop(0, "#FF7AA8"); l.addColorStop(1, "#7AD8FF"); g.fillStyle = l; g.fillRect(0, 0, w, h); g.font = "bold 70px Poppins, sans-serif"; g.fillStyle = "#FFFFFF"; g.textAlign = "center"; g.fillText("SUN • FUN • VICE", w / 2, h / 2 + 24); });
export const DRIVE_CAMS: Record<string, Cam> = {
  wide: { pos: [3, 3, 30], look: [0, 2.5, -10], fov: 44 },
  side: { pos: [-6.5, 1.5, 14], look: [4, 1.4, 12], fov: 36 },
  store: { pos: [5, 1.6, 24], look: [11, 1.6, 20], fov: 40 },
  scooter: { pos: [-3, 1.3, 8], look: [3, 1.2, 3], fov: 36 },
  cop: { pos: [1.5, 1.6, 9], look: [3.5, 1.5, 4], fov: 30 },
  ramp: { pos: [6, 2, -30], look: [-3, 2, -55], fov: 42 },
  chase: { pos: [0, 2.6, 14], look: [0, 1.4, -6], fov: 50 },
  aerial: { pos: [0, 30, 30], look: [0, 0, -10], fov: 45 },
};

/* ---------- 3. TAXI INTERIOR (coast scrolling past) ---------- */
export const TaxiInside: React.FC<{ t: number; night?: boolean }> = ({ t, night }) => (
  <>
    <Amb />{night ? <Sky top="#141238" mid="#3A2A6A" bot="#C05A8A" /> : <Sky top="#6A8AE0" mid="#F0A07A" bot="#FFD8A8" />}
    {/* outside: palms + buildings scrolling */}
    {Array.from({ length: 10 }, (_, i) => { const z = ((i * 9 + t * 14) % 90) - 60; return <group key={i}><Palm p={[-9, 0, -z]} h={6} seed={i} t={t} /><Deco p={[-18, 0, -z]} ry={Math.PI / 2} w={8} h={8 + (i % 3) * 3} c={["#F7B6C8", "#BFE6E0", "#F7E2A0"][i % 3]} band="#5FD6C8" night={night} seed={i} neon="#FF5FA8" /></group>; })}
    {night && <Ocean t={t} p={[30, -0.2, 0]} w={60} d={200} c1="#1E2A5A" c2="#4A3A8A" />}
    {/* cab interior */}
    <Bx p={[0, 0.25, 0]} s={[2, 0.2, 3]} c="#2B2838" e={false} />
    <Bx p={[0, 0.95, -1.15]} s={[1.9, 0.5, 0.7]} c="#3A3548" rr={0.12} />
    <Cy p={[-0.45, 1.2, -0.85]} r={0.2} h={0.04} c="#1E1C28" rot={[1.2, 0, 0]} />
    <Bx p={[0.4, 1.25, -1.0]} s={[0.36, 0.18, 0.12]} c="#1A1A22" /><Plane p={[0.4, 1.25, -0.935]} s={[0.3, 0.12]} map={signTex("$ 42.50", "#FF5A5A")} basic />
    <group position={[0.1, 1.27, -1.05]}><Cy p={[0, 0.05, 0]} r={0.03} h={0.1} c="#F2C84B" /><Sph p={[0, 0.16 + Math.sin(t * 8) * 0.01, 0]} r={0.06} c="#E8C4A8" /></group>
    {[-0.5, 0.5].map((x) => <Bx key={x} p={[x, 0.75, 0.05]} s={[0.8, 0.9, 0.25]} c="#6A4A3A" rr={0.1} />)}
    <Bx p={[0, 0.6, 0.9]} s={[1.9, 0.5, 0.8]} c="#6A4A3A" rr={0.12} />
    <Bx p={[0, 1.95, 0]} s={[2, 0.08, 3]} c="#3A3548" e={false} />
    {[-1, 1].map((sd) => <Bx key={sd} p={[sd * 1, 1.0, 0]} s={[0.06, 0.6, 3]} c="#F2C84B" e={false} />)}
    <Bx p={[0, 1.5, -0.4]} s={[0.25, 0.06, 0.04]} c="#2A2838" />
    {night && <Glow p={[0.4, 1.25, -0.9]} s={0.5} c="#FF5A5A" o={0.6} />}
  </>
);
export const TAXI_CAMS: Record<string, Cam> = {
  back: { pos: [0.35, 1.45, 1.4], look: [-0.3, 1.25, -1], fov: 46 },
  dash: { pos: [0.3, 1.35, -0.75], look: [-0.25, 1.3, 0.6], fov: 50 },
  side: { pos: [0.85, 1.4, 0.2], look: [-1.5, 1.3, -0.4], fov: 46 },
};

/* ---------- 4. QUIKMART (store interior) ---------- */
export const Store: React.FC<{ t: number; flicker?: boolean }> = ({ t, flicker = true }) => {
  const on = !flicker || Math.floor(t * 30) % 47 > 2;
  return (
    <>
      <Amb />
      <Bx p={[0, 1.6, -0.1]} s={[14, 3.4, 0.2]} c="#E6E0EC" e={false} /><Bx p={[-6.5, 1.6, 4]} s={[0.2, 3.4, 9]} c="#DCD4E4" e={false} /><Bx p={[6.5, 1.6, 4]} s={[0.2, 3.4, 9]} c="#DCD4E4" e={false} />
      <mesh position={[0, 0, 4]} rotation={[-Math.PI / 2, 0, 0]}><planeGeometry args={[14, 9]} /><meshLambertMaterial map={ctex("tiles", 128, 128, (g) => { for (let i = 0; i < 4; i++) for (let j = 0; j < 4; j++) { g.fillStyle = (i + j) % 2 ? "#CFC6D8" : "#E8E2EE"; g.fillRect(i * 32, j * 32, 32, 32); } }, [7, 4.5])} /></mesh>
      <Bx p={[0, 3.3, 4]} s={[14, 0.1, 9]} c="#D0C8DA" e={false} />
      {[-3, 0, 3].map((x) => <group key={x}><Bx p={[x, 3.2, 3]} s={[1.6, 0.06, 0.3]} c={on ? "#FFFFFF" : "#B8B0C8"} emissive={on} />{on && <Glow p={[x, 3.0, 3]} s={2.2} c="#F4F8FF" o={0.35} />}</group>)}
      {/* fridges on the back wall */}
      {Array.from({ length: 5 }, (_, i) => <group key={"f" + i} position={[-5 + i * 1.3, 0, 0.35]}><Bx p={[0, 1.2, 0]} s={[1.2, 2.4, 0.6]} c="#3A4060" />
        <Bx p={[0, 1.25, 0.31]} s={[1.05, 2.1, 0.02]} c="#9FE6FF" emissive e={false} />
        {Array.from({ length: 12 }, (_, k) => <Cy key={k} p={[-0.4 + (k % 4) * 0.27, 0.45 + Math.floor(k / 4) * 0.65, 0.2]} r={0.07} h={0.28} c={["#E85A4A", "#5FD6C8", "#F2C84B", "#7A5AE0"][(k + i) % 4]} e={false} />)}</group>)}
      {/* shelves with products */}
      {[-3, 0.2].map((x, si) => <group key={"s" + si} position={[x, 0, 3.8]}>
        <Bx p={[0, 0.85, 0]} s={[2.6, 1.7, 0.8]} c="#B8B0C8" />
        {[0.45, 0.95, 1.45].map((y) => Array.from({ length: 9 }, (_, k) => <Bx key={y + "-" + k} p={[-1.1 + k * 0.27, y + 0.14, 0.42]} s={[0.22, 0.28, 0.12]} c={["#F25A6A", "#F2C84B", "#5FB8E8", "#7AD88A", "#F28AC8", "#FF9A4A"][(k + si * 2 + Math.round(y * 10)) % 6]} e={INK} />))}
      </group>)}
      {/* counter + register + lottery + cctv */}
      <Bx p={[4.2, 0.55, 5]} s={[2.6, 1.1, 1]} c="#5E7FA0" rr={0.04} /><Bx p={[4.2, 1.12, 5]} s={[2.8, 0.06, 1.2]} c="#D8D0E4" />
      <Bx p={[3.7, 1.32, 4.9]} s={[0.6, 0.34, 0.45]} c="#2A2838" rr={0.04} /><Bx p={[3.7, 1.42, 5.12]} s={[0.4, 0.14, 0.02]} c="#7CFFB0" emissive e={false} />
      <Bx p={[4.9, 1.35, 5.2]} s={[0.6, 0.4, 0.2]} c="#F2C84B" /><Plane p={[4.9, 1.35, 5.31]} s={[0.5, 0.3]} map={signTex("LOTTO", "#E85A4A")} basic />
      <Bx p={[5.3, 1.6, 4.6]} s={[0.12, 0.35, 0.3]} c="#E85A4A" /><Bx p={[5.3, 1.6, 4.4]} s={[0.4, 0.06, 0.06]} c="#3A3548" />
      <group position={[6.2, 3, 7.5]} rotation={[0.4, -0.7, 0]}><Bx p={[0, 0, 0]} s={[0.24, 0.18, 0.4]} c="#E8E4F0" /><Sph p={[0, 0, -0.22]} r={0.06} c="#1A1A22" /><Sph p={[0.08, 0.05, -0.2]} r={0.02} c={Math.floor(t * 2) % 2 ? "#FF3A3A" : "#4A1A1A"} /></group>
      <Bx p={[2.8, 0.25, 6.6]} s={[0.6, 0.5, 0.5]} c="#9A7652" />{/* Mia's crate */}
      <Plane p={[0, 2.6, 0.02]} s={[4, 0.7]} map={signTex("QUIKMART", "#5FFFB0")} basic />
      <Bx p={[-5.5, 1.3, 8.4]} s={[1.6, 2.6, 0.08]} c="#9FD8F0" emissive e={INK} />
    </>
  );
};
export const STORE_CAMS: Record<string, Cam> = {
  door: { pos: [-4.8, 1.6, 8.2], look: [2, 1.3, 4], fov: 44 },
  counter: { pos: [2, 1.5, 7.6], look: [4.3, 1.4, 4.6], fov: 34 },
  mia: { pos: [3.2, 1.55, 6.9], look: [4.4, 1.55, 4.4], fov: 28 },
  you: { pos: [4.6, 1.5, 4.2], look: [2.6, 1.45, 6.4], fov: 30 },
  crate: { pos: [1.4, 1.0, 8.6], look: [2.8, 0.8, 6.5], fov: 36 },
};

/* ---------- 5. SWAMP (airboat, mangroves, gator) ---------- */
export const Swamp: React.FC<{ t: number }> = ({ t }) => (
  <>
    <Amb /><Sky top="#7FA0D8" mid="#F4B88A" bot="#FFE0B0" sun={[20, 10, -80]} />
    <Ocean t={t * 0.3} p={[0, 0, -20]} w={200} d={160} c1="#4A7A5A" c2="#6A9A6A" />
    {Array.from({ length: 26 }, (_, i) => { const x = (i % 2 ? 1 : -1) * (6 + rnd(i) * 14), z = -60 + i * 3.6, h = 3 + rnd(i + 5) * 3;
      return <group key={i} position={[x, 0, z]}>{[0, 1, 2, 3].map((k) => <Cy key={k} p={[Math.cos(k * 1.6) * 0.5, 0.5, Math.sin(k * 1.6) * 0.5]} r={0.05} h={1.2} c="#6A5038" rot={[Math.sin(k) * 0.4, 0, Math.cos(k) * 0.4]} e={false} />)}
        <Cy p={[0, h / 2 + 0.8, 0]} r={0.16} h={h} c="#7A5A3A" e={false} />{[0, 1, 2].map((k) => <Sph key={k} p={[Math.cos(k * 2.1) * 1.2, h + 0.8, Math.sin(k * 2.1) * 1.2]} r={1.5} c={k % 2 ? "#4E8A4A" : "#5E9A52"} s={[1, 0.6, 1]} />)}</group>; })}
    {[0, 1, 2, 3, 4].map((i) => <Bird key={i} p={[-8 + i * 4, 6 + i * 0.6, -30 - i * 4]} t={t + i} c="#F49AB8" />)}
    {/* airboat */}
    <group position={[0, 0, 4]}><Bx p={[0, 0.25, 0]} s={[2.6, 0.5, 5]} c="#E8E4F0" rr={0.1} /><Bx p={[0, 0.55, 0]} s={[2.3, 0.1, 4.6]} c="#B8B0C8" e={false} />
      <Bx p={[0, 1.6, -1.6]} s={[1, 1.6, 0.6]} c="#3A3548" /><Cy p={[0, 1.8, -2.1]} r={1.1} h={0.12} c="#5E5878" rot={[Math.PI / 2, 0, 0]} />
      <group position={[0, 1.8, -2.25]} rotation={[0, 0, t * 30]}>{[0, 1].map((k) => <Bx key={k} p={[0, 0, 0]} r={[0, 0, k * Math.PI / 2]} s={[1.9, 0.14, 0.04]} c="#2A2838" />)}</group>
      <Bx p={[0, 1.2, 0.4]} s={[0.6, 0.6, 0.6]} c="#3A6A9A" /></group>
    {/* gator with a tiny health bar */}
    <group position={[2.4, 0.05, 6.5]} rotation={[0, -0.6, 0]}><Bx p={[0, 0.08, 0]} s={[0.7, 0.2, 2]} c="#4E7A3E" rr={0.08} />{[-0.18, 0.18].map((x) => <Sph key={x} p={[x, 0.22, 0.7]} r={0.09} c="#F2E6A0" />)}
      <Bx p={[0, 0.65, 0.3]} s={[0.6, 0.08, 0.02]} c="#1C1838" e={false} /><Bx p={[-0.02, 0.65, 0.31]} s={[0.54, 0.05, 0.02]} c="#E85A4A" emissive e={false} /></group>
    {/* bait / lotto / wedding dress shack */}
    <group position={[-9, 0, -14]} rotation={[0, 0.5, 0]}><Bx p={[0, 0.4, 0]} s={[7, 0.3, 5]} c="#8A6A4A" /><Bx p={[0, 2.2, 0]} s={[6, 3.4, 4]} c="#C8B8A0" /><Bx p={[0, 4.1, 0]} s={[6.8, 0.3, 4.8]} r={[0, 0, 0.05]} c="#7A4A3A" />
      <Plane p={[0, 3.3, 2.02]} s={[5, 0.8]} map={signTex("BAIT • LOTTO • BRIDAL", "#FFE07A")} basic /><Bx p={[-1.5, 1.6, 2.02]} s={[1.4, 1.8, 0.04]} c="#F4F0F6" e={INK} /></group>
  </>
);
export const SWAMP_CAMS: Record<string, Cam> = {
  wide: { pos: [5, 3, 16], look: [0, 1, 0], fov: 46 },
  boat: { pos: [1.6, 1.8, 8.5], look: [0, 1.4, 3.5], fov: 36 },
  gator: { pos: [0.8, 1.3, 4.6], look: [2.4, 0.3, 6.5], fov: 32 },
  shack: { pos: [-2, 2, 2], look: [-9, 2, -14], fov: 40 },
};

/* ---------- 6. TONY'S HIDEOUT (mini-golf back room) ---------- */
export const Hideout: React.FC<{ t: number }> = ({ t }) => (
  <>
    <Amb />
    <Bx p={[0, 1.7, -0.1]} s={[10, 3.6, 0.2]} c="#5A3A5A" e={false} /><Bx p={[-5, 1.7, 3]} s={[0.2, 3.6, 6.5]} c="#4A3050" e={false} /><Bx p={[5, 1.7, 3]} s={[0.2, 3.6, 6.5]} c="#4A3050" e={false} />
    <mesh position={[0, 0, 3]} rotation={[-Math.PI / 2, 0, 0]}><planeGeometry args={[10, 6.5]} /><meshLambertMaterial color="#3E8A5A" /></mesh>
    {/* napkin plans pinned on the wall, each ends in "Tony on a jet ski" */}
    {Array.from({ length: 14 }, (_, i) => <group key={i} position={[-4 + (i % 7) * 1.3, 1.6 + Math.floor(i / 7) * 1.1, 0.02]} rotation={[0, 0, (rnd(i) - 0.5) * 0.3]}>
      <Plane p={[0, 0, 0]} s={[0.9, 0.9]} map={napkinTex(i)} basic /><Sph p={[0, 0.4, 0.02]} r={0.04} c="#E85A4A" /></group>)}
    <Plane p={[0, 3.1, 0.03]} s={[3, 0.7]} map={signTex("TONY'S MINI GOLF", "#FF7AC8")} basic />
    <Glow p={[0, 3.1, 0.3]} s={3.5} c="#FF7AC8" o={0.4} />
    {/* table with shrimp trophy, golf clubs, windmill obstacle */}
    <Bx p={[0, 0.75, 2.6]} s={[2.4, 0.1, 1.2]} c="#8A5A3A" />{[[-1, 2.2], [1, 2.2], [-1, 3], [1, 3]].map(([x, z], i) => <Bx key={i} p={[x, 0.37, z]} s={[0.08, 0.74, 0.08]} c="#6A4A2A" />)}
    <group position={[0.4, 0.8, 2.6]}><Cy p={[0, 0.25, 0]} r={0.12} r2={0.22} h={0.4} c="#F2C84B" /><Cy p={[0, 0.02, 0]} r={0.14} h={0.06} c="#C89A3A" />{[0, 1, 2, 3, 4].map((k) => <mesh key={k} position={[Math.cos(k) * 0.12, 0.47, Math.sin(k) * 0.12]} rotation={[0, k, 0.6]}><torusGeometry args={[0.05, 0.022, 6, 12, 4]} /><meshLambertMaterial color="#F28A6A" /></mesh>)}</group>
    {Array.from({ length: 5 }, (_, i) => <Cy key={i} p={[4.4, 0.6, 1 + i * 0.25]} r={0.02} h={1.2} c="#B8B0C8" rot={[0, 0, 0.15]} e={false} />)}
    <group position={[-3.4, 0, 4]}><Bx p={[0, 1, 0]} s={[1, 2, 1]} c="#E85A4A" /><Bx p={[0, 2.3, 0]} s={[1.3, 0.6, 1.3]} c="#F4F0F6" r={[0, 0.785, 0]} /><group position={[0, 1.6, 0.55]} rotation={[0, 0, t * 1.5]}>{[0, 1].map((k) => <Bx key={k} p={[0, 0, 0]} r={[0, 0, k * Math.PI / 2]} s={[2, 0.2, 0.05]} c="#F2C84B" />)}</group></group>
  </>
);
const napkinTex = (i: number) => ctex("napkin" + (i % 5), 128, 128, (g) => { g.fillStyle = "#F7F2EA"; g.fillRect(0, 0, 128, 128); g.strokeStyle = "#3A3A6A"; g.lineWidth = 3; for (let k = 0; k < 4; k++) { g.beginPath(); g.moveTo(10, 20 + k * 18); g.lineTo(60 + ((k * 31 + i * 17) % 50), 20 + k * 18); g.stroke(); }
  g.beginPath(); g.ellipse(80, 98, 26, 10, 0, 0, 7); g.stroke(); g.beginPath(); g.arc(80, 78, 9, 0, 7); g.stroke(); g.fillStyle = "#E85A4A"; g.font = "bold 14px sans-serif"; g.fillText("$$$", 20, 110); });
export const HIDEOUT_CAMS: Record<string, Cam> = {
  wide: { pos: [2.5, 1.9, 6.5], look: [-0.5, 1.5, 1], fov: 46 },
  tony: { pos: [-0.6, 1.6, 4.4], look: [0.6, 1.6, 2.0], fov: 30 },
  you: { pos: [1.2, 1.55, 1.4], look: [-0.6, 1.45, 4.0], fov: 32 },
  wall: { pos: [0, 2, 3], look: [0, 2, 0], fov: 40 },
};

/* ---------- 7. YACHT PARTY (night) ---------- */
export const Yacht: React.FC<{ t: number; alarm?: boolean }> = ({ t, alarm }) => (
  <>
    <Amb /><Sky top="#0E0C2E" mid="#2A2060" bot="#7A3A8A" />
    <Ocean t={t} p={[0, -0.6, 0]} w={300} d={300} c1="#141A48" c2="#2A2A6A" />
    {Array.from({ length: 12 }, (_, i) => <Deco key={i} p={[-60 + i * 11, -0.6, -70]} w={9} h={14 + (i % 4) * 6} c="#2A2850" band="#5FD6C8" night seed={i} neon={["#FF5FA8", "#5FD6FF", "#B47AFF"][i % 3]} />)}
    <Bx p={[0, -0.25, 0]} s={[10, 0.6, 22]} c="#F4F0F6" rr={0.3} />
    <mesh position={[0, 0.06, 0]} rotation={[-Math.PI / 2, 0, 0]}><planeGeometry args={[9.4, 21]} /><meshLambertMaterial map={ctex("deck", 64, 256, (g) => { g.fillStyle = "#B88A5E"; g.fillRect(0, 0, 64, 256); g.strokeStyle = "#8A643E"; for (let x = 0; x < 64; x += 8) { g.beginPath(); g.moveTo(x, 0); g.lineTo(x, 256); g.stroke(); } }, [6, 4])} /></mesh>
    {[-1, 1].map((sd) => <Bx key={sd} p={[sd * 4.8, 0.6, 0]} s={[0.06, 1, 21]} c="#E8E4F0" e={false} />)}
    {/* pool + string lights + DJ */}
    <Bx p={[0, 0.08, 3]} s={[3.6, 0.06, 5]} c="#5FE6F0" emissive /><Glow p={[0, 0.5, 3]} s={6} c="#5FE6F0" o={0.35} />
    {Array.from({ length: 24 }, (_, i) => { const z = -10 + i * 0.9, y = 3 + Math.sin(i * 0.5) * 0.15; return <group key={i}>{[-1, 1].map((sd) => <group key={sd}><Sph p={[sd * 4.6, y, z]} r={0.08} c={["#FFE07A", "#FF7AC8", "#7AE0FF"][i % 3]} /><Glow p={[sd * 4.6, y, z]} s={0.6} c={["#FFE07A", "#FF7AC8", "#7AE0FF"][i % 3]} o={0.6} /></group>)}</group>; })}
    <group position={[0, 0, -6]}><Bx p={[0, 0.6, 0]} s={[2.4, 1.2, 0.8]} c="#2A2838" /><Bx p={[0, 1.22, 0]} s={[2.2, 0.06, 0.6]} c="#5FD6FF" emissive />{[-0.6, 0.6].map((x) => <Cy key={x} p={[x, 1.27, 0]} r={0.2} h={0.03} c="#1A1A22" />)}
      {[-1.6, 1.6].map((x) => <Bx key={x} p={[x, 0.9, 0]} s={[0.6, 1.8, 0.6]} c="#1E1C28" />)}</group>
    {/* golden flamingo on a pedestal */}
    <group position={[2.6, 0, -3]}><Cy p={[0, 0.55, 0]} r={0.35} h={1.1} c="#F4F0F6" /><Cy p={[0, 1.4, 0]} r={0.02} h={0.6} c="#F2C84B" e={false} />
      <Sph p={[0, 1.95, 0]} r={0.32} c="#F2C84B" s={[1.3, 0.9, 0.8]} /><mesh position={[0.25, 2.35, 0]} rotation={[0, 0, -0.4]}><torusGeometry args={[0.22, 0.05, 8, 16, Math.PI * 1.2]} /><meshLambertMaterial color="#F2C84B" /></mesh>
      <Sph p={[0.22, 2.58, 0]} r={0.09} c="#F2C84B" /><Glow p={[0, 2, 0]} s={2.2} c="#FFE07A" o={0.5} /></group>
    {alarm && <Glow p={[0, 3.5, -2]} s={18} c="#FF3A5A" o={0.25 + 0.25 * Math.sin(t * 12)} />}
  </>
);
export const YACHT_CAMS: Record<string, Cam> = {
  wide: { pos: [6, 4, 13], look: [0, 1, -2], fov: 46 },
  flamingo: { pos: [1, 1.9, 0.2], look: [2.6, 2, -3], fov: 32 },
  party: { pos: [-3, 1.6, 6], look: [1, 1.4, -2], fov: 40 },
  alarm: { pos: [3, 2.2, 5], look: [-1, 1.5, -3], fov: 44 },
};

/* ---------- 8. HOSPITAL (front + lobby) ---------- */
export const Hospital: React.FC<{ t: number; inside?: boolean }> = ({ t, inside }) => inside ? (
  <>
    <Amb />
    <Bx p={[0, 1.7, -0.1]} s={[12, 3.4, 0.2]} c="#E4ECF0" e={false} /><Bx p={[-6, 1.7, 3]} s={[0.2, 3.4, 7]} c="#D8E4EA" e={false} />
    <mesh position={[0, 0, 3]} rotation={[-Math.PI / 2, 0, 0]}><planeGeometry args={[12, 7]} /><meshLambertMaterial color="#C8D8DE" /></mesh>
    <Bx p={[1, 0.6, 1.4]} s={[3.4, 1.2, 0.9]} c="#5FA8C0" rr={0.05} /><Bx p={[1, 1.22, 1.4]} s={[3.6, 0.06, 1.1]} c="#EEF4F6" />
    <Bx p={[1.6, 1.45, 1.3]} s={[0.5, 0.36, 0.05]} c="#2A3550" /><Plane p={[0, 2.8, 0.02]} s={[3, 0.6]} map={signTex("RECEPTION", "#5FD6C8")} basic />
    {Array.from({ length: 6 }, (_, i) => <group key={i} position={[-4.5 + (i % 3) * 1, 0, 4 + Math.floor(i / 3) * 1.6]}><Bx p={[0, 0.45, 0]} s={[0.8, 0.1, 0.7]} c="#5FA8C0" /><Bx p={[0, 0.8, -0.32]} s={[0.8, 0.7, 0.08]} c="#5FA8C0" /><Bx p={[0, 0.2, 0]} s={[0.06, 0.4, 0.06]} c="#3A4060" e={false} /></group>)}
    <Bx p={[-1, 0.01, 4.8]} s={[1.6, 0.01, 1.2]} c="#E8F6FA" e={false} />{/* the wet spot */}
    <Bx p={[-1.3, 0.35, 4.5]} s={[0.5, 0.7, 0.5]} c="#F2C84B" /><Plane p={[-1.3, 0.45, 4.76]} s={[0.4, 0.3]} map={signTex("WET", "#1C1838")} basic />
    <Bx p={[4.5, 1.5, 0.05]} s={[1.6, 2.6, 0.1]} c="#B8D8E8" />{[3.2, 5.8].map((x) => <Cy key={x} p={[x, 0.5, 0.6]} r={0.25} h={0.8} c="#7A5A3A" />)}
    {[3.2, 5.8].map((x) => <Sph key={"pl" + x} p={[x, 1.3, 0.6]} r={0.45} c="#5E9A52" />)}
    <Bx p={[-2, 3.3, 3]} s={[1.8, 0.06, 0.5]} c="#FFFFFF" emissive /><Bx p={[2, 3.3, 3]} s={[1.8, 0.06, 0.5]} c="#FFFFFF" emissive />
  </>
) : (
  <>
    <Amb /><Sky top="#6A8AE0" mid="#F0A07A" bot="#FFD8A8" sun={[-40, 18, -80]} />
    <Bx p={[0, -0.05, 6]} s={[60, 0.1, 30]} c="#B8B0C8" e={false} />
    <Bx p={[0, 5, -2]} s={[24, 10, 4]} c="#F2F4F6" /><Bx p={[0, 10.3, -2]} s={[24.4, 0.6, 4.4]} c="#5FA8C0" />
    {Array.from({ length: 24 }, (_, i) => <Bx key={i} p={[-10 + (i % 8) * 2.85, 4 + Math.floor(i / 8) * 2.2, 0.02]} s={[1.6, 1.3, 0.06]} c="#8FC6D8" />)}
    <Bx p={[0, 1.4, 0.05]} s={[4, 2.8, 0.1]} c="#B8E0EE" emissive /><Bx p={[0, 3.2, 0.3]} s={[6, 0.3, 1.6]} c="#5FA8C0" />
    <Plane p={[0, 3.7, 0.12]} s={[5, 0.8]} map={signTex("VICE GENERAL", "#E85A5A")} basic />
    <group position={[0, 8.6, 0.1]}><Bx p={[0, 0, 0]} s={[1.4, 0.4, 0.1]} c="#E85A5A" emissive /><Bx p={[0, 0, 0]} s={[0.4, 1.4, 0.1]} c="#E85A5A" emissive /></group>
    {[-7, -4, 4, 7].map((x, i) => <Palm key={i} p={[x, 0, 3]} h={5} seed={i + 7} t={t} />)}
    <Car p={[-6, 0, 8]} ry={0.3} c="#F4F2F8" kind="sedan" /><Bx p={[-6, 1.8, 8]} s={[1.9, 0.2, 2]} c="#E85A5A" emissive />
    {[-2.5, 2.5].map((x) => <Bx key={x} p={[x, 0.4, 2.4]} s={[1.6, 0.8, 0.6]} c="#9A8AA8" rr={0.06} />)}
  </>
);
export const HOSP_CAMS: Record<string, Cam> = {
  front: { pos: [2, 1.6, 12], look: [0, 2.2, 0], fov: 46 },
  wake: { pos: [1.4, 1.3, 7], look: [0, 1.1, 4], fov: 34 },
  lobby: { pos: [4, 1.8, 7.8], look: [-1, 1.2, 2.5], fov: 46 },
  mop: { pos: [0.6, 1.3, 7], look: [-1.1, 0.9, 4.6], fov: 32 },
  desk: { pos: [3.2, 1.5, 4.6], look: [1, 1.5, 1.6], fov: 34 },
};

/* ---------- 9. LIMO INTERIOR (chase) ---------- */
export const LimoInside: React.FC<{ t: number }> = ({ t }) => (
  <>
    <Amb /><Sky top="#141238" mid="#3A2A6A" bot="#C05A8A" />
    {Array.from({ length: 10 }, (_, i) => { const z = ((i * 10 + t * 30) % 100) - 70; return <group key={i}><Deco p={[-14, 0, -z]} ry={Math.PI / 2} w={9} h={8 + (i % 3) * 4} c={["#F7B6C8", "#BFE6E0", "#E6C8F2"][i % 3]} band="#FF5FA8" night seed={i} neon="#5FD6FF" /><Palm p={[-8, 0, -z + 5]} h={6} seed={i} t={t} /></group>; })}
    {Array.from({ length: 3 }, (_, i) => <Car key={"c" + i} p={[(i - 1) * 3, 0, 12 + i * 4 + Math.sin(t * 2 + i) * 1.5]} c="#F4F2F8" kind="police" t={t + i * 0.3} lights />)}
    <Bx p={[0, 0.3, 0]} s={[2.2, 0.2, 6]} c="#2A2030" e={false} />
    {[-0.85, 0.85].map((x) => <Bx key={x} p={[x, 0.6, 0.8]} s={[0.5, 0.6, 4]} c="#F28AB8" rr={0.12} />)}
    <Bx p={[0, 0.9, -1.4]} s={[2, 0.8, 0.5]} c="#F28AB8" rr={0.12} />
    <Bx p={[0, 1.9, 0]} s={[2.2, 0.08, 6]} c="#3A2840" e={false} />{Array.from({ length: 14 }, (_, i) => <Sph key={i} p={[-0.9 + (i % 7) * 0.3, 1.86, -1 + Math.floor(i / 7) * 3]} r={0.03} c="#FFE07A" />)}
    <Bx p={[0.95, 1.05, 0.5]} s={[0.04, 0.6, 4]} c="#2A3550" e={false} /><Bx p={[-0.95, 1.05, 0.5]} s={[0.04, 0.6, 4]} c="#2A3550" e={false} />
    <Glow p={[0, 1.4, 3.5]} s={3 + Math.sin(t * 12)} c={Math.floor(t * 6) % 2 ? "#FF3A5A" : "#3A7AFF"} o={0.45} />
  </>
);
export const LIMO_CAMS: Record<string, Cam> = {
  back: { pos: [0.3, 1.4, 2.6], look: [-0.2, 1.1, -1.2], fov: 50 },
  tony: { pos: [-0.5, 1.3, -0.6], look: [0.6, 1.1, 1.6], fov: 40 },
  rear: { pos: [0, 1.5, -1.3], look: [0, 1.2, 8], fov: 46 },
};
