Version Six kit study: animation, staging, camera, checks and retention

All source files are under `C:/Users/ansh/Downloads/_v6/kit/inner/animated-shorts-kit/`.

# 1. Key rules and lessons (animation, acting, staging, camera, pacing)

**What the tutorial says went wrong in their v1** (transcript 01:30–02:37):
- **Outlines** were the same thickness everywhere.
- **Limbs** had no joints, so walking looked "stiff, like puppets".
- **The world** was empty, with flat colours and no contrast.
- **Logic** was broken: people walked through walls, shelves and each other.
- **The root cause:** every number in a borrowed skill (character sizes, camera positions, light) was tuned to one story. When the story changed, the numbers did not.

**Motion and acting** (from `02_STORY_FORMULA.md` and `rig.tsx`):
- Something moves in about 90% of frames.
- Characters never stand dead still. The `idle` action already includes:
  - breathing (3.3 s period)
  - a weight shift (6.4 s period)
  - head sway (4.7 s period)
  - arms that follow the breath with a lag
  - random glances every ~70 frames
  - seeded blinks (period of 78–142 frames, sometimes a double blink)
- Faces are never dead-front. Without a gaze target, a seeded resting 3/4 turn (0.22) and head roll are applied. In the reference, about 7 of 10 faces look off-lens at a partner or object.
- An `autoGaze()` helper makes every story character look at the nearest scene partner within 4 m, or else a nearby prop within 2.5 m.
- Talking adds three things on top of any action:
  - visemes that change every 3 frames (M/A/E/O)
  - head bob of 0.03·sin(f·0.37)
  - brow pops
- The `talk` action itself swaps through a 6-pose gesture bank every 16 frames, with backOut overshoot, while the other hand alternates between hip and open.
- Gestures pop in with backOut overshoot over 7–9 frames: point, cheer, wave, eureka, present, wink.
- Their 12 principles of animation appear in the code:
  - follow-through: the hat lags the head bob, and a carried basket swings behind the step
  - overlap: in `bounce`, the arms lag the body
  - squash and stretch: `bounce` uses squash 1 − 0.12 on landing
  - spring at the passing position of a walk
- Expressions are small and asymmetric by default: a lidded deadpan eye, a thick angled brow, and a small mouth that is 10–14% of head width with one corner higher. Big open or teeth mouths are kept for peak moments only (rage, shock, grin, fake).
- In the reference, brows carry the mood. They are heavy wedges, thick at the inner end and tapering to a point.
- The view (front, side or back) is chosen automatically from movement relative to the camera:
  - moving across the frame gives a side view facing the direction of travel
  - moving toward the camera gives a front view
  - moving away gives a back view

**Staging**:
- Staging persists across beats: the same crowd, cars and props stay put, so the camera can travel instead of cutting.
- Hands must really be on handles. `applyGrip` uses 2-bone IK plus a billboard-parallax correction.
- Carried baskets never sink into the floor. `applyCarry` bends the arm with IK to lift them.
- A crowd that is supposed to rush in must actually move. This was one of the few judge complaints they kept.
- Characters stand in the 3D world on a ground-solved hip height: the lower foot always stays on the floor.

**Camera** (measured on the reference channel, `03_CAMERA_GRAMMAR.md`):

| Measure | Value |
|---|---|
| Hard cuts per 65 s video | about 1 |
| Average shot length | 3.4–5.0 s (mean 4.2 s) |
| Short dissolves per video (3–6 frames) | about 13, placed at time or location changes |
| Time the camera moves faster than 10% of frame width per second | 77% |
| Time the camera drifts faster than 2%/s | 97% |
| Separate moves | about one every 2.2 s, median length 1.3 s |
| Median hold between moves | 0.4 s, and even holds keep creeping |

- **Move types:** push-in 53%, pull-back 22% (often a fast reveal), tilt/crane 13%, pan/truck/arc 12%.
- **Moves land on the narration word:** the push-in reaches the subject on its noun or verb.
- **Subject to subject:** travel with a pull-back plus an arc or pan, then push in. Never cut for this.
- **Ease:** the move ramps up in about 0.3 s, peaks at ~40% of its length, then settles more slowly. No linear moves and no hard stops. Fast moves get motion blur.
- **Shake:** no handheld noise (the reference measured 0.15–0.8 px rms). Small "kicks" happen only on real hits. Their v2 jumped up to 92 px between frames; v3 got it to 1.5 px.
- **Their own rules:**
  - edit only at a location change, a time change or a punchline
  - moves inside a take last 0.6–1.0 s, with the velocity peak at about 40%
  - always creep or drift at roughly 10–40% of frame width per second
  - use a whip only to hide an unavoidable staging change

