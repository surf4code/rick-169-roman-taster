import React from "react";
import { AbsoluteFill, Audio, Img, Sequence, staticFile, useCurrentFrame, interpolate, Easing } from "remotion";
import { Stick, P, Pose, walkPose, mix, track, Bubble } from "./Stick";
import * as PR from "./Props";
import TLJ from "../../public/bern/audio/full/timeline.json";

/** "Why It Sucks to Be an NPC in GTA 6" - full film, Bernard pipeline.
 *  Every sentence of the VO gets its own picture (show, don't tell). Shots start on sentence / word timings. */
const FPS = 60;
type Sen = { line: number; spk: string; text: string; start: number; end: number };
const TL = TLJ as unknown as { dur: number; lines: { i: number; spk: string; file: string; start: number; dur: number }[]; sentences: Sen[]; words: { line: number; w: string; start: number; end: number }[] };
const SS = (i: number) => TL.sentences[i].start;
const SE = (i: number) => TL.sentences[i].end;
const WT = (i: number, re: RegExp) => (TL.words.find((w) => w.start >= SS(i) - 0.02 && w.start <= SE(i) + 0.02 && re.test(w.w)) ?? { start: SS(i) }).start;
export const FILM_END = TL.dur + 2.5;
export const FILM_FRAMES = Math.ceil(FILM_END * FPS);

type Keys = [number, Pose][];
type Act = {
  head: string; x: number; y: number; s: number; f?: 1 | -1; e?: number; e2?: [number, number][]; hs?: number; seat?: number;
  p?: Pose | Keys; walk?: [number, number, number, number]; spk?: string; hold?: string; back?: string; holdE?: number; hide?: [number, number];
};
type Fx = { k: string; [key: string]: any };
type Shot = { at: number; bg?: string; cam?: [number, number, number, number]; a?: Act[]; fx?: Fx[]; dark?: number; card?: { what: string; text?: string } };
const HS: Record<string, number> = { G6: 0.82, G8: 0.8, G15: 0.72, G19: 0.66, G24: 0.66 };
const A = (head: string, x: number, y: number, s: number, o: Partial<Act> = {}): Act => ({ head, x, y, s, ...o });
const S = (i: number, sh: Omit<Shot, "at">): Shot => ({ at: SS(i) - 0.1, ...sh });
const W = (i: number, re: RegExp, sh: Omit<Shot, "at">): Shot => ({ at: WT(i, re) - 0.08, ...sh });
const lab = (text: string, x = 80, y = 60, t = 0, size = 64): Fx => ({ k: "label", text, x, y, t, size });
const age = (text: string): Fx => ({ k: "age", text });
const hiUp: Pose = { ...P.stand, armF: [175, 10], armB: [-175, -10], tilt: 0 };
const thumbs: Pose = { ...P.stand, armF: [150, 35], tilt: -4 };
const kneel: Pose = { ...P.sit, lean: 10, legF: [80, -110], legB: [70, -120], armF: [50, 30] };
const punch: Pose = { ...P.point, lean: 10, armF: [95, -5] };
const fallen: Pose = { ...P.sad, lean: -70, tilt: -30 };
const lookDown: Pose = { ...P.sad, tilt: 18, lean: 8 };

