/**
 * Solid props: every set lists the floor footprint + height of the furniture in it, so 2D characters can treat them as
 * real 3D objects:  nobody stands inside one (positions are pushed out), walks go AROUND them, and a character standing
 * behind one has the part of the body the prop covers hidden (engine draws a mask from the prop's projected silhouette).
 * Coordinates are the set's world units (x right, z towards the camera side, y up). `plat` = a platform people may stand ON.
 */
export type Obstacle = { x0: number; x1: number; z0: number; z1: number; h: number; y0?: number; plat?: boolean; pad?: number; name: string };

const box = (name: string, cx: number, cz: number, w: number, d: number, h: number, extra: Partial<Obstacle> = {}): Obstacle =>
  ({ name, x0: cx - w / 2, x1: cx + w / 2, z0: cz - d / 2, z1: cz + d / 2, h, ...extra });

export const obstaclesFor = (set: string, props: Record<string, unknown> = {}): Obstacle[] => {
  switch (set) {
    case "room": {
      const o = [
        box("bed", -2.3, 1.4, 2.5, 2.7, 1.05),
        box("cradle1", 1.1, 2.1, 0.98, 0.72, 0.72),
        box("cradle2", 1.95, 2.55, 0.98, 0.72, 0.72),
        box("desk", 5.2, 1.6, 1.85, 0.95, 0.86),
        box("chest", -4.8, 1.0, 1.35, 0.65, 0.62),
        box("fireplace", 2.6, 0.3, 2.45, 0.75, 2.7),
      ];
      if (props.breakfast) o.push(box("table", 0.3, 1.45, 2.65, 1.0, 0.86));
      return o;
    }
    // the scaffold on Tower Green (world centre 0,-16): solid, so no extra ever spawns or stands on it
    case "tower": return [box("scaffold", 0, -16, 4.6, 4.6, 1.25)];
    case "chapel": case "abbey": {
      const abbey = set === "abbey", o: Obstacle[] = [box("altar", 0, 0.8, 2.7, 1.0, 1.15)];
      for (const sd of [-1, 1]) for (let k = 0; k < 4; k++) o.push(box(`col${sd}${k}`, sd * (abbey ? 4.5 : 3.6), 1 + k * 2.4, 0.9, 0.9, 6));
      if (!abbey) for (const sd of [-1, 1]) for (let k = 0; k < 3; k++) {
        o.push(box(`pewback${sd}${k}`, sd * 1.8, 3.25 + k * 1.3, 2.2, 0.1, 1.05, { pad: 0.12 }));
        o.push(box(`pewseat${sd}${k}`, sd * 1.8, 3.0 + k * 1.3, 2.2, 0.5, 0.5, { pad: 0.12 }));
      }
      return o;
    }
    case "hall_en": case "hall_fr": {
      const o: Obstacle[] = [];
      if (props.throne !== false) { o.push(box("dais", 0, 0.9, 4, 1.6, 0.3, { plat: true })); o.push(box("throne", 0, 0.8, 1.15, 0.75, 1.45)); }
      if (props.table) o.push(box("table", 0, 4.2, 7.15, 1.3, 0.88));
      if (props.castle) o.push(box("chateau", 0, 2.4, 4.8, 1.6, 3.6));
      return o;
    }
    case "garden": {
      // knot beds (low hedges) left and right of the gravel cross, the fountain behind the acting spot, benches
      const o: Obstacle[] = [box("fountain", 0, -1.2, 2.7, 2.7, 1.2)];
      for (const sx of [-1, 1]) for (const sz of [-1, 1]) o.push(box(`knot${sx}${sz}`, sx * 5.2, 2.6 + sz * 3.0, 5.6, 3.6, 0.4, { pad: 0.15 }));
      for (const x of [-7.6, 7.6]) o.push(box(`bench${x}`, x, 6.4, 1.8, 0.55, 0.5, { pad: 0.15 }));
      return o;
    }
    case "harbor": {
      const o: Obstacle[] = [box("edge", 0, -0.4, 40, 1.0, 0.3), box("crates", -8.2, 2.4, 2.0, 1.2, 1.4), box("barrels", 8.0, 2.1, 1.6, 1.6, 0.9)];
      for (const x of [-7, -2.8, 5.5, 9]) o.push(box(`bol${x}`, x, 0.5, 0.4, 0.4, 0.6, { pad: 0.12 }));
      return o;
    }
    case "street": return [box("well", -2.6, 3.2, 1.3, 1.3, 2.4, { pad: 0.15 }), box("cart", 2.9, -2, 2.4, 1.6, 1.0), box("sbarrels", 3.2, 3.95, 1.0, 1.4, 0.84, { pad: 0.12 }),
      box("housesL", -9, -14, 7, 40, 7), box("housesR", 9, -14, 7, 40, 7)];
    case "tiltyard": return [box("tilt", 0, 1.6, 34, 0.2, 1.3, { pad: 0.2 })];
    case "study": return [box("desk", 0, 1.6, 2.4, 1.1, 0.88, { pad: 0.05 }), box("chair", 0, 0.42, 0.8, 0.6, 2.2, { pad: 0.02 }), box("shelf", -4.6, 0.35, 2.6, 0.6, 3.6), box("chest", 5.2, 1.6, 1.24, 0.64, 0.65), box("globe", -2.6, 1.0, 0.6, 0.6, 1.3, { pad: 0.12 })];
    case "papal": return [box("pdais", 0, 0.9, 4.4, 2.0, 0.4, { plat: true }), box("pthrone", 0, 0.75, 1.3, 1.0, 3.2)];
    case "stable": return [box("hay", -6.5, 3.1, 1.2, 1.8, 1.2), box("saddle", 6.4, 2.6, 0.8, 1.3, 1.2)];
    case "calais_corridor": return [box("cbench", -5.2, 0.5, 1.8, 0.45, 0.5, { pad: 0.15 }), box("cchest", 5.6, 0.55, 1.04, 0.64, 0.66, { pad: 0.15 })];
    default: return [];
  }
};

