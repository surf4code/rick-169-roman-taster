# What If You Could See Everyone's Battery?

Original Miko-style 'What If' story (second person, narrator = ElevenLabs v3 'Liam', light emotion, 0.3 s speaker gaps, no dead silence except the two designed 0.3 s gaps).
**Runtime 124.4 s (2:04.4) - 51 shots - median shot 2.4 s - mean 2.44 s - 5 sets - 5 characters.** Render 60 fps on GitHub Actions only (never locally).

## 0. Logline
One morning you wake up able to see everyone's energy as a phone battery over their head. Yours is always 100%. Dad's is always nearly dead - and you think he's just lazy, until one sleepless night you notice a thin cable of light running from his battery into yours. You flip it: you start charging him back.

## 1. The power (rules that the graphics must obey)
- Every person has a glowing, rounded battery icon floating above the head: rounded body, cap nub on the right, fill bar, % digits, optional lightning-bolt glyph when charging.
- Colour bands: >= 50% mint `#6CF0B0` (100% = brightest); 20-49% yellow `#F2D45C`; 5-19% orange `#F29A4A`; < 5% red `#F0525A` **blinking** (on/off every 0.25 s, held on 30 fps steps) + a tiny grey smoke wisp from the cap (3 puffs, 0.6 s loop).
- Moves in real time: ticks DOWN for work, worry, staying up (soft 'tick' SFX on every drop); ticks UP for rest, laughing, juice (rising chime + 3-5 sparkles on every gain). Rest only trickles a few %. The hidden rule: **batteries don't really refill on their own** - someone is always charging them.
- The cable: a thin glowing line of light (core 3 px `#BFFFE8`, glow 10 px mint) between battery anchors, invisible until the twist (s29). Sparks (small 4-point stars) ride it; direction shows who gives. From s42 your giving sparks are warm yellow `#FFE58A` and run backwards. In the payoff it pulses both ways.
- No number ever goes above 100. The payoff 'overflow' is a brief GOLD rim pulse `#FFD27A` on Dad's 41% (s48).

## 2. Reusable graphics to build ONCE in `src/original/`
- `battery.tsx` -> `<Battery x y w pct t changeAt? from? bolt? gold? blinkT? plugLeft? />` (SVG, 1280x720 space).
  - size: body w = 1.1 r of the owner's head (min 60 px), h = 0.46 w, corner radius 0.22 h, cap nub 0.08 w x 0.42 h; body fill `#1A1830` at 0.55 opacity; outline 0.05 h in the band colour with `oGlow`; fill bar inset 0.08 h; digits in a rounded bold font, `#F4F1FF` (never pure white), height 0.55 h.
  - placement: centred on the head x; centre y = cy - 1.75 r for mediums/wides; for close-ups (r >= 190) head cy >= 420 and the icon sits at y 130-165 so it clears the 45 px letterbox; when a CU cannot fit it, a mint glow spill at the top edge implies it.
  - number change: slot-machine roll on the digits (0.2 s, digits slide vertically with 2 px motion blur) + glow pulse + the **2-frame pop overshoot** (scale 1.18 on frame 1, 0.96 on frame 2, 1.0). Drops play a 'tick', gains a rising chime + sparkles.
  - blink (< 5%), flicker (5-19%: irregular 3/2-frame dips to 0.55), smoke wisp (< 5%), bolt glyph (charging), squash/wobble (poked, s06), gold rim (s48).
- `cable.tsx` -> `<LightCable pts={[P3...]} t flow dir sparks reveal />`: 3D anchor points converted with `project(P)` each frame (Dad battery -> floor -> under the door -> your battery), drawn as a smoothed SVG path; `strokeDasharray` 8 22 with an animated dash offset (120 px/s) for flow; sparks every 0.4 s; `reveal` 0..1 draws it on with a mint shimmer. During the reveal the set layer goes to bgBlur ~12 while the cable stays sharp.
- `chars.tsx` (ours): `You`, `Dad`, `Sister`, `Friend`, `Teacher`, `Cat` built on `MikoHead` + our own bodies (see the cast section), with `talkMouth()` (shape every 0.1 s) and `blinkLid()` (1-3-1 frames) from `bodycount/hoodie.tsx`, 2-3 frame holds via `hold()`.

## 3. Composition / acting rules for every shot
- Head radius: close-up 190-215 px, medium 112-135, wide 90-110 (named characters never below ~70, background extras 60-90). Two-shots: heads at x ~ 371 and ~ 998, the partner side bigger.
- bgBlur sigma: close-ups 10-15, mediums 4-6, wides 2.5-3. Vignette 0.4-0.7 (corner/centre 0.3-0.55). Outline ~0.05 r `#1C1838` (characters) / `#2a1620` (set edges).
- Acting: pose-to-pose, 2-3 expression states inside every shot, mouth shape every 0.1 s while talking, blinks 1-3-1, 3/4 turns and head tilts. Never two identical framings in a row.
- **Background planting (deliberate, for the rewatch):** Dad ticks down in the background of s18 (door crack, 8->7), s19 (at the sink, 7->6), s21 (crossing the room, 6->5->4); the sister's battery flashes a 1-frame bolt in s20; a 1-frame mint glint in s16.
- **Visual rhymes:** the white phone charging cable on the floor in the bedroom and living room; Dad's glasses on his forehead vs. down on his nose when working for you; the red headphones (broken -> blue tape X).
- **Silence beats:** exactly two 0.3 s audio gaps (s23 doorway push-in, s34 your 'o' hold). Otherwise room tone/music always under (no dead silence).
- Music/SFX sit ~13 dB under the voice (-14 LUFS VO, -27 LUFS bed).

## 4. Narration script (Liam, second person)
Narration ~305 words + 6 short dialogue lines (YOU x4 incl. 1 echo, DAD x2). ~159 wpm overall; VO runs continuously across cuts, the shot list shows where each slice lands.

**HOOK (0:00.0)**
> (0.30 s black, then a soft 'boop') What if one morning  
> you could see how much energy  
> everyone had left...  
> ...and your dad was at one percent?  

**NEW SENSE (0:07.5)**
> At first, it was kind of fun. Everyone was basically a phone with legs.  
> Your sister: ninety-seven after one juice box.  
> Forty after a tantrum.  
> Nine, because she skipped her nap.  
> The cat? A hundred percent. Forever.  
> And you? Full. All day.  

**SCHOOL (0:20.8)**
> Your teacher was at fourteen, yawning through fractions.  
> YOU (whisper): "Low-battery people are just lazy."  

**JUDGEMENT (0:26.4)**
> Then Dad got home. Four percent. Again.  
> YOU: "Can we play my new game?"  
> DAD: "Tomorrow, buddy."  
> YOU: "You always say that."  

**ANOMALY (0:34.7)**
> Weird thing was, yours never went down. Not once.  
> Gaming till three a.m.? Full. No breakfast? Full.  
> Your sister's stayed weirdly steady too.  
> Dad's? Six. Five. Four.  

**CLUE (0:45.1)**
> Then one night, you couldn't sleep.  
> (0.3 s audio gap) Dad was still up. Ironing your school shirt.  
> Packing your lunch, with a little note.  
> Taping your headphones back together.  
> Every time he did something for you, his number dropped.  
> And yours went... blip.  

**TWIST (1:00.5)**
> So you looked closer.  
> And there it was. A thin little cable of light,  
> running from his battery, under the door...  
> ...straight into yours. It wasn't that your battery never ran out.  
> Someone was charging it. Yours, and your sister's.  
> And he was down to one percent.  

**FLASHBACK (1:19.0)**
> 'Tomorrow, buddy' was all he had left.  
> The school drop-off? Plus five, for you.  
> The cold toast? He'd made yours first.  
> Every time you thought he was just tired... he was giving it to you.  
> YOU (echo): "Low-battery people are just lazy."  
> Yeah. About that.  

**UNPLUG (1:33.6)**
> So next morning: alarm at five-thirty.  
> You made the toast.  
> Packed your sister's bag.  
> Left Dad a note.  
> Walked her to school.  
> For the first time ever, your number went down. It felt heavy.  
> And on the couch, a red one became a nine. Then twenty-three.  

**PAYOFF (1:50.8)**
> That evening, he hit forty-one. DAD: "So... how does this game work?"  
> Turns out nobody's battery is ever full on its own.  
> You just have to notice who's been charging yours.  

**TAG (2:01.0)**