// ------------------------------------------------------------------ shots (sentence index in the comments)
const SHOTS: Shot[] = [
  // 0 born 4:12 in a hospital
  S(0, { bg: "BG01", cam: [760, 560, 1.0, 1.1], a: [A("ROSA", 560, 800, 340, { seat: 618, f: -1, e: 3, p: { ...P.sit, armF: [70, 35], armB: [60, 45], tilt: -6 }, hold: "baby", holdE: 6 }), A("FRANK", 1120, 960, 380, { e: 3, p: [[0, P.stand], [1.2, P.headHands], [2.4, P.shrug]] })], fx: [lab("4:12 PM", 1400, 120)] }),
  // 1 whole life trying to fix things
  S(1, { bg: "BG09", cam: [900, 620, 1.0, 1.1], a: [A("G8", 1000, 950, 250, { e: 1, p: [[0, P.holdOut], [0.5, { ...P.holdOut, armF: [95, 50] }], [1, P.holdOut], [1.5, { ...P.holdOut, armF: [95, 50] }], [2, P.holdOut]], hold: "pan" })] }),
  // 2 list
  S(2, { bg: "BG11", a: [A("G15", 1100, 930, 300, { p: [[0, P.stand], [0.3, P.holdOut]], hold: "bills" })], fx: [{ k: "label", text: "- GET A JOB", x: 1250, y: 380, t: 0.2 }] }),
  W(2, /money/i, { bg: "BG12", cam: [700, 700, 1.0, 1.12], a: [A("G15", 820, 980, 300, { e: 3, p: { ...P.holdOut, armF: [60, 20] }, hold: "can" })], fx: [{ k: "coin", x: 0, y: 0, rel: "G15", t: 0.15 }, lab("- SAVE MONEY", 1150, 380)] }),
  W(2, /dad/i, { bg: "BG04b", cam: [560, 640, 1.0, 1.1], a: [A("FRANK-D", 330, 900, 320, { seat: 702, f: -1, p: { ...P.sit, lean: -12, tilt: 12 } }), A("G19", 1150, 1010, 330, { e: 4, p: P.sad })], fx: [lab("- LOOK AFTER DAD", 1250, 360)] }),
  W(2, /plan/i, { bg: "BG15", cam: [1050, 560, 1.0, 1.1], a: [A("G24", 1050, 830, 300, { e: 3, p: [[0, P.stand], [0.3, { ...P.holdOut, armF: [50, 50] }]], hold: "ticket" })], fx: [lab("- PLAN A WAY OUT", 120, 380)] }),
  // 3 one morning a stranger... under a second
  S(3, { bg: "BG21", cam: [900, 700, 1.0, 1.14], a: [A("G24", 520, 1000, 330, { f: -1, e: 3, walk: [520, 880, 0, 4.2], back: "suitcase", e2: [[4.4, 5]] })], fx: [{ k: "glow", x: 1920, y: 760, t: [WT(3, /stranger/) - SS(3), WT(3, /second/) - SS(3)] }, { k: "white", t: [WT(3, /second/) - SS(3) + 0.1, 99] }] }),
  // 4 he won't even slow down
  S(4, { bg: "BG22", cam: [1300, 600, 1.0, 1.1], a: [A("GAMER", 1350, 1120, 360, { seat: 955, e: 3, p: { ...P.sit, armF: [60, 70], armB: [50, 75] }, hold: "controller" })], fx: [{ k: "clip", y: 955 }, { k: "tv", what: "crosswalk" }] }),
  // 5 title
  S(5, { bg: "BG08_BG23", cam: [960, 600, 1.06, 1.0], a: [A("G24", 760, 1000, 330, { f: -1, e: 3, p: [[0, P.stand], [0.3, P.wave], [0.6, P.waveB], [0.9, P.wave], [1.2, P.waveB], [1.5, P.wave], [2, P.stand]] })], fx: [{ k: "title", t: 1.0 }] }),
  // 6 car alarm
  S(6, { bg: "BG05", cam: [960, 760, 1.0, 1.15], a: [], fx: [{ k: "car", type: "sedan", c: "#7A3A3E", x: [900, 900], y: 900, t: [0, 9] }, { k: "alarm", x: 900, y: 760 }] }),
  // 7 mom laughing, alarm louder than you
  S(7, { bg: "BG01", cam: [600, 500, 1.15, 1.3], a: [A("ROSA", 560, 800, 340, { seat: 618, f: -1, e: 3, p: { ...P.sit, armF: [70, 35], armB: [60, 45], tilt: -10 }, hold: "baby", holdE: 6 })], fx: [{ k: "laugh", x: 520, y: 260 }] }),
  // 8 her name is Rosa
  S(8, { bg: "BG01", cam: [520, 420, 1.5, 1.6], a: [A("ROSA", 560, 800, 340, { seat: 618, f: -1, e: 3, p: { ...P.sit, armF: [70, 35], armB: [60, 45] }, hold: "baby", holdE: 1 })], fx: [lab("ROSA", 700, 220)] }),
  // 9 night shift, Fifth and Ocean, coffee + cherry freshener
  S(9, { bg: "BG02", cam: [1150, 700, 1.0, 1.15], a: [A("ROSA", 1100, 930, 360, { e: 1, p: { ...P.holdOut, armF: [60, 40] }, hold: "cup" })], fx: [lab("NIGHT SHIFT", 80, 80), { k: "prop", what: "freshener", x: 1290, y: 520, t: [WT(9, /cherry/) - SS(9), 99] }, { k: "label", text: "FIFTH & OCEAN", x: 1350, y: 280, t: WT(9, /Fifth/) - SS(9), size: 54 }] }),
  // 10 dad Frank fixes ACs
  S(10, { bg: "BG03", cam: [1000, 700, 1.0, 1.1], a: [A("FRANK", 1100, 960, 380, { e: 1, p: [[0, P.holdOut], [0.6, { ...P.holdOut, armF: [80, 60] }], [1.2, P.holdOut]], hold: "wrench" })], fx: [lab("FRANK", 1250, 300)] }),
  // 11 most important man May-October
  S(11, { bg: "BG03", cam: [960, 700, 1.0, 1.06], a: [A("FRANK", 1100, 960, 380, { e: 3, p: hiUp, hold: "wrench" }), A("GREY", 500, 980, 300, { p: P.wave }), A("GREY2", 700, 990, 290, { p: P.waveB }), A("GREY", 1500, 980, 300, { f: 1, p: P.wave }), A("GREY2", 1700, 1000, 300, { p: P.waveB })], fx: [lab("MAY - OCTOBER", 80, 80), { k: "sun" }, { k: "sweat" }] }),
  // 12 same three things every day (13-15 Frank says them)
  S(12, { bg: "BG04", cam: [960, 600, 1.0, 1.08], a: [A("FRANK", 1250, 960, 380, { spk: "FRANK", e: 1, p: P.stand }), A("G6", 820, 980, 230, { f: -1, e: 3 })], fx: [lab("EVERY. SINGLE. DAY.", 80, 80)] }),
  S(13, { bg: "BG04", cam: [1150, 500, 1.2, 1.3], a: [A("FRANK", 1250, 960, 380, { spk: "FRANK", e: 1, p: P.headHands }), A("G6", 820, 980, 230, { f: -1, e: 1 })], fx: [{ k: "sun" }] }),
  S(14, { bg: "BG04", cam: [1150, 500, 1.2, 1.3], a: [A("FRANK", 1250, 960, 380, { spk: "FRANK", e: 5, p: [[0, P.shrug], [0.6, { ...P.shrug, lean: 8 }], [1.2, P.shrug]] }), A("G6", 820, 980, 230, { f: -1, e: 1 })] }),
  S(15, { bg: "BG04", cam: [1000, 520, 1.15, 1.25], a: [A("FRANK", 1150, 960, 380, { spk: "FRANK", e: 3, p: { ...P.holdOut, armF: [70, 40] } }), A("G6", 860, 980, 230, { f: -1, e: 3 })], fx: [{ k: "hearts", x: 1000, y: 330 }] }),
  // 16 that's just how dads are
  S(16, { bg: "BG04", cam: [860, 640, 1.3, 1.4], a: [A("G6", 860, 980, 230, { f: -1, e: 3, p: [[0, P.stand], [0.5, { ...P.stand, tilt: 8 }], [1, P.stand]] })] }),
  // 17 that's how everyone here is
  S(17, { bg: "BG05", cam: [960, 720, 1.0, 1.06], a: [A("GREY", 300, 960, 300, { f: -1, walk: [300, 900, 0, 4] }), A("GREY2", 1700, 980, 300, { f: 1, walk: [1700, 1100, 0, 4] }), A("GREY", 1300, 900, 260, { f: -1, walk: [1300, 1600, 0, 4] })] }),
  // 18 every person has a small loop
  S(18, { bg: "BG05", cam: [960, 760, 1.0, 1.05], a: [A("GREY", 960, 960, 300, { f: -1, walk: [700, 1220, 0, 2.8] })], fx: [{ k: "ring", x: 960, y: 1000, w: 700, h: 140 }, lab("LOOP", 900, 200)] }),
  // 19 wake up, walk, work, sleep, repeat
  S(19, { bg: "BG07", cam: [400, 560, 1.0, 1.05], a: [A("GREY", 420, 800, 300, { seat: 600, f: -1, p: hiUp })], fx: [lab("WAKE UP", 1100, 120)] }),
  W(19, /walk/i, { bg: "BG05", a: [A("GREY", 600, 960, 300, { f: -1, walk: [600, 1000, 0, 1.2] })], fx: [lab("WALK", 1100, 120)] }),
  W(19, /work/i, { bg: "BG03", a: [A("GREY", 1000, 960, 330, { p: P.holdOut, hold: "wrench" })], fx: [lab("WORK", 300, 120)] }),
  W(19, /sleep/i, { bg: "BG07", dark: 0.35, a: [A("GREY", 420, 800, 300, { seat: 600, f: -1, p: { ...P.sit, lean: -60, tilt: -30 } })], fx: [lab("SLEEP", 1100, 120), { k: "zzz", x: 520, y: 360 }] }),
  W(19, /repeat/i, { bg: "BG05", a: [A("GREY", 960, 960, 300, { f: -1, walk: [800, 1100, 0, 1.6] })], fx: [{ k: "ring", x: 960, y: 1000, w: 600, h: 130 }, lab("REPEAT", 1100, 120)] }),
  // 20 you have a loop too
  S(20, { bg: "BG05", cam: [960, 800, 1.0, 1.08], a: [A("G6", 760, 980, 230, { f: -1, e: 3, walk: [760, 1160, 0, 2] })], fx: [{ k: "ring", x: 960, y: 1010, w: 620, h: 130 }] }),
  // 21 you just don't know it yet
  S(21, { bg: "BG05", cam: [1100, 700, 1.4, 1.5], a: [A("G6", 1160, 980, 230, { f: 1, e: 3 })] }),
  // 22 mom teaches your first line before you can tie your shoes
  S(22, { bg: "BG05", cam: [960, 720, 1.0, 1.1], a: [A("ROSA", 1150, 980, 360, { f: 1, e: 3, p: P.point }), A("G6", 820, 990, 230, { f: -1, e: 1 })], fx: [{ k: "laces", x: 820, y: 990 }] }),
  // 23 you say it to everyone
  S(23, { bg: "BG05", cam: [960, 720, 1.0, 1.05], a: [A("G6", 820, 990, 230, { f: -1, e: 3, p: [[0, P.wave], [0.3, P.waveB], [0.6, P.wave], [0.9, P.waveB]] }), A("GREY", 1300, 960, 300, { f: 1 }), A("GREY2", 1550, 940, 280, { f: 1 })] }),
  // 24 the mailman
  S(24, { bg: "BG05", cam: [1100, 700, 1.15, 1.2], a: [A("G6", 920, 990, 230, { f: -1, e: 3, p: P.wave }), A("GREY2", 1260, 900, 300, { f: 1, p: P.holdOut, hold: "letter" })], fx: [lab("THE MAILMAN", 1280, 260, 0, 52)] }),
  // 25 the man at the bus stop
  S(25, { bg: "BG05", cam: [1300, 700, 1.15, 1.2], a: [A("G6", 1150, 990, 230, { f: -1, e: 3, p: P.waveB }), A("GREY", 1460, 800, 300, { seat: 700, f: 1, p: P.sit })], fx: [lab("THE MAN AT THE BUS STOP", 950, 240, 0, 48)] }),
  // 26 a pigeon
  S(26, { bg: "BG05", cam: [1000, 880, 1.4, 1.5], a: [A("G6", 900, 990, 230, { f: -1, e: 3, p: { ...P.wave, tilt: 14 } })], fx: [{ k: "prop", what: "pigeon", x: 1110, y: 995 }, lab("A PIGEON", 1050, 640, 0, 48)] }),
  // 27 kid: have a nice day
  S(27, { bg: "BG05", cam: [1000, 860, 1.3, 1.35], a: [A("G6", 900, 990, 230, { f: -1, e: 3, spk: "KID", p: [[0, P.wave], [0.25, P.waveB], [0.5, P.wave], [0.75, P.waveB]] })], fx: [{ k: "prop", what: "pigeon", x: 1110, y: 995 }] }),
  // 28-30 Rosa: that's my girl...
  S(28, { bg: "BG05", cam: [1000, 720, 1.0, 1.1], a: [A("ROSA", 1200, 980, 360, { f: 1, e: 3, spk: "ROSA", p: [[0, P.hipsHands], [1.6, P.point], [3.2, P.hipsHands]] }), A("G6", 900, 990, 230, { f: -1, e: 3 })], fx: [{ k: "prop", what: "pigeon", x: 1060, y: 995 }] }),
  // 31 so you do
  S(31, { bg: "BG06", cam: [960, 760, 1.0, 1.06], a: [A("G6", 700, 1000, 230, { f: -1, e: 3, walk: [600, 900, 0, 1.4] }), A("GREY", 1150, 980, 300, { f: 1, p: P.wave })] }),
  // 32 six, first time you see one of Them
  S(32, { bg: "BG06", cam: [800, 640, 1.0, 1.08], a: [A("ROSA", 560, 1000, 360, { f: -1, e: 3, p: { ...P.holdOut, armF: [60, 40] }, hold: "icecream" }), A("G6", 800, 1000, 230, { f: -1, e: 3, p: { ...P.holdOut, armF: [70, 50] }, hold: "icecream" })], fx: [age("6 YEARS OLD")] }),
  // 33 a car drives straight through the fruit stand
  S(33, { bg: "BG06", cam: [1100, 700, 1.0, 1.05], a: [A("ROSA", 560, 1000, 360, { f: -1, e: 1, e2: [[WT(33, /fruit/) - SS(33), 5]], hold: "icecream", p: { ...P.holdOut, armF: [60, 40] } }), A("G6", 800, 1000, 230, { f: -1, e: 1, e2: [[WT(33, /fruit/) - SS(33), 5]], hold: "icecream", p: { ...P.holdOut, armF: [70, 50] } })],
    fx: [{ k: "car", type: "sports", c: "#C83A3A", x: [-300, 2300], y: 860, t: [WT(33, /car/) - SS(33), WT(33, /across/) - SS(33) + 0.2], w: 420 }, { k: "oranges", x: 1650, y: 800, t: WT(33, /fruit/) - SS(33) + 0.3 }] }),
  // 34 oranges everywhere
  S(34, { bg: "BG06", cam: [1300, 820, 1.2, 1.3], a: [A("G6", 800, 1000, 230, { f: -1, e: 5, hold: "icecream", p: { ...P.holdOut, armF: [70, 50] } })], fx: [{ k: "orangesFloor" }] }),
  // 35 driver punches a man in a suit, steals his car, drives off
  S(35, { bg: "BG06", cam: [1150, 720, 1.0, 1.05], a: [A("PLAYER", 1450, 980, 360, { f: 1, e: 1, walk: [1700, 1350, 0, 1.4] }), A("GREY2", 1150, 980, 360, { f: -1, p: P.stand })], fx: [{ k: "orangesFloor" }, { k: "car", type: "sedan", c: "#3A4A6A", x: [900, 900], y: 900, t: [0, 99], w: 420 }] }),
  W(35, /punches/i, { bg: "BG06", cam: [1250, 640, 1.2, 1.25], a: [A("PLAYER", 1350, 980, 360, { f: 1, e: 3, p: [[0, P.stand], [0.25, punch]] }), A("GREY2", 1150, 980, 360, { f: -1, p: [[0, P.stand], [0.3, fallen]] })], fx: [{ k: "orangesFloor" }, { k: "pow", x: 1200, y: 560, t: 0.28 }] }),
  W(35, /steals/i, { bg: "BG06", cam: [1000, 760, 1.0, 1.05], a: [A("PLAYER", 1300, 980, 360, { f: 1, e: 3, walk: [1300, 1000, 0, 0.9], hide: [1.0, 99] }), A("GREY2", 1150, 1000, 360, { f: -1, p: fallen })], fx: [{ k: "orangesFloor" }, { k: "car", type: "sedan", c: "#3A4A6A", x: [900, 900], y: 900, t: [0, 99], w: 420 }] }),
  W(35, /drives/i, { bg: "BG06", cam: [960, 760, 1.0, 1.05], a: [A("GREY2", 1150, 1000, 360, { f: -1, p: fallen })], fx: [{ k: "orangesFloor" }, { k: "car", type: "sedan", c: "#3A4A6A", x: [900, -500], y: 900, t: [0.1, 1.2], w: 420, flip: true }] }),
  // 36 ten seconds later, back to normal
  S(36, { bg: "BG06", cam: [960, 700, 1.0, 1.05], a: [A("GREY", 400, 980, 300, { f: -1, walk: [300, 700, 0, 3] }), A("GREY2", 1400, 980, 300, { f: 1, walk: [1500, 1200, 0, 3] })], fx: [lab("10 SECONDS LATER", 80, 80), { k: "sparkle", x: 1650, y: 780, t: 0.1 }] }),
  // 37 nobody talks about it
  S(37, { bg: "BG06", cam: [800, 640, 1.0, 1.06], a: [A("ROSA", 560, 1000, 360, { f: -1, e: 1, hold: "icecream", p: { ...P.holdOut, armF: [60, 40] } }), A("G6", 800, 1000, 230, { f: -1, e: 5, hold: "icecream", p: { ...P.holdOut, armF: [70, 50] } }), A("GREY", 1200, 980, 300, { f: 1, walk: [1500, 1000, 0, 2.4] })] }),
  // 38 fixed by morning
  S(38, { bg: "BG06", cam: [1600, 700, 1.25, 1.2], a: [], fx: [lab("NEXT MORNING", 80, 80), { k: "sparkle", x: 1650, y: 760, t: 0.2 }] }),
  // 39 kid: mom, who was that?
  S(39, { bg: "BG06", cam: [700, 560, 1.2, 1.25], a: [A("ROSA", 560, 1000, 360, { f: -1, e: 1, spk: "ROSA" }), A("G6", 800, 1000, 230, { f: 1, e: 5, spk: "KID", p: P.point })] }),
  // 40-42 Rosa: just a player... don't look... passing through
  S(40, { bg: "BG06", cam: [700, 560, 1.2, 1.25], a: [A("ROSA", 560, 1000, 360, { f: -1, e: 4, spk: "ROSA", p: [[0, P.stand], [1.0, { ...P.holdOut, armF: [80, 70] }], [2.4, P.holdOut]] }), A("G6", 800, 1000, 230, { f: 1, e: 1 })] }),
  // 43 you learn the rules fast
  S(43, { bg: "BG05", cam: [960, 700, 1.1, 1.15], a: [A("G6", 960, 990, 230, { f: -1, e: 1 })], fx: [lab("THE RULES:", 760, 140, 0, 80)] }),
  // 44 players don't wait at red lights
  S(44, { bg: "BG21", cam: [700, 820, 1.0, 1.05], a: [A("GREY", 300, 1000, 300, { f: -1 })], fx: [{ k: "car", type: "sports", c: "#C83A3A", x: [-400, 2400], y: 960, t: [0.2, 1.2], w: 420 }, lab("1. NO RED LIGHTS", 900, 120)] }),
  // 45 players don't say sorry
  S(45, { bg: "BG05", cam: [960, 720, 1.0, 1.06], a: [A("PLAYER", 960, 980, 360, { f: -1, e: 3, walk: [500, 1300, 0, 2] }), A("GREY2", 1000, 990, 320, { f: 1, p: [[0, P.stand], [0.9, fallen]] })], fx: [lab("2. NO \"SORRY\"", 900, 120)] }),
  // 46 anything they want, city cleans up
  S(46, { bg: "BG06", cam: [960, 760, 1.0, 1.05], a: [], fx: [{ k: "orangesFloor", until: 1.6 }, { k: "sparkle", x: 1000, y: 900, t: 1.6 }, { k: "sparkle", x: 1500, y: 950, t: 1.8 }, lab("3. THE CITY CLEANS UP", 700, 120)] }),
  // 47 your job: sidewalk, head down, have a nice day
  S(47, { bg: "BG05", cam: [960, 760, 1.1, 1.15], a: [A("G6", 960, 990, 230, { f: -1, e: 1, p: [[0, P.stand], [1.0, lookDown], [2.5, lookDown], [3.2, P.wave], [3.6, P.waveB], [4, P.wave]], e2: [[3.0, 3]] })], fx: [lab("YOUR JOB", 760, 140)] }),
  // 48 eight, mom doesn't come home
  S(48, { bg: "BG07", dark: 0.25, cam: [600, 560, 1.0, 1.08], a: [A("G8", 520, 800, 250, { seat: 600, f: -1, e: 1 })], fx: [age("8 YEARS OLD"), { k: "clock", text: "11:58 PM", x: 1500, y: 160 }] }),
  // 49 it's a Tuesday
  S(49, { bg: "BG07", dark: 0.25, cam: [900, 300, 1.3, 1.35], a: [], fx: [{ k: "calendar", text: "TUESDAY", x: 960, y: 420 }] }),
  // 50 somebody blows up the gas station
  S(50, { bg: "BG02", cam: [1150, 600, 1.0, 1.08], a: [], fx: [{ k: "boom", x: 1250, y: 620, t: WT(50, /blows/) - SS(50) }, { k: "shake", t: WT(50, /blows/) - SS(50) }] }),
  // 51 you hear it from your bedroom, three blocks away
  S(51, { bg: "BG07", dark: 0.25, cam: [700, 560, 1.0, 1.1], a: [A("G8", 520, 800, 250, { seat: 600, f: 1, e: 5 })], fx: [{ k: "windowGlow", x: 1350, y: 380 }, { k: "shake", t: 0.2 }, lab("3 BLOCKS AWAY", 80, 80)] }),
  // 52 sun comes up, brand new gas station
  S(52, { bg: "BG08_BG23", cam: [1300, 600, 1.0, 1.08], a: [], fx: [{ k: "sparkle", x: 1300, y: 600, t: 0.3 }, { k: "sparkle", x: 1550, y: 700, t: 0.5 }, lab("BRAND NEW", 80, 80)] }),
  S(53, { bg: "BG08_BG23", cam: [1290, 300, 1.7, 1.8], a: [], fx: [lab("SAME SIGN", 80, 80)] }),
  S(54, { bg: "BG08_BG23", cam: [1290, 650, 1.9, 2.0], a: [], fx: [lab("SAME COFFEE MACHINE", 80, 80)] }),
  S(55, { bg: "BG08_BG23", cam: [1290, 650, 1.5, 1.6], a: [A("GREY2", 1370, 840, 260, { f: 1, p: P.stand })], fx: [{ k: "glassClip" }] }),
  // 56 dad sits on the edge of your bed and tells you
  S(56, { bg: "BG07", cam: [520, 560, 1.0, 1.1], a: [A("FRANK", 700, 840, 360, { seat: 640, f: 1, e: 4, p: { ...P.sit, lean: 10, tilt: 8 } }), A("G8", 380, 800, 250, { seat: 600, f: -1, e: 1 })] }),
  S(57, { bg: "BG07", cam: [400, 440, 1.5, 1.6], a: [A("FRANK", 700, 840, 360, { seat: 640, f: 1, e: 4, p: { ...P.sit, lean: 10, tilt: 8 } }), A("G8", 380, 800, 250, { seat: 600, f: -1, e: 1 })] }),
  S(58, { bg: "BG07", cam: [520, 500, 1.2, 1.25], a: [A("FRANK", 700, 840, 360, { seat: 640, f: 1, e: 4, p: { ...P.sit, lean: 10, tilt: 8 } }), A("G8", 380, 800, 250, { seat: 600, f: -1, e: 4 })], fx: [{ k: "bub", text: "Who's going to make breakfast?", x: 330, y: 230, w: 380 }] }),
  S(59, { bg: "BG07", cam: [700, 440, 1.4, 1.5], a: [A("FRANK", 700, 840, 360, { seat: 640, f: 1, e: 6, p: { ...P.sit, armF: [60, -70], armB: [-60, 70], tilt: 6 } }), A("G8", 380, 800, 250, { seat: 600, f: -1, e: 4 })] }),
  // 60 dad's loop changes
  S(60, { bg: "BG04", cam: [960, 600, 1.0, 1.05], a: [A("FRANK", 960, 960, 380, { e: 4, walk: [700, 1200, 0, 2.2] })], fx: [{ k: "ring", x: 960, y: 1000, w: 700, h: 140 }, lab("DAD'S LOOP", 80, 80)] }),
  // 61 used to be work, dinner, TV
  S(61, { bg: "BG03", a: [A("FRANK", 1100, 960, 380, { e: 3, p: P.holdOut, hold: "wrench" })], fx: [lab("WORK", 300, 120)] }),
  W(61, /dinner/i, { bg: "BG09", a: [A("FRANK", 1250, 960, 380, { e: 3, p: P.holdOut, hold: "plate" }), A("ROSA", 950, 960, 360, { f: -1, e: 3 }), A("G6", 700, 980, 230, { f: -1, e: 3 })], fx: [lab("DINNER", 300, 120)] }),
  W(61, /TV/, { bg: "BG04", a: [A("FRANK", 260, 860, 360, { seat: 670, f: -1, e: 3, p: P.sit }), A("ROSA", 420, 860, 340, { seat: 670, f: -1, e: 3, p: P.sit })], fx: [lab("TV", 1300, 120)] }),
  // 62 couch, fridge, couch
  S(62, { bg: "BG04b", cam: [560, 640, 1.0, 1.05], a: [A("FRANK-D", 330, 900, 320, { seat: 702, f: -1, e: 1, p: { ...P.sit, lean: -12, tilt: 12 } })], fx: [lab("COUCH", 1200, 120)] }),
  W(62, /fridge/i, { bg: "BG04b", cam: [1000, 600, 1.0, 1.05], a: [A("FRANK-D", 1000, 980, 340, { f: -1, e: 1, walk: [700, 1050, 0, 0.9], p: P.holdOut })], fx: [lab("FRIDGE", 1200, 120)] }),
  { at: TL.words.filter((w) => w.start >= SS(62) && /couch/i.test(w.w))[1]?.start ?? SS(62) + 2.5, bg: "BG04b", cam: [560, 640, 1.0, 1.05], a: [A("FRANK-D", 330, 900, 320, { seat: 702, f: -1, e: 1, p: { ...P.sit, lean: -12, tilt: 12, armF: [70, 50] }, hold: "bottle" })], fx: [lab("COUCH", 1200, 120)] },
  // 63 fridge full of beer and nothing else
  S(63, { card: { what: "fridge" } }),
  // 64 he still says love you kiddo, to the TV
  S(64, { bg: "BG04b", cam: [700, 600, 1.0, 1.08], a: [A("FRANK-D", 330, 900, 320, { seat: 702, f: 1, e: 1, p: { ...P.sit, lean: -12, armF: [70, 50] }, hold: "bottle" }), A("G8", 1250, 1000, 250, { f: 1, e: 4 })], fx: [{ k: "bub", text: "Love you, kiddo.", x: 640, y: 380, w: 300, t: WT(64, /Love/) - SS(64) }] }),
  // 65 so you make breakfast
  S(65, { bg: "BG09", cam: [900, 620, 1.0, 1.08], a: [A("G8", 900, 620, 250, { e: 1, p: [[0, P.holdOut], [0.4, { ...P.holdOut, armF: [95, 50] }], [0.8, P.holdOut]], hold: "pan" })], fx: [{ k: "steam", x: 840, y: 420 }] }),
  // 66 you're eight
  S(66, { bg: "BG09", cam: [880, 380, 1.7, 1.75], a: [A("G8", 900, 620, 250, { e: 1, p: P.holdOut, hold: "pan" })], fx: [age("8 YEARS OLD")] }),
  // 67 eggs, pancakes, excuses / school play
  S(67, { card: { what: "pan" } }),
  W(67, /pancakes/i, { card: { what: "plate" } }),
  W(67, /excuses/i, { bg: "BG10", cam: [960, 620, 1.0, 1.1], a: [A("G8", 1300, 980, 250, { f: 1, e: 4 })], fx: [{ k: "spot", x: 960, y: 720 }, lab("SCHOOL PLAY", 80, 80)] }),
  // 68 fifteen, first job, QuikMart
  S(68, { bg: "BG11", cam: [960, 600, 1.0, 1.06], a: [A("G15", 1100, 930, 300, { e: 3, p: P.wave })], fx: [age("15 YEARS OLD"), lab("QUIKMART", 1300, 200)] }),
  // 69 nine dollars an hour, robbed fourteen times a week
  S(69, { bg: "BG11", cam: [960, 600, 1.0, 1.06], a: [A("G15", 1100, 930, 300, { e: 1 })], fx: [lab("$9 / HOUR", 1250, 200)] }),
  W(69, /robbed/i, { bg: "BG11", cam: [1100, 600, 1.0, 1.08], a: [A("ROBBER", 1500, 960, 360, { f: 1, e: 1, p: P.point }), A("G15", 1100, 930, 300, { f: -1, e: 5, p: hiUp })], fx: [{ k: "tally", x: 200, y: 160, t: 0.1 }] }),
  // 70-71 your manager Mr Patel trains you
  S(70, { bg: "BG11", cam: [960, 600, 1.0, 1.08], a: [A("PATEL", 750, 930, 360, { f: -1, e: 1, spk: "PATEL" }), A("G15", 1100, 930, 300, { e: 1 })], fx: [{ k: "label", text: "MR. PATEL", x: 520, y: 250, t: 0.4 }] }),
  // 72-74 Patel: register, then hands up / don't be a hero / money comes back
  S(72, { bg: "BG11", cam: [900, 560, 1.15, 1.2], a: [A("PATEL", 750, 930, 360, { f: -1, e: 1, spk: "PATEL", p: [[0, P.point], [1.0, hiUp]] }), A("G15", 1100, 930, 300, { e: 1 })] }),
  S(73, { bg: "BG11", cam: [900, 560, 1.15, 1.2], a: [A("PATEL", 750, 930, 360, { f: -1, e: 4, spk: "PATEL", p: P.shrug }), A("G15", 1100, 930, 300, { e: 5 })] }),
  S(74, { bg: "BG11", cam: [900, 560, 1.15, 1.2], a: [A("PATEL", 750, 930, 360, { f: -1, e: 3, spk: "PATEL", p: P.holdOut, hold: "bills" }), A("G15", 1100, 930, 300, { e: 1 })] }),
  // 75 he's right / 76 open register before the player asks
  S(75, { bg: "BG11", cam: [1100, 600, 1.0, 1.08], a: [A("G15", 1100, 930, 300, { e: 3, p: P.holdOut, hold: "bills" }), A("ROBBER", 1550, 960, 360, { f: 1, e: 5, walk: [1800, 1550, 0, 1.2], p: P.point })] }),
  // 77 one of them laughs and gives you a thumbs up
  S(77, { bg: "BG11", cam: [1300, 600, 1.1, 1.15], a: [A("G15", 1100, 930, 300, { e: 3 }), A("PLAYER", 1500, 960, 360, { f: 1, e: 3, p: thumbs })], fx: [{ k: "laugh", x: 1500, y: 320 }] }),
  // 78 nicest thing a player has ever done for you
  S(78, { bg: "BG11", cam: [1080, 520, 1.5, 1.55], a: [A("G15", 1100, 930, 300, { e: 3, p: { ...P.stand, tilt: -6 } })], fx: [{ k: "hearts", x: 1080, y: 380 }] }),
  // 79 savings coffee can under the bed
  S(79, { bg: "BG12", cam: [600, 760, 1.0, 1.1], a: [A("G15", 820, 980, 300, { e: 1, p: kneel, hold: "can" })], fx: [{ k: "label", text: "SAVINGS", x: 300, y: 300 }] }),
  S(80, { bg: "BG12", cam: [760, 760, 1.2, 1.3], a: [A("G15", 820, 980, 300, { e: 3, p: { ...P.holdOut, armF: [60, 20] }, hold: "can" })], fx: [{ k: "coins", rel: "G15" }, lab("EVERY WEEK", 1200, 200)] }),
  S(81, { card: { what: "can", text: "$400" } }),
  S(82, { card: { what: "can", text: "$900" } }),
  S(83, { card: { what: "can", text: "$2,000" } }),
  // 84 the plan is simple / 85-88 college, nursing, real job, apartment
  S(84, { bg: "BG12", cam: [900, 600, 1.0, 1.05], a: [A("G15", 900, 980, 300, { e: 3, p: P.point })], fx: [lab("THE PLAN:", 1100, 150, 0, 80)] }),
  S(85, { bg: "BG12", cam: [900, 600, 1.0, 1.05], a: [A("G15", 900, 980, 300, { e: 3, p: P.point })], fx: [lab("1. COMMUNITY COLLEGE", 1000, 150, 0, 56)] }),
  S(86, { bg: "BG01", cam: [960, 600, 1.0, 1.05], a: [A("G19", 1200, 960, 330, { e: 3, p: P.hipsHands })], fx: [lab("2. NURSING SCHOOL", 1000, 120, 0, 56)] }),
  S(87, { bg: "BG01", cam: [800, 600, 1.0, 1.05], a: [A("G19", 1100, 960, 330, { f: -1, e: 3, p: P.holdOut }), A("GREY", 560, 800, 320, { seat: 618, f: -1, p: P.sit })], fx: [lab("3. FIX PEOPLE, NOT SHELVES", 900, 120, 0, 52)] }),
  S(88, { bg: "BG20", cam: [700, 700, 1.0, 1.06], a: [A("G19", 900, 980, 330, { f: -1, e: 3 }), A("FRANK", 1150, 990, 370, { e: 3 })], fx: [lab("4. QUIET. NOTHING EXPLODES.", 900, 120, 0, 52)] }),
  // 89 nineteen, things going right
  S(89, { bg: "BG05", cam: [960, 700, 1.0, 1.06], a: [A("G19", 960, 990, 330, { e: 3, f: -1, walk: [700, 1100, 0, 3] })], fx: [age("19 YEARS OLD"), { k: "sun" }] }),
  // 90 dad pours every can down the sink, meeting in a church basement
  S(90, { bg: "BG09", cam: [1000, 600, 1.0, 1.08], a: [A("FRANK-D", 1100, 960, 360, { f: 1, e: 4, p: { ...P.holdOut, armF: [100, 30] }, hold: "beercanTilt" })], fx: [{ k: "pour", rel: "FRANK-D" }] }),
  W(90, /meeting/i, { bg: "BG13", cam: [960, 640, 1.0, 1.06], a: [A("FRANK-D", 960, 930, 330, { seat: 770, e: 4, p: P.sit }), A("GREY", 620, 930, 300, { seat: 770, f: -1, p: P.sit }), A("GREY2", 1300, 930, 300, { seat: 770, p: P.sit }), A("GREY", 1550, 930, 290, { seat: 770, p: P.sit })], fx: [lab("CHURCH BASEMENT", 80, 80)] }),
  // 91 tiny plastic coin, 92-94 thirty, sixty, ninety
  S(91, { card: { what: "coin", text: "★" } }),
  S(92, { card: { what: "coin", text: "30 DAYS" } }),
  S(93, { card: { what: "coin", text: "60 DAYS" } }),
  S(94, { card: { what: "coin", text: "90 DAYS" } }),
  // 95 fixing ACs again / 96 hums
  S(95, { bg: "BG03", cam: [1000, 700, 1.0, 1.08], a: [A("FRANK", 1100, 960, 380, { e: 3, p: [[0, P.holdOut], [0.6, { ...P.holdOut, armF: [80, 60] }], [1.2, P.holdOut]], hold: "wrench" })] }),
  S(96, { bg: "BG03", cam: [1080, 500, 1.4, 1.5], a: [A("FRANK", 1100, 960, 380, { e: 3, p: P.holdOut, hold: "wrench" })], fx: [{ k: "notes", x: 1180, y: 330 }] }),
  // 97 one Sunday pancakes / 98 burnt / 99 eat every one
  S(97, { bg: "BG09", cam: [960, 620, 1.0, 1.06], a: [A("FRANK", 1200, 960, 380, { f: 1, e: 3, p: P.holdOut, hold: "plate" }), A("G19", 820, 980, 330, { f: -1, e: 3 })], fx: [lab("SUNDAY", 80, 80)] }),
  S(98, { card: { what: "plate", text: "burnt" } }),
  S(99, { bg: "BG09", cam: [900, 560, 1.15, 1.2], a: [A("FRANK", 1200, 960, 380, { f: 1, e: 3 }), A("G19", 820, 980, 330, { f: -1, e: 3, p: [[0, P.holdOut], [0.4, { ...P.holdOut, armF: [120, 70] }], [0.8, P.holdOut], [1.2, { ...P.holdOut, armF: [120, 70] }], [1.6, P.holdOut]], hold: "plateBurnt" })] }),
  // 100 nursing school
  S(100, { card: { what: "letter", text: "ACCEPTED" } }),
  // 101 Marcus at the bus stop / 102 delivery van, laughs at your jokes
  S(101, { bg: "BG15", cam: [1100, 600, 1.0, 1.08], a: [A("G19", 900, 830, 300, { f: -1, e: 3 }), A("MARCUS", 1250, 830, 330, { f: 1, e: 3, p: P.wave })], fx: [{ k: "label", text: "MARCUS", x: 1150, y: 250, t: 0.6 }] }),
  S(102, { bg: "BG15", cam: [1100, 560, 1.15, 1.2], a: [A("G19", 900, 830, 300, { f: -1, e: 3, p: P.point }), A("MARCUS", 1250, 830, 330, { f: 1, e: 3, e2: [[1.4, 3]], p: [[0, P.stand], [1.4, P.headHands]] })], fx: [{ k: "bub", text: "Why can't a bike stand up? It's two-tired!", x: 620, y: 260, w: 420 }, { k: "laugh", x: 1300, y: 300, t: 1.4 }] }),
  // 103 coffee can money, buy a used car
  S(103, { bg: "BG16", cam: [600, 760, 1.0, 1.1], a: [A("G19", 820, 960, 330, { f: 1, e: 3, p: P.holdOut, hold: "can" }), A("GREY", 1100, 960, 330, { f: 1, p: P.holdOut, hold: "keys" })] }),
  // 104 blue and slow, one station
  S(104, { bg: "BG16", cam: [500, 720, 1.4, 1.5], a: [], fx: [{ k: "notes", x: 470, y: 600 }, lab("BLUE. SLOW. YOURS.", 900, 200)] }),
  W(104, /radio/i, { card: { what: "radio" } }),
  // 105 one whole summer, good loop
  S(105, { bg: "BG15", cam: [960, 600, 1.0, 1.06], a: [A("G19", 900, 830, 300, { f: -1, e: 3 }), A("MARCUS", 1250, 830, 330, { f: 1, e: 3 })], fx: [{ k: "sun" }, lab("SUMMER", 80, 80), { k: "hearts", x: 1080, y: 360 }] }),
  // 106 but this city has other plans
  S(106, { bg: "BG17", cam: [960, 500, 1.0, 1.15], a: [], fx: [{ k: "vignette" }] }),
  // 107 driving home from class
  S(107, { bg: "BG17", cam: [960, 760, 1.0, 1.05], a: [], fx: [{ k: "car", type: "sedan", c: "#4E7EAE", x: [-300, 760], y: 1015, t: [0, 1.8], w: 560, driver: "G19" }] }),
  // 108 light is red, you stop / 109 you always stop
  S(108, { bg: "BG17", cam: [900, 560, 1.15, 1.2], a: [], fx: [{ k: "car", type: "sedan", c: "#4E7EAE", x: [760, 760], y: 1015, t: [0, 99], w: 560, driver: "G19" }] }),
  S(109, { bg: "BG17", cam: [760, 860, 1.25, 1.3], a: [], fx: [{ k: "car", type: "sedan", c: "#4E7EAE", x: [760, 760], y: 1015, t: [0, 99], w: 560, driver: "G19" }] }),
  // 110 behind you, a siren
  S(110, { bg: "BG17", cam: [960, 760, 1.0, 1.05], a: [], fx: [{ k: "car", type: "sedan", c: "#4E7EAE", x: [760, 760], y: 1015, t: [0, 99], w: 560, driver: "G19", e: 5 }, { k: "siren" }] }),
  // 111 player, five stars, half the police behind him
  S(111, { bg: "BG17", cam: [960, 760, 1.0, 1.02], a: [], fx: [{ k: "car", type: "sedan", c: "#4E7EAE", x: [760, 760], y: 1015, t: [0, 99], w: 560, driver: "G19", e: 5 }, { k: "car", type: "sports", c: "#C83A3A", x: [-500, 260], y: 1045, t: [0.4, 3], w: 600 }, { k: "car", type: "police", x: [-1200, -300], y: 1045, t: [1.2, 3.6], w: 600 }, { k: "car", type: "police", x: [-1800, -800], y: 1045, t: [1.6, 4.2], w: 600 }, { k: "siren" }, { k: "stars", x: 120, y: 120, t: WT(111, /five/) - SS(111) }] }),
  // 112 he doesn't go around you / 113 he goes through you
  S(112, { bg: "BG17", cam: [600, 900, 1.2, 1.3], a: [], fx: [{ k: "car", type: "sedan", c: "#4E7EAE", x: [760, 760], y: 1015, t: [0, 99], w: 560, driver: "G19", e: 5 }, { k: "car", type: "sports", c: "#C83A3A", x: [260, 420], y: 1045, t: [0, 1.6], w: 600 }, { k: "siren" }] }),
  S(113, { bg: "BG17", cam: [760, 900, 1.2, 1.25], a: [], fx: [{ k: "car", type: "sedan", c: "#4E7EAE", x: [760, 760], y: 1015, t: [0, 0.35], w: 560 }, { k: "car", type: "folded", c: "#4E7EAE", x: [820, 820], y: 1015, t: [0.35, 99], w: 520 }, { k: "car", type: "sports", c: "#C83A3A", x: [420, 2500], y: 1045, t: [0.1, 1.2], w: 600 }, { k: "flash", t: 0.35 }, { k: "shake", t: 0.35 }, { k: "pow", x: 760, y: 760, t: 0.35, text: "CRUNCH" }] }),
  // 114 walk away without a scratch / 115 folded like a lawn chair
  S(114, { bg: "BG17", cam: [960, 760, 1.0, 1.06], a: [A("G19", 1150, 1000, 330, { e: 5, f: -1, walk: [900, 1150, 0, 1.4] })], fx: [{ k: "car", type: "folded", c: "#4E7EAE", x: [820, 820], y: 1015, t: [0, 99], w: 520 }, lab("NOT A SCRATCH", 1250, 200)] }),
  S(115, { bg: "BG17", cam: [820, 880, 1.3, 1.35], a: [], fx: [{ k: "car", type: "folded", c: "#4E7EAE", x: [820, 820], y: 1015, t: [0, 99], w: 520 }] }),
  // 116 police drive past / 117 nobody asks
  S(116, { bg: "BG17", cam: [960, 760, 1.0, 1.04], a: [A("G19", 1150, 1000, 330, { e: 5, f: -1 })], fx: [{ k: "car", type: "folded", c: "#4E7EAE", x: [820, 820], y: 1015, t: [0, 99], w: 520 }, { k: "car", type: "police", x: [-500, 2500], y: 1045, t: [0.1, 1.5], w: 600 }, { k: "car", type: "police", x: [-900, 2400], y: 1045, t: [0.7, 2.3], w: 600 }, { k: "siren" }] }),
  S(117, { bg: "BG17", cam: [1150, 600, 1.4, 1.5], a: [A("G19", 1150, 1000, 330, { e: 4, f: -1, p: P.sad })], fx: [{ k: "car", type: "folded", c: "#4E7EAE", x: [820, 820], y: 1015, t: [0, 99], w: 520 }] }),
  // 118 tow truck, road clean twenty minutes later
  S(118, { bg: "BG17", cam: [960, 760, 1.0, 1.04], a: [A("G19", 1150, 1000, 330, { e: 4, f: -1, p: P.sad })], fx: [{ k: "car", type: "folded", c: "#4E7EAE", x: [820, -900], y: 1015, t: [1.0, 3.0], w: 520 }, { k: "car", type: "tow", c: "#D8A03A", x: [400, -1300], y: 1015, t: [1.0, 3.0], w: 420, flip: true }] }),
  W(118, /twenty/i, { bg: "BG18", cam: [960, 760, 1.0, 1.05], a: [A("G19", 900, 1000, 330, { e: 4, f: -1, p: P.sad })], fx: [lab("20 MINUTES LATER", 80, 80), { k: "sparkle", x: 700, y: 900, t: 0.3 }] }),
  // 119 insurance won't pay / 120 form / 121 nothing covered
  S(119, { bg: "BG19", cam: [700, 640, 1.0, 1.08], a: [A("GREY2", 400, 800, 320, { seat: 660, f: 1, p: P.sit }), A("G19", 1000, 1000, 330, { f: 1, e: 4, p: P.holdOut })], fx: [lab("INSURANCE", 1200, 120)] }),
  S(120, { card: { what: "form" } }),
  S(121, { bg: "BG19", cam: [1000, 600, 1.2, 1.3], a: [A("G19", 1000, 1000, 330, { f: 1, e: 6, p: P.sad })] }),
  // 122 you start over / 123 you take the bus
  S(122, { bg: "BG12", cam: [760, 760, 1.1, 1.15], a: [A("G19", 820, 980, 330, { e: 4, p: { ...P.holdOut, armF: [60, 20] }, hold: "can" })], fx: [lab("$0", 1200, 200)] }),
  S(123, { bg: "BG15", cam: [960, 660, 1.0, 1.05], a: [A("G19", 1050, 830, 300, { f: -1, e: 1 })], fx: [{ k: "car", type: "bus", c: "#3E7A5A", x: [-1200, 600], y: 860, t: [0.2, 1.6], w: 900 }] }),
  // 124 twenty-two, Marcus's van stolen
  S(124, { bg: "BG15", cam: [1400, 640, 1.0, 1.06], a: [A("PLAYER", 1500, 900, 330, { f: 1, e: 3, walk: [1800, 1650, 0, 0.8], hide: [1.0, 99] }), A("MARCUS", 1150, 830, 330, { f: -1, e: 5, p: [[0, P.stand], [1.2, P.headHands]] })], fx: [age("22 YEARS OLD"), { k: "van", t: 1.0 }] }),
  // 125 never see him again
  S(125, { bg: "BG15", cam: [1100, 640, 1.0, 1.08], a: [A("G19", 1100, 800, 300, { seat: 760, f: -1, e: 4, p: P.sit })], fx: [{ k: "hideVan" }] }),
  S(126, { bg: "BG15", cam: [1100, 560, 1.3, 1.35], a: [A("G19", 1100, 800, 300, { seat: 760, f: -1, e: 4, p: P.sit })], fx: [{ k: "hideVan" }, { k: "bub", text: "Moved?", x: 1300, y: 260, w: 260, think: true }] }),
  S(127, { bg: "BG15", cam: [1100, 560, 1.3, 1.35], a: [A("G19", 1100, 800, 300, { seat: 760, f: -1, e: 4, p: P.sit })], fx: [{ k: "hideVan" }, { k: "bub", text: "His loop changed?", x: 1320, y: 260, w: 320, think: true }] }),
  S(128, { bg: "BG15", cam: [1100, 640, 1.0, 1.04], a: [A("G19", 1100, 800, 300, { seat: 760, f: -1, e: 4, p: P.sit }), A("GREY", 700, 900, 300, { f: -1, walk: [300, 1700, 0, 4] }), A("GREY2", 1500, 920, 300, { f: 1, walk: [1800, 600, 0, 4] })], fx: [{ k: "hideVan" }] }),
  // 129 winter, dad's coin missing / 130 trash, three bottles
  S(129, { bg: "BG04b", cam: [900, 600, 1.0, 1.06], a: [A("G19", 1000, 1000, 330, { f: 1, e: 5 })], fx: [lab("WINTER", 80, 80), { k: "snow" }] }),
  S(130, { card: { what: "trash" } }),
  // 131 you don't yell / 132 blanket, TV off, go to work
  S(131, { bg: "BG04b", cam: [1000, 520, 1.5, 1.6], a: [A("G19", 1000, 1000, 330, { f: 1, e: 4 })] }),
  S(132, { bg: "BG04b", cam: [450, 640, 1.1, 1.15], a: [A("FRANK-D", 330, 900, 320, { seat: 702, f: -1, e: 1, p: { ...P.sit, lean: -40, tilt: -20 } }), A("G19", 620, 1000, 330, { f: 1, e: 4, p: P.holdOut })], fx: [{ k: "blanket", x: 330, y: 640, t: 0.6 }, { k: "zzz", x: 380, y: 380 }] }),
  W(132, /turn/i, { bg: "BG04b", cam: [740, 500, 1.3, 1.35], a: [], fx: [{ k: "tvOff", t: 0.4 }] }),
  W(132, /work/i, { bg: "BG04b", dark: 0.35, cam: [960, 640, 1.0, 1.05], a: [A("G19", 1300, 1000, 330, { f: -1, e: 1, walk: [1000, 1700, 0, 1.5] })], fx: [{ k: "blanket", x: 330, y: 640, t: 0 }] }),
  // 133 a new coffee can
  S(133, { bg: "BG12", cam: [760, 760, 1.1, 1.15], a: [A("G19", 820, 980, 330, { e: 1, p: { ...P.holdOut, armF: [60, 20] }, hold: "can" })], fx: [{ k: "coins", rel: "G19" }] }),
  // 134 twenty-four, had enough
  S(134, { bg: "BG12", cam: [900, 560, 1.2, 1.3], a: [A("G24", 900, 980, 330, { e: 1, p: P.hipsHands })], fx: [age("24 YEARS OLD")] }),
  // 135 hospital up north / 136 hiring nurses / 137 yes
  S(135, { bg: "BG01", cam: [960, 540, 1.0, 1.06], a: [], fx: [{ k: "snow", light: true }, lab("UP NORTH - FAR FROM THE BEACH", 80, 80, 0, 54)] }),
  S(136, { bg: "BG01", cam: [960, 600, 1.0, 1.06], a: [], fx: [{ k: "prop", what: "hiring", x: 1250, y: 980, s: 1.9 }] }),
  S(137, { card: { what: "letter", text: "YOU'RE HIRED!" } }),
  // 138 one-way ticket, Friday 8 am
  S(138, { card: { what: "ticket" } }),
  // 140 night before, porch with dad / 141 sober tonight / 142 holds ticket like glass
  S(140, { bg: "BG20", cam: [640, 700, 1.0, 1.08], a: [A("FRANK-OLD", 720, 900, 360, { seat: 770, f: -1, e: 1, p: P.sit }), A("G24", 520, 900, 320, { seat: 770, f: -1, e: 1, p: P.sit })], fx: [lab("THE NIGHT BEFORE", 900, 120)] }),
  S(141, { bg: "BG20", cam: [700, 560, 1.3, 1.35], a: [A("FRANK-OLD", 720, 900, 360, { seat: 770, f: 1, e: 3, p: P.sit }), A("G24", 520, 900, 320, { seat: 770, f: -1, e: 1, p: P.sit })], fx: [{ k: "label", text: "NO BOTTLE TONIGHT", x: 900, y: 120, t: 0 }] }),
  S(142, { bg: "BG20", cam: [700, 640, 1.35, 1.4], a: [A("FRANK-OLD", 720, 900, 360, { seat: 770, f: 1, e: 4, p: { ...P.sit, armF: [80, 40], armB: [70, 45] }, hold: "ticket" }), A("G24", 520, 900, 320, { seat: 770, f: -1, e: 3, p: P.sit })] }),
  // 143-144 Frank: you were always the one fixing everything...
  S(143, { bg: "BG20", cam: [620, 560, 1.2, 1.28], a: [A("FRANK-OLD", 780, 900, 360, { seat: 770, f: 1, e: 6, spk: "FRANK", p: { ...P.sit, armF: [80, 40] }, hold: "ticket" }), A("G24", 440, 900, 320, { seat: 770, f: -1, e: 6, p: P.sit })] }),
  // 145 pack one suitcase / 146 clothes, scrubs, photo, can $312
  S(145, { bg: "BG12", cam: [600, 760, 1.0, 1.1], a: [A("G24", 900, 980, 330, { f: 1, e: 1, p: P.holdOut })], fx: [{ k: "prop", what: "suitcase", x: 560, y: 900, s: 1.6 }] }),
  S(146, { bg: "BG12", cam: [560, 760, 1.2, 1.25], a: [], fx: [{ k: "prop", what: "suitcase", x: 560, y: 900, s: 1.6 }, lab("CLOTHES", 900, 160, 0, 54), { k: "label", text: "SCRUBS", x: 900, y: 240, t: WT(146, /scrubs/) - SS(146), size: 54 }] }),
  W(146, /photo/i, { card: { what: "photo" } }),
  W(146, /coffee/i, { card: { what: "can", text: "$312" } }),
  // 147-149 Friday 7:40 am / 150 sky is pink / 151 bus stop across / 152 wait at the crosswalk
  S(147, { bg: "BG21", cam: [960, 540, 1.0, 1.05], a: [], fx: [{ k: "clock", text: "FRIDAY 7:40 AM", x: 760, y: 200 }] }),
  S(150, { bg: "BG21", cam: [960, 300, 1.2, 1.3], a: [] }),
  S(151, { bg: "BG21", cam: [1000, 700, 1.4, 1.5], a: [], fx: [{ k: "prop", what: "busstop", x: 1050, y: 820 }] }),
  S(152, { bg: "BG21", cam: [700, 760, 1.0, 1.08], a: [A("G24", 520, 1000, 330, { f: -1, e: 3, back: "suitcase" })] }),
  // 153 little white man, step off the curb
  S(153, { bg: "BG21", cam: [700, 760, 1.0, 1.05], a: [A("G24", 560, 1000, 330, { f: -1, e: 3, back: "suitcase", walk: [520, 700, 1.6, 3.2] })], fx: [{ k: "walkSignal", x: 1450, y: 300, t: 0.3 }] }),
  // 154 old man the other way / 155 have a nice day / 156 he smiles / 157 you smile back
  S(154, { bg: "BG21", cam: [860, 700, 1.0, 1.06], a: [A("G24", 700, 1000, 330, { f: -1, e: 3, back: "suitcase", walk: [700, 820, 0, 4] }), A("OLDMAN", 1250, 1000, 330, { f: 1, e: 1, walk: [1500, 1080, 0, 4] })] }),
  S(155, { bg: "BG21", cam: [940, 600, 1.2, 1.25], a: [A("G24", 820, 1000, 330, { f: -1, e: 3, back: "suitcase", spk: "GIRL", p: P.wave }), A("OLDMAN", 1080, 1000, 330, { f: 1, e: 1 })] }),
  S(156, { bg: "BG21", cam: [1080, 520, 1.5, 1.55], a: [A("G24", 820, 1000, 330, { f: -1, e: 3, back: "suitcase" }), A("OLDMAN", 1080, 1000, 330, { f: 1, e: 3 })] }),
  S(157, { bg: "BG21", cam: [820, 520, 1.5, 1.55], a: [A("G24", 820, 1000, 330, { f: -1, e: 3, back: "suitcase" }), A("OLDMAN", 1080, 1000, 330, { f: 1, e: 3 })] }),
  // 158 you don't hear the engine
  S(158, { bg: "BG21", cam: [900, 700, 1.0, 1.06], a: [A("G24", 900, 1000, 330, { f: -1, e: 3, back: "suitcase", walk: [880, 1000, 0, 2.4] })], fx: [{ k: "glow", x: 1920, y: 760, t: [0.2, 6], max: 0.35 }] }),
  // 159 somewhere far away, couch, controller / 160 stunt jump for a video / 161 angle / 162 the curb
  S(159, { bg: "BG22", cam: [1300, 640, 1.0, 1.08], a: [A("GAMER", 1350, 1120, 360, { seat: 955, e: 1, p: { ...P.sit, armF: [60, 70], armB: [50, 75] } })], fx: [{ k: "clip", y: 955 }, { k: "tv", what: "crosswalk" }] }),
  S(160, { bg: "BG22", cam: [700, 330, 1.3, 1.4], a: [], fx: [{ k: "tv", what: "rec" }] }),
  S(161, { bg: "BG22", cam: [700, 330, 1.6, 1.75], a: [], fx: [{ k: "tv", what: "angle" }] }),
  S(162, { bg: "BG22", cam: [760, 420, 2.2, 2.4], a: [], fx: [{ k: "tv", what: "curb" }] }),
  // 163 you don't see the car / 164 only the light change / 165 white and quiet
  S(163, { bg: "BG21", cam: [1000, 700, 1.1, 1.2], a: [A("G24", 1000, 1000, 330, { f: -1, e: 3, back: "suitcase" })], fx: [{ k: "glow", x: 1920, y: 760, t: [0, 2.0], from: 0.35, max: 0.8 }] }),
  S(164, { bg: "BG21", cam: [1000, 600, 1.3, 1.45], a: [A("G24", 1000, 1000, 330, { f: 1, e: 5, back: "suitcase" })], fx: [{ k: "glow", x: 1920, y: 760, t: [0, 1.6], from: 0.8, max: 1 }] }),
  S(165, { a: [], fx: [{ k: "white", t: [0, 99] }] }),
  // 166 his screen, a big word / 167 laughs, restart / 168 forgotten
  S(166, { bg: "BG22", cam: [700, 330, 1.3, 1.4], a: [], fx: [{ k: "tv", what: "wasted" }] }),
  S(167, { bg: "BG22", cam: [1300, 640, 1.0, 1.08], a: [A("GAMER", 1350, 1120, 360, { seat: 955, e: 3, p: { ...P.sit, armF: [60, 70], armB: [50, 75], tilt: 6 } })], fx: [{ k: "clip", y: 955 }, { k: "tv", what: "restart" }, { k: "laugh", x: 1380, y: 640 }] }),
  S(168, { bg: "BG22", cam: [1300, 640, 1.2, 1.3], a: [A("GAMER", 1350, 1120, 360, { seat: 955, f: -1, e: 1, p: { ...P.sit, armF: [60, 70], armB: [50, 75] } })], fx: [{ k: "clip", y: 955 }, { k: "tv", what: "menu" }] }),
  // 169 eight seconds later, cleanup / 170 suitcase gone / 171 can gone / 172 bus, empty seat
  S(169, { bg: "BG21", cam: [1000, 760, 1.0, 1.05], a: [], fx: [{ k: "prop", what: "suitcase", x: 1050, y: 1000, s: 1.2 }, { k: "prop", what: "can", x: 1200, y: 1010, s: 1.0 }, lab("8 SECONDS LATER", 80, 80)] }),
  S(170, { bg: "BG21", cam: [1050, 900, 1.5, 1.6], a: [], fx: [{ k: "prop", what: "suitcase", x: 1050, y: 1000, s: 1.2, t: [0, 0.7] }, { k: "sparkle", x: 1050, y: 950, t: 0.6 }, { k: "prop", what: "can", x: 1200, y: 1010, s: 1.0 }] }),
  S(171, { bg: "BG21", cam: [1200, 920, 1.6, 1.7], a: [], fx: [{ k: "prop", what: "can", x: 1200, y: 1010, s: 1.0, t: [0, 0.6] }, { k: "sparkle", x: 1200, y: 960, t: 0.5 }] }),
  S(172, { bg: "BG21", cam: [1000, 760, 1.0, 1.05], a: [], fx: [{ k: "car", type: "bus", c: "#3E7A5A", x: [-1200, 900], y: 850, t: [0, 1.4], w: 820 }, { k: "car", type: "bus", c: "#3E7A5A", x: [900, 900], y: 850, t: [1.4, 3.2], w: 820 }, { k: "car", type: "bus", c: "#3E7A5A", x: [900, 3000], y: 850, t: [3.2, 4.8], w: 820 }, { k: "label", text: "40 SECONDS", x: 1250, y: 160, t: 1.5 }, { k: "label", text: "EMPTY SEAT", x: 1250, y: 240, t: 3.4 }] }),
  // 173 dad on the porch until dark, call never comes
  S(173, { bg: "BG20", cam: [700, 700, 1.0, 1.1], a: [A("FRANK-OLD", 720, 900, 360, { seat: 770, f: -1, e: 4, p: { ...P.sit, lean: 10 } })], fx: [{ k: "prop", what: "phone", x: 860, y: 790 }, { k: "darkRamp", t: [0, 7] }] }),
  // 174 three blocks away, Fifth and Ocean, spawns a new girl
  S(174, { bg: "BG08_BG23", cam: [800, 700, 1.0, 1.08], a: [A("G24", 760, 1000, 330, { f: -1, e: 3, hide: [0, WT(174, /spawns/) - SS(174) + 0.3] })], fx: [{ k: "spawn", x: 760, y: 800, t: WT(174, /spawns/) - SS(174) }, lab("FIFTH & OCEAN", 80, 80)] }),
  S(175, { bg: "BG08_BG23", cam: [760, 420, 1.8, 1.85], a: [A("G24", 760, 1000, 330, { f: -1, e: 1 })], fx: [lab("SAME HAIR", 80, 80)] }),
  S(176, { bg: "BG08_BG23", cam: [790, 470, 2.0, 2.05], a: [A("G24", 760, 1000, 330, { f: -1, e: 1 })], fx: [lab("SAME FACE", 80, 80)] }),
  S(177, { bg: "BG08_BG23", cam: [790, 500, 2.0, 2.1], a: [A("G24", 760, 1000, 330, { f: -1, e: 3 })], fx: [lab("SAME SMILE", 80, 80)] }),
  // 178 walks up to a stranger, waves / 179 have a nice day
  S(178, { bg: "BG08_BG23", cam: [960, 700, 1.0, 1.06], a: [A("G24", 900, 1000, 330, { f: -1, e: 3, walk: [760, 1000, 0, 2.2], p: P.stand }), A("GREY", 1300, 990, 330, { f: 1 })] }),
  S(179, { bg: "BG08_BG23", cam: [1100, 600, 1.15, 1.25], a: [A("G24", 1000, 1000, 330, { f: -1, e: 3, spk: "GIRL", p: [[0, P.wave], [0.3, P.waveB], [0.6, P.wave], [0.9, P.waveB], [1.2, P.wave]] }), A("GREY", 1300, 990, 330, { f: 1 })] }),
];
SHOTS.sort((a, b) => a.at - b.at);

