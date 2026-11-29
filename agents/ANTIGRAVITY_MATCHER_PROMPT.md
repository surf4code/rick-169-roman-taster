# Antigravity prompt: Miko-style match loop (code only)

You are the lead agent. Rebuild the first 30 seconds of MY video so that it matches the Miko reference in EVERY respect, A to Z, entirely by CODE (Remotion + SVG/CSS; three.js only for depth, camera and lighting effects, and for a few 3D objects where a flat shape cannot work). Do NOT use any video or image generation model, and never paste, trace, crop or re-use frames of the Miko video. The Miko video is a MEASUREMENT REFERENCE only. My script, characters and story stay mine; the *look, camera, light, motion, timing and finish* must match Miko EVERY INCH.

## Inputs
- Reference video (path given by me, first 30 s). Also `docs/miko-ref/frames/*.jpg`, `docs/MIKO_BIBLE.md`, `docs/QA_VISUAL_CHECKLIST.md`, `AGENTS.md`.
- My project: `studio/src/data/first30_miko.json`, composition `Flat30` (`studio/src/flat/`, `studio/src/components/CharacterSvg.tsx`).
- KEEP what I already approved: current eyes, curved brows, curved tapered arms, background style/blur. Change them only if MATCHER proves a measurable gap.

## Agents (hand off through files, one owner each)
Director, Casting, Set Designer, Animator, Dialogue (see AGENTS.md) + MATCHER.

## What must match (checklist A to Z, every item gets a score)
A. Aspect, resolution, fps, letterbox bars, safe margins.
B. Shot list: number of shots, exact cut times, shot length, cut rhythm, transitions (hard cut / fade / dip), shot size per shot (wide / medium / close / insert / over-shoulder), shot angle, which subject is in frame.
C. Camera: push-in, pull-out, pan, tilt, drift, handheld sway; direction, speed, easing curve, start/end framing.
D. Composition: subject position (rule of thirds), headroom, eye-line, foreground/mid/background layering, depth overlap, negative space.
E. Backgrounds: room type, architecture, perspective, floor/wall split, horizon line, colour palette, texture/noise, number and kind of props, prop placement, set dressing density, blur amount per layer, parallax per layer.
F. Lighting: key light direction, colour temperature, intensity, rim light on characters, window/lamp/torch glow, light shafts, shadows (direction, softness, length), ambient colour, contrast curve, black level, highlights, bloom, vignette, colour grade per shot (day/night).
G. Depth of field: focus plane, blur radius on near/far layers, bokeh circles (size, count, colour, drift), focus pulls.
H. Characters: head-to-body ratio, height in frame, body shapes and variety (adult, child, elder, guard), proportions, silhouette, outline weight and colour, fill colours and shading steps, skin tones, hair shapes (curved, tapered, layered), clothes (cut, folds, hems, sleeves, scarves, belts, patterns), accessories, shoes.
I. Faces: eye shape/size/spacing, lids, catchlight, brows (curved, tapered, expressive), nose, mouth shapes per phoneme, cheeks/blush, expression range, blink timing and rate, head tilt.
J. Hands and arms: simple short hands, fixed length, curved tapered arms, elbow bends, gesture poses, holding props.
K. Body animation: idle breathing, weight shift, walk cycle, gesture timing, anticipation/overshoot, head turns, secondary motion (hair, cloth), easing.
L. Lip sync and dialogue timing against the audio.
M. Props: shapes, outlines, colours, scale vs characters, handling by characters, still-life inserts, hero props.
N. Text and graphics: location/date tags, name plates, stamps ("PROPERTY"), fonts, weight, size, position, box style, animation in/out, timing.
O. Particles/atmosphere: dust, motes, haze, smoke, fire flicker, light flicker.
P. Colour: palette per shot, saturation, contrast, histogram, mood tint, day vs night.
Q. Edge density and detail level (mine must not be busier or emptier than Miko).
R. Motion energy: how much of the frame moves per frame (background motion, character motion).
S. Audio sync: cut points vs narration beats, music/ambience level if present.
T. Finishing: film grain, vignette, fades, sharpness, compression look.
U. Consistency across shots: same character looks identical in every shot.
V. Watermark: small "ansh" in the bottom-right corner (35-42% opacity, white) on MY video only, via a `Watermark` component.
W. Curves not straight lines: eyebrows, hair, clothes, hems, sleeves, scarves, folds, tapered ends via bezier paths; some 3D objects (three.js) where depth is needed.
X. Render settings and smoothness (60 fps, no jitter, no flicker).
Y. Anything visible in Miko that is not listed here: add it to the list yourself and score it.
Z. Overall impression: put both videos next to each other; a viewer must not be able to tell the style apart.

## MATCHER rules
1. Cut both videos into 0.5 s windows (60 windows for 30 s). For every window, measure and compare MINE vs MIKO on EVERY item above that is measurable (and eyeball the rest on side-by-side sheets).
2. Score each window 0-100 per item. Write `qa_out/match_report.md` with the table, plus side-by-side sheets (`tools/side_by_side.py`). LOOK at every sheet, frame by frame.
3. EVERY INCH MUST MATCH: a window passes only if every item >= 99. Report success only when ALL 60 windows pass. Otherwise list the exact windows + items, send them to the owning agent, rebuild, re-render, and run the whole comparison again. Repeat (max 15 rounds; if something is stuck, say which and why).
4. MATCHER must be a different model from the builder and never edits code.
5. Style, camera, light, timing and finish are matched exactly. My characters, story and props stay mine (no copy of Miko's actual scenes or characters).

## Process rules
- Model budget: cheap Gemini for simple/JSON/TSX work, stronger model for Animator/Director/MATCHER. Ask before any task that would use >20% of the 5h limit.
- LOCAL RENDERING IS ALLOWED and expected for the 10-second match loop: render at `--scale=0.5`, 30 fps, 300 frames (`npx remotion render src/index.ts Match10 out/m.mp4 --scale=0.5`) after every change. Do NOT render the 30 s or the full video locally; use GitHub Actions only after MATCHER passes.
- Work on ONE 10 s window first (`Match10`, Miko 300-310 s) and ONE character, loop until it is a 99% style match, then move on to the next window.
- Choreography rule: every character in a frame has its OWN gesture track with different start times (no two characters doing the same thing at once); drive it from the story/narration beats. No crossfading two full bodies (ghosting).
- Commit to a branch and tell me the branch name.
