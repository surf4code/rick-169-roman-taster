# Animation spec for the Tudor film (Remotion, TudorFigure). Target: no visible character holds a pose for more than 1.5 s.

**Conventions.** These match `tudorchars.tsx` and `engine.tsx`.

- 30 fps. `f` is the frame number, `t = f/30`, and `lf` is the number of frames since the action started.
- `r` is the head radius. Figure space is cx = 640, cy = 340, r = 42.
- Arm points are offsets from the shoulder, in units of r. **x is positive outward** (away from the body midline). Screen x = S.x + sd·x·r, where sd = −1 for the left arm and +1 for the right. **y is positive downward.**
- The shoulder S comes from `tudorArm(sd,…)[0]`, which is about (±0.65r, cy + 1.32r).
- Upper arm and forearm are each about 0.78r, so reach is at most 1.56r.
- All E (elbow) and H (hand) values below were checked against those lengths with a 2-bone IK solve.
- Rest pose today: E (0.21, 0.75), H (0.09, 1.52).
- Head centre is at (−0.65, −1.32) relative to the shoulder. Chin is at (−0.65, −0.42) and mouth at (−0.65, −0.85).
- The hip pivot is at (cx, cy + 3.2r) and the foot at cy + 5.15r, so a leg is 1.95r long (thigh about 0.98r, shin about 0.98r).
- The right arm is the default "dominant" arm. Mirror for left-handed use.

## 0. Engine changes needed first (TudorFigure / ActorView)

Add these props to `TudorFigure`:

```ts
lean?: number      // deg, rotates the upper-body group (torso, arms, neck, head, royal, pendant) about the hip pivot (bx, cy+3.2r); legs and skirt stay
pitch?: number     // 0..1 forward bow: upper group scaleY(1-0.22*pitch) about the waist; head dy += 0.55r*pitch; head tilt += 15*pitch*sign(turn||1)
sq?: number        // squash: whole figure scale(1/sqrt(sq), sq) about the foot (cx, cy+5.15r)
dy?: number        // whole-body vertical offset in r (negative = up / jump; positive = kneel or sit drop)
headTilt?: number; headDx?: number; headDy?: number   // pass tilt to MikoHead; translate the head group
shoulderDy?: number // shrug: both shoulder points dy (r)
legL?: Pt[]; legR?: Pt[]  // [hip, knee, foot]; draw two tube segments; omit = straight (current behaviour)
handL?: Hand; handR?: Hand  // 'mitten' | 'point' (mitten + 0.22r index capsule along the forearm) | 'fist' (circle 0.15r) | 'open' (mitten x1.15, thumb out) | 'palmUp'
propL?: PropSpec; propR?: PropSpec  // {kind, angle}: drawn at the hand point, rotated by forearm angle + angle
```

- **Far arm.** When |turn| > 0.3, draw the far arm (sd = −sign(turn)) **behind** the torso and scale its outward x by (1 − 0.35|turn|).
- **Arms in actions.** Change the `Actor` type to take `act?: Seq` (see section B). `ActorView` calls `computePose(actor, T, ctx)` and returns a Pose, which then maps onto these props.
- **Props library** (Tudor):
  - goblet, cup, letter, quill, book, rose, fan, handkerchief, purse, crown, sword, candle, baby (exists), lute, chess piece, ring, rosary, platter.
  - Each prop has a swing of ±4° that lags the hand by 3 frames.

```ts
type Pose = { aL:[Pt,Pt]; aR:[Pt,Pt] /*E,H in r, shoulder-relative*/; lean:number; pitch:number; sq:number; dy:number;
  headTilt:number; headDx:number; headDy:number; shoulderDy:number; turn:number; look:[number,number];
  legL?:Pt[]; legR?:Pt[]; stride:number; handL:Hand; handR:Hand; expr:string; propL?:PropSpec; propR?:PropSpec };
const backOut = (t:number,c=1.9)=>{t=Math.min(1,Math.max(0,t));return 1+(c+1)*(t-1)**3+c*(t-1)**2;};
const blend = (a:Pose,b:Pose,k:number):Pose  // lerp numbers + points; snap expr/hand/prop at k=0.5
// seq(lf,[[0,'clasp','neutral'],[W('word'),'point','angry'],...]) -> 6-frame smoothstep cross-fade between acts
// W(lineIdx, word) = frame of that word, from the timeline (add per-word times to timeline.json via forced alignment)
```