// ------------------------------------------------------------------ rendering helpers
const fr = (s: number) => Math.round(s * FPS);
const clamp = { extrapolateLeft: "clamp", extrapolateRight: "clamp" } as const;
const sentAt = (T: number) => TL.sentences.find((s) => T >= s.start - 0.05 && T <= s.end + 0.12);
const holdNode = (h?: string, e?: number): React.ReactNode => {
  switch (h) {
    case "baby": return <PR.Baby e={e} />; case "can": return <PR.Can />; case "ticket": return <PR.Ticket />; case "suitcase": return <PR.Suitcase />;
    case "pan": return <PR.Pan />; case "plate": return <PR.Plate />; case "plateBurnt": return <PR.Plate burnt n={2} />; case "wrench": return <PR.Wrench />; case "cup": return <PR.Cup />;
    case "bills": return <PR.Bills />; case "bottle": return <PR.Bottle />; case "controller": return <PR.Controller />; case "letter": return <PR.Ticket s={0.8} />;
    case "keys": return <div style={{ position: "absolute", left: -6, top: -20, fontSize: 40 }}>🔑</div>;
    case "icecream": return <svg width={40} height={80} style={{ position: "absolute", left: -20, top: -70, overflow: "visible" }}><path d="M8 30 L32 30 L20 78 Z" fill="#D9A24C" stroke="#16141A" strokeWidth={3} /><circle cx={20} cy={24} r={15} fill="#F4C6D6" stroke="#16141A" strokeWidth={3} /></svg>;
    case "beercanTilt": return <div style={{ position: "absolute", transform: "rotate(120deg)" }}><PR.BeerCan s={1.3} /></div>;
    default: return null;
  }
};
const actorPose = (a: Act, t: number): { pose: Pose; x: number } => {
  let pose: Pose = !a.p ? P.stand : Array.isArray(a.p) ? track(fr(t), (a.p as Keys).map(([k, p]) => [fr(k), p] as [number, Pose])) : (a.p as Pose);
  let x = a.x;
  if (a.walk) {
    const [x0, x1, t0, t1] = a.walk;
    const u = interpolate(t, [t0, t1], [0, 1], clamp);
    x = x0 + (x1 - x0) * u;
    const moving = t > t0 && t < t1;
    if (moving) pose = mix(pose, walkPose(Math.abs(x - x0) / (a.s * 0.9)), Math.min(1, (t - t0) * 6, (t1 - t) * 6));
  }
  return { pose, x };
};
const headTop = (a: Act, x: number) => {
  const hs = a.hs ?? HS[a.head] ?? 0.62;
  const pelvis = a.seat ?? a.y - 0.58 * a.s;
  return { x, y: pelvis - 0.42 * a.s - hs * a.s };
};

