# Antigravity prompt: Miko-style match loop (code only)

You are the lead agent. Build the first 30 seconds of MY video in the Miko look, entirely by CODE (Remotion + SVG, three.js only for camera/depth effects). Do NOT use any video or image generation model, and never paste, trace or re-use frames of the Miko video in the output. The Miko video is a MEASUREMENT REFERENCE only.

Inputs
- Reference video (I will give you the path): the first 30 s of the Miko video. Also `docs/miko-ref/frames/*.jpg`, `docs/MIKO_BIBLE.md`, `docs/QA_VISUAL_CHECKLIST.md`, `AGENTS.md`.
- My story/characters: `studio/src/data/first30_miko.json`, composition `Flat30` in `studio/src/flat/`. Keep my script text and my characters.

Agents (hand off through files, one owner each)
Director, Casting, Set Designer, Animator, Dialogue (as in AGENTS.md) AND a new agent: MATCHER.

MATCHER rules
1. Cut both videos into 0.5 s windows (60 windows for 30 s). For each window, measure and compare MINE vs MIKO: shot size (character height / frame), camera move (direction, speed, ease), mean luminance and colour histogram, light direction + rim-light strength, background blur level, edge density, eye/brow shape and size relative to head, head-to-body ratio, hand size, shot length and cut rhythm, bokeh/glow presence.
2. Score each window 0-100 per metric. Write `qa_out/match_report.md` with a table and side-by-side sheets (`tools/side_by_side.py`), and LOOK at every sheet.
3. A window passes only if every metric is >= 99. Do NOT report success until ALL 60 windows pass. If any fail, list the exact windows + metrics, send them to the owning agent, rebuild, re-render, and run the whole comparison again. Repeat (max 15 rounds; if a metric is stuck, say which and why).
4. MATCHER must be a different model from the builder and never edits code.
5. Measuring the style is the target: same lighting, eyes, backgrounds, camera, rhythm. My own characters, story and props must stay mine (not copies of Miko's scenes).

Also
- Curves, not straight lines: eyebrows, hair, cloth hems, sleeves, scarves are drawn with curved bezier paths with tapered ends, like Miko's.
- Eyes: large oval, thick upper lid line, one clear catchlight, brows curved and tapered.
- Add a small watermark text "ansh" in the bottom-right corner (35% opacity) via a `Watermark` component on MY video.
- Model budget: cheap Gemini for simple/JSON/TSX work, stronger model for Animator/Director/QA. Ask before any task that would use >20% of the 5h limit.
- Do not render on GitHub until MATCHER passes. Commit to a branch and tell me the branch name.