## A. Pose and action library (40 actions)

Notation:

- **E/H** are elbow/hand offsets in r (x outward, y down).
- **lean** and **tilt** are in degrees. A positive tilt rolls the head toward the dominant (R) side.
- **dy** and **sq** are as defined above.
- **Dur** is in frames, written as in / hold / out.
- **Ease codes:**
  - BO = backOut overshoot (c = 1.9)
  - ANT = anticipation, a move of 20% in the opposite direction over 3–4 frames before the main move
  - SS = smoothstep
  - EI = ease-in (accelerating) for impacts

**Base layer.** Every action is added on top of the base layer (#1) unless it says otherwise.

| # | Action | Arms L / R (E → H) | Lean / tilt | Body (dy, sq, pitch, other) | Legs | Dur | Ease | Loop |
|---|---|---|---|---|---|---|---|---|
| 1 | **idle_base** (always on) | Current arms. Add +0.02r·breath to H.y, lagged 5 f. | lean ±1.5°·sin(2πt/6.4+s); tilt ±2°·sin(2πt/4.7+s) | sq = 1 + 0.012·sin(2πt/3.3+s); hip x ±0.04r with the weight shift; glance to a new gaze target every 60–80 f (seeded); blinks as now | weight leg shifts 0.03r | ∞ | sine | yes |
| 2 | clasp (lady default rest) | both E(0.11,0.77) H(−0.62,1.05) | 0 / 3 | — | — | 8/–/8 | SS | hold |
| 3 | hands_on_hips | both E(0.44,0.64) H(0.02,1.30), fist | 0 / −4 (chin up) | sq 1.02 (chest out) | feet x ±0.1r wider | 8/hold | BO | hold |
| 4 | hand_on_hip (one) | R hips; L rest | 4 toward hip side / 5 opposite | — | weight on the R leg | 8 | BO | hold |
| 5 | arms_crossed | L E(−0.02,0.78) H(−0.78,0.62), drawn behind; R E(0.08,0.78) H(−0.70,0.80), drawn in front; both fists | −2 / 6 | — | — | 10 | BO | hold |
| 6 | think_chin | R E(−0.69,0.36) H(−0.62,−0.42), fist; L E(0.08,0.78) H(−0.70,0.78) supporting the elbow | 0 / 8 | look (0.3, −0.4) | — | 10/hold | SS | tap chin: H.y += 0.04r every 20 f |
| 7 | hand_on_heart | L E(0.39,0.68) H(−0.38,0.55), open; R rest | −3 / −6 | eyes closed or lash | — | 8/24/8 | SS | no |
| 8 | present (palm-up explain) | R E(0.29,0.72) H(1.05,0.55), palmUp; L clasp | 3 toward the hand / 5 away from it | — | — | 7/12–30/8 | BO | no |
| 9 | **talk_bank** (default for any speaker) | Dominant arm re-picks every 14–18 f (hash on seed + f) from: present; present_low E(0.19,0.76) H(0.95,0.95); heart; half-shrug; point at 60% blend; fist_beat H(0.45,0.85). Other arm alternates hip and clasp every 48 f. | ±3 / ±4 | headDy 0.03r·sin(f·0.37); on stressed syllables, a fist_beat drop of 0.05r over 3 f | — | each pose 7 f in | BO (bt·2.4) | yes |
| 10 | point (side / accuse) | R E(0.76,0.16) H(1.50,−0.10), point; L hip | 5 toward / −3 | — | front foot steps 0.15r | ANT 4 (H to (0.4,0.9)) / snap 5 / hold 20 | ANT + BO | jab: +0.07r·max(0,sin(f·.26))^6 along the arm |
| 11 | point_up (to heaven, or "the king") | R E(0.69,−0.36) H(1.05,−1.05), point | 3 / −8 | look up | — | 6/20 | BO | no |
| 12 | wave | R E(0.78,−0.02) H(0.85,−0.80), open | 0 / 6 | smile | — | 6 in, 3 cycles | BO | forearm ±22° about the elbow, period 12 f |
| 13 | shrug | both E(0.23,0.74) H(1.00,0.60), palmUp | 0 / 10 | shoulderDy −0.12r; headDy +0.06r; brows raised | — | 6/12/8 | BO | no |
| 14 | facepalm | R E(−0.53,−0.58) H(−0.62,−1.35), open over the eyes | 0 / −12 | pitch 0.2; headDy +0.08r on impact | — | 5/24/10 | EI | no |
| 15 | hands_to_cheeks (shock "oh") | both E(0.50,−0.60) H(−0.10,−1.10), open | 0 / 0 | hop dy −0.15r at f 3; sq 1.08 then 0.94 then 1; eyes shock, mouth o | — | 4/20/8 | EI then BO | no |
| 16 | giggle_hand_mouth | R E(−0.77,−0.10) H(−0.55,−0.85) | 2 / 10 | shoulders bounce 0.03r, period 6 f; blush FX; eyes happy | — | 6/30–45 | BO | bounce |
| 17 | clap | open both E(0.48,0.62) H(−0.30,0.70) ↔ shut both E(0.15,0.77) H(−0.62,0.65) | 0 / ±3 | dy 0.03r on contact; tick FX | — | 8 f/clap | linear in, EI to contact | yes |
| 18 | cheer | both E(0.53,−0.57) H(0.45,−1.35), fist | 0 / ±6 alternating | ANT crouch sq 0.92 for 3 f, then hop dy −0.25r over 8 f | knees: legs 0.9 length at the crouch | 3/8/12 | ANT + BO | optional ×2 |
| 19 | bow (gentleman) | R E(0.04,0.78) H(0.70,1.20) sweeping back (hat in hand); L heart E(0.37,0.69) H(−0.40,0.55) | 0 / −15 | pitch 0 → 0.7 | R foot x +0.25r back | 10/15/12 | SS down, BO up | no |
| 20 | curtsy (lady) | both E(0.58,0.52) H(0.55,1.30) holding the skirt out | 0 / 8 | dy +0.35r; pitch 0.25; gown hem width ×1.08 and hem sq 0.93; eyes closed | hidden | 10/12/10 | SS | no |
| 21 | kneel | pray (#36) or L hand on the knee H(0.30,1.75) | 0 / −8 | dy +0.85r; pitch 0.15; overshoot dip 0.05r. Gown: hem sq 0.55, width ×1.2 | Doublet: front leg [hip, knee(0.45,0.50), foot(0.40,1.10)]; back leg [hip, knee(0.05,0.98), foot(0.20,1.05)] | 18/hold/18 | SS + small BO | hold |
| 22 | sit (chair, bench, throne) | hands on the lap: both E(0.30,0.70) H(−0.15,1.45) | −2 / 4 | dy +0.95r; landing sq 0.94 for 3 f. Gown: lower-body scaleY 0.5 about the waist, width ×1.15 | thighs foreshortened: knee (0.12,0.25), foot (0.12,1.00) | ANT pitch 0.15, then 15 down | ANT + EI landing | hold |
| 23 | **walk** | Counter-swing: upper-arm angle 14° ∓ 18°·sin(ph−0.3); forearm another 10–25° of lag, using max(0, −sin(ph−0.7)) | lean 3 into travel / roll −2°·sin(2ph−0.9) | ph = 9t + 2s; dy −0.07r·\|sin ph\|; sq 1 + 0.018·cos(2ph+0.4); hat/hood lag 3 f | stride = sin ph (exists) | path | constant speed, eased only at the ends (8 f) | yes |
| 24 | walk_in / walk_out / cross | walk, plus a path from off-frame or a doorway. View: turn = clamp(0.6·vx/\|v\|). Moving away from camera: turn 0 and use the hood/back drawing if one exists. | — | Stop-settle: sq 0.97 for 2 f, lean overshoot −2° → 0 over 8 f, then autogaze | — | 30–60 | ends SS | no |
| 25 | look_to (head and body turn) | — | — | Head turn 0 → ±0.5 over 6 f with a blink on f 2; body turn follows 4 f later at 50% | — | 6–10 | SS | no |
| 26 | nod | — | tilt 0 | headDy +0.06r and head scaleY 0.96, 2 dips | — | 8 f per dip | sine | ×2 |
| 27 | head_shake | — | — | head turn ±0.25, decaying ×0.6 per swing | — | 8 f per swing ×3 | sine | no |
| 28 | hold_object (goblet, letter, rose, fan) | R E(0.52,0.58) H(−0.25,0.70) with the prop | 0 / 3 | prop swing ±4°, lag 3 f | — | 8 | SS | hold |
| 29 | give_object / take_object | R reach E(0.52,0.58) H(1.30,0.55), open | 6 toward / 4 | The receiver starts 4 f later with the mirrored pose; the prop transfers on the contact frame | front foot steps 0.1r | 10/6/10 | BO | no |
| 30 | drink | from hold → R E(−0.78,0.00) H(−0.55,−0.75); cup rotates 35° | 0 / −10 (head back) | eyes closed; steam or sparkle optional | — | 10/12/10 | SS | no |
| 31 | toast | R E(0.62,−0.47) H(0.55,−1.25), goblet raised | 2 / −4 | Group toasts are synced with ±3 f of seeded jitter | — | 8/15/10 | BO | no |
| 32 | write_letter (seated at a desk) | R E(0.39,0.68) H(−0.30,1.05) with a quill; L flat on the paper H(−0.6,1.1) | 0 / −14 | pitch 0.12; look (0, 0.6) | sit | loop | — | Scribble: H.x += 0.08r·sin(f·1.3), H.y += 0.03r·sin(f·2.6). Every 30 f, jump back 0.25r (new line). |
| 33 | read_letter | both E(0.40,0.67) H(−0.35,0.45) holding the paper | 0 / −8 | gaze x sweeps −0.3 → 0.3 every 24 f | — | loop | linear | yes |
| 34 | whisper_lean | R E(−0.67,−0.39) H(−0.25,−1.05) cupped at the mouth | 10 toward the partner / 6 | The partner tilts 6° toward and their eyes widen, starting 6 f later | — | 8 in/line/8 | SS | hold |
| 35 | hug / embrace | both E(0.51,0.59) H(1.25,0.35) toward the partner (far arm behind the partner) | 8 toward / 8 | world separation → 0.35 m; squeeze pulse sq 0.98 at 20 f | — | 12/hold | BO | squeeze |
| 36 | pray / plead | both E(0.03,0.78) H(−0.62,0.35), palms together | 0 / −8 | eyes closed; combine with kneel | — | 10 | SS | slight sway ±1.5° |
| 37 | touch_shoulder / pat | R E(0.69,0.37) H(1.45,0.20) on the partner's shoulder | 5 toward / 5 | 2 pats of dy 0.05r, 8 f apart; the partner reacts (blink, head turn) | — | 10/16 | BO | no |
| 38 | laugh_bounce | both hold the belly: E(0.40,0.65) H(−0.45,1.00) | lean ±4 alternating / tilt back −8 at the peak | dy −0.06r·\|sin(f·0.9)\|; sq 1 ± 0.04; eyes squeeze, mouth laugh; tears FX | knees: legs 0.95 length on the down beat | 40–60 | sine | yes |
| 39 | cry_shake | both E(−0.58,−0.52) H(−0.30,−1.25) over the face | 0 / −10 | pitch 0.2; upper body x ±0.02r with a 4 f period; dy 0.02r; tears FX | — | loop | sine | yes |
| 40 | angry_stomp / shock_jump / slump | **stomp:** fists E(0.55,0.55) H(0.35,1.30), lean 4, R foot lifts 0.35r over 5 f then slams over 2 f, dust FX and a camera kick of ≤4 px, ×2 at 12 f. **shock_jump:** sq 0.92 for 2 f, then dy −0.35r over 5 f with sq 1.12 at the apex, land sq 0.9 for 2 f, arms E(0.68,0.38) H(0.95,−0.35) open, motion lines; 16 f total. **slump:** arms E(0.11,0.77) H(0.05,1.55), pitch 0.15, shoulderDy +0.08r, tilt −10, headDy 0.12r; 20 f of SS with no overshoot. | | | | | | |

**Extra specialised actions** (same format; build them once the 40 above work):

- **cradle_rock** (baby; exists as a static hold): hands x ±0.08r and tilt ±4°, both on a 40 f period; look down.
- **dance_pavane:** partners hand in hand, R E(0.71,0.32) H(1.10,−0.35). Rise dy −0.05r every 30 f, side-step 0.3 m every 30 f, and swap turn ±0.4 every 60 f.
- **knock:** R E(0.63,0.46) H(0.95,−0.25), fist; 3 knocks of 5 f each, forearm ±15°.
- **ride:** sit with legs spread, feet (±0.5, 1.2); trot bob dy 0.05r·|sin(f·0.6)| in phase with the horse; reins at H(−0.3,1.0).
- **sleep:** use the existing `lying` plus sq 1 ± 0.02 on a 4 s period.

## B. Acting rules (enforced by a data gate, not by eye)

1. **Pose-change frequency.**
   - A foreground speaker changes arm pose every 14–18 frames (talk_bank).
   - A foreground listener performs a reaction at least every 45 frames: nod, look_to, a weight shift of more than 3°, a small gesture, or an expression change.
   - Nobody in the foreground holds the same arm pose for more than 1.5 s, except during held acting poses (#3–7, 21, 22, 32, 33). Those still run the base layer plus their own loop.
2. **One primary action per script line, keyed to its key word.**
   - Tag a key word (stressed verb or noun) on every line in the shot table.
   - The action's ANT starts 6 f before `W(word)`, and the peak or contact lands at word start +0 to 2 f.
   - Narrator lines (most of the 207): the on-screen subject literally performs the verb being narrated, using the mapping below.

| Narration verb or idea | Action |
|---|---|
| wrote, letter, sent word | write_letter (insert) or read_letter |
| married, wedding | pray, toast, clap (extras) |
| crowned, coronation | kneel, cheer (extras), crown prop |
| travelled, sent to France | walk_out, ride |
| arrived | walk_in through a door |
| mocked, laughed at | laugh_bounce plus point (extras) |
| gossip, rumour | whisper_lean pairs |
| noticed, admired | look_to plus smug or giggle |
| refused | head_shake plus arms_crossed |
| furious | angry_stomp or point |
| begged | kneel plus pray |
| gift | give_object |
| feast | drink, toast, eat |
| banished | point (king) plus walk_out with slump |
| pregnant, born | cradle_rock |
| died, grief | slump, cry_shake, pray |
| danced, masque | dance_pavane |
| secret | whisper_lean |
| waited | think_chin plus look_to |

3. **Gaze.**
   - In any frame with 2 or more characters, each one has `autoGaze` aimed at the nearest partner within 4 m, otherwise at a prop within 2.5 m. The turn is 0.3–0.5 toward the target.
   - Dead-front faces are allowed only on a direct-address close-up or a punch.
   - Resting turn is a seeded ±0.22.
4. **Staging.**
   - Never put characters in a flat line facing the camera.
   - Foreground pairs are offset in z by at least 0.6 m.
   - At least one over-the-shoulder or angled two-shot per dialogue exchange.
   - Each scene has at least 1 entrance or exit (walk_in through a door, or walk_out) and at least 1 touch or hand-over (give, touch_shoulder, hug, dance).
5. **Reaction timing.**
   - Listeners react 6–10 f after the speaker's key word.
   - Big reactions (shock_jump, laugh) land 4 f after the punch word, then hold 12–24 f as a moving hold: the base layer keeps running plus 2% drift.
   - After a reaction, settle into a held acting pose (#3–7), never back to arms-down rest.
6. **Secondary motion.**
   - Hats and hoods lag the head by 3 f, with an amplitude of 0.012r·head-bob.
   - Gown hem skews ±2°, following lean with a 4 f lag.
   - Pendants and chains swing ±5° with a 5 f lag.
   - Props lag the hand by 3 f (±4°).
   - Fur collars move with the shoulders: sq 0.5× the torso.
7. **Asymmetry.** No two actors share a phase (seed every sine). Default rest poses are asymmetric and specific to the character:
   - Henry: hands_on_hips
   - Mary: clasp, then giggle
   - Anne: arms_crossed or smug hand_on_hip
   - Thomas Boleyn: think_chin
   - Queen Katherine: pray or clasp
   - William Carey: hold_object (goblet)
8. **Background extras** (`crowdOf`).
   - At least 40% of extras in a shot run a loop action. The seeded mix:

     | Share of extras | Loop |
     |---|---|
     | 30% | talking in pairs (talk_bank at 50% amplitude, facing a neighbour) |
     | 20% | drink or eat |
     | 15% | walk across, on paths |
     | 15% | laugh or nod |
     | 10% | fan or handkerchief |
     | 10% | look around |

   - The other 60% run idle_base only.
   - In any scene with extras, at least 1 walker crosses the frame every 5 s; servants with platters are ideal.
   - Lower the DOF blur cap on extras from 7 px to 3 px so their motion reads. Cut the yellow rim halo on extras by about 50%.
   - In crowd shots, extras react to story beats in waves: a turn toward the event with 0–8 f of stagger.
9. **FREEZE gate** (pose data only, no video render on the T430).
   - At export, sample every visible foreground actor every 3 f.
   - Flag a FREEZE when Σ|Δ joint position| < 0.05r across any 1.5 s window, with no walk and the camera moving under 2% of frame width per second.
   - Also flag a scene that has fewer than 1 action start per 2.5 s on screen.
   - Fail the build on any FREEZE. Print the beat, actor and time.

## C. Edit and camera rules

Miko long-form is 60% of 2 s windows containing a cut; Version Six shorts average 4.2 s shots with travelling moves.

1. **Average shot length 2.5 s** (range 1.2–4 s; hard cap 5 s).
   - A shot may run past 4 s only if the camera travels **and** a character performs a body action during it.
   - 16 min is 960 s, so plan about 380 beats, about 1.8 beats per script line. Most lines get 2 beats.
2. **Per-line rhythm template.** Wide or medium sets up, then an insert (hand or prop on the key verb, about 1 in 8 shots), then a reaction CU or OTS.

   Shot mix by count:

   | Shot type | Share |
   |---|---|
   | Wide / establishing | 15% |
   | Medium / two-shot | 35% |
   | Close-up | 22% |
   | Hand or prop insert | 12% |
   | Over-the-shoulder | 10% |
   | Low, top-down or POV hands | 6% |

   - Add `frame.kind` values `"insert"` (subject `hand:who` or `prop:x`, fov 24) and `"low"`/`"top"`.
3. **The camera is always moving.**
   - Drift at no less than 2% of frame width per second; a static camera is allowed for less than 10% of runtime.
   - Move types: push 50%, pull-back reveal 20%, arc/truck 15%, crane/tilt 15%.
   - Ease profile: u^0.8, then smoothstep, so velocity peaks at about 40% of the move. No linear moves and no hard stops.
   - Replace the current `easeOut(u*1.5)` push with this.
4. **Who carries the energy.**
   - On wides, crowds, inserts and maps, the camera does: a sweep or crane of 10–40% of frame width per second.
   - On mediums with a big character action (walk, bow, laugh, stomp), the character does. The camera creeps (≤5%/s) or follows the walker.
   - Never just push in on a character who does nothing for more than 2 s.
5. **Cut rules.**
   - Cut on action, 30–50% of the way through the motion, and continue it in the next shot (match on action).
   - Cut at most 0.4 s after the end of a line.
   - Land a push-in on the key word with a 0.15 s lead.
   - Punch-in (scale 1.07 over 9 f) only on punchlines and shocks.
   - Use a whip pan only to hide a staging change.
   - Use a dissolve of 3–6 f only for a change of time or place.
   - Camera kicks of ≤4 px, only on real impacts (stomp, slap, door slam).
6. **No repeated adjacent framing.** Two consecutive beats must differ in at least 2 of: size, angle (az ±20° or more) and subject.

## D. Effects (Miko vocabulary, with triggers)

| FX | Trigger | Spec |
|---|---|---|
| Blush ovals | love, flattery, giggle | 2 ovals of 0.25×0.12r at the cheeks, pink, opacity 0 → 0.8 over 6 f |
| Sparkles | idea, beauty, the king noticing Mary/Anne, jewels | 3–5 four-point stars of 0.12–0.25r around the head; scale pop() 8 f, twinkle at period 10 f, gone by 30 f |
| Sweat drop + glint | embarrassment, lying, fear | 1 drop of 0.18r at the temple, slides 0.3r over 20 f; one 4 f lens glint |
| Tears | cry_shake, laugh_bounce | 2 streams from the eyes, length 0.4r → 0.9r, plus drops every 8 f |
| Motion / speed lines | walk_in fast, shock_jump, ride, a whip pan | 4–6 lines of 0.6–1.2r trailing the travel direction, alpha 0.7 → 0 over 6 f |
| Impact star + dust puff | stomp, slam, kneel landing, a door shut | Star of 0.5r for 3 f; dust is 5 puffs of 0.15r scattering 0.6r over 12 f |
| Anger marks / steam puffs | angry_stomp, Henry raging | Cross-vein of 0.2r at the temple pulsing at 8 f; 2 steam puffs rising from the head over 20 f |
| Kinetic 3D words in the set | key quoted dialogue ("NO SON", "THE OTHER BOLEYN GIRL") | Exists as `GlowWord`; anchor it in world space so it parallaxes with the camera; pop() scale |
| Gibberish glyphs | crying or babbling speech | Dash, circle and diamond glyphs streaming from the mouth, one every 4 f |
| Ghost / past-self duplicate | memory, "years earlier", comparing Mary with Anne | Grey translucent copy (opacity 0.35) of the actor beside them, fading in over 15 f |
| Zoom bubble | singling out one courtier in a crowd | Circular inset of 1.8× magnification with a white ring of 0.06r |
| Colour fade / desaturate | memory, death, banishment | Saturate 1 → 0.2 over 20 f |
| Connection string | affairs, alliances (Henry ↔ Mary/Anne) | Pink glowing line between the two heads with a gentle sag, drawn on over 12 f |
| Number / halo markers | counting wives, children, years | Glowing number above the head, pop() over 8 f |
| Ambient particles (always on in about 50% of shots) | candles, dust motes in window light, falling petals (wedding), snow (winter), confetti (coronation) | 15–40 particles; drift 0.5–2% of frame per second; candles flicker 1 ± 0.12·sin(9t) (exists for fire; extend to every candle and sconce) |
| Self-animating props | every interior | Candle flames, curtains swaying ±2° at 5 s, doors swinging (`door()` exists), steam from food, a dog crossing the hall |

## E. Ten highest-impact changes, ranked

1. **Build the pose and action system first:** the `Pose` type, `blend`, `backOut`, `seq`, and per-word `W()` timing. Then wire the `act` sequence into `Actor` and `ActorView`. Nothing else works without it.
2. **Turn talk_bank (#9) on for every speaker and give listener reactions every 1.5 s.** This alone takes 100% of dialogue shots from frozen to gesturing.
3. **Make idle_base (#1) always on for everyone,** extras included: breathing, weight shift, head sway and glances. It removes the cardboard feel everywhere.
4. **Give every script line a key-word action** from the verb-to-action mapping, with ANT and BO timing. The narration becomes acted rather than illustrated by standing.
5. **Use walks and entrances:** at least 1 walk_in or walk_out or cross per scene, and at least 1 in 6 shots with a walk. Add arm counter-swing and stop-settle to the existing `walk`.
6. **Add hand inserts and props** in about 12% of beats: writing letters, goblets, rings, the crown, the baby. Add the `"insert"` frame kind and attach props to the hand.
7. **Cut faster:** an average of 2.5 s and about 380 beats, with the wide/medium/insert/reaction rhythm, plus `autoGaze` and depth staging (no flat rows).
8. **Animate the extras:** 40% on loops, a walker every 5 s, crowd reaction waves, and less blur and rim on extras.
9. **Act big emotions with the whole body:** laugh_bounce, cry_shake, slump, shock_jump and kneel or pray, plus the matching FX (tears, sparkles, sweat, impact).
10. **Add the FREEZE gate and camera ease.** Fail any 1.5 s window without motion, replace the linear and easeOut push with the u^0.8 profile, and keep the camera drifting at least 98% of the time. This keeps it from regressing.

**Code this targets:**

- `C:\Users\ansh\Downloads\rick-169-flat2d\studio\src\mikolab\tudorchars.tsx`: the TudorFigure props in section 0.
- `C:\Users\ansh\Downloads\rick-169-flat2d\studio\src\mikolab\engine.tsx`:
  - `Actor`, `ActorView`, `crowdOf` and `BeatView` (camera move logic)
  - `EXPR`, which is reused for the expression switches.