const Label: React.FC<{ t: number; at: number; text: string; x: number; y: number; size?: number }> = ({ t, at, text, x, y, size = 64 }) => {
  const o = interpolate(t, [at, at + 0.12], [0, 1], clamp);
  return <div style={{ position: "absolute", left: x, top: y, opacity: o, transform: `scale(${0.85 + 0.15 * o})`, transformOrigin: "left top", fontFamily: "'Comic Neue', cursive", fontWeight: 700, fontSize: size, color: "#fff", textShadow: "0 0 6px #000, 0 0 3px #000, 3px 3px 0 #000", whiteSpace: "nowrap" }}>{text}</div>;
};

/** effects drawn inside the camera (world space) */
const WorldFx: React.FC<{ fx: Fx; t: number; sh: Shot }> = ({ fx, t, sh }) => {
  const f = fr(t);
  switch (fx.k) {
    case "car": {
      const [t0, t1] = fx.t as [number, number];
      if (t < t0 || t > t1 + 0.01) return null;
      const u = interpolate(t, [t0, Math.min(t1, t0 + 99)], [0, 1], { ...clamp, easing: fx.x[0] === fx.x[1] ? undefined : Easing.inOut(Easing.quad) });
      const x = fx.x[0] + (fx.x[1] - fx.x[0]) * u;
      const moving = fx.x[0] !== fx.x[1];
      const flip = fx.flip ?? fx.x[1] < fx.x[0];
      return <div style={{ position: "absolute", left: x, top: fx.y, transform: moving ? `translateY(${Math.sin(f / 3) * 1.5}px)` : undefined }}>
        {fx.driver && <div style={{ position: "absolute", left: 0, top: 0 }}><img alt="" src={staticFile(`bern/heads/${fx.driver}_${fx.e ?? 1}.png`)} style={{ position: "absolute", width: (fx.w ?? 440) * 0.22, left: -(fx.w ?? 440) * 0.09, top: -(fx.w ?? 440) * 0.48, transform: "scaleX(-1)" }} /></div>}
        <PR.Car type={fx.type} c={fx.c} w={fx.w ?? 440} flip={flip} wheel={moving ? f * 25 : 0} />
      </div>;
    }
    case "glow": {
      const [t0, t1] = fx.t as [number, number];
      const g = interpolate(t, [t0, t1], [fx.from ?? 0, fx.max ?? 1], clamp);
      return <AbsoluteFill style={{ background: `radial-gradient(circle at ${fx.x}px ${fx.y}px, rgba(255,250,220,${0.95 * g}) 0px, rgba(255,240,200,${0.6 * g}) ${200 + 700 * g}px, rgba(255,240,200,0) ${400 + 1100 * g}px)` }} />;
    }
    case "alarm": {
      const on = Math.floor(f / 12) % 2 === 0;
      return <>{on && <AbsoluteFill style={{ background: `radial-gradient(circle at ${fx.x}px ${fx.y + 60}px, rgba(255,170,40,0.55) 0px, rgba(255,170,40,0) 360px)` }} />}
        {[0, 1, 2].map((i) => { const k = ((t * 1.6 + i / 3) % 1); return <div key={i} style={{ position: "absolute", left: fx.x - 150 * k - 40, top: fx.y - 150 * k - 160, width: 300 * k + 80, height: 300 * k + 80, borderRadius: "50%", border: "8px solid #fff", opacity: 1 - k, boxShadow: "0 0 0 3px #000" }} />; })}</>;
    }
    case "laugh": { if (t < (fx.t ?? 0)) return null; return <div style={{ position: "absolute", left: fx.x, top: fx.y - 20 * Math.abs(Math.sin(t * 8)), fontFamily: "'Comic Neue',cursive", fontWeight: 700, fontSize: 64, color: "#fff", textShadow: "0 0 5px #000, 3px 3px 0 #000", transform: "rotate(-8deg)" }}>HA HA!</div>; }
    case "prop": {
      if (fx.t && (t < fx.t[0] || t > fx.t[1])) return null;
      const s = fx.s ?? 1;
      const node = fx.what === "freshener" ? <PR.Freshener /> : fx.what === "pigeon" ? <PR.Pigeon flip={Math.floor(f / 40) % 2 === 1} /> : fx.what === "suitcase" ? <PR.Suitcase /> : fx.what === "can" ? <PR.Can /> : fx.what === "phone" ? <PR.Phone />
        : fx.what === "hiring" ? <PR.Sign text="NOW HIRING NURSES" w={420} /> : fx.what === "busstop" ? <PR.Sign text="BUS - NORTH" w={260} c="#CFE3F2" /> : null;
      return <div style={{ position: "absolute", left: fx.x, top: fx.y, transform: `scale(${s})` }}>{node}</div>;
    }
    case "sun": return <div style={{ position: "absolute", left: 1640, top: 60, width: 170, height: 170, borderRadius: "50%", background: "#FFD34A", border: "6px solid #16141A", transform: `rotate(${f}deg)`, boxShadow: "0 0 60px 30px rgba(255,210,80,0.45)" }} />;
    case "sweat": return <>{(sh.a ?? []).filter((a) => a.head.startsWith("GREY")).map((a, i) => { const ht = headTop(a, a.x); const k = (t * 1.2 + i * 0.3) % 1; return <div key={i} style={{ position: "absolute", left: ht.x + 40, top: ht.y + 40 + k * 50, width: 16, height: 22, background: "#7EC8F0", border: "3px solid #16141A", borderRadius: "50% 50% 50% 50% / 60% 60% 40% 40%", opacity: 1 - k }} />; })}</>;
    case "hearts": return <>{[0, 1, 2].map((i) => { const k = (t * 0.7 + i / 3) % 1; return <div key={i} style={{ position: "absolute", left: fx.x + (i - 1) * 50, top: fx.y - k * 120, fontSize: 48, opacity: 1 - k, color: "#E2404A", textShadow: "0 0 2px #000" }}>♥</div>; })}</>;
    case "ring": return <div style={{ position: "absolute", left: fx.x, top: fx.y, transform: `rotate(${(t * 20) % 360 * 0}deg)` }}><PR.Ring w={fx.w} h={fx.h} /></div>;
    case "zzz": return <>{[0, 1, 2].map((i) => { const k = (t * 0.6 + i / 3) % 1; return <div key={i} style={{ position: "absolute", left: fx.x + k * 60, top: fx.y - k * 120, fontSize: 40 + i * 8, opacity: 1 - k, fontFamily: "'Comic Neue',cursive", fontWeight: 700, color: "#fff", textShadow: "2px 2px 0 #000" }}>Z</div>; })}</>;
    case "laces": return <svg style={{ position: "absolute", left: 0, top: 0, overflow: "visible" }} width={1} height={1}><path d={`M${fx.x - 30} ${fx.y} q15 -18 30 0 q15 18 30 0`} fill="none" stroke="#E2404A" strokeWidth={5} /></svg>;
    case "oranges": {
      if (t < fx.t) return null;
      const k = t - fx.t;
      return <>{Array.from({ length: 16 }, (_, i) => { const a = (i / 16) * Math.PI * 2; const vx = Math.cos(a) * (300 + (i % 4) * 90); const vy = -Math.abs(Math.sin(a)) * 700 - 200; const x = fx.x + vx * k; const y = Math.min(1040, fx.y + vy * k + 900 * k * k);
        return <div key={i} style={{ position: "absolute", left: x, top: y, width: 34, height: 34, borderRadius: "50%", background: "#F2922A", border: "3px solid #16141A" }} />; })}</>;
    }
    case "orangesFloor": { if (fx.until !== undefined && t > fx.until) return null; const o = fx.until !== undefined ? interpolate(t, [fx.until - 0.3, fx.until], [1, 0], clamp) : 1;
      return <>{Array.from({ length: 18 }, (_, i) => <div key={i} style={{ position: "absolute", opacity: o, left: 700 + ((i * 373) % 1100), top: 900 + ((i * 97) % 130), width: 32, height: 32, borderRadius: "50%", background: "#F2922A", border: "3px solid #16141A" }} />)}</>; }
    case "sparkle": { if (t < fx.t || t > fx.t + 1.2) return null; const k = (t - fx.t) / 1.2;
      return <>{Array.from({ length: 8 }, (_, i) => { const a = (i / 8) * Math.PI * 2; return <div key={i} style={{ position: "absolute", left: fx.x + Math.cos(a) * 120 * k, top: fx.y + Math.sin(a) * 120 * k, fontSize: 46, color: "#FFF6B0", opacity: 1 - k, textShadow: "0 0 6px #000" }}>✦</div>; })}</>; }
    case "pow": { if (t < fx.t || t > fx.t + 0.9) return null; const k = (t - fx.t) / 0.9;
      return <div style={{ position: "absolute", left: fx.x - 140, top: fx.y - 80, transform: `scale(${0.6 + k * 0.6}) rotate(-10deg)`, opacity: 1 - k * 0.6, fontFamily: "'Comic Neue',cursive", fontWeight: 700, fontSize: 96, color: "#FFE04A", WebkitTextStroke: "4px #16141A" }}>{fx.text ?? "POW!"}</div>; }
    case "boom": {
      if (t < fx.t) return null; const k = Math.min(1, (t - fx.t) / 1.4);
      return <><AbsoluteFill style={{ background: `radial-gradient(circle at ${fx.x}px ${fx.y}px, rgba(255,230,140,${1 - k * 0.5}) 0px, rgba(255,120,40,${0.85 - k * 0.4}) ${120 + 500 * k}px, rgba(255,90,30,0) ${300 + 900 * k}px)` }} />
        {Array.from({ length: 12 }, (_, i) => { const r = (n: number) => { const x = Math.sin((i + 1) * n * 12.9898) * 43758.5453; return x - Math.floor(x); }; const sz = 90 + r(3) * 140 + 160 * k;
          return <div key={i} style={{ position: "absolute", left: fx.x + (r(1) - 0.5) * 420 * (0.4 + k) - sz / 2, top: fx.y - 80 - r(2) * 380 * k - 260 * k - sz / 2, width: sz, height: sz, borderRadius: "50%", background: i % 3 ? "#4E4A54" : "#6A6470", border: "5px solid #16141A", opacity: 0.9 * (1 - k * 0.3) }} />; })}</>;
    }
    case "windowGlow": { const k = Math.max(0, 1 - Math.abs(t - 0.4) * 1.4); return <AbsoluteFill style={{ background: `radial-gradient(circle at ${fx.x}px ${fx.y}px, rgba(255,150,60,${0.85 * k}) 0px, rgba(255,120,40,0) 700px)` }} />; }
    case "calendar": return <div style={{ position: "absolute", left: fx.x - 220, top: fx.y - 200, width: 440, height: 400, background: "#FBF7EC", border: "7px solid #16141A", borderRadius: 14, fontFamily: "'Comic Neue',cursive", fontWeight: 700, textAlign: "center" }}><div style={{ background: "#D8404A", height: 110, borderBottom: "7px solid #16141A" }} /><div style={{ fontSize: 76, marginTop: 70 }}>{fx.text}</div></div>;
    case "clock": return <div style={{ position: "absolute", left: fx.x, top: fx.y, padding: "10px 26px", background: "#16141A", color: "#E8404A", fontFamily: "monospace", fontSize: 64, borderRadius: 12, border: "5px solid #555" }}>{fx.text}</div>;
    case "glassClip": return null;
    case "steam": return <>{[0, 1, 2].map((i) => { const k = (t * 0.5 + i / 3) % 1; return <div key={i} style={{ position: "absolute", left: fx.x + Math.sin(k * 8 + i) * 20, top: fx.y - k * 160, width: 60, height: 60, borderRadius: "50%", background: "rgba(255,255,255,0.7)", opacity: 1 - k }} />; })}</>;
    case "spot": return <AbsoluteFill style={{ background: `radial-gradient(ellipse 200px 260px at ${fx.x}px ${fx.y}px, rgba(255,245,200,0) 0px, rgba(0,0,0,0.55) 320px)` }} />;
    case "tally": { const n = Math.min(14, Math.floor((t - fx.t) * 9)); return <div style={{ position: "absolute", left: fx.x, top: fx.y, fontFamily: "'Comic Neue',cursive", fontWeight: 700, fontSize: 60, color: "#fff", textShadow: "3px 3px 0 #000" }}>ROBBED: {"I".repeat(Math.max(0, n))} <span style={{ color: "#FFE04A" }}>{n}/WEEK</span></div>; }
    case "coin": case "coins": {
      const a = sh.a?.find((x) => x.head === fx.rel); if (!a) return null;
      const n = fx.k === "coins" ? 3 : 1;
      return <>{Array.from({ length: n }, (_, i) => { const k = ((t - (fx.t ?? 0)) * 1.2 - i * 0.35); if (k < 0 || k > 1) return null; return <div key={i} style={{ position: "absolute", left: a.x - a.s * 0.4 * (a.f === -1 ? -1 : 1) - 10, top: a.y - a.s * 0.95 - 120 + k * 110 }}><PR.Coin /></div>; })}</>;
    }
    case "pour": { const a = sh.a?.find((x) => x.head === fx.rel); if (!a) return null; return <div style={{ position: "absolute", left: a.x + a.s * 0.62, top: a.y - a.s * 0.95, width: 10, height: 140, background: "linear-gradient(#D9A24C,#F2D27A)", borderRadius: 5, opacity: 0.85 }} />; }
    case "blanket": { if (t < fx.t) return null; const k = Math.min(1, (t - fx.t) * 2.5); return <div style={{ position: "absolute", left: fx.x, top: fx.y - 80 * (1 - k), opacity: k }}><PR.Blanket /></div>; }
    case "tvOff": { const k = t < fx.t ? 0 : Math.min(1, (t - fx.t) * 5); return <div style={{ position: "absolute", left: 580, top: 375, width: 290, height: 230, background: "#111", opacity: k, borderRadius: 18 }} />; }
    case "tv": {
      const box = { left: 365, top: 140, width: 655, height: 360 };
      let inner: React.ReactNode = null;
      if (fx.what === "crosswalk" || fx.what === "angle" || fx.what === "curb") inner = <><Img src={staticFile("bern/bg/BG21.jpg")} style={{ position: "absolute", width: "100%", height: "100%", objectFit: "cover", transform: fx.what === "curb" ? "scale(1.6) translate(-4%, -10%)" : fx.what === "angle" ? `scale(${1.2 + 0.1 * Math.sin(t)})` : undefined }} />
        <div style={{ position: "absolute", left: "48%", top: "56%", width: 10, height: 70, background: "#111" }} /><div style={{ position: "absolute", left: "45%", top: "44%", width: 34, height: 34, borderRadius: "50%", background: "#C98A5A", border: "3px solid #111" }} />
        {fx.what !== "crosswalk" && <div style={{ position: "absolute", inset: "12%", border: "4px solid #fff", opacity: 0.8 }} />}</>;
      else if (fx.what === "rec") inner = <><Img src={staticFile("bern/bg/BG21.jpg")} style={{ position: "absolute", width: "100%", height: "100%", objectFit: "cover" }} /><div style={{ position: "absolute", left: 24, top: 16, color: "#fff", fontSize: 40, fontWeight: 700, fontFamily: "sans-serif" }}><span style={{ color: "#E2404A", opacity: Math.floor(f / 20) % 2 }}>●</span> REC</div></>;
      else if (fx.what === "wasted") inner = <><Img src={staticFile("bern/bg/BG21.jpg")} style={{ position: "absolute", width: "100%", height: "100%", objectFit: "cover", filter: "grayscale(1) brightness(0.7)" }} /><div style={{ position: "absolute", inset: 0, display: "flex", alignItems: "center", justifyContent: "center", fontFamily: "Georgia, serif", fontSize: 110, color: "#C8303A", letterSpacing: 6, textShadow: "4px 4px 0 #000", transform: `scale(${Math.min(1, 0.6 + t)})` }}>WASTED</div></>;
      else if (fx.what === "restart") inner = <div style={{ position: "absolute", inset: 0, background: "#1A2030", display: "flex", alignItems: "center", justifyContent: "center", color: "#fff", fontSize: 72, fontWeight: 700, fontFamily: "sans-serif" }}>↻ RESTART</div>;
      else if (fx.what === "menu") inner = <div style={{ position: "absolute", inset: 0, background: "#1A2030", color: "#9AB", fontSize: 44, fontFamily: "sans-serif", padding: 40, lineHeight: 1.6 }}>NEW MISSION<br />SAVE CLIP ✓<br />CONTINUE</div>;
      return <div style={{ position: "absolute", ...box, overflow: "hidden", borderRadius: 6 }}>{inner}</div>;
    }
    case "walkSignal": { if (t < fx.t) return null; return <div style={{ position: "absolute", left: fx.x, top: fx.y, width: 130, height: 150, background: "#16141A", border: "6px solid #555", borderRadius: 12, display: "flex", alignItems: "center", justifyContent: "center", fontSize: 96, color: "#F4F2EE", textShadow: "0 0 14px #fff" }}>🚶</div>; }
    case "van": { const k = interpolate(t, [fx.t, fx.t + 1.6], [0, 1], clamp); return <><div style={{ position: "absolute", left: 1500 - 20 + k * 1200, top: 650, width: 500, height: 300, background: "transparent" }} />
      <div style={{ position: "absolute", left: 1660 + k * 1300, top: 870 }}><PR.Car type="van" c="#7A5A3E" w={420} wheel={k > 0 ? f * 25 : 0} /></div>
      <div style={{ position: "absolute", left: 1520, top: 470, width: 400, height: 200, background: "transparent" }} /></>; }
    case "hideVan": return null;
    case "snow": return <>{Array.from({ length: 40 }, (_, i) => <div key={i} style={{ position: "absolute", left: (i * 157 + Math.sin(t + i) * 30) % 1920, top: ((i * 83 + t * 120) % 1100) - 20, width: 12, height: 12, borderRadius: "50%", background: "#fff", opacity: fx.light ? 0.6 : 0.85 }} />)}</>;
    case "notes": return <div style={{ position: "absolute", left: fx.x, top: fx.y }}><PR.Notes t={t} /></div>;
    case "stars": { if (t < fx.t) return null; return <div style={{ position: "absolute", left: fx.x, top: fx.y, fontSize: 90, color: "#FFE04A", WebkitTextStroke: "3px #16141A", letterSpacing: 8 }}>{"★★★★★".slice(0, Math.min(5, 1 + Math.floor((t - fx.t) * 6)))}</div>; }
    case "spawn": { if (t < fx.t - 0.2 || t > fx.t + 1.4) return null; const k = (t - fx.t + 0.2) / 1.6;
      return <>{Array.from({ length: 14 }, (_, i) => <div key={i} style={{ position: "absolute", left: fx.x - 160 + ((i * 53) % 320), top: fx.y + 220 - k * 520 - (i % 4) * 40, width: 14, height: 40, background: "rgba(140,220,255,0.85)", borderRadius: 7, opacity: 1 - k }} />)}
        <AbsoluteFill style={{ background: `radial-gradient(ellipse 220px 420px at ${fx.x}px ${fx.y}px, rgba(160,230,255,${0.6 * (1 - k)}) 0px, rgba(160,230,255,0) 400px)` }} /></>; }
    default: return null;
  }
};