**Pacing and story:**
- **Length:** 45–65 s and 145–250 words, read at 3.3–3.8 words per second.
- **Pauses:** the longest is about 0.4 s.
- **Hook:** one sentence in the first 1.7–5 s. No year and no "once upon a time"; open on a strange action, a paradox, or a conditional promise.
- **Arc:**
  1. Someone does something that looks stupid.
  2. People laugh at him, in short quoted lines in their own voices.
  3. It gets worse.
  4. "You see…" — he was right all along.
  5. The people who laughed pay for it.
- **Details:**
  - use small exact numbers, never statistics
  - grow things in threes ("one dropped, then another, then all eight")
  - show the result first, then the reason, with an everyday analogy
- **Ending:** a twist, punchline or callback, ending 0.1–0.5 s after the last word. No goodbye and no "subscribe".
- **Sound:**
  - one narrator, mastered to −14 LUFS
  - a music bed that never stops, 10–15 dB under the voice
  - sound effects tucked under the voice
- **Captions:**
  - 1–3 words, synced to the words, lowercase
  - bold white with a black outline, at 70% of frame height
  - extra text lives inside the world: newspaper headlines, door signs, jar labels
- **Light follows the story:** warm at the start, blue night at the climax, warm again for the explanation.
- **Detail budget:** characters stay simple, and the one story object is the most detailed and best-lit thing in the frame.

# 2. How their rig animates characters

**Structure** (`rig.tsx` and `charparts.ts`):
- Characters are 2D cut-outs. Each body part is painted once to a cached Canvas2D texture and mounted on an alpha-tested plane inside Three.js groups.
- Every part has an ink layer and a fill layer. All inks are drawn below all fills, so joints read as one continuous stroke.
- The whole character is billboarded toward the camera: `rotation.y = atan2(cam.x-p.x, cam.z-p.z)`.
- The hierarchy is:

```
root(yaw to camera, scale [dir*S/sqrt(sq), S*sq, S])
 └ hips(y = ground-solved hipY)
    ├ legL/legR: thigh(rot l[0]) > shin(rot l[1]) > foot(rot -(l0+l1)+l2)   ; thigh scaleY = 1-l[3] (front-view foreshortening "lift")
    └ torso(x=p.x, rot = -lean+tilt)
        ├ body (scaleY tsy)
        ├ armL/armR at (±SX, SY*tsy+sh): upper(rot a[0]) > fore(rot a[1]) > hand(rot a[2]) > prop/basket(counter-rotated + swing)
        └ neck(y = NECK*tsy + sh*0.6 + hy, rot hd) > head(y=HC) > [eyes,brows,mouth slide by 0.16*turn, x-scale 1-0.22|turn|] + hat(y += p.hat)
```

**Skeleton in metres** (`SK`):
- Legs: thigh (T) 0.18, shin (S) 0.18, ankle height (FH) 0.035. That makes the legs short, about 0.8 head heights.
- Hip half-spacing (HX): 0.06.
- Neck pivot 0.49 above the hips; head centre (HC) 0.205 above the neck.
- Shoulders at (SX 0.135, SY 0.375) relative to the hips.
- Arms: upper arm (UA) 0.215, forearm (FA) 0.20. Hands hang at the hip line.
- Head radii: RX 0.258, RY 0.252.

**Ground solve:**

```
drop(l) = T*(1-l[3])*cos(l0) + S*cos(l0+l1) + FH
hipY = max(drop(L), drop(R)) + p.y
```

**Pose representation.** A pose is one flat record of numbers, so any two poses can be blended:

```ts
type Arm = [shoulder, elbow, wrist];            // radians, mirrored per side
type Leg = [hip, knee, ankle, lift];
type Pose = { x, y, sq /*squash*/, lean, tilt, tsy /*torso stretch*/, sh /*shoulder lift*/,
  hd /*head roll*/, hy /*head bob*/, turn /*3/4 face turn*/, look, lookY, brow, hat /*hat lag*/,
  aL, aR: Arm; lL, lR: Leg; stL, stR /*arm stretch*/, hL, hR: 'fist'|'open'|'point'|'thumb',
  expr, vis /*viseme*/, blink, sweat, swing };
```

- `blend(a, b, k)` lerps every numeric field and every arm/leg array.
- Discrete fields (expression, hand shape) snap at k = 0.5.

**Actions are pure functions of the frame.** There are no stored keyframes, which makes rendering deterministic. The library is `ACTS: Record<ActName,(ctx)=>Pose>`, with 21 actions: idle, walk, talk, push, point, cross, flex, shrug, slump, bounce, cheer, tired, tiredWalk, wink, lookSide, think, present, proud, eureka, pull, wave.
- `ctx` carries:
  - frame f
  - t = f/30
  - lf (frames since this action started)
  - a per-character seed s (so two characters never move in sync)
  - view, pace, dir and scale
