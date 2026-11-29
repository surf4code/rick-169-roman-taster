/**
 * Screen <-> world helper for MikoLab 3D sets. The camera sits at (0, CAM_Y, CAM_Z) looking straight down -Z
 * with a vertical fov FOV, so any pixel (px, py) of the 1280x720 reference can be turned into a world point on the
 * plane z. This lets me place 3D set pieces exactly where they are in the Miko frame.
 */
export type Cam = { y: number; z: number; fov: number; tx?: number; ty?: number };
export const P = (c: Cam, px: number, py: number, z: number): [number, number, number] => {
  const d = c.z - z;
  const hh = d * Math.tan(((c.fov / 2) * Math.PI) / 180);
  const hw = (hh * 16) / 9;
  return [(c.tx ?? 0) + ((px - 640) / 640) * hw, c.y + ((360 - py) / 360) * hh, z];
};
/** size in world units of `pixels` at depth z */
export const S = (c: Cam, pixels: number, z: number) => {
  const d = c.z - z;
  const hh = d * Math.tan(((c.fov / 2) * Math.PI) / 180);
  return (pixels / 360) * hh;
};
/** box spanning pixel rect (x0,y0)-(x1,y1) at depth z with thickness t (world) */
export const rectBox = (c: Cam, x0: number, y0: number, x1: number, y1: number, z: number, t: number) => {
  const a = P(c, x0, y0, z), b = P(c, x1, y1, z);
  return { pos: [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2, z] as [number, number, number], size: [Math.abs(b[0] - a[0]), Math.abs(a[1] - b[1]), t] as [number, number, number] };
};