const Film: React.FC = () => {
  const g = useCurrentFrame();
  const T = g / FPS;
  let si = 0;
  for (let i = 0; i < SHOTS.length; i++) if (SHOTS[i].at <= T) si = i;
  const sh = SHOTS[si];
  const end = si + 1 < SHOTS.length ? SHOTS[si + 1].at : FILM_END;
  const t = T - sh.at, len = end - sh.at;
  const f = fr(t);
  const sen = sentAt(T);
  const fxs = sh.fx ?? [];
  // camera (step 3): push/pull with ease + optional shake
  const [cx, cy, z0, z1] = sh.cam ?? [960, 600, 1.0, 1.06];
  const u = interpolate(t, [0, Math.max(0.5, len)], [0, 1], { ...clamp, easing: Easing.inOut(Easing.sin) });
  const shakeFx = fxs.find((x) => x.k === "shake");
  const sk = shakeFx && t > shakeFx.t && t < shakeFx.t + 0.5 ? (1 - (t - shakeFx.t) / 0.5) * 14 : 0;
  const z = z0 + (z1 - z0) * u;
  const clipY = fxs.find((x) => x.k === "clip")?.y;
  const darkRamp = fxs.find((x) => x.k === "darkRamp");
  const dark = (sh.dark ?? 0) + (darkRamp ? interpolate(t, darkRamp.t, [0, 0.6], clamp) : 0);
  return (
    <AbsoluteFill style={{ background: "#000", overflow: "hidden" }}>
      {sh.card ? <PR.Card what={sh.card.what} text={sh.card.text} t={t} /> : (
        <AbsoluteFill style={{ transformOrigin: `${cx}px ${cy}px`, transform: `scale(${z}) translate(${Math.sin(f * 1.7) * sk}px, ${Math.cos(f * 2.3) * sk}px)` }}>
          {sh.bg && <Img src={staticFile(`bern/bg/${sh.bg}.jpg`)} style={{ position: "absolute", width: 1920, height: 1080 }} />}
          {fxs.filter((x) => ["glow", "boom", "windowGlow", "spot", "alarm"].indexOf(x.k) < 0).map((x, i) => <WorldFx key={"a" + i} fx={x} t={t} sh={sh} />)}
          <AbsoluteFill style={clipY ? { clipPath: `inset(0px 0px ${1080 - clipY}px 0px)` } : undefined}>
            {(sh.a ?? []).map((a, i) => {
              if (a.hide && t >= a.hide[0] && t < a.hide[1]) return null;
              const { pose, x } = actorPose(a, t);
              let e = a.e ?? 1;
              for (const [k, v] of a.e2 ?? []) if (t >= k) e = v;
              const talking = !!a.spk && !!sen && sen.spk === a.spk;
              return <Stick key={i} f={f + i * 37} x={x} y={a.y} size={a.s} head={a.head} face={a.f ?? 1} expr={e} talking={talking} pose={pose}
                headScale={a.hs ?? HS[a.head] ?? 0.62} seatY={a.seat} seed={i + 1} hold={holdNode(a.hold, a.holdE)} holdBack={holdNode(a.back)} />;
            })}
          </AbsoluteFill>
          {fxs.filter((x) => ["glow", "boom", "windowGlow", "spot", "alarm"].indexOf(x.k) >= 0).map((x, i) => <WorldFx key={"b" + i} fx={x} t={t} sh={sh} />)}
          {/* auto speech bubbles for spoken dialogue */}
          {sen && sen.spk !== "NARRATOR" && (sh.a ?? []).filter((a) => a.spk === sen.spk).slice(0, 1).map((a, i) => {
            const { x } = actorPose(a, t); const ht = headTop(a, x);
            const side = (a.f ?? 1) === 1 ? -1 : 1;
            const bx = Math.max(240, Math.min(1680, x + side * 260)), by = Math.max(160, ht.y - 40);
            return <Bubble key={"bub" + i} f={g} from={fr(sen.start)} to={fr(sen.end)} x={bx} y={by} w={Math.min(520, 220 + sen.text.length * 7)} text={sen.text} tail={[x + side * 60, ht.y + 60]} />;
          })}
          {fxs.filter((x) => x.k === "bub").map((b, i) => (t >= (b.t ?? 0.15) ? <Bubble key={"eb" + i} f={f} from={fr(b.t ?? 0.15)} to={fr(len) - 6} x={b.x} y={b.y} w={b.w ?? 360} text={b.text} tail={[b.x - 40, b.y + (b.w ?? 360) * 0.42]} /> : null))}
        </AbsoluteFill>
      )}
      {dark > 0 && <AbsoluteFill style={{ background: `rgba(10,12,30,${dark})` }} />}
      {fxs.some((x) => x.k === "siren") && <AbsoluteFill style={{ background: Math.floor(f / 14) % 2 ? "rgba(226,58,58,0.22)" : "rgba(58,106,226,0.22)" }} />}
      {fxs.some((x) => x.k === "vignette") && <AbsoluteFill style={{ background: "radial-gradient(ellipse at center, rgba(0,0,0,0) 40%, rgba(0,0,0,0.6) 100%)" }} />}
      {fxs.filter((x) => x.k === "flash").map((x, i) => <AbsoluteFill key={"f" + i} style={{ background: "#fff", opacity: interpolate(t, [x.t - 0.02, x.t, x.t + 0.35], [0, 1, 0], clamp) }} />)}
      {fxs.filter((x) => x.k === "white").map((x, i) => <AbsoluteFill key={"w" + i} style={{ background: "#fff", opacity: interpolate(t, [x.t[0], x.t[0] + 0.25], [0, 1], clamp) }} />)}
      {fxs.filter((x) => x.k === "label").map((x, i) => <Label key={"l" + i} t={t} at={x.t ?? 0} text={x.text} x={x.x} y={x.y} size={x.size} />)}
      {fxs.filter((x) => x.k === "age").map((x, i) => <Label key={"g" + i} t={t} at={0.05} text={x.text} x={60} y={40} size={58} />)}
      {fxs.filter((x) => x.k === "title").map((x, i) => {
        const ti = interpolate(t, [x.t, x.t + 0.4], [0, 1], { ...clamp, easing: Easing.out(Easing.back(1.6)) });
        return <div key={"t" + i} style={{ position: "absolute", left: 40, width: 1100, top: 50, textAlign: "center", transform: `scale(${ti})`, opacity: ti, fontFamily: "'Comic Neue', cursive", fontWeight: 700, fontSize: 104, lineHeight: 1.05, color: "#FFF", WebkitTextStroke: "4px #111", textShadow: "6px 6px 0 #111" }}>WHY IT SUCKS TO BE<br />AN NPC IN GTA 6</div>;
      })}
    </AbsoluteFill>
  );
};