- Most actions are built on top of `idle(c)`, so breathing never stops.

**Walk cycle:**

```ts
ph = 2π*pace*t + s*2   // pace ≈1.45 steps/s
side view:  lR = legSide(ph, 0.44*amp); lL = legSide(ph+π, ...)
            legSide: hip = amp*sin(ph); knee = -(0.05+0.9*max(0,cos ph)^2); ankle = -0.45*max(0,-sin ph)*max(0,cos ph+0.2)
            arms counter-swing: aR = [-0.55*amp*sin(ph-0.3), 0.18+0.45*max(0,-sin(ph-0.7)), 0]
            lean 0.06; head roll -0.035*sin(2ph-0.9)
front view: legs use 'lift' foreshortening 0.3*max(0,cos ph)^2; body sway x=0.018 sin ph, tilt -0.035 sin ph
y = 0.014*max(0,cos 2ph)      // spring at passing position
hat = 0.012*sin(2ph-1.5)      // follow-through
tsy = 1+0.018*cos(2ph+0.4)    // torso squash per step
```

**Gesture entrance pattern:**

```ts
e = backOut(lf/9)          // backOut(t) = 1+(c+1)(t-1)^3 + c(t-1)^2, c = 1.9 -> overshoot
p.aR = blendArm(idleArm, targetArm, e)
```

Then a continuous secondary loop is layered on, for example a pointing jab of `0.07*max(0,sin(f*.26))^6`, or the `talk` gesture bank: 6 arm targets, re-picked every 16 frames by a hash, eased with backOut(bt*2.4).

**Sequencing an action timeline per character:**

```ts
...seq(lf, [[0,'idle','happy'], [20,'present','proud'], [W('wave','wave')+10,'cheer','grin']])
// seq() returns {act, expr, lf, from: prevAct, k: clamp((lf-start)/6)} -> 6-frame cross-fade
// computePose: if from && k<1: p = blend(ACTS[from]({...ctx, lf:999}), p, smoothstep(k))
```

`W(shot, word)` returns the local frame at which a word of the voice-over starts, so actions are keyed to the voice.

**Post-pose layers applied in `computePose`:**
1. Talk visemes plus head bob.
2. `applyGrip`: 2-bone IK of both hands onto a world-space handle. It slides along the camera ray onto the billboard plane so hand and bar line up on screen.
3. `applyCarry`: IK lifts the hand if the basket would go below 2 cm.
4. `sit`: fixed leg angles, hips pinned at 0.5 m.
5. Gaze: `look` (pupil shift 0.024 m), `turn = 0.55·g` (features slide), and head roll `−0.13·g`.

The IK solver:

```ts
ik(tx,ty,sx,sy,L1,L2,bend): base=atan2(dx,-dy); A=acos((L1²+d²-L2²)/(2L1d)); B=acos((L1²+L2²-d²)/(2L1L2)); return [base+bend*A, -bend*(π-B)]
```

**Easing helpers:**
- `sm` is smoothstep.
- `backOut` gives the overshoot.
- `pop(t) = 1+2.2(t-1)³+1.2(t-1)²` is an overshoot from 0 to 1.
- The camera's reference ease is `u^0.8` then smoothstep, which puts the velocity peak at about 42%.

**Staging API.** `stage(f)` is a pure function returning `{people: PersonP[], carts, cars, meters, things}`, built per shot with a switch on the shot name. Each person is:

```ts
{who, p: [x, 0, z], act/seq, expr, talk, gaze, hold, basket, view, dir, pace, seed}
```

- Paths use `pathAt(keys: [frame, x, z][])`: constant speed inside a segment, eased only at the path ends, smoothstep for lane changes.
- Velocity is the difference between frame f and f+1. That velocity drives the walk view and the facing direction automatically.

**Camera "takes"** (`camera.ts` and `takes.ts`):

```ts
K(atSeconds, subject|'arms:who'|'hand:who'|'cart:N'|'prop:x', size 'ECU'..'EWS', az, el, fov,
  {push: 1.05, move: 'arc'|'pullpush'|'pan'|'dolly'|'whip', lead: 0.3, dur: 0.8, arc, crane, settle, ease})
```

- The camera position is solved every frame from the subject's forward-kinematics key points: head top including hat, chin, cheeks, hands, feet.
- The solver fits those points into a target screen rectangle for the shot size. For a single CU, for example, the head is 0.8 of frame width and the head top sits at NDC 0.85.
- Because moves animate framing parameters rather than coordinates, the subject cannot drift out of frame.
- Every held key has an automatic creep and arc:
  - push ×2.5 creep, capped at +20%
  - an arc drift of ±5°
  - a settle push of 0.06 over 0.45 s at the cut
