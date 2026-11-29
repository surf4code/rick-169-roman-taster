# Miko recipe (learned by rebuilding Miko frames in code)

Source: 5 frames of "What If You Could See Everyone's Body Count - Miko" rebuilt by hand in `studio/src/mikolab/`
(T03 bathroom close-up, T05 mom close-up, T06 kitchen wide, T11 garage wide, T12 doorway close-up), each scored
with `tools/mlab_compare.py` (mean abs diff, SSIM) and `tools/mlab_cells.py` / `tools/mlab_edges.py` until close.

| frame | start diff | now diff | SSIM now |
|---|---|---|---|
| T03 close-up | 14.8 | 10.5 | 0.875 |
| T05 mom close-up | 16.4 | 15.3 | 0.867 |
| T06 kitchen wide | 42.8 | 16.7 | 0.752 |
| T11 garage wide | 19.9 | 15.2 | 0.803 |
| T12 doorway close-up | 11.3 | 10.5 | 0.877 |
| T08 bus rack focus | 24.8 | 19.2 | 0.769 |
| T10 night hallway OTS | 19.4 | 15.9 | 0.732 |
| T02 number reveal | 22.6 | 18.5 | 0.883 |
| T01 courtyard opening | 27.2 | ~28 (layout learned, score noisy) | 0.65 |

## 1. What Miko actually is
- **Sets are 3D rooms** (true perspective, real depth blur), lit softly. **Characters are flat 2D** cut-outs placed in them.
  Building the characters in 3D (toon shader) was the wrong path; building the sets flat was also wrong.
- The light looks **baked/painted**: flat albedo colours + soft light pools, shafts and glows. In three.js the reliable
  way is `ambientLight intensity = PI` (rendered colour == albedo) and paint the light on top (or on a canvas texture
  glued to the wall so furniture in front occludes it).

## 2. Frame finish
- Letterbox: rows 0-44 and 675-720 black (6.25 % each).
- Soft image: sets blurred 1 px in wides, 6-7 px in close-ups (DOF); characters 0.5 px.
- Light vignette (about 0.35-0.5 at the corners), fine animated grain ~5 %.
- Text = **white, heavy, soft glow, no box**, floating in the scene (numbers above heads, words in negative space).

## 3. Characters (all numbers are fractions of the head radius r)
- Head: circle for the lead, **egg** for women (wide cheeks, softly pointed chin). Ink width 0.065-0.07 r, colour `#151230`.
- Face: eyes +-0.34 r apart, 0.115 x 0.16 r ovals with a catchlight; half-lid line 0.13 r above the eye; brows 0.33 r above
  the eyes, 0.18 r half-length, 0.068 r thick; mouth 0.39 r below the eyes. `turn` slides the whole face sideways (3/4 view).
- The head takes the scene light: lit-side colour -> shadow-side colour gradient (pink-white vs blue-lavender at night),
  plus an optional **inner light streak** near the edge facing a coloured light.
- Rim light: on the lit side a soft glow outside the silhouette AND a bright edge that eats into the ink line.
- Body: neck stub 0.94 r below centre; shoulders 1.1 r below, +-1.15 r wide and rounded; arms are thick tubes
  (0.34-0.36 r) with a real elbow (two straight segments, round join), **mitten hands** = circle + finger arc.
- Full body: torso 1.12 r .. 3.17 r, hands at 3.6 r, feet at 5.15 r (head is ~20 % of the height).
- Hands are almost always doing something: holding a pan, a jar, a phone, a toothbrush, in a pocket.

## 4. Camera and cuts
- Slow push-in on almost every shot (2-8 % over the shot), hard cuts on the voice pauses, close-ups with heavy DOF,
  wides with a foreground object for depth, same set reused from different cameras (T06 wide -> T05 close-up).

## 5. Reuse (this is what makes it cheap)
- `mikolab/chars.tsx`: MikoHead, HoodieBody, StandingGuy, MomHair, CardiganBody, Mitten, Sleeve.
- `mikolab/roman.tsx`: RomanBust, RomanFigure (tunic / toga / stola / cuirass), RomanHair, Baby.
- `mikolab/sets.tsx`: QuartersSet, CorridorSet, HallSet, each with any camera.
- `mikolab/Preview30Miko.tsx`: the 30 s preview built only from the parts above.

## 6. More lessons (second night)
- **Anchor 2D characters to the 3D floor.** Project the foot point through the shot camera every frame and scale by
  pixels-per-unit at that depth (`Anchored` in Preview30Miko). Without it, characters slide over furniture when the camera moves.
- **Each character has its own depth blur** (T08): the foreground person is soft, the talkers are sharp.
- **Over-the-shoulder** (T10): a dark, faceless, heavily blurred back-of-head frames the subject.
- **Light belongs on surfaces**: lamp throw as a cone decal on the wall, window light as a patch on the floor
  (canvas texture, additive). A big overlay glow reads as fog.
- **Signature shaft**: a projected window->floor beam with slow dust motes.
- **Opening**: exterior establishing shot from the ground with a wide lens (~72 deg), close back block, set-back side
  blocks, near blocks with big tilted windows, place + year as a big glowing word. Then cut inside on the first voice pause.
- **Whip-pan**: 0.25 s horizontal motion blur + slide into a new location.
- Shots stay smooth at 60 fps: in-shot frame difference <= ~1 (cuts only on the voice pauses).
- **Number reveal** (T02): the counter gets its own shot; the camera tilts up off the crown + curl of the head,
  the numeral is a wide round heavy glyph with a soft glow, sparkle dots around it, fogged mirror with two light columns.
- **Type**: a heavy round sans (Poppins Bold, OFL, bundled in `studio/public/fonts`, loaded with FontFace before render);
  the render machine has no Poppins, so without bundling the words fall back to a generic font.