// ------------------------------------------------------------------ audio (step 4)
const SFX = (name: string, at: number, vol = 0.4, dur = 3) => <Sequence key={name + at} from={fr(at)} durationInFrames={fr(dur)}><Audio src={staticFile(`bern/audio/${name}.mp3`)} volume={vol} /></Sequence>;
const MUSIC: [string, number, number, number][] = [ // file, from, to, volume
  ["preview/m_playful", 0, SS(48) - 0.5, 0.1], ["preview/m_sorrow", SS(48) - 1, SS(89) - 0.5, 0.11], ["preview/m_playful", SS(89) - 1, SS(106) - 0.3, 0.1],
  ["preview/m_sorrow", SS(106) - 0.5, SS(158), 0.11], ["preview/m_sorrow", SS(166), FILM_END, 0.11],
];
export const NpcFilm: React.FC = () => (
  <AbsoluteFill>
    <Film />
    {TL.lines.map((l) => <Sequence key={l.i} from={fr(l.start)} durationInFrames={fr(l.dur + 0.3)}><Audio src={staticFile(`bern/audio/full/${l.file}`)} /></Sequence>)}
    {MUSIC.map(([f, a, b, v], i) => <Sequence key={"m" + i} from={fr(a)} durationInFrames={fr(b - a)}><Audio loop src={staticFile(`bern/audio/${f}.mp3`)} volume={(k) => interpolate(k, [0, 45, fr(b - a) - 45, fr(b - a)], [0, v, v, 0], clamp)} /></Sequence>)}
    {SFX("preview/sfx_baby", 0.2, 0.3)}{SFX("full/sfx_alarm", SS(6), 0.35, 4)}{SFX("preview/sfx_baby", SS(7), 0.25)}
    {SFX("preview/sfx_register", WT(2, /job/), 0.45, 1.5)}{SFX("preview/sfx_coins", WT(2, /money/) + 0.15, 0.45, 1.5)}{SFX("preview/sfx_cans", WT(2, /dad/), 0.35, 1.5)}
    {SFX("preview/sfx_engine", WT(3, /stranger/), 0.3, 3)}{SFX("preview/sfx_ring", WT(3, /second/) + 0.1, 0.22, 3)}{SFX("preview/sfx_controller", SS(4), 0.4, 2)}{SFX("preview/sfx_sting", SS(5) + 1.0, 0.5, 2)}
    {SFX("full/sfx_crash", WT(33, /fruit/) + 0.2, 0.4, 2)}{SFX("full/sfx_punch", WT(35, /punches/) + 0.25, 0.45, 1)}{SFX("full/sfx_tires", WT(35, /drives/), 0.35, 2)}
    {SFX("full/sfx_sparkle", SS(38), 0.3, 2)}{SFX("full/sfx_tires", SS(44) + 0.2, 0.3, 2)}{SFX("full/sfx_sparkle", SS(46) + 1.6, 0.3, 2)}
    {SFX("full/sfx_boom", WT(50, /blows/), 0.45, 4)}{SFX("full/sfx_boom", SS(51) + 0.2, 0.2, 3)}
    {SFX("preview/sfx_cans", SS(62), 0.3, 1.5)}{SFX("full/sfx_fridge", WT(62, /fridge/), 0.4, 1.5)}{SFX("full/sfx_crowd", SS(69) + 0.2, 0.2, 2)}
    {SFX("preview/sfx_register", SS(75) + 0.4, 0.45, 1.5)}{SFX("preview/sfx_coins", SS(80) + 0.1, 0.4, 2)}{SFX("preview/sfx_coins", SS(81), 0.35, 1.5)}{SFX("preview/sfx_coins", SS(82), 0.35, 1.5)}{SFX("preview/sfx_coins", SS(83), 0.35, 1.5)}
    {SFX("full/sfx_pour", SS(90), 0.4, 2.5)}{SFX("full/sfx_stamp", SS(100) + 0.3, 0.5, 1)}{SFX("full/sfx_siren", SS(110), 0.35, 8)}{SFX("full/sfx_crash", SS(113) + 0.3, 0.55, 2)}
    {SFX("full/sfx_siren", SS(116), 0.3, 3)}{SFX("full/sfx_stamp", SS(120) + 0.3, 0.5, 1)}{SFX("full/sfx_bus", SS(123) + 0.2, 0.35, 3)}{SFX("full/sfx_tires", SS(124) + 1.0, 0.35, 2)}
    {SFX("full/sfx_stamp", SS(137) + 0.3, 0.5, 1)}{SFX("preview/sfx_birds", SS(147), 0.25, 5)}{SFX("preview/sfx_birds", SS(150), 0.25, 5)}{SFX("preview/sfx_birds", SS(152), 0.25, 5)}{SFX("preview/sfx_birds", SS(154), 0.25, 5)}
    {SFX("preview/sfx_controller", SS(159), 0.35, 2)}{SFX("preview/sfx_engine", SS(163), 0.35, 3)}{SFX("preview/sfx_ring", SS(165), 0.22, 3)}{SFX("full/sfx_sting_sad", SS(166), 0.4, 2)}
    {SFX("full/sfx_sparkle", SS(170) + 0.5, 0.3, 2)}{SFX("full/sfx_sparkle", SS(171) + 0.4, 0.3, 2)}{SFX("full/sfx_bus", SS(172), 0.35, 4)}{SFX("full/sfx_spawn", WT(174, /spawns/), 0.4, 2)}
  </AbsoluteFill>
);