/** push a floor-level point out of every obstacle footprint (r = body radius); prefers the shortest way out */
export const pushOut = (x: number, z: number, obs: Obstacle[], r = 0.28): [number, number] => {
  for (let pass = 0; pass < 3; pass++) {
    let moved = false;
    for (const o of obs) {
      const rr = o.pad ?? r, a0 = o.x0 - rr, a1 = o.x1 + rr, b0 = o.z0 - rr, b1 = o.z1 + rr;
      if (x > a0 && x < a1 && z > b0 && z < b1) {
        const d = [x - a0, a1 - x, z - b0 + 0.5, b1 - z], m = Math.min(...d), i = d.indexOf(m);
        // never push behind the back wall: if the shortest exit is backwards, go to the front instead
        if (i === 0) x = a0 - 0.01; else if (i === 1) x = a1 + 0.01; else if (i === 2 && b0 > 0.25) z = b0 - 0.01; else z = b1 + 0.01;
        moved = true;
      }
    }
    if (!moved) break;
  }
  return [x, z];
};

/** does the floor segment p->q pass through an obstacle (expanded by r)? returns it */
export const blocking = (p: [number, number], q: [number, number], obs: Obstacle[], r = 0.28): Obstacle | null => {
  for (const o of obs) {
    const rr = r === 0 ? 0 : o.pad ?? r, a0 = o.x0 - rr, a1 = o.x1 + rr, b0 = o.z0 - rr, b1 = o.z1 + rr;
    // Liang-Barsky clip of the segment against the box
    let t0 = 0, t1 = 1; const dx = q[0] - p[0], dz = q[1] - p[1];
    const clip = (pp: number, qq: number) => { if (pp === 0) return qq >= 0; const t = qq / pp; if (pp < 0) { if (t > t1) return false; if (t > t0) t0 = t; } else { if (t < t0) return false; if (t < t1) t1 = t; } return true; };
    if (clip(-dx, p[0] - a0) && clip(dx, a1 - p[0]) && clip(-dz, p[1] - b0) && clip(dz, b1 - p[1]) && t1 - t0 > 0.02) return o;
  }
  return null;
};

/** a detour point around an obstacle: walk along its FRONT (camera side) edge, on the side nearer the target */
export const detour = (p: [number, number], q: [number, number], o: Obstacle, r = 0.32): [number, number][] => {
  const zf = o.z1 + r, xa = q[0] >= p[0] ? o.x0 - r : o.x1 + r, xb = q[0] >= p[0] ? o.x1 + r : o.x0 - r;
  return [[xa, zf], [xb, zf]];
};
