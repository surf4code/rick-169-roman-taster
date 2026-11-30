// node scripts/stills.mjs <compositionId> <outDir> <scale> f1 f2 ...  (bundles once, renders PNG stills; local QA only)
import { bundle } from "@remotion/bundler";
import { renderStill, selectComposition } from "@remotion/renderer";
import path from "node:path"; import fs from "node:fs";
const [id, out, scale, ...frames] = process.argv.slice(2);
const dbgs = (process.env.DBG || "").split(",");
fs.mkdirSync(out, { recursive: true });
const serveUrl = await bundle({ entryPoint: path.resolve("src/index.ts") });
const composition = await selectComposition({ serveUrl, id, chromiumOptions: { gl: (process.env.GL || "angle") } });
for (const dbg of dbgs) for (const f of frames) {
  await renderStill({ serveUrl, composition, frame: +f, inputProps: { ...(composition.props ?? {}), dbg }, output: path.join(out, `f${String(f).padStart(4, "0")}${dbg ? "_" + dbg : ""}.png`), scale: +scale, chromiumOptions: { gl: (process.env.GL || "angle") }, timeoutInMilliseconds: 120000 });
  console.log("still", f, dbg);
}