## 5. Sets (5)
- **Bedroom** (`sets/Bedroom.tsx`) - KID BEDROOM. Room 4.2 w (x -2.1..2.1) x 2.6 h x 4.5 d (z 0..4.5); camera usually z 2.5-4.4. Three lighting variants via prop light: 'dawn' (cool blue-violet, pale window pool), 'night' (3 a.m. monitor glow relight: walls darken to #2A2740, monitor/RGB glows on, fairy lights dim) and 'dark' (11:48 pm, only night-light + glow stars + door-crack wedge).
- **Kitchen** (`sets/Kitchen.tsx`) - FAMILY KITCHEN. Room 5.0 w (x -2.5..2.5) x 2.6 h x 4.6 d (z 0..4.6). Variants: 'dawn' (6:02, walls #7A6F8E dim violet, window cool #9FB4DA->#F2C9A0, ONLY the pendant cone is warm) and 'morning' (walls #E7C2A0 warm peach, sun shafts through the window, pendant off).
- **Classroom** (`sets/Classroom.tsx`) - PRIMARY CLASSROOM, daytime. Room 8.0 w (x -4..4) x 3.0 h x 7.5 d (z 0..7.5). Back wall z=0 is the front of the class (whiteboard). Windows on the right wall (x=4), cubbies on the left wall (x=-4), door at the back right (x 3.0, z 7.5). Palette desaturated cool-cream: walls #B9B0C8, floor lino #B9B3A6.
- **Hallway** (`sets/Hallway.tsx`) - FRONT HALLWAY of the family's terraced house (takes over the bus-stop and school-gate beats). Narrow 1.9 w (x -0.95..0.95) x 2.6 h x 6.0 d (z 0..6). Back wall z=0 = the FRONT DOOR. Left wall: coat hooks + shoe rack, kitchen doorway further down; right wall: console table + mirror, then the staircase. Variants: 'evening' (warm pendant + console lamp, door closed, cool dusk through the frosted panel) and 'morning' (door open to a bright porch, cool daylight floor rhombus). Walls lower half wainscot #C9C1D6 with dado rail, upper half #8E86A8.
- **LivingRoom** (`sets/LivingRoom.tsx`) - LIVING ROOM, the emotional heart. Room 6.0 w (x -3..3) x 2.7 h x 6.0 d (z 0..6). Variants: 'night' (deep indigo walls #3E3A63, only the floor lamp + TV glow + streetlight through the window; warm pools), 'morning' (cool grey-blue daylight #8E8AA8 walls, lamp off, sun patch), 'evening' (warm lamp-lit + TV game glow, cosy) . Back wall z=0: sofa + gallery wall + floor lamp; left wall x=-3: TV console then bookshelf; right wall x=3: window (night street) then the DOOR to the hallway (z 4.0..4.9, half open) - the doorway POV shots put the camera at x 3.4..4.0 OUTSIDE this door, so the right wall must be double-sided (hallway face #2A2740, door frame trim on both faces) with a 1.5 m hallway stub (floor, opposite wall #2A2740, a coat hook) behind it.
Full dense layouts (metres, hex colours, 60+ items each) are in `plan.json -> sets[].brief`. The doorway POV (s23, s27-s34, s38, s40) is part of LivingRoom: the camera stands in a hallway stub behind the double-sided right wall.

## 6. Cast (5 + cat prop + Mum only as a photo)
- **YOU** - The protagonist (~11, never named; narrated as 'you'). HEAD: MikoHead shape 'round', face #ECEAF2 (reads pale lavender-grey on screen, never pure white), ink #1C1838 at 0.05-0.07 r, rim warm/cool per shot. NO grey antenna curl (that is Miko's kid): instead `curl={false}` + `hair` = a short blue-black swoop fringe #2B2A3A (highlight band #4A4A66) sweeping from the crown to the right brow, with 3 spiky tufts on top leaning right (signature silhouette). Eyes tall ovals 0.12 x 0.2 r, brows short thick bars. OUTFIT (day): forest-teal zip track jacket #2F7F7A with cream raglan stripes #EFE3C8 down each sleeve, stand-up collar, silver zip pull, white tee peeking at the neck, sleeves cuffed #23605C; build on HoodieBody proportions (shoulders at cy+1.1 r, half-width 1.15 r) but NO hood, NO drawstrings, NOT yellow. PYJAMAS (bedroom): blue-grey striped button top #8FA7C9 / #6E86AE with a chest pocket. SIGNATURE: big red over-ear headphones #D9534A (band #2B2A3A) worn round the neck in day shots; after s25 one ear-cup has a blue tape X #5B8FD9. EXPRESSION RANGE: smug half-lid smirk (Act 1 default: lid 0.35, mouth 'smirk', brows flat), cross-eyed poke (gaze inward), flex grin, eye-roll (gaze [0,-0.12], lid 0.3), whisper (head tilt 8 deg toward friend, mouth small 'talk'), squint (eyes 'sly', brows angry-lite), shock 'o' (brows raised, small dark-red o mouth), wince (eyes 'squeeze', mouth 'grit'), sad (brows 'sad', gaze down), heavy-tired (lid 0.5-0.6, slow blinks, slight tilt), soft smile (eyes 'happy'). Battery default 100% mint; first ever drop in s42 (100 -> 94 making the toast).
- **DAD** - The most important acting character, budget the most poses. HEAD: 1.08x the kid's r at the same framing, MikoHead shape 'box' softened (wider jaw), face #E4E1EA, ink #1C1838. Hair: dark brown #4A3A30 horseshoe at the sides/back + 3 thin strands across a thinning top; grey-dotted stubble (Beard #A8A0A8) on the jaw; reading glasses #3A3040 pushed up on the forehead (lens glint #F4F0FF) - signature. TIRED FACE: lid 0.35-0.6 by default, brows 'sad' (thick slanted dashes), two small eye-bag arcs #B9B4C8 under each eye, mouth small; head tilt -6..-12 deg; 3/4 turns (turn +/-0.35). OUTFIT work: rust canvas work jacket #8A5A3C with brown corduroy collar #5E3B28, two flap chest pockets, over a grey tee #8E8C96; orange lanyard #E8893A with a white ID card; yellow hard hat #F2C84B carried under his arm in s14. HOME: faded heather-grey crewneck #8D8A94 with a darned elbow patch #6E7AA0, sleeves pushed up, soft jogging bottoms #4A4E66, worn slippers. Hands: simple round mittens (Mitten) #E4E1EA. POSES: slumped over toast (head 0.5 r above the table, chin on fist), coming in the door (keys up), crouched to kid height (tired smile), ironing (arm stroke cycle 0.8 s), packing lunch (two-hand), taping headphones (hunched, glasses down on the nose), sitting-up doze (head drops in 3 steps then hangs at tilt -25), waking (blink, head lifts, small surprised smile), holding controller (both mittens, leaning forward, eyes 'happy'). Battery: 1% (hook), 4%/3% (arrival), 8/7/6/5/4 (anomaly; rest only trickles +3-4% overnight), 4->3->2->1 (clue/twist), 9->23 (wake), 41% + gold rim (payoff).
- **SISTER** - Little sister (~6). HEAD: MikoHead shape 'egg', 0.82x the kid's r at the same framing, face #EEEAF0, pink blush dots #F2A6B8, ink #1C1838. Hair: two high puff pigtails #5A3A2A (highlight #7A5440) with yellow bobbles #F2C84B, a short side-swept fringe. OUTFIT: lilac pinafore dress #B48FCB with two big round buttons #F4F0F4, white tee with puff sleeves, striped tights #F4C6D0 / #E8A0B4, light-up sneakers (pink #F2A6C8 with LED dots). Pyjamas in the twist: pink star onesie #F4C6D0. SIGNATURE: a one-eared grey plush bunny 'Mr Ears' #B8B4C4 always in one hand or under her arm. EXPRESSIONS: sugar-rush grin (eyes 'happy', mouth 'grin'), full tantrum (eyes 'squeeze', mouth 'grit' wide, fists up, legs kicking on the floor, 2-pose cycle every 0.13 s), face-down flop, sleepy (lid 0.7, mouth small o), asleep on your shoulder (eyes closed arcs, mouth dot). Battery: 62->97 (juice), 97->40 (tantrum), 9 (no nap), steady ~80 (anomaly, she is being charged too), 80 asleep in the twist, small cable from YOU in the end tag.
- **BEST FRIEND** - Your best friend (~11). HEAD: MikoHead shape 'round', same r as you, face #ECEAF2, 5 freckle dots #C9A0A0 on each cheek, ink #1C1838. Hair: short fluffy dark curls #3A2A26 (CurlyHair) squashed under an orange knit beanie #E07A3A with a folded ribbed brim #C4652E and a pom-pom - signature silhouette (very different from yours). OUTFIT: olive bomber jacket #5B7A4C with ribbed collar/cuffs #2E3A2A and an orange zip, a navy backpack #3A5A8A with both straps. EXPRESSIONS: easy grin (eyes 'happy'), snort-laugh (eyes squeezed shut, mouth 'laugh', shoulders up 2 frames), raised brow/side-eye, wave. Battery 82% at the door; ticks to 83% when he laughs (laughing charges).
- **TEACHER** - Your teacher. HEAD: MikoHead shape 'egg', face #E8E4EC, ink #1C1838. Hair: silver-grey bob #B9B6C6 with one lavender streak #9C88C8, a pencil tucked behind her ear (#F2C84B with pink rubber). Big round glasses #3A3040 (two thick circles, slight lens tint #DDE6F4 at 0.25). OUTFIT: plum cardigan #7A4E6E with a pocket and 5 buttons over a cream blouse with a Peter-Pan collar #EFE6D6; teal lanyard #3E8C8A. Prop: whiteboard marker (blue) in hand, a mug of tea. EXPRESSIONS: mid-yawn (eyes closed arcs, mouth tall 'o' 0.3 r, head tilted back 10 deg, one hand covering), droopy-tired (lid 0.55), over-the-glasses look (gaze [0.1, 0.05], brows flat, lid 0.3 - did she hear?). Battery 14% orange, flickering; ticks 14->13 on a yawn.
- **Cat** (prop, not a character): ginger loaf cat `#E09A4E` with stripes `#C77A3A`, always 100% forever, lives on the living-room radiator / cat bed.
- **Mum**: only ever a framed photo in the living room (gold frame, long dark wavy hair, dried flower tucked in the corner). Never mentioned in VO.

## 7. Groups (one file each in `shots/`)
- `shots/hook.tsx`: s01-s07 (7 shots, 12.9 s)
- `shots/newSense.tsx`: s08-s14 (7 shots, 15.8 s)
- `shots/judgement.tsx`: s15-s21 (7 shots, 16.4 s)
- `shots/clue.tsx`: s22-s28 (7 shots, 17.4 s)
- `shots/twist.tsx`: s29-s35 (7 shots, 19.1 s)
- `shots/flashback.tsx`: s36-s43 (8 shots, 18.0 s)
- `shots/payoff.tsx`: s44-s51 (8 shots, 24.8 s)

## 8. Shot list
Camera = SetCam in set metres (floor y=0, back wall z=0); `->` = start -> end of the eased move. Screen positions are in the 1280x720 viewBox (letterbox 45 px top/bottom).

### s01 - 1.5 s - [0:00.0-0:01.5] - HOOK - Bedroom (dawn)
- **VO:** (0.30 s black, then a soft 'boop') What if one morning
- **Camera:** CLOSE, high angle looking down at the pillow. pos [-0.62, 1.48, 1.30] -> [-0.66, 1.44, 1.18] (tiny push), look [-1.05, 0.68, 0.38], fov 28.
- **Characters:** YOU lying on your back, head r 205 at (640, 430), tilt -6, pyjama collar cut by the bottom letterbox, duvet edge across y 600. 0.00-0.30 frame is black. 0.30 lids open in 2 steps (lid 1 -> 0.5 hold 2 fr -> 0), 0.75 gaze flicks up to the icon, 1.10 brows raise a touch (curious). Mouth flat.
- **Battery / overlay:** BATTERY fades in above the head at (640, 150), w 220: 0.45-0.85 opacity 0->1 with a soft bloom, fill sweeps 0->100% mint #6CF0B0, then the 2-frame pop (1.18 -> 0.96 -> 1.0) at 0.90. Digits '100%'. Faint mint light spills onto the forehead top (radial glow, 0.25).
- **Detail (11):** white pillow with a dent and wrinkle lines; green dinosaur plushie's head and two spikes at frame left; duvet top band (cream) with 3 star prints; headboard slats and a round post cap at top left (blurred); space-shooter poster corner with tape (blurred, top right); fairy-light bulbs as bokeh dots along the top; alarm clock red bell edge at the right frame edge, hands at 6:00; nightstand mushroom lamp (off) as a soft blob; controller cable curl on the duvet; window light patch stripe across the duvet; pyjama stripes + chest pocket at the bottom edge
- **Lighting:** Dawn: cool blue-violet room, pale warm window patch (255,227,184) across the duvet from the left; mint battery spill on the forehead.
- **Comp:** bgBlur 12 - rim cool - vig 0.55
- **SFX:** black -> soft synth 'boop' power-on at 0.30, tiny rising 'ping' as the fill reaches 100%

### s02 - 1.3 s - [0:01.5-0:02.8] - HOOK - Hallway (morning, door open)
- **VO:** you could see how much energy
- **Camera:** MEDIUM, eye level from inside the hallway toward the open front door. pos [0.15, 1.15, 3.4], look [0.0, 1.05, 0.0], fov 34.
- **Characters:** BEST FRIEND on the doorstep, head r 128 at (600, 380), body in the door frame, one mitten raised in a wave (pose A 0.0-0.5, pose B wave-up 0.5-1.3). Easy grin, eyes 'happy' at 0.7. Talk-mouth off.
- **Battery / overlay:** BATTERY 82% at (600, 156), w 140, mint-green with the bar at 82%. Pops in on frame 3 with the slot roll 79->82 (0.2 s) + glow pulse.
- **Detail (12):** front door #3F5E78 open inward with recessed panels + brass knob; frosted glass panel bright; porch step + coir doormat with stripes; potted bay tree on the porch; hedge + red post box beyond (blurred); daylight rhombus on the floorboards; coat hooks with Dad's rust jacket at frame left; yellow raincoat and scarf on hooks; shoe rack with light-up sneakers and work boots; umbrella stand with 3 umbrellas; fiddle-leaf fig by the door; dust particles in the doorway light
- **Lighting:** Bright cool morning daylight through the door, the hallway interior a step darker; daylight floor rhombus.
- **Comp:** bgBlur 5 - rim cool - vig 0.45
- **SFX:** whoosh smash-cut, battery 'tick-roll' + soft ding

### s03 - 1.3 s - [0:02.8-0:04.1] - HOOK - Classroom (day)
- **VO:** everyone had left...
- **Camera:** MEDIUM, slightly low angle from the first desk row toward the whiteboard. pos [0.9, 1.05, 3.2], look [0.4, 1.45, 0.5], fov 34.
- **Characters:** TEACHER at the whiteboard, head r 124 at (700, 370), 3/4 turn to camera (turn -0.3), marker raised to the board; tired droopy lids (lid 0.55); on 0.8 a small yawn starts (mouth 'o' grows).
- **Battery / overlay:** BATTERY 14% orange #F29A4A at (700, 152), w 136. Flicker: opacity 1/0.55 on a 3-frame / 2-frame irregular pattern; a faint orange halo.
- **Detail (11):** whiteboard with blue fraction strokes + red quartered pie chart; marker tray with 4 markers + eraser; alphabet card border above the board; rolled projector screen case; wall clock at 10:15; cork board with pins and papers at the left; solar-system poster; teacher's desk corner with an apple and a mug; fluorescent ceiling panel glow at the top; pencil behind her ear + lanyard; window light streak across the board from the right
- **Lighting:** Flat daylight classroom, cool cream; window light from the right; fluorescent top light.
- **Comp:** bgBlur 5 - rim warm - vig 0.45
- **SFX:** whoosh cut, low 'bzzt' flicker on the 14%

### s04 - 1.8 s - [0:04.1-0:05.9] - HOOK - Kitchen (dawn 6:02)
- **VO:** ...and your dad was at one percent?
- **Camera:** WIDE, from the front of the kitchen, slightly high. pos [0.7, 1.55, 5.6] -> [0.65, 1.52, 5.35] (slow creep), look [0.0, 1.0, 1.6], fov 40.
- **Characters:** DAD slumped at the far side of the table, head r 108 at (620, 400), tilt -14, chin on one mitten, lid 0.6, brows 'sad', eyes on the cold toast. At 1.2 a slow blink (1-3-1 frames) and his shoulders drop 4 px. Grey crewneck.
- **Battery / overlay:** BATTERY 1% red #F0525A at (620, 210), w 120: blinking on/off every 0.25 s (held 30 fps), a thin grey smoke wisp curls up from the cap (3 puffs, 0.6 s loop). On 'one percent' the 1 gets a red glow pulse.
- **Detail (13):** round wall clock over the door reading 6:02; microwave green digits 6:02; pendant lamp dome with a warm cone onto the table; cold toast (pale, one bite) + butter knife on his plate; his blue mug, no steam; stacked mail with a red stamp at the table end; fridge with 8 magnets and 4 kid drawings (right); kettle on the stove + 3 cereal boxes on the counter; window over the sink with dawn gradient + herb pots; gingham cafe curtain; mismatched chairs incl. the mint one and the booster cushion; checker floor tiles + striped runner; cat food bowl on the floor
- **Lighting:** Dim violet-blue 6 a.m.; the ONLY warm light is the pendant cone pooling on the table and Dad's head; cool dawn glow from the window behind.
- **Comp:** bgBlur 3 - rim warm - vig 0.6
- **SFX:** fridge hum, a single quiet 'tick' and the low 'beep... beep' of a dying battery

### s05 - 1.6 s - [0:05.9-0:07.5] - HOOK / TITLE - Kitchen (dawn) - heavy blur plate
- **VO:** (no VO - title sting)
- **Camera:** INSERT/graphic: the s04 camera pushed in on Dad's battery. pos [0.1, 1.9, 3.6], look [0.0, 1.9, 1.8], fov 26. Set is just a defocused warm-violet plate.
- **Characters:** Dad's head top only, r 260 at (640, 760) mostly below frame (just the top arc + 3 hair strands + glasses on forehead visible at the bottom edge, blurred).
- **Battery / overlay:** The 1% red BATTERY fills the frame: centre (640, 330), w 560, blinking. At 0.4 the title types on below in a rounded bold font, warm white #F4F1FF with glow: 'WHAT IF YOU COULD SEE EVERYONE'S BATTERY?' (two lines, y 520-600). Smoke wisp + 6 tiny red sparks. 1.4-1.6 flash-dip to black on a beat.
- **Detail (10):** pendant lamp as a big warm bokeh disc; fridge magnets as colour bokeh; wall clock as a pale bokeh circle; window gradient bokeh; Dad's glasses on the forehead (lens glint); 3 hair strands; smoke wisp puffs; red spark particles; battery cap nub + inner bar texture (scanlines); title glow
- **Lighting:** Red battery glow dominates; warm pendant bokeh; violet room.
- **Comp:** bgBlur 15 - rim none - vig 0.65
- **SFX:** title sting: deep 'thoom' + rising chime, red low-battery beep x2

### s06 - 2.6 s - [0:07.5-0:10.1] - NEW SENSE - Bedroom (dawn)
- **VO:** At first, it was kind of fun. Everyone was basically a phone with legs.
- **Camera:** MEDIUM, low 3/4 from the foot of the bed. pos [-0.3, 0.95, 2.55], look [-1.05, 1.15, 0.5], fov 34.
- **Characters:** YOU sitting up in bed, head r 130 at (560, 390), pyjamas, duvet across the lap. Pose A (0.0-0.8): eyes crossed up at the battery (gaze [0,-0.15], both pupils inward). Pose B (0.8-1.6): one mitten reaches up and pokes the battery -> it wobbles (rotate +/-6 deg, damped 0.4 s). Pose C (1.6-2.6): delighted grin (eyes 'happy', mouth 'grin'), a 2-frame head bob.
- **Battery / overlay:** BATTERY 100% at (560, 162), w 150. On the poke: squash 0.85 vertical for 2 frames, wobble, 3 mint sparkles pop out.
- **Detail (12):** headboard with 2 round post caps; dinosaur plushie next to the pillow; space-shooter + pixel-knight posters with tape; fairy lights across the top of the wall; nightstand with red alarm clock (6:01), mushroom lamp, water glass; framed photo of you + Dad with a fish; phone charging cable looping to the socket; moon night-light in the socket; duvet stars + cream top band; controller on the duvet; window light pool on the floor at the left edge; under-bed box with LEGO bricks
- **Lighting:** Dawn, cool room; window light pool from the left warms the duvet; mint battery glow on the top of the head.
- **Comp:** bgBlur 5 - rim cool - vig 0.5
- **SFX:** 'boing' wobble on the poke, sparkle chime

### s07 - 2.8 s - [0:10.1-0:12.9] - NEW SENSE - Kitchen (morning)
- **VO:** Your sister: ninety-seven after one juice box.
- **Camera:** MEDIUM, eye level at the sister's height across the table. pos [0.9, 0.95, 4.4], look [0.0, 1.0, 2.4], fov 34.
- **Characters:** SISTER on the booster chair at the table, head r 120 at (520, 400), Mr Ears under one arm. 0.0-0.9 slurping the juice box (cheeks in, eyes on the straw, mouth 'o' on the straw); 0.9 the box crumples; 1.0-2.8 sugar-rush grin, eyes 'happy', pigtails bounce (2-frame up/down on 0.13 s), arms up.
- **Battery / overlay:** BATTERY at (520, 176), w 132: 62% yellow-green -> slot roll -> 97% mint at 1.0 with pop + glow pulse + a burst of 5 rising sparkles + tiny lightning-bolt flash on the left of the digits for 0.4 s.
- **Detail (12):** juice box with bent straw; colouring page + 5 scattered crayons; cereal bowl with spilled bits; placemats (orange, teal, mustard); fruit bowl with bananas; toaster + bread board behind (blurred); 3 cereal boxes on the counter; window with sun shafts + herb pots; gingham curtain; fridge with kid drawings at the right; mug tree; pendant lamp off above
- **Lighting:** Warm peach morning, two sun shafts through the window, floor sun pool; soft and happy.
- **Comp:** bgBlur 5 - rim warm - vig 0.4
- **SFX:** slurp, crumple, rising chime + sparkles on the gain

### s08 - 1.8 s - [0:12.9-0:14.7] - NEW SENSE - Kitchen (morning)
- **VO:** Forty after a tantrum.
- **Camera:** LOW ANGLE, camera near the floor by the table legs. pos [-0.8, 0.25, 3.6], look [0.2, 0.45, 2.0], fov 38.
- **Characters:** SISTER on her back on the floor tiles, head r 112 at (640, 470), tantrum cycle: fists up/down + legs kicking, 2 poses alternating every 0.13 s; eyes 'squeeze', mouth 'grit' wide, Mr Ears flung at frame right.
- **Battery / overlay:** BATTERY at (640, 270), w 124: 97% -> rapid ticks 90, 76, 58 -> 40% yellow #F2D45C (each tick a 'tick' sfx + slot roll); the bar shudders with each kick.
- **Detail (11):** checker floor tiles with grout lines; chair legs + the mint chair seat from below; table underside + crayon dropped; cat food bowl with a fish shape; striped runner rug; Mr Ears on the floor; base cabinet doors with bar handles; skirting + AO shadow; spilled cereal bits on the floor; sun pool on the floor; pedal bin
- **Lighting:** Warm morning sun pool on the floor across her; under-table shadow.
- **Comp:** bgBlur 4 - rim warm - vig 0.45
- **SFX:** muffled wail, fast 'tick tick tick' drops

### s09 - 1.9 s - [0:14.7-0:16.6] - NEW SENSE - LivingRoom (morning)
- **VO:** Nine, because she skipped her nap.
- **Camera:** MEDIUM, slightly high, from the coffee-table side looking at the sofa. pos [0.8, 1.4, 3.2], look [-0.3, 0.6, 0.6], fov 34.
- **Characters:** SISTER face-down on the sofa cushions (flop), head r 112 at (560, 430) seen from the side/back of the head, pigtails flattened, one arm hanging off; 0.9 one slow 'huff' (body rises 4 px and falls). Mr Ears squashed under her.
- **Battery / overlay:** BATTERY 9% orange at (560, 250), w 120, steady with a faint flicker; a tiny 'zzz'-free droop: the icon tilts 6 deg.
- **Detail (11):** sagging sofa with 3 seat cushions, middle sunk; mismatched cushions (orange, teal, floral, berry); knitted throw on the arm; gallery wall frames above (blurred), Mum's gold frame visible; floor lamp (off) arc; side table with remote + mug rings; coffee table edge with board-game box; wooden blocks on the rug; rug border pattern; daylight patch on the rug; pink star blanket
- **Lighting:** Cool grey-blue morning daylight from the right window, lamp off.
- **Comp:** bgBlur 5 - rim cool - vig 0.45
- **SFX:** flop thud into cushions, a small 'bwomp' low-battery note

### s10 - 2.2 s - [0:16.6-0:18.8] - NEW SENSE - LivingRoom (morning)
- **VO:** The cat? A hundred percent. Forever.
- **Camera:** INSERT, close on the window radiator shelf. pos [2.2, 1.05, 1.9], look [2.95, 0.95, 1.7], fov 30.
- **Characters:** CAT prop (ginger loaf) asleep on the radiator shelf, head in screen ~r 90 at (640, 430), eyes closed arcs, a slow tail curl at 1.0, one ear twitch at 1.6.
- **Battery / overlay:** BATTERY 100% mint at (640, 250), w 120, with a little gold sparkle ring that orbits once (comedy 'forever'); at 1.4 an infinity glint flashes inside the bar for 0.3 s.
- **Detail (11):** radiator fins + valve; window frame + 6 panes; snake plant + cactus on the sill; tiny photo of Mum + kids on the sill; curtain folds + tassel tie-back; outside: hedge + houses (day, blurred); cat bed on the floor below; phone charging cable snaking on the floor; wall socket with plug; daylight glow on the wall; dust motes in the sun
- **Lighting:** Soft daylight from the window behind the cat (back-lit fur rim).
- **Comp:** bgBlur 10 - rim warm - vig 0.5
- **SFX:** cat purr, smug sparkle chime

### s11 - 2.0 s - [0:18.8-0:20.8] - NEW SENSE - Hallway (morning)
- **VO:** And you? Full. All day.
- **Camera:** MEDIUM, from behind your shoulder into the round mirror (reflection shot). pos [-0.4, 1.15, 3.2], look [0.9, 1.25, 1.85], fov 32.
- **Characters:** YOU (teal track jacket, red headphones round the neck) in the mirror reflection, head r 120 at (700, 360) + your real shoulder/back of head as a dark fg shape at the left (r 200, at (180, 470), blurred sigma 8). Pose A: smug half-lid smirk; pose B at 0.9: double flex (both mittens up), grin. 2-frame holds.
- **Battery / overlay:** BATTERY 100% at (700, 150) in the mirror + a second 100% at the fg head top (cropped). Pop on the flex + 4 sparkles.
- **Detail (11):** round mirror with brass frame #C9A26B; 3 sticky notes on the mirror; console table + key bowl with 3 key bunches; mail stack + parcel box; small table lamp warm cone on the wall; dish of coins + sunglasses; wainscot panelling + dado rail; staircase spindles reflected; family photo frames on the stair wall; pendant globe light; runner rug
- **Lighting:** Morning; warm console lamp cone on the wall plus cool daylight from the open door at the left.
- **Comp:** bgBlur 6 - rim warm - vig 0.45
- **SFX:** flex 'shing' sparkle

### s12 - 2.8 s - [0:20.8-0:23.6] - SCHOOL - Classroom (day)
- **VO:** Your teacher was at fourteen, yawning through fractions.
- **Camera:** WIDE, high from the back corner of the class. pos [2.8, 2.3, 7.2] -> [2.7, 2.25, 6.9], look [-0.2, 1.0, 1.0], fov 44.
- **Characters:** TEACHER at the board, head r 100 at (520, 300), giant yawn (0.6-1.6: mouth tall 'o', head back 10 deg, a mitten over the mouth, eyes closed arcs). 8 classmates as backs of heads/side heads r 70-95 (simple round heads with varied hair: bun, buzz, braids, cap), YOU (r 96 at (930, 470), back 3/4) and FRIEND (r 96 at (1110, 480)). Two kids doodling, one with hand up.
- **Battery / overlay:** Batteries everywhere: teacher 14% orange flickering at (520, 130); classmates 60-90% (62, 71, 88, 79, 90, 66, 84, 73) each a small icon w 70-90 over the heads; YOU 100% mint (brightest), FRIEND 82%. Teacher's ticks 14 -> 13 at the yawn peak (1.2).
- **Detail (12):** whiteboard with fraction strokes; alphabet card border; cork board with pins; solar-system + world-map posters; 12 desks in 3 rows with pencil cases, books, rulers, bottles; blue plastic chairs, three pushed out; cubbies with coloured tubs + backpacks on hooks; 3 windows with half-down blinds and plants on the sill; window light pools across the desks; ceiling projector + fluorescent panels; bunting along the right wall; wall clock 10:15
- **Lighting:** Daylight classroom; 3 window pools slant across desks; overall cool cream.
- **Comp:** bgBlur 2.5 - rim warm - vig 0.4
- **SFX:** classroom murmur, a huge yawn, one 'tick'

### s13 - 2.8 s - [0:23.6-0:26.4] - SCHOOL - Classroom (day)
- **VO:** YOU (whisper): "Low-battery people are just lazy."
- **Camera:** TWO-SHOT, eye level from the front-right across the two desks. pos [2.6, 1.15, 2.4], look [1.3, 1.05, 3.95], fov 34.
- **Characters:** YOU left-ish at (371, 370) r 112 (nearer lens r larger is the friend: friend at (998, 390) r 128, per the two-shot rule). YOU lean 10 deg toward the friend, hand cupped at the mouth, smug half-lid smirk; talk-mouth 0.5-1.9 (shape every 0.1 s, small). FRIEND: 0.0-1.9 side-eye listening, 2.0 snort-laugh (eyes squeezed, mouth 'laugh', shoulders up 2 frames).
- **Battery / overlay:** YOU 100% at (371, 175); FRIEND 82% at (998, 166) -> 83% on the laugh (+1 with a tiny chime + 2 sparkles: laughing charges).
- **Detail (11):** your desk: teal pencil case with red headphones sticking out; your exercise book with a doodled battery; friend's orange water bottle + half-eaten granola bar; rulers and a sharpener; blue chairs; backpacks hanging on chair backs; window behind the friend with plants on the sill (blurred); classmates' heads in the blurred background; bean-sprout cups on the sill; light pool across the desks; dropped pencil on the floor
- **Lighting:** Window daylight from the right rims both faces; cool cream background.
- **Comp:** bgBlur 6 - rim warm - vig 0.45
- **SFX:** whisper VO close-miked, snort, tiny +1 chime

### s14 - 2.3 s - [0:26.4-0:28.7] - JUDGEMENT - Hallway (evening)
- **VO:** Then Dad got home. Four percent. Again.
- **Camera:** WIDE, from the bottom of the stairs toward the front door. pos [0.35, 1.25, 5.4], look [0.0, 1.15, 0.3], fov 38.
- **Characters:** DAD in the rust work jacket + lanyard, hard hat under his arm, head r 104 at (640, 360). 0.0 door swings in; 0.3-1.0 he steps in, keys up; 1.1 keys drop into the bowl (2-frame clink); 1.4-2.3 shoulders sag, head tilt -10, lid 0.55. YOU at the far right edge (half in frame, r 100 at (1150, 420)) waiting with a game box.
- **Battery / overlay:** DAD's BATTERY 4% red-orange at (640, 180), w 118 - red because < 5: blink + a tiny smoke wisp. YOU 100% at (1150, 245), cropped.
- **Detail (12):** front door #3F5E78 opening with the frosted panel showing dusk blue; fanlight above the door; coat hooks with jackets + yellow raincoat; hat shelf with a woolly hat + bike helmet; shoe rack with sneakers + wellies; console table, key bowl, mail stack; table lamp warm cone on the wall; round mirror with sticky notes; staircase spindles + newel post in the fg left (blurred); runner rug with diamond pattern; draught-excluder snake by the door; pendant globe light
- **Lighting:** Evening: warm pendant pool + console lamp; cool dusk glow through the frosted panel and the opening door.
- **Comp:** bgBlur 3 - rim warm - vig 0.55
- **SFX:** door latch, keys clink in the bowl, dead-battery 'beep'

### s15 - 2.0 s - [0:28.7-0:30.7] - JUDGEMENT - Hallway (evening)
- **VO:** YOU: "Can we play my new game?"
- **Camera:** OTS over DAD's shoulder onto YOU (reverse of s14). pos [-0.15, 1.6, 1.0], look [0.25, 1.0, 3.0], fov 34.
- **Characters:** DAD's shoulder + back of head as the dark fg mass at the left (r 210 at (250, 380), blur sigma 6, his battery cropped at top-left). YOU at (800, 410) r 124 holding the green dragon game box up in both mittens, eager brows raised, talk-mouth 0.2-1.4.
- **Battery / overlay:** DIALOGUE-TRIGGERED DROP: on the word 'play' (0.8) a tiny spark flicks from DAD's battery (top-left, 3% visible part) and his number ticks 4 -> 3 with a hard 'tick' and the slot roll. YOU 100% at (800, 196).
- **Detail (11):** green dragon game box; red headphones round your neck; staircase + spindles behind you; stair runner with brass rods; family photo frames climbing the wall; cat scratching post with toy mouse; radiator + sister's scooter; kitchen doorway with warm light spill; wall clock above the kitchen door; runner rug curling; Dad's jacket collar corduroy texture in fg
- **Lighting:** Warm pendant overhead, kitchen spill from the left; YOU lit warm, Dad's back in shadow.
- **Comp:** bgBlur 5 - rim warm - vig 0.5
- **SFX:** hard 'tick' on 'play'

### s16 - 2.2 s - [0:30.7-0:32.9] - JUDGEMENT - Hallway (evening)
- **VO:** DAD: "Tomorrow, buddy."
- **Camera:** CLOSE, Dad crouched to your height, 3/4 turn. pos [0.45, 1.0, 2.0], look [0.0, 1.0, 0.8], fov 30.
- **Characters:** DAD head r 200 at (610, 440), turn -0.35, tilt -8, crouched; glasses on forehead; lid 0.5, brows 'sad', small tired smile (mouth 'smile' 0.6 scale). talk 0.3-1.1. 1.4 slow blink (1-3-1), 1.7 a tiny exhale (head dips 3 px). One mitten rests on your shoulder at the right edge.
- **Battery / overlay:** DAD 3% red at (610, 160), w 190, blinking + wisp. (Plant: if you squint at frame right there is a 1-frame flicker of a faint mint line - not readable yet.)
- **Detail (10):** coat hooks and jackets as soft shapes behind; yellow hard hat on the hat shelf; key bowl glint; table lamp warm bokeh; frosted door panel cool bokeh; orange lanyard + ID card at his chest; work-jacket corduroy collar; stubble dots; eye-bag arcs; glasses lens glint
- **Lighting:** Warm lamp key from the right, cool dusk fill from the door at the left; heavy background defocus.
- **Comp:** bgBlur 13 - rim warm - vig 0.55
- **SFX:** soft room tone, music drops to a single piano note

### s17 - 1.8 s - [0:32.9-0:34.7] - JUDGEMENT - Hallway (evening)
- **VO:** YOU: "You always say that."
- **Camera:** MEDIUM, reverse on YOU, slightly high (Dad's eye line as he stands). pos [0.1, 1.55, 1.6], look [0.3, 1.0, 3.2], fov 34.
- **Characters:** YOU head r 126 at (700, 410). 0.0-0.6 eye-roll (gaze sweeps up, lid 0.3), 0.6-1.2 talk, 1.2-1.8 turn away 3/4 (turn 0.4) and walk out of frame right, game box drooping.
- **Battery / overlay:** YOU 100% at (700, 190), steady and bright (contrast).
- **Detail (10):** stairs + banister behind you; stair runner; 5 family photos on the wall; scooter on the radiator; kitchen doorway glow; runner rug + stray sock + hair bobble; school bags dumped by the rack; skateboard under the stairs; vacuum under the stairs; small wall clock
- **Lighting:** Warm pendant from above; kitchen spill rim on your left cheek.
- **Comp:** bgBlur 5 - rim warm - vig 0.5
- **SFX:** sigh, footsteps up the stairs

### s18 - 2.8 s - [0:34.7-0:37.5] - ANOMALY - Bedroom (night, monitor glow)
- **VO:** Weird thing was, yours never went down. Not once.
- **Camera:** MEDIUM, from the back-left corner (behind the monitor side) toward your face and the door. pos [-0.2, 1.3, 0.55], look [1.6, 1.0, 2.6], fov 36.
- **Characters:** YOU in the gaming chair, headphones ON, head r 120 at (560, 380), face lit blue, eyes wide and red-rimmed (2 tiny red veins), mouth 'grit' concentration; mittens on the keyboard (2-frame tap cycle). BACKGROUND PLANT #1: through the half-open door (top right), DAD passes in the warm hallway at 1.6-2.6, small (r 52 at (1020, 300)), carrying a laundry basket, head down.
- **Battery / overlay:** YOU 100% at (560, 168), rock steady, mint. DAD 8% (small, w 58 at (1020, 222)) ticks 8 -> 7 as he passes (quiet tick). Alarm clock on the nightstand reads 3:00 (red digits / hands).
- **Detail (12):** monitor glow on the wall + face; RGB keyboard strip cyan->magenta; 3 energy-drink cans + 1 crushed on the floor; crisp packet; headphone stand (empty); sticky notes on the bezel; gaming chair red stripe; under-desk magenta RGB spill + cable tangle; wardrobe with a hoodie sleeve caught; laundry pile + basket; half-open door with warm hallway wedge on the floor; glow-stars faint on the ceiling edge
- **Lighting:** NIGHT relight: walls #2A2740, blue monitor key on the face, magenta under-glow, the only warm light is the hallway wedge.
- **Comp:** bgBlur 5 - rim cool - vig 0.6
- **SFX:** game bleeps, keyboard clatter, distant footsteps + quiet tick

### s19 - 2.8 s - [0:37.5-0:40.3] - ANOMALY - Kitchen (morning)
- **VO:** Gaming till three a.m.? Full. No breakfast? Full.
- **Camera:** MEDIUM, panning with you across the kitchen toward the hallway door. pos [0.0, 1.2, 4.6] -> [0.5, 1.2, 4.6], look [0.6, 1.05, 2.6] -> [1.6, 1.05, 3.0], fov 36.
- **Characters:** YOU run through left->right, head r 118 from (380, 400) to (900, 400), backpack on, a slice of toast refused (you wave it off). BACKGROUND PLANT #2: DAD at the sink (r 70 at (330, 360), back 3/4, sleeves pushed up), packing two lunchboxes, turns his head to watch you go at 1.8.
- **Battery / overlay:** YOU 100% follows your head (pop on 'Full' x2). DAD 7% -> 6% (small, at (330, 230)), ticks when he holds out the toast you refuse (1.2).
- **Detail (12):** toaster with 2 slices popped; bread board + loaf; two lunchboxes (blue dinosaur, pink hearts); kettle steaming; sink + dish rack; window sun shafts; herb pots on the sill; cereal boxes; fridge drawings + magnets; wall clock 7:52; table with Dad's untouched mug; hallway door open at right
- **Lighting:** Warm peach morning, sun shafts and floor pool; busy and bright.
- **Comp:** bgBlur 4 - rim warm - vig 0.45
- **SFX:** running feet, 'nah' grunt, quiet tick

### s20 - 2.2 s - [0:40.3-0:42.5] - ANOMALY - LivingRoom (evening)
- **VO:** Your sister's stayed weirdly steady too.
- **Camera:** MEDIUM, eye level from the left near the TV. pos [-1.6, 0.95, 3.2], look [0.2, 0.85, 0.7], fov 34.
- **Characters:** SISTER bouncing on the sofa (3 jumps, 2-frame holds at the top), head r 112 at (640, 360 -> 300 -> 360), Mr Ears flying. Eyes 'happy', mouth 'laugh'.
- **Battery / overlay:** SISTER battery 80% mint-yellow at her head, it barely moves while she jumps (79-80 flutter) - 'oddly stable' (a tiny bolt glyph shows for 1 frame at 1.4: a hidden plant).
- **Detail (11):** sofa cushions dented by the jumps; mismatched cushions flying; knitted throw; gallery wall with Mum's gold frame; floor lamp on, warm cone; side table with remote; coffee table with board game; wooden blocks on the rug; TV glow from the left; bookshelf fairy lights at the edge; rug border
- **Lighting:** Warm evening lamp + teal TV glow on the left side of faces.
- **Comp:** bgBlur 5 - rim warm - vig 0.5
- **SFX:** sofa springs 'boing' x3, giggles

### s21 - 2.6 s - [0:42.5-0:45.1] - ANOMALY - LivingRoom (evening)
- **VO:** Dad's? Six. Five. Four.
- **Camera:** WIDE, low from the rug toward the back wall. pos [0.6, 0.55, 5.2], look [0.0, 1.0, 1.0], fov 42.
- **Characters:** FG: YOU on the rug, back 3/4 to camera, playing a handheld, head r 140 at (360, 520) blurred sigma 4 (foreground plane). BACKGROUND PLANT #3: DAD crosses the room behind the sofa line r 96 from (1050, 340) to (300, 340) carrying a laundry basket, then sets up the ironing board.
- **Battery / overlay:** DAD battery ticks on each VO number: 6 (0.4) -> 5 (1.1) -> 4 (1.8), red at 4 with blink; each tick has a small grey 'tick' puff. YOU 100% steady (cropped bright at top left).
- **Detail (12):** sagging sofa + cushions; gallery wall (Mum's photo); floor lamp cone on the wall; ironing board folded against the wall; laundry basket with towels; TV with yellow sticky note; game console + controllers; bookshelf with book spines; monstera plant corner; window with night street + streetlight cone; cat asleep on the radiator; phone charging cable on the floor
- **Lighting:** Warm lamp pools on the back wall, blue night window, TV teal spill.
- **Comp:** bgBlur 3 - rim warm - vig 0.55
- **SFX:** three soft 'ticks' on the numbers

### s22 - 2.4 s - [0:45.1-0:47.5] - CLUE - Bedroom (dark, 11:48 pm)
- **VO:** Then one night, you couldn't sleep.
- **Camera:** HIGH ANGLE, top-down from the ceiling over the bed. pos [-1.05, 2.45, 0.95], look [-1.05, 0.6, 0.85], fov 40 (camera up-vector toward -z so the headboard is at the top of frame).
- **Characters:** YOU on your back in bed, head r 118 at (640, 300), duvet pulled to the chin, eyes open staring up (gaze [0,0]), 1.2 a slow blink, 1.8 eyes slide toward the door (gaze right). Pyjamas.
- **Battery / overlay:** YOU 100% icon lying flat above the head toward the top of frame at (640, 130), its mint glow lighting the pillow.
- **Detail (10):** pillow with dent; dinosaur plushie hugged under one arm; duvet stars; headboard slats seen from above; nightstand top: red alarm clock 11:48, water glass, mushroom lamp off; phone face-down with charging cable; controller on the duvet foot; rug edge + crushed can on the floor; moon night-light glow; warm door-crack light wedge reaching across the floor at the right
- **Lighting:** Dark blue room, only the night-light, the mint battery glow and the warm door-crack wedge.
- **Comp:** bgBlur 4 - rim cool - vig 0.65
- **SFX:** clock tick, a distant iron hiss from downstairs

### s23 - 3.2 s - [0:47.5-0:50.7] - CLUE - LivingRoom (night) seen through the half-open door (doorway POV)
- **VO:** (0.3 s audio gap) Dad was still up. Ironing your school shirt.
- **Camera:** OTS over YOUR shoulder through the door gap, slow push-in. pos [3.75, 1.1, 4.6] -> [3.45, 1.08, 4.5], look [-1.0, 1.25, 2.2], fov 34 -> 31.
- **Characters:** FG: YOUR head back + shoulder (pyjamas) dark at the right, r 220 at (1080, 470), blur sigma 8; the door edge + frame as a dark vertical at x 860-930. BG through the gap: DAD at the ironing board, head r 96 at (520, 340), glasses down on his nose, ironing stroke cycle (0.8 s per stroke, pose-to-pose 3 keys), steam puff each stroke.
- **Battery / overlay:** DAD 4% red at (520, 180), w 100: at 2.2 a tiny spark leaves the battery toward the door (toward you) and the number ticks 4 -> 3. Silence first 0.3 s, then the iron hiss.
- **Detail (12):** door edge + frame trim + round handle in fg; dark hallway wall at the far right; ironing board with striped cover + X legs; iron with steam puffs; your white school shirt with navy collar; second shirt on a hanger on the door; laundry basket of towels; floor lamp warm cone + pool; sofa with cushions behind him; gallery wall with Mum's gold frame; rug pattern; mug on the floor by the board
- **Lighting:** Warm amber lamp-lit room framed by the dark hallway; you are a cool silhouette.
- **Comp:** bgBlur 4 - rim cool - vig 0.7
- **SFX:** 0.3 s silence, then iron hiss, clock tick, soft tick on the drop

### s24 - 2.4 s - [0:50.7-0:53.1] - CLUE - LivingRoom (night)
- **VO:** Packing your lunch, with a little note.
- **Camera:** MEDIUM, from the sofa end toward the coffee table, 3/4 on Dad. pos [-1.2, 1.05, 3.3], look [0.1, 0.75, 1.9], fov 34.
- **Characters:** DAD kneeling at the coffee table, head r 128 at (720, 380), turn 0.3. 0.0-1.0 puts a sandwich + apple in the blue lunchbox; 1.0-1.9 writes on a small note (pen wiggle 2-frame), small soft smile while writing; 1.9 tucks the note in and closes the lid (2-frame snap).
- **Battery / overlay:** Spark flies out of his battery toward frame right (toward the doorway) at 2.0: 3 -> 2, red blink. The note shows a tiny drawn heart (no text needed).
- **Detail (11):** blue dinosaur lunchbox + sandwich bag + apple; folded note + pen; roll of blue tape + scissors; your red headphones (broken band) waiting; game controller on the table; magazines + board-game box on the lower shelf; sewing biscuit tin; rug diamonds; sofa arm + knitted throw behind; floor lamp pool; bookshelf with fairy lights blurred at the left
- **Lighting:** Warm lamp key from the back right, deep indigo shadows.
- **Comp:** bgBlur 5 - rim warm - vig 0.6
- **SFX:** lunchbox click, pen scratch, tick

### s25 - 2.0 s - [0:53.1-0:55.1] - CLUE - LivingRoom (night)
- **VO:** Taping your headphones back together.
- **Camera:** INSERT, close on Dad's hands over the coffee table. pos [0.25, 1.05, 2.6], look [0.1, 0.5, 2.0], fov 28.
- **Characters:** DAD's two mittens (r 0.13 of a 230-px head scale) holding the red headphones; 0.2-1.4 blue tape wraps the broken band in 3 pose steps (X shape); 1.5 a gentle squeeze. His chin + stubble at the top edge, cropped.
- **Battery / overlay:** Top edge: the bottom of his red battery (2%) visible; a spark falls from it and zips out of frame right at 1.5.
- **Detail (10):** red over-ear headphones with a crack; blue tape roll + torn tape end; scissors; folded note + lunchbox at the edge; mug ring on the table wood grain; controller; magazines below; rug pattern under the table; sewing tin with spools; lamp light glinting on the headphone cups
- **Lighting:** Warm lamp spot pooled on the table, everything else dark.
- **Comp:** bgBlur 10 - rim warm - vig 0.6
- **SFX:** tape tear, squeak

### s26 - 3.0 s - [0:55.1-0:58.1] - CLUE - LivingRoom (night)
- **VO:** Every time he did something for you, his number dropped.
- **Camera:** CLOSE, 3/4, lamp-side. pos [0.9, 1.25, 2.3], look [0.0, 1.15, 1.4], fov 30, very slow push.
- **Characters:** DAD head r 196 at (600, 440), turn -0.3, tilt -10, glasses on his nose; lid 0.6, brows 'sad'; he rubs one eye with a mitten (0.6-1.4), a long slow blink at 2.2 (lids 0.6 -> 1 for 6 frames -> 0.6), a small tired smile toward the doorway at 2.8.
- **Battery / overlay:** DAD 2% red at (600, 155), w 180: blink + smoke wisp (3 puffs) + one weak spark leaving toward frame right; the % digits jitter.
- **Detail (10):** Mum's gold-framed photo blurred behind his head (bokeh); lamp shade as a warm bokeh disc; gallery frames as soft shapes; sofa back cushions; glasses + lens glint; stubble dots + eye bags; grey crewneck collar + darned elbow patch on the raised arm; iron steam drifting through the frame; dust motes in the lamp light; wall clock 11:48 bokeh
- **Lighting:** Warm lamp key from the right, deep violet fill; heavy defocus.
- **Comp:** bgBlur 13 - rim warm - vig 0.6
- **SFX:** iron click, low red-battery beep

### s27 - 2.4 s - [0:58.1-1:00.5] - CLUE - LivingRoom (night) - reverse onto the doorway
- **VO:** And yours went... blip.
- **Camera:** MEDIUM, reverse from inside the room onto you in the door gap. pos [0.4, 1.1, 2.4], look [2.95, 1.0, 4.45], fov 32.
- **Characters:** YOU peeking round the door, head r 124 at (720, 400), half the body hidden by the door, one mitten on the door edge; pyjamas; eyes wide, mouth flat. At 1.4 (the blip) a small flinch: eyes 'shock' for 3 frames then back.
- **Battery / overlay:** YOUR battery 100% at (720, 182): at 1.4 a tiny 'blip' - the bar flashes white, and a LIGHTNING-BOLT charging icon appears left of the digits for the first time (pop + 2-frame overshoot), mint sparks land INTO it.
- **Detail (10):** door #D8CBB8 edge + round handle; door frame trim; dark hallway beyond with coat on hook; shirt on hanger on the door; light switch by the door; wall clock 11:48 above the door; phone charging cable on the floor; warm floor light wedge at your feet; bookshelf corner at the frame edge; wall socket with plug
- **Lighting:** Warm lamp spill catches your face; hallway behind is dark blue.
- **Comp:** bgBlur 5 - rim warm - vig 0.6
- **SFX:** tiny 'blip' + charging 'bzt'

### s28 - 2.0 s - [1:00.5-1:02.5] - TWIST - LivingRoom (night)
- **VO:** So you looked closer.
- **Camera:** CLOSE/ECU on you, push-in. pos [1.9, 1.05, 3.9] -> [2.05, 1.05, 4.05], look [2.95, 1.0, 4.45], fov 30.
- **Characters:** YOU head r 205 -> 215 at (640, 430), eyes narrow into a squint ('sly', brows down) in 2 steps (0.3, 0.8), head tilts 6 deg.
- **Battery / overlay:** YOUR battery top-centre (640, 135) with the bolt; the background defocus ramps from sigma 8 to 12 during the shot (the 'focus' moment).
- **Detail (10):** door frame + handle as blurred shapes; hallway dark bokeh; warm lamp bokeh at the left; pyjama collar + pocket; headphone-less neck (they are on the table); tufts of hair against the frame; wall clock bokeh; dust motes; light switch bokeh; door gap glow
- **Lighting:** Warm lamp from the left on your cheek, cool hallway on the right.
- **Comp:** bgBlur 12 - rim warm - vig 0.6
- **SFX:** low drone swell, squint 'creak' sound

### s29 - 3.0 s - [1:02.5-1:05.5] - TWIST - LivingRoom (night)
- **VO:** And there it was. A thin little cable of light,
- **Camera:** OTS over your shoulder from the doorway, wider than s23 (reveal). pos [3.3, 1.2, 4.7], look [0.2, 1.1, 1.0], fov 38.
- **Characters:** FG: your shoulder + head back at the right, r 200 at (1110, 520), sigma 8. BG: DAD has moved to the sofa (sitting, right seat), head r 92 at (560, 330), nodding off (head dips at 1.0, recovers at 1.5).
- **Battery / overlay:** THE CABLE fades in 0.6-2.0: a thin glowing line (core 3 px #BFFFE8, glow 10 px mint) from DAD's battery (560, 180) -> down to the floor at his feet -> across the rug -> out of frame right toward your battery (cropped top right). Animated dash offset flowing TOWARD you at 120 px/s, little 4-point sparks riding it every 0.4 s. Background defocus sigma 12 while the cable stays sharp.
- **Detail (12):** sofa with sag + cushions; Dad's slippers; floor lamp cone; gallery wall with Mum's gold frame; ironing board with the iron standing up, steam; coffee table: lunchbox, note, taped headphones; rug diamond pattern (the cable rides over it); laundry basket; TV with sticky note (dark); phone charging cable on the floor (visual rhyme beside the light cable); window with streetlight cone + glowing windows opposite; cat asleep on the radiator
- **Lighting:** Lamp-lit warm room; the mint cable adds a cool glowing line across the warm comp.
- **Comp:** bgBlur 12 - rim cool - vig 0.6
- **SFX:** soft electric hum + crystalline shimmer as the cable appears

### s30 - 2.4 s - [1:05.5-1:07.9] - TWIST - LivingRoom (night)
- **VO:** running from his battery, under the door...
- **Camera:** INSERT, low along the floor following the cable to the door gap (tracking). pos [1.6, 0.18, 4.2] -> [2.5, 0.16, 4.3], look [3.0, 0.05, 4.45], fov 34.
- **Characters:** Your bare feet / pyjama hems at the right (r-equivalent 90 scale) in the doorway, toes curl at 1.6.
- **Battery / overlay:** Cable along the floorboards, slipping through the 2 cm gap under the door and up toward your feet; sparks flow along it; a soft mint floor glow decal follows the cable.
- **Detail (10):** floorboard seams + rug fringe; door bottom edge + gap with warm light; door frame skirting; phone charging cable lying beside it (the rhyme); wall socket + plug; a dropped sock; Dad's slipper at the left; a wooden block; dust bunny; mint glow on the floor
- **Lighting:** Dark floor level, the cable is the main light; a warm sliver under the door.
- **Comp:** bgBlur 8 - rim cool - vig 0.6
- **SFX:** sparks tinkling along the cable

### s31 - 3.4 s - [1:07.9-1:11.3] - TWIST - LivingRoom (night) - doorway, on you
- **VO:** ...straight into yours. It wasn't that your battery never ran out.
- **Camera:** INSERT/ECU on YOUR battery, tilt down to your face. pos [2.7, 1.55, 3.6] -> [2.7, 1.2, 3.6], look [2.95, 1.6, 4.45] -> [2.95, 1.1, 4.45], fov 28.
- **Characters:** Top of your head (tufts) r 230 at (640, 800 -> 600) entering frame bottom as the camera tilts; at 2.6 your eyes come into frame looking up at the plug, brows lifting.
- **Battery / overlay:** Your battery large at (640, 260 -> 150), w 420: the cable plugs into its LEFT side like a charging lead (glowing plug shape), the bolt icon pulses with each arriving spark; digits '100%' hold steady while tiny '+1' particles absorb into the bar.
- **Detail (10):** battery cap nub + inner scanlines; glowing plug end; bolt icon; sparks + '+1' particles; your hair tufts; door frame bokeh; hallway dark bokeh; warm lamp bokeh; light switch bokeh; mint glow on your hair
- **Lighting:** Mint battery light dominates; warm room bokeh behind.
- **Comp:** bgBlur 14 - rim cool - vig 0.55
- **SFX:** charging hum, soft chime per spark

### s32 - 3.0 s - [1:11.3-1:14.3] - TWIST - LivingRoom (night)
- **VO:** Someone was charging it. Yours, and your sister's.
- **Camera:** WIDE pull-back from the window corner. pos [2.2, 1.6, 2.2] -> [2.6, 1.8, 5.6], look [-0.2, 0.9, 1.4], fov 40 -> 44.
- **Characters:** DAD on the sofa right seat r 96 at (700, 330), head drooping; SISTER asleep at the sofa's left end under the pink star blanket, head r 74 at (430, 360) (she came down for water and fell asleep); YOU in the doorway at the right edge r 86 at (1150, 380).
- **Battery / overlay:** The cable from DAD branches at the coffee table: one line to YOU (right), a second thin line curving to SISTER's battery (80%) - the branch fades in at 1.2 with a shimmer. Dad 2% red blinking.
- **Detail (14):** sagging sofa + cushions; pink star blanket; Mr Ears; gallery wall incl. Mum's photo; floor lamp cone + pool; ironing board + cooling iron (steam thinning); coffee table props; TV + sticky note; bookshelf with fairy lights; monstera; window with night street, streetlight cone, glowing house windows; cat on the radiator; rug + wooden blocks; phone charging cable
- **Lighting:** Lamp-lit amber island in an indigo room; mint cables thread across it.
- **Comp:** bgBlur 2.5 - rim warm - vig 0.6
- **SFX:** second shimmer for the branch, music swells gently

### s33 - 2.5 s - [1:14.3-1:16.8] - TWIST - LivingRoom (night)
- **VO:** And he was down to one percent.
- **Camera:** MEDIUM, low 3/4 on Dad at the sofa. pos [1.4, 0.8, 2.3], look [0.55, 1.0, 0.6], fov 34.
- **Characters:** DAD sitting up asleep: head r 128 at (600, 380), head drops in 3 steps (0.3, 0.9, 1.5: tilt -8 -> -16 -> -25), eyes closed arcs, mouth a small dot then an 'o' snore at 2.0. The iron on the board at the right edge, cord dangling.
- **Battery / overlay:** DAD battery 2 -> 1 at 1.0 (slot roll + red pulse), then blinking red with a wisp; the cable leaving it now thin and flickering.
- **Detail (10):** sofa cushions + sag dent; knitted throw; side table with cold mug + remote + tissues; floor lamp base + cone; reading-glasses case; the iron cooling with a last steam curl; ironed school shirt; slippers on the floor; a towel pile on the arm; Mum's photo top-left (blurred)
- **Lighting:** Warm lamp from the right, Dad's face half in shadow.
- **Comp:** bgBlur 5 - rim warm - vig 0.6
- **SFX:** red battery beep, soft snore

### s34 - 2.2 s - [1:16.8-1:19.0] - TWIST - LivingRoom (night) - doorway
- **VO:** (no VO - music holds)
- **Camera:** CLOSE on you, locked off. pos [2.15, 1.05, 4.1], look [2.95, 1.0, 4.45], fov 30.
- **Characters:** YOU head r 210 at (640, 430): brows up ('raised'), small dark-red 'o' mouth - HOLD 3 frames at 0.2 -, then a slow blink at 1.0 (lids down 6 frames, up 6 frames), eyes glisten (2 small white highlights grow).
- **Battery / overlay:** Your battery at the top edge (640, 130) with the bolt, the cable entering from the left, sparks still flowing in.
- **Detail (10):** door frame bokeh; hallway dark; lamp warm bokeh; pyjama collar; hair tufts; light switch bokeh; wall clock bokeh; cable glow on your cheek; dust motes; door handle glint
- **Lighting:** Mint cable glow + warm lamp on the face.
- **Comp:** bgBlur 12 - rim warm - vig 0.6
- **SFX:** 0.3 s audio gap, then a single low piano note

### s35 - 2.6 s - [1:19.0-1:21.6] - FLASHBACK - Hallway (evening) - REPLAY of s15
- **VO:** 'Tomorrow, buddy' was all he had left.
- **Camera:** Same OTS as s15 but wider and from the other side (shows both batteries). pos [-0.6, 1.55, 0.8], look [0.3, 1.1, 3.0], fov 38. Grade: desaturated + warm sepia edge, 2-frame film flicker.
- **Characters:** DAD crouched (r 150 at (330, 450)), YOU with the game box (r 120 at (860, 400)), replaying the 'Tomorrow, buddy' smile and your eye-roll at half speed.
- **Battery / overlay:** The CABLE now visible from DAD's 3% battery straight into your 100%: sparks travel along it on 'Tomorrow'. A soft white replay frame border (rounded, 6 px) + a tiny rewind glyph at the top-left for 0.3 s.
- **Detail (10):** coat hooks + jackets; hard hat on the shelf; key bowl; console lamp; mirror with sticky notes; front door frosted panel; stairs + spindles; photo frames; runner rug; green game box
- **Lighting:** Same evening lighting, grade warmed and desaturated (memory).
- **Comp:** bgBlur 5 - rim warm - vig 0.6
- **SFX:** tape-rewind whoosh, echoey 'Tomorrow, buddy'

### s36 - 2.4 s - [1:21.6-1:24.0] - FLASHBACK - Hallway (morning) - porch-side REPLAY
- **VO:** The school drop-off? Plus five, for you.
- **Camera:** WIDE, from outside on the porch looking in. pos [0.2, 1.2, -2.6], look [0.0, 1.1, 1.5], fov 38 (the porch is part of the morning exterior plate). Memory grade.
- **Characters:** DAD in the work jacket (r 104 at (560, 360)) hands you your backpack (r 100 at (780, 400)), ruffles your hair, then rushes out past camera left (2-frame smear) checking his watch.
- **Battery / overlay:** DAD 9% (orange) -> 4% as he hands over the bag; a fat spark rides the cable to you: YOU '+5' floating number pops above your 100% (it can't go higher, the extra sparkles off as glitter).
- **Detail (11):** front door open, brass knob; doormat; potted bay tree; red post box; hedge; coat hooks inside; shoe rack; Dad's hard hat in his hand; your backpack; daylight rhombus on the floor; fiddle-leaf fig
- **Lighting:** Bright morning daylight, memory-warm grade.
- **Comp:** bgBlur 3 - rim warm - vig 0.55
- **SFX:** rewind blip, '+5' chime

### s37 - 2.4 s - [1:24.0-1:26.4] - FLASHBACK - Kitchen (dawn) - REPLAY of s04
- **VO:** The cold toast? He'd made yours first.
- **Camera:** MEDIUM over the table, high (a new angle on the s04 moment). pos [0.6, 2.0, 3.8], look [0.0, 0.8, 2.4], fov 34. Memory grade.
- **Characters:** DAD at the table (r 120 at (520, 330)) sliding a plate of hot golden toast toward the empty place (yours) at frame right, then sitting back to his own cold toast.
- **Battery / overlay:** Cable visible from DAD (5%) under the table toward the stairs (out of frame right); a spark leaves as he slides the plate. Steam curls from YOUR toast, none from his.
- **Detail (12):** your plate: golden toast + butter pat + steam; his plate: pale cold toast, one bite; blue mug, no steam; pendant lamp cone; stacked mail; placemats; juice box + crayons; wall clock 6:02; microwave 6:02; fridge drawings; cereal boxes; window dawn gradient
- **Lighting:** Dawn violet with the warm pendant pool; memory grade.
- **Comp:** bgBlur 5 - rim warm - vig 0.6
- **SFX:** plate slide, rewind blip

### s38 - 3.8 s - [1:26.4-1:30.2] - FLASHBACK - LivingRoom (night) - present, doorway
- **VO:** Every time you thought he was just tired... he was giving it to you.
- **Camera:** CLOSE, slow push, slightly low (new angle vs s34). pos [2.2, 0.9, 3.9] -> [2.35, 0.92, 4.0], look [2.95, 1.05, 4.45], fov 30.
- **Characters:** YOU head r 200 -> 212 at (600, 430), turn 0.25 (looking toward Dad off left): 0.0-1.6 brows 'sad', gaze down; 1.8 look up to Dad; 2.8 lip presses into a small frown; 3.0 slow blink; 3.5 a tiny swallow (head dips 3 px).
- **Battery / overlay:** Your battery with bolt at (600, 140); the cable entering from the left with sparks arriving in time with the words 'giving it to you'.
- **Detail (10):** door frame bokeh; warm lamp bokeh; hallway dark; pyjama collar + pocket; hair tufts; cable glow line; light switch bokeh; wall clock bokeh; door handle glint; eye glisten highlights
- **Lighting:** Warm lamp key from the left; mint cable glow under the chin.
- **Comp:** bgBlur 13 - rim warm - vig 0.6
- **SFX:** music: soft strings enter

### s39 - 1.8 s - [1:30.2-1:32.0] - FLASHBACK - Classroom (day) - REPLAY of s13
- **VO:** YOU (echo): "Low-battery people are just lazy."
- **Camera:** TWO-SHOT from the OTHER side (behind the friend). pos [2.9, 1.2, 5.2], look [0.9, 1.0, 3.6], fov 34. Memory grade, slight cool shift.
- **Characters:** YOU smirking and whispering (r 118 at (520, 380)), FRIEND's back of head + beanie as fg right (r 170 at (1060, 470), blurred).
- **Battery / overlay:** The cable runs from your battery OUT the classroom door (back right, toward home) - you were being charged even here; the teacher's 14% visible small in the background.
- **Detail (10):** your desk + pencil case + doodled battery; friend's beanie pom-pom in fg; classroom door with glass panel; recycling bins; bean-sprout cups on the sill; cubbies + backpacks; whiteboard in background; fluorescent panels; chairs; window light pools
- **Lighting:** Daylight; memory grade.
- **Comp:** bgBlur 5 - rim cool - vig 0.55
- **SFX:** echoed line with reverb, rewind blip

### s40 - 1.6 s - [1:32.0-1:33.6] - FLASHBACK - LivingRoom (night) - present
- **VO:** Yeah. About that.
- **Camera:** CLOSE, profile-ish 3/4 from the other side (camera inside the hallway). pos [3.6, 1.05, 4.0], look [2.95, 1.0, 4.45], fov 30.
- **Characters:** YOU head r 190 at (700, 420), turn -0.45: wince - eyes 'squeeze', mouth 'grit', shoulders up 2 frames, then release to a sheepish flat mouth at 1.0.
- **Battery / overlay:** Battery with bolt at the top edge; no change (a tiny 'sweat drop' glyph near the head for 0.6 s).
- **Detail (10):** hallway wall dark; coat on hook bokeh; door edge; door frame trim; warm room bokeh beyond; pyjama shoulder; hair tufts; cable glow; light strip under the far door; picture frame in the hall
- **Lighting:** Cool hallway side with the warm room spilling past.
- **Comp:** bgBlur 12 - rim cool - vig 0.6
- **SFX:** tiny 'oof' cringe sting

### s41 - 2.2 s - [1:33.6-1:35.8] - UNPLUG - Bedroom (dawn, earlier - 5:30)
- **VO:** So next morning: alarm at five-thirty.
- **Camera:** INSERT, close on the nightstand. pos [-0.05, 0.85, 0.9], look [-0.25, 0.6, 0.22], fov 28.
- **Characters:** YOUR mitten slaps the ringing alarm clock at 0.9 (2-frame smear), then rests on it; at 1.4 your head rises into frame top-left (r 160, lids heavy 0.5, crusty hair).
- **Battery / overlay:** Alarm clock face reads 5:30 (bells shaking 0.0-0.9 with motion lines). Your 100% appears at frame top-left as you rise.
- **Detail (10):** red twin-bell alarm clock (5:30); mushroom lamp; water glass; framed photo of you + Dad with a fish; phone with charging cable; nightstand drawer + knob; socket with moon night-light; dinosaur plushie edge; pillow corner; window dawn glow far left
- **Lighting:** Pre-dawn deep blue; the night-light and the faint dawn glow.
- **Comp:** bgBlur 8 - rim cool - vig 0.6
- **SFX:** loud bell ring cut by a slap

### s42 - 1.8 s - [1:35.8-1:37.6] - UNPLUG - Kitchen (dawn)
- **VO:** You made the toast.
- **Camera:** MEDIUM, from beside the fridge toward the counter. pos [1.7, 1.25, 1.9], look [0.0, 1.0, 0.3], fov 34.
- **Characters:** YOU in the teal jacket over pyjamas at the counter, head r 124 at (560, 380), lids 0.4 (sleepy). Toaster pops at 0.6 -> you flinch, grab the toast (2 poses), plate it.
- **Battery / overlay:** A spark leaves YOUR battery and travels BACKWARDS along the cable (warm yellow #FFE58A now) out of frame toward the living room; your number 100 -> 94 (first tick down, slot roll).
- **Detail (12):** toaster with 2 golden slices popping; bread board + loaf + knife; butter dish; two lunchboxes; kettle; cereal boxes; sink + dish rack; window dawn gradient + herbs; wall clock 5:41; microwave clock; pendant cone on the table behind; stacked mail
- **Lighting:** Dawn violet with the pendant switched on by you, warm on the counter.
- **Comp:** bgBlur 5 - rim warm - vig 0.55
- **SFX:** toaster 'ching', a soft reversed 'tick' on the drop

### s43 - 2.0 s - [1:37.6-1:39.6] - UNPLUG - Hallway (morning)
- **VO:** Packed your sister's bag.
- **Camera:** MEDIUM, low, kneeling height by the shoe rack. pos [0.3, 0.7, 2.6], look [-0.5, 0.75, 1.5], fov 34.
- **Characters:** YOU kneeling, head r 120 at (500, 400), zipping SISTER's lilac backpack; SISTER standing at the right (r 100 at (880, 330)) yawning, Mr Ears dangling.
- **Battery / overlay:** YOU 94 -> 88 on the zip: a warm spark travels backwards along the cable, which runs along the floor out of frame left toward the living-room door. SISTER 78%.
- **Detail (10):** shoe rack with work boots, light-up sneakers, wellies; coat hooks with yellow raincoat; sister's lilac backpack + bunny keyring; your blue backpack; umbrella stand; radiator + scooter; runner rug; a hair bobble on the floor; framed handprint art; daylight from the door at the right
- **Lighting:** Early cool daylight from the frosted panel; pendant still on (warm).
- **Comp:** bgBlur 5 - rim cool - vig 0.5
- **SFX:** zip, tick

### s44 - 1.8 s - [1:39.6-1:41.4] - UNPLUG - Kitchen (dawn)
- **VO:** Left Dad a note.
- **Camera:** INSERT on the fridge door. pos [1.95, 1.3, 1.2], look [1.95, 1.25, 0.6], fov 30.
- **Characters:** Your mitten pins the note with a star magnet (0.4), taps it twice (2-frame).
- **Battery / overlay:** Note in marker: 'Go back to sleep. -You' (handwritten style, 2 lines) on yellow paper with a tiny drawn battery with a bolt.
- **Detail (10):** the yellow note; star magnet; 8 fruit/letter magnets; stick-family drawing (tall dad, two kids, sun); ginger cat drawing; rocket drawing; school calendar; take-away menu; fridge handle; fridge door seam
- **Lighting:** Dawn, the pendant warm spill from the left.
- **Comp:** bgBlur 8 - rim warm - vig 0.5
- **SFX:** magnet clack

### s45 - 2.6 s - [1:41.4-1:44.0] - UNPLUG - Hallway (morning, door open)
- **VO:** Walked her to school.
- **Camera:** WIDE, low from behind you both toward the bright open door. pos [0.1, 0.6, 5.2], look [0.0, 1.0, 0.0], fov 38.
- **Characters:** YOU (backs, r 98 at (560, 400)) holding SISTER's hand (r 80 at (720, 440)), walking out; your steps slow and heavy (bob amplitude low, 0.6 s per step), shoulders slumped; sister skipping.
- **Battery / overlay:** YOUR battery: 88 -> 71 in two ticks (0.8, 1.8), the colour shifts toward mint-yellow; the cable trails back behind you along the hallway floor toward the living-room side (warm sparks going back).
- **Detail (11):** open front door + bright porch; bay tree + post box outside; doormat; coat hooks (Dad's jacket still on the hook); hard hat on the shelf; shoe rack (Dad's boots still there - he's asleep); console + key bowl with Dad's keys; mirror; stairs + spindles; daylight rhombus; runner rug
- **Lighting:** Bright cool doorway backlight, silhouetting you both with a cool rim.
- **Comp:** bgBlur 3 - rim cool - vig 0.5
- **SFX:** door, birds outside, two ticks

### s46 - 3.4 s - [1:44.0-1:47.4] - UNPLUG - Hallway (morning) - porch side
- **VO:** For the first time ever, your number went down. It felt heavy.
- **Camera:** CLOSE, from the porch looking back at you on the step. pos [0.3, 1.05, -1.6], look [0.1, 1.0, -0.3], fov 30.
- **Characters:** YOU head r 200 at (620, 440): lids 0.55, brows slightly 'sad', mouth small; 1.2 a big slow blink; 2.4 you exhale (cheeks puff, 3 frames); 3.2 a tiny proud half-smile appears.
- **Battery / overlay:** YOUR battery 71% at (620, 150), yellow-green, the bolt is gone; a single warm spark leaves backward. Your red headphones with the blue tape X round your neck.
- **Detail (10):** front door frame bokeh; hallway interior warm bokeh; doormat; bay tree leaves bokeh; hedge bokeh; red post box bokeh; teal jacket collar + zip; taped red headphones; hair tufts; morning sky bokeh
- **Lighting:** Soft morning daylight from the front-left, cool sky fill.
- **Comp:** bgBlur 12 - rim cool - vig 0.5
- **SFX:** heavy breath, warm low tone

### s47 - 3.4 s - [1:47.4-1:50.8] - UNPLUG - LivingRoom (morning)
- **VO:** And on the couch, a red one became a nine. Then twenty-three.
- **Camera:** MEDIUM, from the coffee-table side, gentle push. pos [0.9, 1.05, 2.6] -> [0.85, 1.05, 2.4], look [0.55, 1.05, 0.6], fov 34.
- **Characters:** DAD waking on the sofa, head r 130 at (640, 400): 0.0 asleep tilted -25; 0.8 eyelids flicker; 1.4 head lifts in 2 steps; 2.2 blinks at the light; 2.8 notices the quiet, tidy room and the folded blanket over him - a small surprised smile (eyes 'happy' at 3.2).
- **Battery / overlay:** DAD battery: red 1% flickers -> warm spark arrives along the cable -> 9% (1.4, orange, chime + sparkles) -> 23% (2.6, soft yellow, chime, a gentle glow pulse). The red blink and smoke wisp STOP.
- **Detail (12):** sofa + cushions + sag; pink blanket left over his legs; knitted throw; side table with cold mug; floor lamp off; gallery wall with Mum's photo (now in daylight); ironing board folded; ironed shirt gone (you took it); coffee table cleared; daylight patch on the rug; cat stretching on the radiator; wall clock 7:10
- **Lighting:** Cool fresh morning daylight from the right window, a warm glow from his rising battery.
- **Comp:** bgBlur 5 - rim cool - vig 0.45
- **SFX:** two rising chimes + sparkles, birdsong

### s48 - 3.6 s - [1:50.8-1:54.4] - PAYOFF - LivingRoom (evening)
- **VO:** That evening, he hit forty-one. DAD: "So... how does this game work?"
- **Camera:** MEDIUM, 3/4 on Dad from the TV side, slight low angle. pos [-1.0, 0.95, 2.6], look [0.55, 1.05, 0.6], fov 34.
- **Characters:** DAD on the sofa holding the game controller in both mittens, head r 132 at (680, 390), turn -0.25, glasses down on his nose, eyes 'happy', a real smile; 2.2-3.4 talk-mouth; 2.9 a little shrug/lean in.
- **Battery / overlay:** DAD battery 41% yellow at (680, 160) with a brief GOLD rim pulse (#FFD27A outer ring, 0.5 s) as he picks up the controller - no value over 100. TV glow teal on his face.
- **Detail (12):** game controller; TV game glow on his face; sofa cushions; knitted throw; floor lamp cone (warm, on); gallery wall with Mum's photo; bookshelf fairy lights; side table with two mugs now (cocoa); crisp bowl; Mr Ears on the cushion; rug; window night street
- **Lighting:** Cosy warm evening, lamp + bookshelf fairy lights + teal TV glow.
- **Comp:** bgBlur 5 - rim warm - vig 0.5
- **SFX:** gold shimmer, game menu music faint

### s49 - 3.4 s - [1:54.4-1:57.8] - PAYOFF - LivingRoom (evening)
- **VO:** Turns out nobody's battery is ever full on its own.
- **Camera:** TWO-SHOT, front of the sofa from the TV (reverse of the s21 wide, closer). pos [0.2, 1.0, 3.3], look [0.15, 0.95, 0.6], fov 36.
- **Characters:** YOU left (r 112 at (371, 400)) and DAD right (r 128 at (998, 380)) on the sofa, both with controllers; you lean in to point at the TV, Dad laughs (eyes squeezed at 1.6), shoulder bump at 2.2 (2-frame).
- **Battery / overlay:** Batteries about equal: YOU 64% / DAD 45% -> both tick +1 on the laugh. The cable between them now pulses BOTH ways (mint toward Dad, warm toward you, alternating sparks every 0.3 s).
- **Detail (12):** sofa + cushions; knitted throw; two controllers; two cocoa mugs on the side table; floor lamp cone; gallery wall with Mum's gold frame centred between your heads; bookshelf fairy lights at the edge; crisp bowl; rug + blocks; cat in the cat bed; window night street; pink star blanket
- **Lighting:** Warm lamp + teal TV fill on both faces.
- **Comp:** bgBlur 5 - rim warm - vig 0.5
- **SFX:** laugh, two-way charging hum

### s50 - 3.2 s - [1:57.8-2:01.0] - PAYOFF - LivingRoom (evening)
- **VO:** You just have to notice who's been charging yours.
- **Camera:** INSERT, the two batteries side by side above the sofa (camera up near head-top height). pos [0.4, 1.9, 2.4], look [0.4, 1.85, 0.6], fov 28.
- **Characters:** Tops of both heads at the bottom edge (your tufts left, Dad's thinning strands + glasses right), r 200 each, cut by the letterbox.
- **Battery / overlay:** Two batteries big (w 300 each) at (430, 280) and (850, 280), the cable between them in a gentle arc with sparks passing both ways; the bars equalise slowly (64/45 -> 55/55) with a soft glow pulse.
- **Detail (10):** your hair tufts; Dad's hair strands + glasses; gallery wall frames bokeh; Mum's photo gold frame bokeh between the batteries; lamp shade bokeh; fairy-light bokeh; picture-light glow; wall cornice; cable sparks; battery bolts
- **Lighting:** Battery glows on warm lamp bokeh.
- **Comp:** bgBlur 14 - rim none - vig 0.55
- **SFX:** warm chime chord

### s51 - 3.4 s - [2:01.0-2:04.4] - TAG - LivingRoom (night, cosy)
- **VO:** (no VO - soft 'charging' chime)
- **Camera:** WIDE, final, from the doorway corner, slightly high. pos [2.6, 1.7, 5.2], look [-0.1, 0.9, 1.0], fov 42.
- **Characters:** On the sofa: DAD dozing peacefully at the right (r 92 at (820, 320), eyes closed, smile), YOU in the middle (r 90 at (650, 330)), SISTER asleep against your shoulder (r 72 at (530, 360)). 1.0 you look down at her, 1.6 smile.
- **Battery / overlay:** A NEW tiny cable fades in from YOUR battery to SISTER's (0.6); your number ticks 55 -> 54 (1.2, soft tick) and you smile anyway. Soft 'charging' chime at 2.2. 2.2-3.2: line 'Who's charging yours?' fades in centred at y 600 in the rounded font with glow. 3.2-3.4 cut to black.
- **Detail (14):** sofa + cushions + throw; pink star blanket over the sister; Mr Ears; gallery wall with Mum's photo + picture-light; floor lamp cone + pool; TV off with sticky note; bookshelf + fairy lights; monstera; window with streetlight cone + glowing windows + moon; cat asleep in the cat bed; coffee table with two mugs + controllers; rug with blocks; phone charging cable on the floor; wall clock 9:30
- **Lighting:** Warm lamp-lit room, indigo night outside, three soft battery glows.
- **Comp:** bgBlur 2.5 - rim warm - vig 0.6
- **SFX:** soft charging chime, music resolves, cut to black

## 9. Checks before building any shot
- Read `C:/Users/ansh/Downloads/km_research/MIKO_PLAYBOOK.md` mistakes + the KM mistakes checklist; write the full prop/light/pose list first (above), then code.
- Every set: 100+ distinct parts in frame across its shots, props on every surface, painted light pools; no plain boxes.
- YOU never wears a yellow hoodie; no grey antenna curl; our own five designs only.
- Stills only on the laptop; renders 60 fps on GitHub Actions.
