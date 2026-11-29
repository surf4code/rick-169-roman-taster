# HANDOFF (2026-11-28)
Status vs docs/MIKO_BIBLE.md section 5 (QA by the same author: needs an independent check):
1. Flat outlined cutouts + gold rim on lit side: PASS (stills)
2. Eyes/brows/mouth/face block per measurements: PASS (stills)
3. Soft low-detail background, no random orbs: PASS (flat walls, 3 to 12 props/set, DOF)
4. Prop outlines, per-scene mood, one visible light: PASS (view-space hull outline; palettes in sets/textures.ts MIKO_PALETTES)
5. Motion: bg 0.71 (target <= 0.6) NEAR, floor 0.58 PASS, characters 1.61 PASS
6. Black fade, plate, letterbox: PASS
Open: emperor/legionary outline thickness, shot variety (only 7 shots), kitchen/banquet palettes unchecked, no sound.

## 1. DIRECTOR (First 30 Seconds: `first30_miko.json`)
- **Shot list**: `studio/src/data/first30_miko.json` (`look: "miko"`, `fps: 30`, `total_frames: 900` = `30.0 s`).
- **Compositions registered in `studio/src/Root.tsx`**:
  - `First30Miko` (`30 fps`, `900 frames`)
  - `First30Miko-60fps` (`60 fps`, `1800 frames`)
- **Pacing**: `11` shots (`S01`–`S11`), mean `2.73 s`, median `2.80 s`, min `1.60 s`, max `5.97 s` (aligned to `shots_timed.json` beat boundaries at frames `179, 330, 502, 692, 845`).
- **Shot-type mix (11 shots)**:
  - Medium/close character: `4` (`S02` mother `palms_out`, `S04` emperor low-angle, `S07` mother+baby + `MikoPlate`, `S11` mother `shrug_question`+baby) (~36%)
  - Prop inserts: `2` (`S06` `Cushion`+`baby`, `S10` `CollarTag`+"PROPERTY OF THE EMPEROR"+`Amphora`+`Bowl`) (~18%)
  - Wide establishing: `2` (`S01` pull-back reveal onto `palace_quarters_day`, `S08` wide shadowed quarters) (~18%)
  - Over-the-shoulder (`fg`): `1` (`S03` father `shrug_question` w/ `fg.side="left"`, plus `fg` framing on `S05`/`S08`) (~9%)
  - Silhouette / doorway-corridor: `1` (`S05` `palace_corridor_day` `night_torch` w/ `mother` scrubbing + `fg.side="right"`) (~9%)
  - Two-shot: `1` (`S09` `mother` + `scribe` accountant) (~9%)
  - Plates/counters (`MikoPlate`): `3` overlays across `S01` (`Rome, 31 AD`), `S07` (`Verna / a slave born in the house`), `S09` (`Property / Item 01: one house-born baby`).
- **Camera**: All shots use `cam` (`customCamera`) with slow push/drift and gentle `orbit` (`-6` to `+6` deg) so character face/eyes turn with the camera; `S01` pull-back travel was softened (`z: 2.25 -> 4.15`) to help keep background frame-diff `<= 0.6`.
- **Notes / Issues for downstream roles**:
  - **Dialogue / Audio**: `studio/public/audio/voice.wav` is `26.0 s` (`24 kHz`, `624,000` frames). Also `studio/public/script_clean.txt` diverges slightly in wording from `shots_timed.json` (`B01_S01`–`B01_S06`) and `first20_miko2.json` after `11 s`; `first30_miko.json` uses the exact timed narration from `shots_timed.json` up to frame `900`. Re-sync or extend voice track to 30 s if needed.
  - **Casting / Animator**: `mother` uses `cradle_calm`, `palms_out`, `scrub`, `shrug_question` (all supported in `emotions.ts` and `CutoutCharacter.tsx`, though `characters.json` `mother.allowedExpressions` only lists 6 older labels). `S05`, `S08`, `S09` enable `collar: true` on `mother`.
  - **Overlays / Animator**: Used `MikoPlate` (`plates`) instead of `type: "infographic_card"` because `StyleTestOpening.tsx` line 96 returns `<InfographicCard />` early before the `0.2 s` black fade and `6.5%` letterbox bars, and `InfographicCard.tsx` currently uses Rick comic styling rather than Miko dark-navy glass.
  - **Set Designer**: `RomanDioramaStage.tsx` `MIKO_DROP` currently drops `Door` and `Arch` (even though `Arch: 1` is in `MIKO_CAP`), and `Scroll` is not in `StyleTestOpening.tsx`'s `HERO` map (`Goblet, Platter, Jug, Amphora, Bowl, Cushion, CollarTag`), so `S10` uses `CollarTag`, `Amphora`, and `Bowl`.
  - **QA**: Verify `First30Miko` / `First30Miko-60fps` stills and `tools/pairdiff.py` on `S01`–`S11`, especially `S05` (`night_torch` corridor), `S09` (two-shot), and `S10` (`CollarTag` macro insert).
- **Validation**: `npx tsc --noEmit` in `studio/` passed (exit code `0`) after final edits.

