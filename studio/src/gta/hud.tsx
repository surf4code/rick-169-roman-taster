import React from "react";
import * as THREE from "three";
import { ctex, HudPlane, Glow, V3 } from "./kit3d";

/** GTA-style HUD drawn by us (no Rockstar assets): wanted stars, round minimap, +RESPECT pop, health bar, sky loading icon. */
const starPath = (g: CanvasRenderingContext2D, cx: number, cy: number, R: number) => {
  g.beginPath(); for (let i = 0; i < 10; i++) { const a = -Math.PI / 2 + (i * Math.PI) / 5, r = i % 2 ? R * 0.45 : R; g.lineTo(cx + Math.cos(a) * r, cy + Math.sin(a) * r); } g.closePath();
};
const starsTex = (n: number, blink: boolean) => ctex(`stars${n}${blink}`, 640, 128, (g) => {
  for (let i = 0; i < 5; i++) {
    const lit = 4 - i < n, cx = 64 + i * 128, cy = 64;
    starPath(g, cx, cy, 52); g.lineWidth = 10; g.strokeStyle = "#1C1838"; g.stroke();
    g.fillStyle = lit ? (blink ? "#FFFFFF" : "#F7F2FF") : "rgba(40,36,64,0.55)"; g.fill();
    if (lit) { g.shadowColor = "#FFE8A0"; g.shadowBlur = 24; g.fill(); g.shadowBlur = 0; }
  }
});
export const Stars: React.FC<{ n: number; t: number; o?: number }> = ({ n, t, o = 1 }) => (
  <HudPlane x={0.62} y={0.78} h={0.075} aspect={5} map={starsTex(n, n > 0 && Math.floor(t * 4) % 2 === 0)} o={o} />
);
const mapTex = (k: number) => ctex(`minimap${k}`, 256, 256, (g) => {
  g.save(); g.beginPath(); g.arc(128, 128, 120, 0, Math.PI * 2); g.clip();
  g.fillStyle = "#3E7FA0"; g.fillRect(0, 0, 256, 256); g.fillStyle = "#7AB87A"; g.fillRect(70 + k * 20, 0, 200, 256);
  g.strokeStyle = "#E8E2D0"; g.lineWidth = 9; [[90, 0, 120, 256], [70, 90, 256, 110], [150, 0, 190, 256], [70, 190, 256, 170]].forEach(([a, b, c, d]) => { g.beginPath(); g.moveTo(a + k * 20, b); g.lineTo(c + k * 20, d); g.stroke(); });
  g.fillStyle = "#F2C84B"; g.beginPath(); g.arc(200, 60, 9, 0, 7); g.fill(); g.restore();
  g.lineWidth = 12; g.strokeStyle = "#1C1838"; g.beginPath(); g.arc(128, 128, 120, 0, Math.PI * 2); g.stroke();
  g.fillStyle = "#FFFFFF"; g.beginPath(); g.moveTo(128, 104); g.lineTo(144, 146); g.lineTo(128, 136); g.lineTo(112, 146); g.closePath(); g.fill(); g.strokeStyle = "#1C1838"; g.lineWidth = 4; g.stroke();
});
export const MiniMap: React.FC<{ t: number; o?: number }> = ({ t, o = 0.95 }) => <HudPlane x={-0.8} y={-0.62} h={0.24} aspect={1} map={mapTex(Math.floor(t * 2) % 3)} o={o} />;
const popTex = (txt: string) => ctex("pop" + txt, 512, 128, (g, w, h) => { g.font = "bold 74px Poppins, 'Arial Black', sans-serif"; g.textAlign = "center"; g.textBaseline = "middle"; g.lineWidth = 12; g.strokeStyle = "#1C1838"; g.strokeText(txt, w / 2, h / 2); g.shadowColor = "#7CFFB0"; g.shadowBlur = 20; g.fillStyle = "#9CFFC4"; g.fillText(txt, w / 2, h / 2); });
export const Pop: React.FC<{ txt: string; t: number; at: number; x?: number; y?: number }> = ({ txt, t, at, x = 0, y = 0.35 }) => {
  const u = t - at; if (u < 0 || u > 1.6) return null;
  const s = u < 0.12 ? u / 0.12 * 1.15 : u < 0.25 ? 1.15 - (u - 0.12) / 0.13 * 0.15 : 1;
  return <HudPlane x={x} y={y + u * 0.08} h={0.09 * s} aspect={4} map={popTex(txt)} o={u > 1.2 ? 1 - (u - 1.2) / 0.4 : 1} />;
};
const healthTex = (v: number) => ctex(`hp${Math.round(v * 20)}`, 512, 64, (g) => { g.fillStyle = "#1C1838"; g.fillRect(0, 0, 512, 64); g.fillStyle = "#3A2A3A"; g.fillRect(8, 8, 496, 48); g.fillStyle = "#6CE08A"; g.fillRect(8, 8, 496 * v, 48); });
export const Health: React.FC<{ v: number; o?: number }> = ({ v, o = 1 }) => <HudPlane x={-0.8} y={-0.88} h={0.03} aspect={8} map={healthTex(v)} o={o} />;
/** the loading spinner floating in the sky (a real 3D ring far away) */
export const SkyLoader: React.FC<{ p: V3; t: number; s?: number }> = ({ p, t, s = 3 }) => (
  <group position={p} scale={s} rotation={[0, 0, -t * 4]}>
    {Array.from({ length: 8 }, (_, i) => <mesh key={i} position={[Math.cos(i * Math.PI / 4), Math.sin(i * Math.PI / 4), 0]}><sphereGeometry args={[0.16, 12, 8]} /><meshBasicMaterial color="#FFFFFF" transparent opacity={0.25 + 0.75 * (i / 8)} toneMapped={false} /></mesh>)}
    <Glow p={[0, 0, -0.1]} s={4} c="#FFFFFF" o={0.25} />
  </group>
);
/** giant controller silhouette in the sky (the Player) */
export const SkyController: React.FC<{ p: V3; t: number; s?: number; o?: number }> = ({ p, t, s = 6, o = 0.35 }) => {
  const tex = ctex("ctrl", 512, 320, (g) => { g.fillStyle = "#2A2440"; g.beginPath(); g.ellipse(140, 190, 120, 110, 0, 0, 7); g.ellipse(372, 190, 120, 110, 0, 0, 7); g.fill(); g.fillRect(140, 90, 232, 150);
    g.fillStyle = "#5A5480"; [[110, 170], [400, 150], [430, 190], [370, 190], [400, 230]].forEach(([x, y]) => { g.beginPath(); g.arc(x, y, 18, 0, 7); g.fill(); }); });
  return <mesh position={[p[0], p[1] + Math.sin(t * 1.3) * 0.2, p[2]]} scale={s}><planeGeometry args={[1.6, 1]} /><meshBasicMaterial map={tex} transparent opacity={o} toneMapped={false} depthWrite={false} side={THREE.DoubleSide} /></mesh>;
};