- The subject is smoothed over a ±0.33 s window and the operator over ±5 frames.
- Arc moves interpolate distance in log space, and `pullpush` adds a `bump·sin(πe)` pull-back mid-move.
- The move into a key starts `lead` seconds before the word (default 0.15) and lasts `dur` seconds.

# 3. Quality checks and gates

All of these run in code on every frame before any render (`gates.ts`, run by `render.command`). No render is allowed while a hard gate fails. A waiver needs a written reason that the human accepted.

**Hard gates:**

| Gate | What it catches |
|---|---|
| LOGIC | PP person through person (radius 0.2·scale); PCAR person in a car; CC car through car (oriented-box SAT test); PS person inside a solid; PM person through a parking meter; PT person through a table; PC person through a cart they are not holding; CK cart through cart |
| FLOOR | a person, cart or car more than 2 cm off the floor; a carried basket bottom below −4 cm |
| CAMIN | camera inside set boxes, cars, carts or meters, or below y = 0.05 |
| CAMFACE | camera less than 0.5 m from any head that is in view |
| CROP | subject's head or face points outside NDC, unless the setup is marked `ecu` |
| OCCL | subject's face hidden behind geometry or a cart; hidden behind a passing person counts only if it lasts 5 frames or more |
| FGBLOCK | a foreground non-subject covering more than 12% of the frame over the subject |

**Soft warnings:**

| Warning | What it flags |
|---|---|
| SIZE | head under 72% of the target size |
| OFFC | head centre more than 0.3 from its planned screen position |
| HEADROOM | head top above y 0.95 |
| CAPT | eyes or mouth inside the caption band (y −0.47 to −0.34) in CU/MCU shots |
| EDGE | a standing non-subject's face half cut by the frame edge |
| HANDS / FEET | hands out of frame in a gesture shot; feet out of frame in FS/WS shots |
| SIGN | a sharp text sign in the eye zone |
| MISS | the named subject is not in the staging |

**Smoothness check:**
- Per-take camera jitter and acceleration, in pixels.
- Reference values for clean shots: jitter 0.15–0.8 px, acceleration 0.3–1.5 px.
- Their result: v2 had 7,906 issues on 1,511 frames; v3 had 0.

**Whole-video review** (`tools/sheet.py`):
- Contact sheets with one thumbnail every 0.5 s, 5×4 per sheet with timestamps.
- It also writes `motion.txt`, which flags:
  - **CUT:** a hard change.
  - **POP:** more than 1% of the frame jumps in a single frame.
  - **FREEZE:** more than 1 s with no motion. This is the check that catches people just standing there.
- The rule is that Claude must look at the whole video before saying "done", never just a few stills. Stills once hid a basket sunk into the floor and a camera inside faces.

**Process rules:**
- **Judge agent each round:** scores characters, world, light, camera, logic and overall out of 10 against the reference. The human decides what to fix, and "cartoon magic" is not a fault.
- **Versions:** never delete one; archive v1, v2, v3… and roll back when a new version is worse (they went from v7 back to v6).
- **Comparisons:** use numbers, not opinions.
- **Engine:** put fixes into the shared engine, not into one video's copy.
- **Agents:** one per problem area, and each agent edits only its own files.

# 4. Retention (keeping viewers watching)

- **Hook in 1.7–5 s:** one sentence that opens on a strange action ("He poured cooking oil into the sea"). The underdog form performed best.
- **Story shape:** the underdog arc with laughers who pay at the end; short quoted voices of people mocking him; escalation in threes.
- **Result before reason:** show the result or disaster first, then explain it with an everyday analogy ("ever blown on a bowl of soup?").
- **Constant visual change:**
  - something moves in about 90% of frames
  - the camera moves 77% of the time
  - a new move about every 2 s
  - a new framing or scene every 1–3.5 s, done by camera travel rather than cuts
  - push-ins land on the key word
- **Continuous sound:** the music bed never stops; −14 LUFS; 3.3–3.8 words per second, and no pause longer than 0.4 s.
- **Ending:** cut 0.1–0.5 s after the final line, with no outro.
- **Captions:** 1–3 words, word-synced, at a fixed height. More text lives in the world as headlines, signs and labels.
- **Light that follows the arc:** warm, then blue for the climax, then warm again.
- **The hero object** is the richest thing on screen, and the world behind the characters is detailed.
- **Mood:** small asymmetric expressions and big peak expressions only at the beats, so the peaks hit harder.

**Takeaway for our "people just standing" problem:** their rig never leaves a character in a static pose.
- `idle` always breathes, shifts weight, sways and glances.
- Every gesture enters with an overshoot, then keeps running a secondary loop.
- Actions are sequenced per character and keyed to the voice words with `seq()` and `W()`, with 6-frame cross-fades between them.
- Gaze is always aimed at a scene partner.
- The camera itself is moving 77% of the time.
- `sheet.py` flags FREEZE for any second with no motion.