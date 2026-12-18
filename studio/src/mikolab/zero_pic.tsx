import React from "react";
import { staticFile, delayRender, continueRender } from "remotion";

/** a Blender-rendered 3D toon insert (public/zero/assets3d/*.png, transparent 1920x1080), held until decoded */
export const Pic: React.FC<{ n: string; o?: number; dx?: number; dy?: number; rot?: number }> = ({ n, o = 1, dx = 0, dy = 0, rot = 0 }) => {
  const src = staticFile(`zero/assets3d/${n}.png`);
  const [h] = React.useState(() => delayRender("pic " + n));
  React.useEffect(() => { const im = new Image(); im.onload = () => { im.decode().catch(() => 0).finally(() => continueRender(h)); }; im.onerror = () => continueRender(h); im.src = src; }, [src, h]);
  return o <= 0.001 ? <image href={src} x={0} y={0} width={1280} height={720} opacity={0} /> :
    <image href={src} x={dx} y={dy} width={1280} height={720} opacity={o} transform={rot ? `rotate(${rot} 640 360)` : undefined} />;
};
