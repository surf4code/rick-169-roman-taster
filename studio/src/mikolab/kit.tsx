import React from "react";

/** MikoLab shared bits, measured from the Miko reference (1280x720 frame space). */
export const MK = {
  ink: "#151230",       // character outline / brows / eyes
  head: "#D3D1DD",      // head fill before scene light
  lbTop: 44, lbBot: 675, // letterbox: rows 0..44 and 675..720 are black
};

/** Black letterbox bars exactly where Miko has them. */
export const Letterbox: React.FC = () => (
  <>
    <rect x={0} y={0} width={1280} height={MK.lbTop + 1} fill="#000" />
    <rect x={0} y={MK.lbBot} width={1280} height={720 - MK.lbBot} fill="#000" />
  </>
);

/** Fine animated film grain + mild compression softness, as an SVG overlay. */
export const Grain: React.FC<{ seed: number; amount?: number }> = ({ seed, amount = 0.06 }) => (
  <>
    <filter id={`grain${seed}`} x="0" y="0" width="100%" height="100%">
      <feTurbulence type="fractalNoise" baseFrequency="0.9" numOctaves={2} seed={seed} />
      <feColorMatrix type="saturate" values="0" />
    </filter>
    <rect x={0} y={0} width={1280} height={720} filter={`url(#grain${seed})`} opacity={amount} style={{ mixBlendMode: "overlay" }} />
  </>
);

/** Miko rim: on the lit side the dark outline is replaced by a soft bright glow. Use as a filter on a character group. */
export const RimDefs: React.FC<{ id: string; dx: number; dy: number; color: string; strength?: number; halo?: number; edge?: number }> = ({ id, dx, dy, color, strength = 1, halo = 6, edge = 1.4 }) => (
  <filter id={id} x="-20%" y="-20%" width="140%" height="140%" colorInterpolationFilters="sRGB">
    {/* glow outside the silhouette on the lit side */}
    <feOffset in="SourceAlpha" dx={dx * 1.6} dy={dy * 1.6} result="off" />
    <feComposite in="off" in2="SourceAlpha" operator="out" result="ring" />
    <feGaussianBlur in="ring" stdDeviation={halo} result="ringB" />
    <feFlood floodColor={color} floodOpacity={0.85 * strength} />
    <feComposite in2="ringB" operator="in" result="glow" />
    {/* bright edge eating into the outline on the lit side */}
    <feOffset in="SourceAlpha" dx={-dx * edge} dy={-dy * edge} result="sh" />
    <feComposite in="SourceAlpha" in2="sh" operator="out" result="edge" />
    <feGaussianBlur in="edge" stdDeviation={2.2} result="edgeB" />
    <feFlood floodColor={color} floodOpacity={strength} />
    <feComposite in2="edgeB" operator="in" result="edgeC" />
    <feComposite in="edgeC" in2="SourceAlpha" operator="in" result="edgeIn" />
    <feMerge><feMergeNode in="glow" /><feMergeNode in="SourceGraphic" /><feMergeNode in="edgeIn" /></feMerge>
  </filter>
);