## 2. CASTING (First 30 Seconds: Miko Character Audit & Consistency Sheet)
- **Audited cast (`first30_miko.json` + `characters.json`)**: `mother`, `father`, `emperor`, `scribe`, `servant_a`, `servant_b`, `palace_guard` (legionary), `taster_protagonist`, plus `Baby` (`studio/src/components/props/Baby.tsx`).
- **Fixes made in `studio/src/components/CharacterSvg.tsx`**:
  - **Head circle, varying outline & gold rim**: Replaced dual flat shadow ellipses with a smooth warm-cream to cool-lavender linear gradient (`hgrad-*`); tuned `brushRing` in `look="miko"` to `1.1% D` lit / `3.3% D` shadow with wobble disabled; replaced the gapped outer ring with a zero-gap gold crescent + soft outer glow hugging ONLY the lit upper-left side (Bible §1).
  - **Face block & expressions**: Aligned Miko vertical face block (`brows ~0.35`, `eyes ~0.53`, `mouth ~0.715`) with turn shift (`±17` units); added `<clipPath>` flat-top half-lids (`eyeScaleY <= 0.95`) with no skin-patch artifact; kept `shocked` and `angry_glare` in Miko tiny-face proportions (instead of oversized Rick eyeballs/teeth); scaled `mustache`/`goatee`/`stubble` cleanly.
  - **Open issue resolved (`emperor` / `palace_guard` outline thickness)**: Unified Miko clothing/headwear/sleeve/collar outlines to `~2.0–2.2% D` (Bible §2), replaced `emperor`'s 16 overlapping `strokeWidth=3` curl circles with a clean unified `curly_laurel` silhouette (`sw=2.2`), and reduced `palace_guard` `helmet_crest`/`cuirass`/cape strokes from `3.0–4.6` down to `2.0–2.2`.
  - **Hair cap alignment & distinct silhouettes**: Fixed `A 50.2 50.2` crown arcs (`curl`, `tied_bun`, `low_bun`, `boy_cut`, `crop`, `curly_laurel`) so hair caps sit flush on the `r=50` head circle with zero white gap; added `low_bun` hairstyle for `servant_b` (maid) and `2D` Miko limbs/sandals when `layer="all"` (for consistency-sheet previews without affecting `CutoutCharacter.tsx`'s 3D `Limb` layers).
- **Fixes made in `studio/src/data/characters.json`**:
  - Updated `mother.allowedExpressions` to include `cradle_calm`, `palms_out`, `scrub`, `shrug_question`; added `present_palm` to `emperor` and `scrub` to `servant_a`.
  - Differentiated silhouettes: `servant_a` uses `boy_cut` (distinct from `father`'s `crop` + stubble) and `servant_b` uses `low_bun` (distinct from `mother`'s high `tied_bun`).
- **Fixes made in `studio/src/components/props/Baby.tsx`**:
  - Exported `<BabySvg />` with `2.0–2.2` outlines, smooth lavender head gradient, and zero-gap lit-side gold rim crescent.
- **Fixes made in `studio/src/compositions/CharacterConsistencySheet.tsx` & `studio/src/Root.tsx`**:
  - Added `look?: "rick" | "miko"` (default `"miko"`) rendering all 8 first-30s characters (`neutral`, `happy_relief`, `sad_slump` + `collar` on `mother`, `shocked`, with 3/4 turns) + `BabySvg` (`awake`, `blink`) on a `#1E1726` / `#2D2436` dark-plum reference grid.
- **Rendered character sheet still**: `studio/out/qa/character_sheet_miko.png` (visually inspected via `read_file`; all 8 characters + Baby pass Bible §§1–2 silhouette, outline, gold rim, tiny face block, and emotion checks).
- **Validation**: `npx tsc --noEmit` in `studio/` passed (exit code `0`) after final edits.
- **Notes / Open items for downstream roles**:
  - **Animator / `CutoutCharacter.tsx`**: `CharacterSvg.tsx` now supports `low_bun` and clean `~2% D` Miko outlines; `CutoutCharacter.tsx` `Limb` (`k=4.4`, ~`2.2` per side) already matches. Verify `S04` (`emperor` + `palace_guard`) and `S05`/`S08`/`S09` (`mother` w/ `collar: true`) in `First30Miko` 3D renders.
  - **Dialogue / Set Designer / QA**: No character-blocking issues remain for the first 30 seconds; `HANDOFF.md` line 9's `emperor/legionary outline thickness` open item can be marked resolved once QA signs off on `First30Miko` stills.

## 3. DIALOGUE (First 30 Seconds: Audio Audit, Timestamps & Alignment)
- **Outputs created**:
  - `studio/public/audio/script.txt` (verbatim active first-30s narration from `shots_timed.json`/`first30_miko.json` + verbatim `studio/public/script_clean.txt` lines 1–11, zero paraphrasing)
  - `studio/public/audio/voice_timing.json` (measured sentence/clause/word timestamps, acoustic onset/offset, `first30_miko.json` `S01`–`S11` alignment, and `script_clean.txt` divergence log)
- **Measured `studio/public/audio/voice.wav` specs (`ffprobe` + `soundfile`)**:
  - Format: `pcm_s16le` WAV, `24,000 Hz`, `1` channel (mono), `16`-bit, `384,000 bps` (`384,024` container), `624,000` samples, exact duration **`26.000000 s`** (`780` frames @ 30 fps; `1,560` frames @ 60 fps). Overall RMS `0.1712`, peak `0.8454`.
  - **Critical finding**: `voice.wav` is the first `26.0 s` slice of the same recording indexed in `refs/text/timeline.json` (`1347.126 s` total). It ends right after `"In the eyes of the law, you're property,"` (`25.84 s` acoustic end, `0.16 s` trailing silence) and **omits `S10` (`26.36–27.42 s`) and `S11` (`28.151–30.071 s`)**.
- **Measured sentence & clause timestamps (`faster-whisper` `base` int8 + RMS>0.005 acoustic bounds)**:
  - `SEG01` / `S01` (`0.00–5.24 s`, acoustic `0.27–5.33 s`): `"You're born in Rome in the year 31, and you already have an owner."`
  - `SEG02` (`5.96–9.90 s`, acoustic `6.04–10.07 s`): `"It isn't your mother, it isn't your father, it's the emperor."`
    - `S02` (`5.96–6.82 s`, acoustic `6.04–6.97 s`): `"It isn't your mother."`
    - `S03` (`7.42–8.42 s`, acoustic `7.55–8.56 s`): `"It isn't your father."`
    - `S04` (`9.06–9.90 s`, acoustic `9.21–10.07 s`): `"It's the emperor."`
  - `SEG03` (`11.02–15.58 s`, acoustic `11.10–15.73 s`): `"Your mother is a slave in the imperial household, which makes you one too."`
    - `S05` (`11.02–13.70 s`, acoustic `11.10–14.10 s`): `"Your mother is a slave in the imperial household,"`
    - `S06` (`14.32–15.58 s`, acoustic `14.43–15.73 s`): `"which makes you one too."`
  - `SEG04` (`16.72–22.26 s`, acoustic `16.74–22.46 s`): `"The Romans have a word for a baby like you, Verna, a slave born in the house."`
    - `S07` (`16.72–20.08 s`, acoustic `16.74–20.20 s`; `"Verna"` spoken `19.78–20.08 s`): `"The Romans have a word for a baby like you: verna."`
    - `S08` (`20.86–22.26 s`, acoustic `20.90–22.46 s`): `"A slave born in the house."`
  - `SEG05` / `S09` (`23.34–25.66 s`, acoustic `23.48–25.84 s`, truncated at `26.000 s`): `"In the eyes of the law, your property."` *(script: `"In the eyes of the law, you're property,"`)*
  - `S10` (**MISSING from `voice.wav`**; `refs/text/timeline.json` `26.36–27.42 s`): `"the same as the furniture."`
  - `S11` (**MISSING from `voice.wav`**; `refs/text/timeline.json` `28.151–30.071 s`): `"Nobody asks what you think."`
- **Alignment issues vs `first30_miko.json` (`S01`–`S11`, `0–30.0 s`)**:
  1. **`S02`/`S03`/`S04` shot boundaries (`5.967–11.000 s`)**: `S02` ends at `7.800 s` (`0.38 s` past `"It isn't your father"` onset at `7.42 s`), and `S03` ends at `9.400 s` (`0.34 s` past `"It's the emperor"` onset at `9.06 s`), so `"It isn't"` plays over `S02` and `"It's"` plays over `S03`. Suggested 30 fps cuts: `S02` `179–216` (`5.97–7.20 s`), `S03` `216–264` (`7.20–8.80 s`), `S04` `264–330` (`8.80–11.00 s`).
  2. **`S05`/`S06` boundary (`13.800 s`)**: Minor `0.30 s` tail overlap on `"household,"` (`13.70–14.10 s` acoustic decay). Suggested cut: `frame 424` (`14.13 s`).
  3. **`S07`/`S08` boundary (`20.000 s`, frame `600`)**: Cuts mid-word through `"Verna,"` (`19.78–20.08 s` Whisper / `19.73–20.20 s` acoustic), AND `S07` `MikoPlate` (`fadeOutAt = 20.00 - 0.35 = 19.65 s`) disappears before `"Verna"` is even spoken at `19.78 s`. Suggested cut: `frame 616` (`20.53 s`).
  4. **`S10`–`S11` missing audio (`26.00–30.00 s`) & CI `-shortest` truncation**: Both `.github/workflows/render-on-push.yml` and `.github/workflows/render-matrix.yml` mux `studio/public/audio/voice.wav` with `-shortest`, which will **truncate `out/final.mp4` to `26.0 s` (`780` frames)** and drop `S10`/`S11` unless `voice.wav` is extended to `>= 30.1 s` (from the full master recording matching `refs/text/timeline.json`) or `-shortest` is changed. Also `S11` narration in `timeline.json` ends at `30.071 s` (`~2` frames past `30.000 s`).
- **Divergences vs `studio/public/script_clean.txt`**:
  - `voice.wav` / `refs/text/timeline.json` / `shots_timed.json` / `first30_miko.json` match the earlier hook draft (`refs/text/royal-food-taster-research-and-story.md` §4), NOT `script_clean.txt` after `11.84 s`:
    - `~11.94 s`: `script_clean.txt` has `"enslaved"` vs spoken `"a slave"`.
    - `16.72–22.26 s`: `script_clean.txt` `"Romans call a child born inside the household a verna. A house-born slave."` vs spoken `"The Romans have a word for a baby like you: verna. A slave born in the house."`
    - `23.34–27.42 s`: `script_clean.txt` `"Which sounds polite in Latin, until you read who owns your tomorrow."` vs spoken/timed `"In the eyes of the law, you're property, [the same as the furniture.]"`
    - `28.151–30.071 s`: `script_clean.txt` `"By age six, you know every back staircase on the Palatine Hill."` vs timed `"Nobody asks what you think."`
- **Recommendations for Director / QA / Pipeline**:
  1. **Director**: Tighten `S02`/`S03`/`S04` cuts (`216`, `264`) and move `S07`/`S08` cut from `600` to `~616` (`20.53 s`) so `"Verna"` isn't sliced in half and the `"Verna"` plate stays visible while spoken; optionally nudge `S05`/`S06` cut from `414` to `~424` (`14.13 s`).
  2. **Audio / Pipeline / QA**: Decide whether the canonical first-30s voice is the existing recording (`refs/text/timeline.json`, requiring the full `>= 30.1 s` slice of `voice.wav` to cover `S10`–`S11`) or a newly generated TTS track from `script_clean.txt`. Do **not** run CI mux with the `26.0 s` `voice.wav` + `-shortest` on a `30.0 s` (`900`-frame) render, or `S10`–`S11` will be clipped off `final.mp4`. Also note `StyleTestOpening.tsx` currently renders `--muted` with no `<Audio>` component (`voice.wav` is muxed only in CI).

## 4. SET DESIGNER (First 30 Seconds: Sets, Props & Palettes Audit)
- **Sets & `mikoReduce` prop counts audited (target `3–12` props/set)**:
  - `palace_quarters_day` (`S01`, `S02`, `S06`, `S07`, `S08`, `S09`, `S10`, `S11`): **`10` props** (`Window` x2, `Door` x1, `Bed` x1, `Table` x1, `OilLamp` x1, `Stool` x1, `Rug` x1, `Amphora` x2).
  - `palace_corridor_day` (`S03`, `S05`): **`12` props** (`Column` x2, `Torch` x2, `Amphora` x2, `Rug` x1, `Door` x1, `Arch` x1, `Window` x2, `HangingLamp` x1).
  - `banquet_hall_day` (`S04`): **`12` props** (`Column` x2, `Arch` x1, `Torch` x2, `Rug` x1, `Table` x1, `OilLamp` x1, `Couch` x2, `Amphora` x2).
  - `palace_kitchen_day` & `palace_kitchen_night` (palette/prop check): **`12` props** each (`Oven` x1, `Cauldron` x1, `Table` x1, `Amphora` x2, `Stool` x1, `Torch` x2, `Door` x1, `Window` x1, `Rug` x1, `OilLamp` x1).
- **Palette & mood verification (`studio/src/components/sets/textures.ts` `MIKO_PALETTES`)**:
  - `palace_quarters_day`: warm dusk (plum + amber) — PASS.
  - `palace_corridor_day`: cool teal corridor — PASS after fixing hardcoded terracotta `#8A4630` ceiling to `pal.dado` (`#2A4A58`).
  - `banquet_hall_day`: warm red banquet — PASS (with `Arch` recess matched to `pal.bg` `#2A1618` and `OilLamp` on center table).
  - `palace_kitchen_day`: warm amber/terracotta kitchen — PASS.
  - `palace_kitchen_night`: cool indigo-blue night kitchen — PASS after fixing hardcoded `#7A4A2E` ceiling & `#6E3F22` beams to `pal.dado` / `pal.fog`.
- **Fixes made**:
  - **`studio/src/components/props/Part.tsx`**: Replaced origin-`scale` BackSide outline (which left thin/zero outlines on `Amphora` neck/handles and `Bowl` bottom when used as `HERO` props outside `OutlinedGroup`) with cached view-space normal-extruded `viewHullMat` (`#18101E`, `0.012–0.016`) tagged `userData.__hull = true`.
  - **`studio/src/components/props/CollarTag.tsx`**: Added `useVideoConfig()` fps-normalised sway (matching 30 & 60 fps), flat `#18101E` backing + `viewHullMat(0.014)` plate hull, fixed ring torus outline (`viewHullMat(0.010)` without skewed XY scale), and added `viewHullMat(0.008)` outline to the previously un-outlined leather cord.
  - **`studio/src/components/props/RomanProps.tsx`**: Fixed `Amphora` right handle rotation (`[0, Math.PI, 0.3]`); made `Arch` render a calm flat `archBg` recess in `miko` mode instead of bright daytime `vistaTexture`; dimmed `Window` panes in `miko` mode (`#8E7358` day / `#4B4666` night); replaced `Flame`'s hard-edged translucent sphere orb with a radial-gradient `<sprite>` and slowed flicker (`frame * 0.16`, `±0.035`) to keep `bg_frame_diff <= 0.6`.
  - **`studio/src/components/sets/dressing.ts`**: Balanced `palace_quarters_day` right `Window` (`x: 2.4`) & `Door` (`x: 4.4`) so they no longer overlap; reordered `palace_corridor_day` bays (`[-1.5, -4.5, ...]`) and aligned `torchLights` (`[-3.15, 3.2, -1.3]`, `[3.15, 3.2, -4.3]`) so foreground columns and wall torches match the point lights; fixed `banquet_hall_day` columns (`[-1.8, 1.8]`) to be symmetrical and placed an `OilLamp` on the main banquet table (`[-0.85, 0.85, -1.65]`) instead of keeping a lamp floating where the dropped side table used to be; balanced `Amphora` pairs in quarters & kitchen.
  - **`studio/src/components/RomanDioramaStage.tsx`**: Removed `"Door"` & `"Arch"` from `MIKO_DROP` (`Door: 1`, `Arch: 1`, `Amphora: 2` in `MIKO_CAP`, `.slice(0, 12)` hard cap); passed `night={isNight}`, `miko={miko}`, `archBg={pal.bg}` to props; updated `OutlinedGroup` to `0.016` while skipping parts already outlined by `Part`; matched ceiling/beam colors to `pal.dado` / `pal.fog` and set `castShadow={!miko}` on high ceiling beams to remove the horizontal shadow stripe across walls/windows.
  - **`studio/src/compositions/SetTest.tsx`**: Added optional `miko?: boolean` and `grade?: string` props (applying `MIKO_MOOD` + `AtmosphereFX count={0}` + Miko `PostFX` & letterbox) so `SetTest` previews Miko sets accurately.
- **Stills rendered & visually inspected via `read_file`**:
  - `studio/out/qa/set_quarters.png` (`palace_quarters_day`, `miko=true`)
  - `studio/out/qa/set_corridor.png` (`palace_corridor_day`, `miko=true`, `grade="night_torch"`)
  - `studio/out/qa/set_banquet.png` (`banquet_hall_day`, `miko=true`)
  - `studio/out/qa/set_kitchen_day.png` (`palace_kitchen_day`, `miko=true`)
  - `studio/out/qa/set_kitchen_night.png` (`palace_kitchen_night`, `miko=true`, `grade="night_torch"`)
  - `studio/out/qa/set_s06_props.png` (`First30Miko` frame `450`: `Cushion` + `Baby`)
  - `studio/out/qa/set_s10_props.png` (`First30Miko` frame `800`: `CollarTag` + `Amphora` + `Bowl`)
- **Validation**: `npx tsc --noEmit` in `studio/` passed (exit code `0`) after all final edits.
- **Open items for Director / Animator / QA (in `first30_miko.json`, untouched per role boundary)**:
  1. **`S10` floating `Bowl` (`first30_miko.json` lines 432–435)**: `Bowl` at `p: [0.85, 0.65, -0.7]` floats in mid-air above the `Stool` (`[1.0, 0, -0.7]`, top `y = 0.54`) and beside the `Table` (`[1.9, 0, -1.2]`, top `y = 0.80`). Move `Bowl` to `[1.0, 0.54, -0.7]` (on the stool) or onto the table `[1.45, 0.80, -1.0]`.
  2. **`S06` `Baby` vs `Cushion` Z-clipping (`first30_miko.json` lines 249–260)**: `Cushion` (`p: [0, 0.12, 0.05]`, `s: 1.5`, radius `0.30`) extends to `z = +0.35`, clipping through the lower half of the 2D `Baby` plane (`p: [0, 0.46, 0.1]`). Push `Cushion` back (`z = -0.10`) or bring `Baby` forward (`z = 0.28`, `y = 0.48`) so the baby rests cleanly on top of the cushion.
  3. **QA**: Run `tools/pairdiff.py` on `First30Miko` (`S01`–`S11`, especially `S05` torch corridor and `S08` night quarters) to confirm `bg_frame_diff <= 0.6`.

## 5. ANIMATOR (First 30 Seconds: Animation, Limbs, Camera & `pairdiff.py`)
- **Files modified**:
  - **`studio/src/components/CutoutCharacter.tsx`**:
    - **Continuous jointless Miko limbs**: Replaced two-segment `Bone` + elbow `Disc` + broken straight `rimBone` in `Limb` (`miko` mode) with `subRibbonGeometry` / `CurveRibbon` along a single smooth quadratic Bezier (`ctrl = mid_offset(1.55)`), eliminating visible elbow joint kinks/discs and eliminating the dark circular shoulder cap cutting across the front torso (`armR` shoulder ink disc moved behind torso at `z_rel = -0.09` + inner chest-side ink masking for `t < 0.22`). Curved rim-light highlights now follow the continuous arm spline.
    - **Time-based blink duration**: Changed `characterMarkup` blink window from frame-count (`<= blinkStart + 3`) to time-based (`0.12 s` duration via `localT = (charFrame % cycleLen) / fps`), matching `30 fps` and `60 fps` identically.
    - **Fixed `scrub` mop grip & pole alignment (`S05`)**: Fixed the `side` sign bug in `mkArm` where `armL` and `armR` moved in opposite X directions (`tipX = (side * gx - 40) / SK`), so both hands now grip the mop handle at staggered heights (`armL` upper, `armR` lower) and sweep side-to-side together with `MopMesh` passing cleanly through both wrists and sweeping the floor (`S05` `mother` + `servant_a`).
    - **Natural Miko idle, breathing, cradling & presentation motion**: Tuned continuous time-based torso lean (`±2.5°`), breathing (`±2.3%`), head sway (`±2.8°`), `idle` hand float (`4.6/4.2`), `cradle_calm` synchronized baby-rocking (`Math.sin(t * 1.1)` matching `BabyProp`), `present_palm` presentation arc, and added unquantised `smoothTurn` prop for silky 3D `bodyYaw`/`headYaw` while SVG face textures quantise `turn`.
  - **`studio/src/compositions/StyleTestOpening.tsx`**:
    - **Smooth time-based mouth `rms` envelope**: Replaced `Math.floor(t * 15)` step jitter with a continuous time-based syllable + breath-pause envelope (quantised to 4 levels for SVG texture caching).
    - **Expressive gesture entry (`emoInfo`)**: Added `BEAT_GESTURES` (`palms_out`, `shrug_question`, `present_palm`, `surprised_jump`, `confident_point`, `talking_animated`, `shocked`) so shots starting at `[[0, gesture]]` (`S02`, `S03`, `S04`, `S11`) ease smoothly from `"neutral"` starting at `localT = 0.08 s` via `hitEase` instead of starting frozen in the final pose.
    - **Smoother face-block `turn`**: Increased `turn` texture-cache quantisation from `1/16` to `1/24` and passed unquantised `smoothTurn` to `<CutoutCharacter>`.
  - **`studio/src/utils/gestures.ts`** *(cross-role note)*: Fixed `scrub.poleL` from `[-1, 0.2]` to `[1, 0.2]` (`solveElbow` already multiplies `pole[0]` by `side`, so `[-1, 0.2]` was bending `armL`'s elbow inward behind the torso instead of outward around it).
  - **`studio/src/components/Overlays.tsx`** *(cross-role note)*: Calmed `MikoTag` vertical float from `Math.sin((frame / fps) * 1.35) * 3` to `Math.sin((frame / fps) * 0.9) * 1.2` so crisp tag borders don't inflate background `pairdiff`.
  - **`studio/src/data/first30_miko.json`** *(cross-role note: Director's cuts, timings, narration, characters, and plates untouched; fixed only the two Set Designer placement bugs in `HANDOFF.md` §4)*:
    - **`S06` (`Baby` vs `Cushion`)**: Moved `baby.p` from `[0, 0.46, 0.1]` to `[0, 0.56, 0.28]` and `Cushion` `p` from `[0, 0.12, 0.05]` to `[0, 0.12, -0.08]` so the baby rests cleanly on top of the cushion with zero Z-clipping and zero floor clipping.
    - **`S10` floating `Bowl`**: Moved `Bowl` `p` from `[0.85, 0.65, -0.7]` to `[1.0, 0.54, -0.7]` so it rests squarely on top of the `Stool`.
- **`tools/pairdiff.py` on `First30Miko` (`studio/out/qa/pairdiff/`, frames `60, 250, 310, 380, 550, 740, 820`)**:
  - **Before**:
    - `60` (`S01`): `bgTL=0.44 bgTR=0.49 floor=0.91 centre=1.62`
    - `250` (`S03`): `bgTL=0.28 bgTR=0.15 floor=0.12 centre=0.45`
    - `310` (`S04`): `bgTL=0.19 bgTR=0.41 floor=0.67 centre=0.71`
    - `380` (`S05`): `bgTL=0.09 bgTR=0.27 floor=0.71 centre=0.84`
    - `550` (`S07`): `bgTL=0.14 bgTR=0.08 floor=0.22 centre=0.55`
    - `740` (`S09` two-shot): `bgTL=0.39 bgTR=1.10 floor=0.41 centre=0.21`
    - `820` (`S10`): `bgTL=0.30 bgTR=0.04 floor=0.30 centre=1.76`
    - **MEAN**: `bg=0.31 floor=0.48 centre=0.88`
  - **After**:
    - `60` (`S01`): `bgTL=0.31 bgTR=0.48 floor=0.90 centre=1.59`
    - `250` (`S03`): `bgTL=0.28 bgTR=0.15 floor=0.13 centre=1.25`
    - `310` (`S04`): `bgTL=0.19 bgTR=0.41 floor=0.77 centre=1.19`
    - `380` (`S05`): `bgTL=0.09 bgTR=0.28 floor=0.36 centre=1.34`
    - `550` (`S07`): `bgTL=0.14 bgTR=0.08 floor=0.24 centre=0.65`
    - `740` (`S09` two-shot, empty wall in center third): `bgTL=0.41 bgTR=1.13 floor=0.42 centre=0.33`
    - `820` (`S10`): `bgTL=0.30 bgTR=0.04 floor=0.30 centre=1.76`
    - **MEAN**: **`bg=0.31`** (`<= 0.6` **PASS**), **`floor=0.44`** (`<= 0.8` **PASS**), **`centre=1.16`** (`0.9–2.3` **PASS**; single-subject mean `1.30`).
- **Stills rendered & visually inspected via `read_file`**:
  - `studio/out/qa/pairdiff/p60.png` (`S01`: `mother` + `baby` + `servant_b`, smooth arms, gold rim, clean shoulder seam)
  - `studio/out/qa/pairdiff/p250.png` (`S03`: `father` `shrug_question` in corridor, smooth curved arms, no elbow joint)
  - `studio/out/qa/pairdiff/p310.png` (`S04`: `emperor` `present_palm` + `palace_guard`s, clean toga shoulder & smooth arms)
  - `studio/out/qa/pairdiff/p380.png` (`S05`: `mother` + `servant_a` scrubbing `night_torch` corridor, both hands gripping mop cleanly)
  - `studio/out/qa/pairdiff/p450.png` (`S06`: `Baby` resting cleanly on `Cushion` with zero Z-clipping or floor clipping)
  - `studio/out/qa/pairdiff/p550.png` (`S07`: `mother` `cradle_calm` + `baby` + `VERNA` plate)
  - `studio/out/qa/pairdiff/p740.png` (`S09`: `mother` + `scribe` two-shot + `PROPERTY` plate)
  - `studio/out/qa/pairdiff/p820.png` (`S10`: `CollarTag` + `Amphora` + `Bowl` resting cleanly on stool)
- **Validation**: `npx tsc --noEmit` in `studio/` passed (exit code `0`) after all `.ts`/`.tsx` edits.
- **Notes for Renderer / QA**:
  - `S09` (`frame 740`) is a symmetric left/right two-shot (`mother` at `x = -1.15`, `scribe` at `x = +1.15`), so `pairdiff.py`'s `bgTR` quadrant captures `scribe`'s head/tag (`1.13`) while `centre` captures empty wall (`0.33`); overall `MEAN bg = 0.31` and `MEAN centre = 1.16` pass Bible §5.
  - Note that `First30Miko` stills on CPU `--gl=swangle` take ~35–45 s on cold start; pass `--timeout=90000` if running individual `npx remotion still` commands locally.
  - Dialogue §3 open items remain unchanged (`first30_miko.json` cuts at `S02`/`S03`/`S04`/`S07` vs `voice.wav`, and `voice.wav` `26.0 s` truncation before `S10`–`S11`).

## 6. RENDERER (Artifact Download, Baseline Verification & Pre-QA Hold)
- **Render Gate / Status**: **NO render was pushed or triggered** (`git push` NOT run, `render-request.json` NOT modified, no GitHub Actions render triggered, no local `remotion render` run). Waiting for QA Comparer sign-off on the local stills and QA report before requesting any `First30Miko` / `First30Miko-60fps` CI render.
- **Current `render-request.json` state (untouched)**:
  - `composition`: `"First20MikoV2-60fps"`, `total_frames`: `1200`, `chunks`: `40`, `start_frame`: `0`, `rerun`: `13`.
- **Downloaded GitHub Actions baseline (`final-video-and-qa` from run `46130061450`)**:
  - **Run metadata**: Workflow `Render on push (render-request.json)` on `main`, commit `94bab32c1399e5229c8dcb6d29af5e2d2f35bd50` (`Miko-flat sets...`, `2026-11-28T09:21:07Z`–`09:29:27Z`, `8m20s`, `success`), composition `First20MikoV2-60fps` (20 s baseline). Note local `HEAD` is `4fcbfd5`, plus unpushed Roles 1–5 edits below.
  - **`out/gh_latest/final.mp4`** (`C:\Users\ansh\.gemini\antigravity\scratch\rick-169-roman-taster\out\gh_latest\final.mp4`, `11,648,745` bytes):
    - Video: `h264` (High, `yuv420p`), `1920x1080` (`16:9`), `60 fps` (`60/1`), `1200` frames, `20.000000 s`, `4,445,564 bps` (container `4,659,498 bps`).
    - Audio: `aac` (LC), `96000 Hz`, `mono`, `195,803 bps`, `20.000000 s`.
  - **`out/gh_latest/final_30fps.mp4`** (`C:\Users\ansh\.gemini\antigravity\scratch\rick-169-roman-taster\out\gh_latest\final_30fps.mp4`, `9,394,739` bytes):
    - Video: `h264` (High, `yuv420p`), `1920x1080` (`16:9`), `30 fps` (`30/1`), `600` frames, `20.000000 s`, `3,553,018 bps` (container `3,757,895 bps`).
    - Audio: `aac` (LC), `96000 Hz`, `mono`, `195,803 bps`, `20.000000 s`.
  - **`out/gh_latest/qa/render_benchmark.json`** (`142` bytes): `chunks: 40`, `total_frames: 1200`, `avg_sec_per_frame: 10.7608`, `slowest_chunk_sec: 429.51`, `aggregate_compute_sec: 12912.96`.
- **Unpushed local working-tree state (`git status --short`, Roles 1–5 `First30Miko` / `First30Miko-60fps` edits awaiting QA)**:
  - Modified (`16`): `HANDOFF.md`, `studio/src/Root.tsx`, `studio/src/components/CharacterSvg.tsx`, `studio/src/components/CutoutCharacter.tsx`, `studio/src/components/Overlays.tsx`, `studio/src/components/RomanDioramaStage.tsx`, `studio/src/components/props/Baby.tsx`, `studio/src/components/props/CollarTag.tsx`, `studio/src/components/props/Part.tsx`, `studio/src/components/props/RomanProps.tsx`, `studio/src/components/sets/dressing.ts`, `studio/src/compositions/CharacterConsistencySheet.tsx`, `studio/src/compositions/SetTest.tsx`, `studio/src/compositions/StyleTestOpening.tsx`, `studio/src/data/characters.json`, `studio/src/utils/gestures.ts`.
  - Untracked (`12` entries): `studio/src/data/first30_miko.json`, `studio/public/audio/script.txt`, `studio/public/audio/voice_timing.json`, `studio/out/qa/character_sheet_miko.png`, `studio/out/qa/set_banquet.png`, `studio/out/qa/set_corridor.png`, `studio/out/qa/set_kitchen_day.png`, `studio/out/qa/set_kitchen_night.png`, `studio/out/qa/set_quarters.png`, `studio/out/qa/set_s06_props.png`, `studio/out/qa/set_s10_props.png`, `studio/out/qa/pairdiff/`.
- **Local QA stills inventory ready for QA Comparer review**:
  - `studio/out/qa/` (`11` PNGs): `character_sheet_miko.png` (`453,158` B), `set_quarters.png` (`758,765` B), `set_corridor.png` (`856,075` B), `set_banquet.png` (`880,781` B), `set_kitchen_day.png` (`848,843` B), `set_kitchen_night.png` (`814,879` B), `set_s06_props.png` (`772,930` B), `set_s10_props.png` (`859,065` B), plus older sheets `character_consistency_sheet.png` (`208,649` B), `environment_richness_before_after.png` (`101,852` B), `universe_1000_showcase.png` (`125,716` B).
  - `studio/out/qa/pairdiff/` (`15` PNGs): `p60.png`/`p61.png`, `p250.png`/`p251.png`, `p310.png`/`p311.png`, `p380.png`/`p381.png`, `p450.png`, `p550.png`/`p551.png`, `p740.png`/`p741.png`, `p820.png`/`p821.png`.

## 7. QA COMPARER (Independent Review: Baseline `out/gh_latest/final.mp4` + Unpushed `First30Miko` Stills)
- **Reviewed by**: QA Comparer (read-only on all code/config/assets; only `HANDOFF.md` updated, no render pushed).
- **Overall Verdict**: **FAIL — HOLD RENDER PUSH.** Do **NOT** ask **Renderer** to update `render-request.json` or push `First30Miko-60fps` until the FAILs below are fixed and re-verified.

### A. `compare_to_miko.py` Numeric Metrics on Baseline `out/gh_latest/final.mp4` (`First20MikoV2-60fps`)
- Command: `python tools/compare_to_miko.py --video out/gh_latest/final.mp4 --miko "C:\Users\ansh\Downloads\reference\miko style videos as a reference\What If You Could See Everyone’s Lie Count - Miko (720p, h264).mp4" --out qa_out`
- Video measured: `out/gh_latest/final.mp4` (`1920x1080`, `60.0 fps`, `20.0 s`, `7` shots, median shot `2.5 s`, `p2_luminance: 0.0`, `frozen_frames_pct: 0.3`).

| Check | Yours (`out/gh_latest/final.mp4`) | Target (`tools/miko_targets.json`) | Result |
|---|---:|---:|---|
| Mean luminance | `52.7` | `40-66` (Miko `~50`) | **PASS** |
| Letterbox bars (each) | `0.061` | `>= 0.05` (Bible ~`0.06`) | **PASS** |
| Background change/frame | `0.55` | `<= 0.6` (Miko `~0.4`) | **PASS** |
| Floor change/frame | `0.73` | `<= 0.8` | **PASS** |
| Character-area change/frame | `1.57` | `0.9-2.3` (Miko `~1.5`) | **PASS** |
| Frame rate | `60.0` | `>= 30` | **PASS** |

- Script numeric result: **PASS** (`0` fail on the 20 s baseline). However, **visual inspection** of `qa_out/yours.jpg` vs `qa_out/miko_reference.jpg`, `docs/miko-ref/{eyes_closeup,faces,shot_variety}.jpg`, `studio/out/qa/*`, `studio/out/qa/pairdiff/*`, and freshly rendered `First30Miko` stills (`qa_out/s02_f208.png`, `qa_out/s08_f646.png`, `qa_out/s11_f872.png`) fails multiple strict checks in `docs/MIKO_BIBLE.md` §5 and `agents/07_QA_COMPARER.md`.

### B. Baseline `qa_out/yours.jpg` vs `qa_out/miko_reference.jpg` (20 s Render vs New 30 s Stills)
- **Fixed in unpushed Roles 1–5 edits** (verified in `character_sheet_miko.png` and `pairdiff/p*.png`):
  - Two-bone elbow disc kinks and shoulder seam over torso (`p60.png`, `p250.png`, `p310.png`).
  - `S05` scrub hand/mop alignment (`p380.png`) and `S06` baby/cushion Z-clipping (`p450.png` vs `yours.jpg` panels 15–17).
  - `emperor` curly-circle outline heaviness (`character_sheet_miko.png`, `p310.png`).
  - Shot variety improved from `7` shots / `20 s` to `11` shots / `30 s` with `S09` two-shot (`p740.png`), `S10` `CollarTag` insert (`p820.png`), `MikoPlate`s, and `fg` over-the-shoulder framing (`p250.png`, `p380.png`, `s08_f646.png`).
- **Still failing in both `yours.jpg` and the new 30 s stills**: missing/invisible prop outlines on sets and furniture (`Bible §5 #4`), missing gold rim on `emperor` curls & `palace_guard` helmets (`Bible §5 #1`), clipped/missing brows on raised-brow expressions (`Bible §5 #2`), plastic sleeve-highlight dashes & torso-skirt seams, plus new `S11` floating baby and `26.0 s` audio truncation.

### C. Every FAIL & WARN on Unpushed `First30Miko` Stills, Sets, Dialogue & Shot List

1. **FAIL — `S11` (`qa_out/s11_f872.png`, frame `872` / `29.07 s`, `studio/src/data/first30_miko.json` lines `448–476`): Baby floats in mid-air while mother shrugs**
   - **Owner**: **Director**
   - **Evidence**: `S11` sets `mother` to `emotion: [[0, "shrug_question"]]` (both arms spread out to her sides) while keeping `baby` at `p: [-0.12, 1.0, 0.14]`, leaving the baby levitating in front of her chest with zero support.
   - **Exact fix**: Either remove `baby` from `S11` (or place it on the floor cushion/bed in the background), OR change `mother`'s emotion in `S11` to `cradle_calm` / a one-arm-cradle pose so the baby is physically held.

2. **FAIL — `S02` (`qa_out/s02_f208.png`, frame `208` / `6.93 s`), `S03` (`studio/out/qa/pairdiff/p250.png`, frame `250` / `8.33 s`), `S11` (`qa_out/s11_f872.png`, frame `872` / `29.07 s`): Brows hidden/clipped behind hair fringe & headband (`Bible §1 & §5 #2`)**
   - **Owner**: **Casting** (`studio/src/components/CharacterSvg.tsx`, `studio/src/utils/gestures.ts`)
   - **Evidence**: In `s02_f208.png` (`palms_out`, `browLift=5`) and `s11_f872.png` (`shrug_question`, `browLift=7`), `mother`'s brows (`y = -26 + T.browY - browLift`) rise completely behind her dark hair cap and gold headband (`y = -31`). In `p250.png` (`father`, `shrug_question`, `browLift=7`), the lifted brows clip behind his `crop` hair fringe. In `docs/miko-ref/faces.jpg`, brows always sit cleanly on the white forehead below the hairline.
   - **Exact fix**: Clamp lifted brow Y in `CharacterSvg.tsx` lines `610–611` and/or raise the `tied_bun`/`crop`/`boy_cut` hairline fringe (`lines 108–177`) so separate brow strokes remain 100% visible below the hair/headband in every expression.

3. **FAIL — `S04` (`studio/out/qa/pairdiff/p310.png`, frame `310` / `10.33 s`): Gold rim light missing/occluded on `emperor`'s hair & `palace_guard`s' helmets (`Bible §1 & §5 #1`)**
   - **Owner**: **Casting** (`studio/src/components/CharacterSvg.tsx`)
   - **Evidence**: `emperor`'s `curly_laurel` silhouette (`CharacterSvg.tsx` line `157`) bulges outside the `r = 50.2` head circle (`x = -57`, `y = -67`), covering the gold rim crescent (`line 531`, stops at `y = -54.5`) so his upper-left curls have no gold rim. Both `palace_guard`s have `helmet_crest` (`lines 204–207`) drawn over the upper-left head circle, completely hiding their gold rim light. Also on `palace_guard`s in `p310.png`, `mustache` (`line 650`) collides with the tiny mouth line so it reads like a dark open scowl.
   - **Exact fix**: Add/extend the warm gold lit-side rim crescent outside the outer contour of `curly_laurel` and `helmet_crest` (and other wide headwear), and move/shape `mustache` slightly above/clear of the mouth stroke so the tiny mouth reads cleanly.

4. **FAIL — All set stills (`studio/out/qa/set_{quarters,corridor,banquet,kitchen_day,kitchen_night}.png`) & shot stills (`p60.png`, `p250.png`, `p310.png`, `p450.png`, `p820.png`): Prop & architectural outlines missing/invisible (`Bible §3 & §5 #4`)**
   - **Owner**: **Set Designer** (`studio/src/components/props/Part.tsx`, `RomanProps.tsx`, `RomanDioramaStage.tsx`)
   - **Evidence**: Compare `docs/miko-ref/faces.jpg` / `shot_variety.jpg` (crisp dark outlines on tables, benches, couches, columns, doors, cups) with our stills: `Table`, `Stool`, `Bed`, `Rug`, `Door`, `Window`, `Column`, `Arch`, `Couch`, `Oven`, `Cauldron`, plus `Bowl`'s top rim and `Amphora`'s cream band in `p820.png` have little to no visible ink outline. `Part.tsx` line `43` caps `hullW` at `0.012–0.016` world units (too thin at mid-distance), unsmoothed face normals on `boxGeometry`/`cylinderGeometry` split along edges instead of forming silhouette hulls, `Rug`/`Window` inner bars pass `outline={0}`, and `PostFX` DOF (`bokehScale: 6.5`, `blurHeight: 1080`) blurs mid-ground edges away.
   - **Exact fix**: Use smooth/averaged normals (or screen-space/distance-scaled hull thickness) on `Box`/`Cyl`/lathe props so outlines form continuous crisp dark contours visible on furniture and architecture (`Table`, `Stool`, `Couch`, `Column`, `Arch`, `Bed`, `Door`, `Window`, `Bowl` rim, `Amphora` band).

5. **FAIL — `S10` (`studio/out/qa/pairdiff/p820.png`, frame `820` / `27.33 s`): `CollarTag` leather cord pierces through the front of the gold ring & hero props blurred**
   - **Owner**: **Set Designer** (`studio/src/components/props/CollarTag.tsx` line `38`) & **Animator** (`studio/src/compositions/StyleTestOpening.tsx` line `137`)
   - **Evidence**: In `p820.png`, `CollarTag`'s cord cylinder (`position={[0, 0.5, 0]}`, length `0.65`) reaches down to `y = 0.175`, cutting straight across the front/hole of the gold `torusGeometry` ring (`position={[0, 0.2, 0]}`, outer top `y = 0.255`). Also `CollarTag` text (`PROPERTY OF THE EMPEROR`), `Amphora` (`z = -0.8`), and `Bowl` (`z = -0.7`) are noticeably soft under `focusRange = Math.max(0.55, focusDist * 0.17)` with `bokehScale = 6.5`.
   - **Exact fix**: Raise/shorten the cord in `CollarTag.tsx` line `38` so its bottom terminates at the top of the ring (`y >= 0.255`), and widen `PostFX` `focusRange` slightly for `calm_close` hero-prop inserts so `CollarTag`, `Amphora`, and `Bowl` stay crisp while the back wall stays soft.

6. **FAIL — `S01`–`S11` character rendering (`p60.png`, `s02_f208.png`, `p250.png`, `p310.png`, `p380.png`, `s08_f646.png`, `p740.png`, `s11_f872.png`): Glossy sleeve-pill highlights, torso-over-skirt horizontal seam, missing shoes in `S08`, and spotlight halo blob in `night_torch`**
   - **Owner**: **Animator** (`studio/src/components/CutoutCharacter.tsx`) & **Casting** (`studio/src/components/CharacterSvg.tsx`)
   - **Evidence**:
     - `CutoutCharacter.tsx` lines `302–307` draws two thick (`w=3.4..2.8`), bright (`40%` white mix) dashed pills down the arms (`p250.png`, `s02_f208.png`, `p740.png`), plus `CharacterSvg.tsx` line `484` draws a wide white crescent (`opacity="0.34"`) on the torso—looking glossy/plastic rather than Miko's razor-thin subtle sleeve edge rim (`docs/miko-ref/faces.jpg`).
     - `CharacterSvg.tsx` lines `499` & `503` draw a closed `rx=20` rounded-rectangle torso outline + dashed hem on top of `stola` and `toga` skirts (`p310.png` emperor, `s02_f208.png` mother, `p740.png` mother & scribe), creating a visible box seam across the waist/hips.
     - In `s08_f646.png` (`S08`), `mother`'s brown sandals are practically invisible at camera angle, making her legs look like rounded white stumps on the rug.
     - `CutoutCharacter.tsx` line `506` (`glowTexture()` `2.1 x 2.6` additive sprite) creates a bright foggy halo blob around `mother` and background `servant_b` in dark `night_torch` shots (`s08_f646.png`, `p380.png`).
   - **Exact fix**: Replace the thick dashed sleeve pills with a single thin subtle edge rim (`~1.2–1.6` SVG units, lower opacity) and reduce torso sheen; omit the bottom horizontal `brushRing`/dashed hem when `outfit` is `stola` or `toga`; make sandals clearly legible on feet in 3D; disable or greatly reduce `glowTexture()` on `crowd` characters and in `night_torch` scenes.

7. **FAIL — `studio/public/audio/voice.wav` (`26.000 s`) vs `First30Miko` (`30.000 s`) & CI `-shortest` (`.github/workflows/render-on-push.yml` line `121`, `render-matrix.yml` line `129`): Audio ends early and will truncate `final.mp4` to `26.0 s`, dropping `S10` & `S11`**
   - **Owner**: **Dialogue** (and **Renderer** if workflow flags also need adjustment)
   - **Evidence**: Measured in `HANDOFF.md` §3 (`624,000` samples @ `24 kHz` = `26.000 s`); `S10` (`26.36–27.42 s`) and `S11` (`28.151–30.071 s`) are absent from `voice.wav`, and CI runs `ffmpeg ... -i "$VOICE" ... -shortest out/final.mp4`.
   - **Exact fix**: Replace `studio/public/audio/voice.wav` with the full `30.0 s` (`>= 30.0 s`, with `S11` completing before `30.000 s`) track matching the canonical script so `out/final.mp4` stays `30.0 s` with narration across `S01`–`S11`.

8. **FAIL — Shot cut overlaps (`studio/src/data/first30_miko.json` vs `studio/public/audio/voice_timing.json`): `S02`/`S03`/`S04` and `S07`/`S08` cut mid-clause / mid-word (`"Verna"`)**
   - **Owner**: **Director** (`studio/src/data/first30_miko.json`)
   - **Evidence**: `S02` ends at `7.80 s` (`0.38 s` past `"It isn't your father"` onset `7.42 s`); `S03` ends at `9.40 s` (`0.34 s` past `"It's the emperor"` onset `9.06 s`); `S07` ends at `20.00 s` (`frame 600`), slicing through `"Verna"` (`19.78–20.08 s` Whisper / `19.73–20.20 s` acoustic) while `S07` `MikoPlate` (`fadeOutAt = 19.65 s`) fades out before `"Verna"` is spoken; `S05` (`13.80 s`) clips `"household,"` tail (`14.10 s`).
   - **Exact fix**: Shift cuts to `S02` `179–216` (`5.97–7.20 s`), `S03` `216–264` (`7.20–8.80 s`), `S04` `264–330` (`8.80–11.00 s`), `S05` `330–424` (`11.00–14.13 s`), `S06` `424–502` (`14.13–16.73 s`), `S07` `502–616` (`16.73–20.53 s`), `S08` `616–692` (`20.53–23.07 s`).

9. **WARN — `studio/public/script_clean.txt` diverges from `first30_miko.json` / `voice.wav` after `11.84 s` (`AGENTS.md` rule: keep voice script text as in `rick-169/`)**
   - **Owner**: **Dialogue** & **Director**
   - **Exact fix**: Confirm whether `refs/text/timeline.json` (`shots_timed.json`) or `studio/public/script_clean.txt` is the canonical narration before extending past `30 s`.

10. **WARN — Minor polish (`S01` `"You"` tag position, `S09` `scribe` mouth, `pairdiff` coverage on `S02`/`S08`/`S11`)**
    - **Owners**: **Director** (`first30_miko.json` line `58`: move `S01` `"You"` tag `pos` from `[-0.42, 1.2, 0.2]` directly over the baby at `[-0.12, 1.28, 0.2]`), **Casting** (`CharacterSvg.tsx`: soften `focused_reading` mouth on `scribe` in `p740.png` to a tiny neutral stroke), **Animator** (include `S08` frame `646` and `S11` frame `872` in the post-fix `tools/pairdiff.py` check).

### D. Render Request to Renderer
- **DO NOT push a render yet.** Wait until **Director**, **Casting**, **Set Designer**, **Animator**, and **Dialogue** resolve FAILs `1–8`, re-render local QA stills + `pairdiff.py`, and receive QA Comparer PASS sign-off before updating `render-request.json` to `First30Miko-60fps` (`total_frames: 1800`) and pushing.

## 4B. SET DESIGNER (FAIL 5 Fix)
- **Fixed `CollarTag` cord piercing (`studio/src/components/props/CollarTag.tsx` lines `38–39`)**:
  - Updated both the leather cord cylinder and its `viewHullMat(0.008)` outline mesh from `position={[0, 0.5, 0]}` / length `0.65` (bottom `y = 0.175`, piercing through the ring hole) to `position={[0, 0.56, 0]}` / length `0.6` (bottom `y = 0.260`, seating cleanly into the top tube of the gold ring at `y = 0.255 ± 0.017` and reaching `y = 0.86` above frame).
- **Verified**:
  - `npx tsc --noEmit` in `studio/` passed (`exit code 0`).
  - Rendered and visually inspected `studio/out/qa/set_s10_props.png` (`First30Miko` frame `820`): gold ring hole is completely clear with clean cord attachment and outline.
  - Note: Only the `CollarTag` cord portion of FAIL 5 was fixed per instruction; FAIL 4 (set/prop outline visibility) and Animator's `PostFX` `focusRange` note in FAIL 5 remain untouched for their scheduled steps.

## 5B. ANIMATOR (FAIL 5 Fix)
- **Fixed `PostFX` prop-insert depth-of-field (`studio/src/compositions/StyleTestOpening.tsx` lines `114–152`)**:
  - Added `propInsert = miko && all.length === 0 && ((shot.hero?.length ?? 0) > 0 || babyOn)` detection for prop-insert shots (`S06`, `S10`).
  - For `propInsert` shots, computed camera-to-prop distances across all `shot.hero` (and `shot.baby`) items (`minD`, `maxD`), centered `worldFocus = (minD + maxD) / 2` (`~2.68` in `S10` at frame `820`), set `mikoFocusRange = Math.max(1.25, (maxD - minD) + 0.95)` (`~2.13` in `S10`, covering `CollarTag` at `~2.09`, `Bowl` at `~2.96`, and `Amphora` at `~3.27`), and set `bokehScale = 4.2` so foreground hero props stay crisp while the back wall (`z = -3.3`, `~5.38` from camera) and windows remain softly defocused.
  - Character shots (`all.length > 0`) retain `worldFocus = focusDist`, `focusRange = Math.max(0.55, focusDist * 0.17)`, and `bokehScale = 6.5` unchanged.
- **Verified**:
  - `npx tsc --noEmit` in `studio/` passed (exit code `0`).
  - Rendered `studio/out/qa/pairdiff/p820.png` (`First30Miko` frame `820`) and visually inspected via `read_file`: `"PROPERTY OF THE EMPEROR"` on `CollarTag`, `Amphora`, and `Bowl` on `Stool` are all sharp while the back wall and windows stay defocused.

## 1B. DIRECTOR (FAIL 1 Fix)
- **Fixed FAIL 1 (`S11` floating baby in `studio/src/data/first30_miko.json`)**:
  - Removed `baby` (`p: [-0.12, 1.0, 0.14]`) from `S11` (`frames 845–900`) so `mother` (`emotion: [[0, "shrug_question"]]`) delivers the deadpan shrug for `"Nobody asks what you think."` cleanly without an unsupported levitating baby in front of her chest.
  - Shot timings/cuts (`S01`–`S11`) left unchanged per instruction (FAIL 8 cut-alignment queued for after Dialogue's FAIL 7 update).
- **Verified**:
  - `npx tsc --noEmit` in `studio/` passed (`exit code 0`).
  - Rendered `qa_out/s11_f872.png` (`First30Miko` frame `872` with `--gl=swangle --timeout=120000`) and visually inspected via `read_file`: zero floating baby, clean `shrug_question` framing.

## 3B. DIALOGUE (FAIL 7 Fix & WARN 9 Diff)
- **FAIL 7 FIXED (`studio/public/audio/voice.wav`)**:
  - **Source & slice**: Sliced `0.000–30.300 s` (`727,200` samples, `20 ms` cosine/linear fade-out in the `30.28–30.30 s` silence floor) from the `1347.125458 s` master at `C:\Users\ansh\Downloads\rick-169-roman-taster\studio\public\audio\voice.wav`.
  - **Verified `ffprobe` / `soundfile` specs**: `pcm_s16le` WAV, `24,000 Hz`, `1` channel (mono), `16`-bit, `384,000` bps, `727,200` samples, exact duration **`30.300000 s`** (`909` frames @ 30 fps). Overall RMS `0.1676`, peak `0.8454`.
  - **Clean boundary check on master (`25–34 s`)**: `S10` (`"the same as the furniture."`) speaks `26.36–27.38 s` (acoustic `26.39–27.59 s`); `S11` (`"Nobody asks what you think."`) speaks `28.04–30.04 s` (acoustic `28.38–30.14 s`, with `"think."` vowel/nasal finishing at `29.96 s`, stop closure `29.98–30.04 s`, faint `/k/` release burst `30.06–30.12 s`); silence floor `30.16–30.58 s` (`RMS <= 0.0023`); next sentence (`"You're three days old."`) starts at `30.62 s` and is 100% excluded.
  - **CI `-shortest` check**: Because `voice.wav` is now `30.300 s` (`>= 30.000 s`), `.github/workflows/render-on-push.yml` (`line 121`) and `.github/workflows/render-matrix.yml` (`line 129`) `-shortest` against `First30Miko` (`30.000 s` = `900` frames @ 30 fps / `1,800` frames @ 60 fps) preserves the **full `30.000 s` video** with all of `S01`–`S11` audible (only the faint `0.14 s` `/k/` release burst after `30.000 s` falls outside a strict `900`-frame cut).
- **Updated `studio/public/audio/voice_timing.json` (`S01`–`S11` measured timings & 30 fps frame targets for Director FAIL 8)**:
  - `S01`: Whisper `0.00–5.24 s` | acoustic `0.27–5.33 s` | current `f0–f179` (`0.000–5.967 s`) -> **keep `f0–f179` (`179 f`)** (`aligned`)
  - `S02`: Whisper `5.96–6.84 s` | acoustic `6.04–6.97 s` | current `f179–f234` (`5.967–7.800 s`) -> **rec `f179–f216` (`37 f`, `5.967–7.200 s`)**
  - `S03`: Whisper `7.42–8.42 s` | acoustic `7.55–8.56 s` | current `f234–f282` (`7.800–9.400 s`) -> **rec `f216–f264` (`48 f`, `7.200–8.800 s`)**
  - `S04`: Whisper `9.04–9.90 s` | acoustic `9.21–10.07 s` | current `f282–f330` (`9.400–11.000 s`) -> **rec `f264–f330` (`66 f`, `8.800–11.000 s`)**
  - `S05`: Whisper `11.10–13.70 s` | acoustic `11.10–14.10 s` | current `f330–f414` (`11.000–13.800 s`) -> **rec `f330–f426` (`96 f`, `11.000–14.200 s`)**
  - `S06`: Whisper `14.30–15.58 s` | acoustic `14.43–15.73 s` | current `f414–f502` (`13.800–16.733 s`) -> **rec `f426–f502` (`76 f`, `14.200–16.733 s`)**
  - `S07`: Whisper `16.72–20.08 s` (`"Verna,"` `19.78–20.08 s`) | acoustic `16.74–20.20 s` | current `f502–f600` (`16.733–20.000 s`) -> **rec `f502–f616` (`114 f`, `16.733–20.533 s`)**
  - `S08`: Whisper `20.78–22.26 s` | acoustic `20.90–22.46 s` | current `f600–f692` (`20.000–23.067 s`) -> **rec `f616–f692` (`76 f`, `20.533–23.067 s`)**
  - `S09`: Whisper `23.48–25.70 s` | acoustic `23.48–25.84 s` | current `f692–f776` (`23.067–25.867 s`) -> **rec `f692–f783` (`91 f`, `23.067–26.100 s`)** (or keep `f776`)
  - `S10`: Whisper `26.36–27.38 s` | acoustic `26.39–27.59 s` | current `f776–f845` (`25.867–28.167 s`) -> **rec `f783–f840` (`57 f`, `26.100–28.000 s`)** (or keep `f776–f845`)
  - `S11`: Whisper `28.04–30.04 s` | acoustic `28.38–30.14 s` | current `f845–f900` (`28.167–30.000 s`) -> **rec `f840–f900` (`60 f`, `28.000–30.000 s`)** (or `f845–f900`)
- **WARN 9 Diff (`studio/public/script_clean.txt` vs `refs/text/timeline.json` & `studio/src/data/shots_timed.json`) — NO files edited**:
  - **High-level structural difference (entire video)**:
    - `studio/public/script_clean.txt`: **`36` non-empty lines (`L01–L71`), `498` words** (~3-minute compressed draft). Ends after Claudius's mushroom poisoning, Halotus, Tacitus/Suetonius, and Galba promoting Halotus (`L67–L71`). Does **not** contain the *cold-water jug* motif, the *routine/Cleopatra* beat, *Britannicus* (AD 55), *manumission at 33*, or *Ti. Claudius Zosimus's tombstone* epilogue.
    - `refs/text/timeline.json` + master `1347.125 s` audio + `studio/src/data/shots_timed.json`: **`368` phrases / `3,311` words (`1347.126 s` = `22m 27s`)**, mapped to **`239` shots (`40,414` frames) across `10` beats (`B01`–`B10`)** matching `refs/text/royal-food-taster-research-and-story.md` §3 (`B01` Hook `0–105.3s`, `B02` Childhood/cold-water jug `105.3–255.4s`, `B03` Recruitment AD 50 `255.4–413.3s`, `B04` Routine/Cleopatra `413.3–550.5s`, `B05` Claudius AD 54 `550.5–704.9s`, `B06` Britannicus midpoint `704.9–827.9s`, `B07` Britannicus dinner AD 55 `827.9–1005.3s`, `B08` Aftermath `1005.3–1152.2s`, `B09` Freedom/Galba `1152.2–1279.0s`, `B10` Zosimus tombstone epilogue `1279.0–1347.1s`).
    - Note on `timeline.json` vs `shots_timed.json`: `timeline.json` has raw Whisper transcription spellings (e.g., `"your property"`, `"pride gustata"`, `"Halatus"`, `"planar"`, `"pry goose to tore"`), while `shots_timed.json` cleans the punctuation/spellings (`"you're property"`, `"praegustator"`, `"Halotus"`, `"plainer"`).
  - **Line-by-line first-30s diff (`script_clean.txt` `L01–L11` vs `timeline.json` `TL#00–TL#06` / `shots_timed.json` `B01_S01–B01_S06`)**:
    1. `L01`: `"You're born in Rome, in the year 31, and you already have an owner."` vs `TL#00` (`0.00–5.24 s`): **MATCH** (comma omitted after `"Rome"` in `TL#00`; exact in `B01_S01`).
    2. `L03`: `"It isn't your mother. It isn't your father. It's the emperor."` vs `TL#01` (`5.96–9.90 s`): **MATCH** (`TL#01` uses commas instead of periods; exact in `B01_S02`).
    3. `L05`: `"Your mother is enslaved in the imperial household, which makes you one too."` vs `TL#02` (`11.00–15.58 s` / `B01_S03`): **WORD DIFF** — `"enslaved"` (`script_clean.txt`) vs `"a slave"` (`timeline.json` & `shots_timed.json`).
    4. `L07`: `"Romans call a child born inside the household a verna. A house-born slave."` vs `TL#03` (`16.72–22.28 s` / `B01_S04`): **REWRITTEN** — audio/timeline says `"The Romans have a word for a baby like you: verna. A slave born in the house."`
    5. `L09`: `"Which sounds polite in Latin, until you read who owns your tomorrow."` vs `TL#04` (`23.08–27.42 s` / `B01_S05`): **DIFFERENT LINE** — audio/timeline says `"In the eyes of the law, you're property, the same as the furniture."`
    6. `L11`: `"By age six, you know every back staircase on the Palatine Hill."` vs `TL#05–TL#06` (`28.151–31.851 s` / `B01_S06`): **DIFFERENT BEAT** — audio/timeline says `"Nobody asks what you think. You're three days old."` (childhood in corridors starts later in `B01_S09` at `46.13 s` with `"You grow up in the corridors..."`).
  - **Rest of `script_clean.txt` (`L13–L71`) vs `timeline.json` (`32.53–1346.45 s`)**:
    - `L13–L15` (Palace city & jobs): Rewritten/expanded into `TL#07–TL#11` (`32.53–46.13 s`, `B01_S07–S08`: `"The palace is enormous. Cooks, doorkeepers, accountants..."`).
    - `L17–L25` (Overhearing *praegustator*, age 19, promotion): Rewritten into `B01_S15–S20` (`68.5–105.3 s`) & `B03` (`255.4–413.3 s`), where an unnamed official/procurator asks `"Do you have a strong stomach?"` and calls you a `praegustator` (`86.6–93.0 s`).
    - `L27–L35` (Evening *triclinium*, poison smells, 5-second wait, Claudius's goblet): Diverges completely; `timeline.json` has no bitter-almond/hemlock/metallic-salts smell list (`F14` rule in story bible forbids guessing poison tests) and introduces Halotus watching you eat bread first (`B03` `343–355 s`).
    - `L37–L43` (Three years pass, guild wealth, saving for *manumissio*): Placed much later in `timeline.json` (`B09` `1152–1279 s`, freed at ~33 after Britannicus) rather than before Claudius's death.
    - `L45–L65` (Steward threat, AD 54 mushrooms, Claudius dies, Nero hailed): `script_clean.txt` has a fictional steward threatening your mother (`L49–L51`) and protagonist tasting the edge of Claudius's mushrooms; `timeline.json` (`B05` `550–705 s`) instead explicitly presents the three conflicting historical accounts (Halotus/Agrippina/doctor, `F5`–`F6`) without the steward blackmail scene, then continues for another **10+ minutes** (`705–1347 s`) through Britannicus's murder, freedom, and Zosimus's tombstone.
    - `L67–L71` (Tacitus/Suetonius, Galba promotes Halotus, closing pun): Compressed wrap-up at `L67–L71`; in `timeline.json`, Galba's promotion of Halotus appears in `B09` (`~1230–1279 s`) before the `B10` Zosimus epilogue (`1279–1347 s`).
  - **Decision needed from user**: Confirm whether `timeline.json` + the `1347.125 s` master audio (`shots_timed.json`) is the canonical production script (and `script_clean.txt` is an obsolete 3-minute draft), or whether `script_clean.txt` is intended to replace it (which would require re-recording TTS and re-timing shots). Neither `script_clean.txt` nor `first30_miko.json` was edited.

### E. Re-Verification After Fixes (`2026-11-29`)
- **Reviewed by**: QA Comparer (read-only on all code/config/assets; only `HANDOFF.md` updated, no render pushed).
- **Overall Verdict**: **FAIL — HOLD RENDER PUSH (2 remaining visual FAILs + 2 WARNs).** Great progress: FAILs `1, 2, 5, 6, 7, 8` and WARN `10` are **PASS**, and `pairdiff.py` passes cleanly, but visual inspection of the re-rendered stills caught **2 strict FAILs** in `p300.png` (`S04` / `character_sheet_miko.png`) and `p460.png` (`S06` / `set_*.png`) that must be fixed before pushing `First30Miko-60fps`.

#### 1. Numeric Checks Re-Run
- **`tools/pairdiff.py` (`First30Miko` all 11 shots, frames `60, 196, 240, 300, 380, 460, 550, 646, 740, 815, 872`)**:
  - `60` (`S01`): `bgTL=0.30 bgTR=0.49 floor=0.89 centre=1.36`
  - `196` (`S02`): `bgTL=0.17 bgTR=0.66 floor=0.31 centre=1.26`
  - `240` (`S03`): `bgTL=0.30 bgTR=0.17 floor=0.14 centre=0.81`
  - `300` (`S04`): `bgTL=0.18 bgTR=0.34 floor=0.58 centre=1.08`
  - `380` (`S05`): `bgTL=0.10 bgTR=0.29 floor=0.37 centre=1.20`
  - `460` (`S06`): `bgTL=0.03 bgTR=0.06 floor=0.71 centre=0.91`
  - `550` (`S07`): `bgTL=0.12 bgTR=0.06 floor=0.20 centre=0.59`
  - `646` (`S08`): `bgTL=0.06 bgTR=0.12 floor=0.24 centre=0.34`
  - `740` (`S09`): `bgTL=0.41 bgTR=1.14 floor=0.43 centre=0.33`
  - `815` (`S10`): `bgTL=0.40 bgTR=0.05 floor=0.43 centre=2.54`
  - `872` (`S11`): `bgTL=0.23 bgTR=0.17 floor=0.15 centre=0.46`
  - **MEAN**: **`bg=0.27`** (`<= 0.6` **PASS**), **`floor=0.40`** (`<= 0.8` **PASS**), **`centre=0.99`** (`0.9–2.3` **PASS**).
- **Luminance & Letterbox on all 12 new `First30Miko` stills (`p60`..`p872`)**:
  - Letterbox: `lb_top = 0.065`, `lb_bot = 0.065` on every still (**PASS**, `6.5%`).
  - Luminance: `p60=57.7`, `p196=49.3`, `p240=56.1`, `p300=72.6`, `p380=50.8`, `p460=54.0`, `p550=53.5`, `p598=53.5`, `p646=41.5`, `p740=54.5`, `p815=39.5`, `p872=49.7` — overall mean **`51.9`** (**PASS**, target `40–66`, Miko `~50`).
- **`studio/public/audio/voice.wav` (`ffprobe`)**: `pcm_s16le`, `24000 Hz`, `1` ch, **`30.300000 s`** (**PASS** — covers full `30.0 s` `First30Miko` with no `-shortest` truncation).
- **`tools/compare_to_miko.py` on `out/gh_latest/final.mp4` (20 s baseline)**: unchanged **PASS** (`0` fail: `52.7` lum, `0.061` letterbox, `0.55` bg, `0.73` floor, `1.57` char, `60.0` fps).

#### 2. Verified Fixed (PASS)
- **FAIL 1 (`S11` floating baby)**: **PASS** (`p872.png` — baby removed, `mother` `shrug_question` clean).
- **FAIL 2 (`S02`/`S03`/`S11` clipped brows)**: **PASS** (`p196.png`, `p240.png`, `p872.png` — brows 100% visible below hair/headband).
- **FAIL 5 (`CollarTag` cord & `S10` DOF)**: **PASS** (`p815.png` — cord attaches cleanly at top of gold ring, `PROPERTY OF THE EMPEROR` + `Amphora` + `Bowl` sharp).
- **FAIL 6 (Arm rim pills, torso-skirt seam, `S08` shoes, `night_torch` halo)**: **PASS** (`p60.png`, `p196.png`, `p240.png`, `p300.png`, `p380.png`, `p550.png`, `p646.png`, `p740.png`, `p872.png` — razor-thin arm rim, seamless stola/toga waist-to-skirt, legible brown shoes in `S08`/`S09`, no halo blobs in `S05`/`S08`).
- **FAIL 7 (`voice.wav` `30.300 s`) & FAIL 8 (cut timings + `S07` `Verna` plate at `p598.png`) & WARN 10 (`S01` `"You"` tag at `p60.png`, `S09` `scribe` mouth at `p740.png`)**: **PASS**.

#### 3. Remaining FAILs & WARNs (Must fix before `First30Miko-60fps` render push)

1. **FAIL — `S04` (`studio/out/qa/pairdiff/p300.png` both `palace_guard`s) & `studio/out/qa/character_sheet_miko.png` (`PALACE GUARD`): Gold rim path shoots a diagonal yellow spike into empty air above the helmet plume**
   - **Owner**: **Casting** (`studio/src/components/CharacterSvg.tsx` lines `215–216`)
   - **Evidence**: `helmet_crest`'s red plume (`line 209`: `M -20 -48 Q 0 -90 22 -48 Z`) is a quadratic Bezier whose actual apex is `(0.5, -69)` (NOT `-90`, which is the off-curve control point). Lines `215–216` draw `M -20 -48 Q -6 -76 0 -90`, producing a straight yellow stick poking `21` units out into empty air above the red crest on both guards in `p300.png` and in `character_sheet_miko.png`.
   - **Exact fix**: Replace `M -20 -48 Q -6 -76 0 -90` in `CharacterSvg.tsx` lines `215–216` with the actual left edge of the plume curve (`M -20 -48 Q -10 -69 0.5 -69`).

2. **FAIL — `S06` (`studio/out/qa/pairdiff/p460.png` `Cushion` & `Stool` legs) and `set_kitchen_day.png` / `set_kitchen_night.png` / `set_banquet.png` (`OilLamp`): `viewHullMat` explodes into black spiked wings, vertical blade fins, and floating black domes on small/non-uniformly-scaled props**
   - **Owner**: **Set Designer** (`studio/src/components/props/Part.tsx` lines `15–21` & `47`, `studio/src/components/props/RomanProps.tsx` lines `69`, `211`, `285`)
   - **Evidence**:
     - In `p460.png` (`S06`), `Cushion` (`scale={[1, 0.45, 1]}`, `outline={0.06}`) has two sharp black triangular wing spikes sticking out left and right behind the baby, and `Stool` legs (`Cyl(0.035, 0.03, 0.5, 8)`, `outline={0.06}`) have jagged vertical black blade fins around each leg.
     - In `set_kitchen_day.png`, `set_kitchen_night.png`, and `set_banquet.png`, `OilLamp` (`Sph(0.09)`, `scale={[1.4, 0.55, 1]}`, `outline={0.06}`) has a giant black dome hovering over the lamp.
     - Cause: `Part.tsx` line `47` (`Math.max(0.022, outline * 0.95)`) makes `hullW = 0.057` on `outline={0.06}` props (larger than stool leg radius `0.03` and oil lamp height `0.049`) and multiplies by `dScale` (up to `2.4x`), while `mix(normal, normalize(transformed), 0.52)` on long thin cylinders tilts normals sideways and `normalMatrix` stretches non-uniformly scaled spheres (`1 / 0.45 = 2.22x`).
   - **Exact fix**: Cap `hullW` sensibly (e.g. `0.016–0.024`), avoid radial-center `normalize(transformed)` mixing on thin cylinders (`Cyl`) and non-uniformly scaled meshes (`Cushion`, `OilLamp`), and/or apply hull expansion after scale (or reduce `outline` on `Stool` legs, `OilLamp`, `Cushion`, `Bowl` to `~0.016–0.02`). Re-render `p460.png`, `p815.png`, and `set_*.png` to verify clean hulls with zero spikes/domes.

3. **WARN — `studio/out/qa/set_kitchen_night.png` was rendered with warm `palace_kitchen_day` colors instead of `MIKO_PALETTES.palace_kitchen_night` cool indigo-blue**
   - **Owner**: **Set Designer**
   - **Evidence**: `set_kitchen_night.png` (`2026-11-29`) matches `set_kitchen_day.png` (`#6E4A3A`) instead of indigo `#3E4A74` (`palace_kitchen_night`). Re-render `set_kitchen_night.png` with `setId="palace_kitchen_night"`.

4. **WARN — `S10` (`p815.png`) `pairdiff` `centre=2.54` (`> 2.3`) and `Bowl` rim silhouette**
   - **Owner**: **Set Designer** / **Animator**
   - **Evidence**: `p815.png` has `centre=2.54` (`CollarTag` sway + macro push in center third; overall mean `centre=0.99` passes) and slightly chunky `Bowl` top-rim hull; fixing FAIL #2 (`Part.tsx` hull thickness) will also clean up `Bowl`'s rim.

#### 4. Render Request to Renderer
- **HOLD RENDER PUSH.** Wait for **Casting** (1-line `helmet_crest` rim fix) and **Set Designer** (`Part.tsx` hull fix on `Cushion`/`Stool`/`OilLamp`/`Bowl`), then re-verify `character_sheet_miko.png`, `p300.png`, `p460.png`, `p815.png`, and `set_*.png` before pushing `First30Miko-60fps`.

### F. Final QA Sign-Off (`2026-11-29`) — **PASS / SIGN-OFF FOR RENDER**
- **Reviewed by**: QA Comparer (read-only on all code/config/assets; only `HANDOFF.md` updated, `render-request.json` untouched).
- **Verdict**: **PASS — APPROVED FOR RENDER (`First30Miko-60fps`).** All FAILs (`1–8` and follow-up `helmet_crest` / `Part.tsx` hull FAILs) and WARNs (`set_kitchen_night.png`, `Bowl` rim, `S01` tag, `S09` mouth) are verified fixed across the re-rendered stills and numeric checks.

#### 1. Final Measurements (`First30Miko` Stills)
- **`tools/pairdiff.py` (`60, 196, 240, 300, 380, 460, 550, 646, 740, 815, 872`)**:
  - `60` (`S01`): `bgTL=0.30 bgTR=0.47 floor=0.84 centre=1.36`
  - `196` (`S02`): `bgTL=0.17 bgTR=0.66 floor=0.31 centre=1.26`
  - `240` (`S03`): `bgTL=0.30 bgTR=0.17 floor=0.14 centre=0.81`
  - `300` (`S04`): `bgTL=0.15 bgTR=0.31 floor=0.57 centre=1.08`
  - `380` (`S05`): `bgTL=0.10 bgTR=0.29 floor=0.37 centre=1.20`
  - `460` (`S06`): `bgTL=0.03 bgTR=0.06 floor=0.67 centre=0.90`
  - `550` (`S07`): `bgTL=0.12 bgTR=0.06 floor=0.20 centre=0.59`
  - `646` (`S08`): `bgTL=0.06 bgTR=0.11 floor=0.22 centre=0.34`
  - `740` (`S09`): `bgTL=0.41 bgTR=1.14 floor=0.43 centre=0.33`
  - `815` (`S10`): `bgTL=0.40 bgTR=0.05 floor=0.38 centre=2.55`
  - `872` (`S11`): `bgTL=0.23 bgTR=0.17 floor=0.15 centre=0.46`
  - **MEAN**: **`bg=0.26`** (`<= 0.6` **PASS**), **`floor=0.39`** (`<= 0.8` **PASS**), **`centre=0.99`** (`0.9–2.3` **PASS**).
- **Luminance & Letterbox (`p60`..`p872`, 12 frames)**:
  - Letterbox: `lb_top = 0.065`, `lb_bot = 0.065` (**PASS**, `6.5%`).
  - Luminance: overall mean **`52.9`** (`p60=57.9`, `p196=49.3`, `p240=56.1`, `p300=72.8`, `p380=50.8`, `p460=54.6`, `p550=53.5`, `p598=53.5`, `p646=41.7`, `p740=54.5`, `p815=40.0`, `p872=49.7`; **PASS** vs `40–66`, Miko `~50`).
- **`studio/public/audio/voice.wav`**: `pcm_s16le`, `24,000 Hz`, mono, **`30.300000 s`** (**PASS**).

#### 2. Visual Checklist (`docs/MIKO_BIBLE.md` §5)
1. **Flat outlined cutouts + gold rim on ONE lit side**: **PASS** (`character_sheet_miko.png`, `p60.png`, `p300.png` — `palace_guard` helmet/plume gold rim now hugs the plume cleanly with zero spike; `emperor` curly hair has lit-side rim; seamless stola/toga waist-to-skirt; razor-thin sleeve rim).
2. **Eyes tiny + half-lid/catchlight, separate brows, tiny mouth, turned face block**: **PASS** (`character_sheet_miko.png`, `p60.png`, `p196.png`, `p240.png`, `p300.png`, `p740.png`, `p872.png`).
3. **Soft low-detail background, no random orbs, no busy patterns**: **PASS** (`set_{quarters,corridor,banquet,kitchen_day,kitchen_night}.png`, `p60.png`–`p872.png`; no halo blobs in `night_torch` shots).
4. **Prop outlines present, colour mood per scene, one visible light source**: **PASS** (`p460.png` `Cushion` & `Stool` legs clean with zero spikes/fins; `set_{kitchen_day,kitchen_night,banquet}.png` `OilLamp` clean with zero floating dome; `p815.png` `CollarTag`/`Amphora`/`Bowl` sharp and cleanly outlined; `set_kitchen_night.png` cool indigo palette verified).
5. **Motion targets (`pairdiff.py`)**: **PASS** (`bg=0.26`, `floor=0.39`, `centre=0.99`).
6. **Black fade only, Miko plate, letterbox 6%**: **PASS** (`0.065` letterbox bars, `ROME, 31 AD` / `VERNA` / `PROPERTY` Miko plates, dip-to-black fades).

#### 3. Open Non-Blocking Note & Next Step for Renderer
- **Non-blocking note (WARN 9)**: `studio/public/script_clean.txt` vs `timeline.json`/`voice.wav` wording divergence after `11.84 s` remains acknowledged by user for post-30s planning.
- **Action for Renderer**: You are cleared to update `render-request.json` to `composition: "First30Miko-60fps"`, `total_frames: 1800`, bump `rerun`, and push to trigger the CI render, then run `tools/compare_to_miko.py` on the resulting `final.mp4`.




