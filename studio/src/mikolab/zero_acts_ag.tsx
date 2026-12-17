import { ACTIONS, P2 } from "./acting";

/**
 * Antigravity action additions for ZERO arcs 7-11.
 * Registered via Object.assign(ACTIONS, ...) — never touches acting.tsx.
 */
const arms = (E: P2, H: P2): [P2, P2] => [E, H];
const INF = 1e9;
const HIPS = arms([0.44, 0.64], [0.02, 1.3]);

Object.assign(ACTIONS, {
  // Arc 7: carrying a heavy gravestone/block, waddling slightly (clears any carried shovel prop)
  carry_stone: {
    inF: 8, holdF: INF, outF: 8, ease: "SS",
    pose: ({ lf }) => ({
      aL: arms([0.42, 0.48], [-0.15, 0.55]), aR: arms([0.42, 0.48], [-0.15, 0.55]),
      handL: "fist", handR: "fist", propL: undefined, propR: undefined,
      lean: -5 + 2 * Math.sin(lf * 0.25), pitch: 0.12, headTilt: 4, shoulderDy: 0.05,
    }),
  },
  // Arc 7: digging with shovel (repetitive dip & lift)
  shovel_dig: {
    inF: 6, holdF: INF, outF: 8, ease: "SS",
    pose: ({ lf }) => {
      const c = (Math.sin(lf * 0.24) + 1) / 2;
      return {
        aR: arms([0.44, 0.55 + 0.16 * c], [0.58, 0.92 + 0.34 * c]),
        aL: arms([0.36, 0.58 + 0.14 * c], [0.18, 0.88 + 0.3 * c]),
        handR: "fist", handL: "fist", propR: "shovel", lean: 4 + 8 * c, pitch: 0.12 + 0.14 * c, headTilt: -5 - 4 * c,
      };
    },
  },
  // Arc 7 & 8: holding lantern forward while walking rows at night
  lantern_hold: {
    inF: 8, holdF: INF, outF: 8, ease: "SS",
    pose: ({ lf }) => ({
      aR: arms([0.52, 0.45], [0.95, 0.28 + 0.02 * Math.sin(lf * 0.18)]),
      aL: arms([0.21, 0.75], [0.09, 1.52]),
      handR: "fist", propR: "candle", lean: 3, headTilt: -3,
    }),
  },
  // Arc 7: Tobin crouching to push crusts through kennel bars
  feed_crouch: {
    inF: 10, holdF: INF, outF: 10, ease: "SS",
    pose: ({ lf }) => ({
      aR: arms([0.55, 0.52], [1.2 + 0.08 * Math.sin(lf * 0.25), 0.55]),
      aL: arms([0.35, 0.68], [0.1, 1.15]),
      handR: "open", propR: "bread", dy: 0.72, lowerSq: 0.58, pitch: 0.2, lean: 6, headTilt: 4,
    }),
  },
  // Arc 7: clean empty-hand variants of present / whisper / pat so Tobin drops carried bread cleanly
  tobin_present: {
    inF: 6, holdF: INF, outF: 8, ease: "BO",
    pose: () => ({
      aR: arms([0.54, 0.36], [1.14, 0.14]), aL: arms([0.21, 0.75], [0.09, 1.52]),
      handR: "palmUp", handL: "open", propR: undefined, propL: undefined, lean: 2, headTilt: -3, expr: "grin",
    }),
  },
  tobin_whisper: {
    inF: 6, holdF: INF, outF: 8, ease: "SS",
    pose: () => ({
      aR: arms([0.44, 0.24], [-0.12, -0.32]), aL: arms([0.21, 0.75], [0.09, 1.52]),
      handR: "open", handL: "mitten", propR: undefined, propL: undefined, lean: 4, headTilt: 5, expr: "worried",
    }),
  },
  tobin_pat: {
    inF: 8, holdF: INF, outF: 8, ease: "SS",
    pose: ({ lf }) => ({
      aR: arms([0.52, 0.48], [1.16, 0.42 + 0.06 * Math.sin(lf * 0.28)]),
      aL: arms([0.21, 0.75], [0.09, 1.52]),
      handR: "open", handL: "mitten", propR: undefined, propL: undefined, lean: 5, headTilt: 4, expr: "happy",
    }),
  },
  // Arc 7: Garrick leaning over the pit rim / pulling the ladder up
  pull_ladder: {
    inF: 6, holdF: INF, outF: 8, ease: "BO",
    pose: ({ lf }) => {
      const k = Math.min(1, lf / 22);
      return {
        aR: arms([0.52, 0.3 - 0.65 * k], [0.75, 0.8 - 1.5 * k]),
        aL: arms([0.48, 0.35 - 0.6 * k], [0.65, 0.85 - 1.45 * k]),
        handR: "fist", handL: "fist", propR: undefined, propL: undefined, lean: -4 - 4 * k, headTilt: -6, expr: "smug",
      };
    },
  },
  // Arc 7: Pell kicking dirt into the pit
  kick_dirt: {
    inF: 5, holdF: 24, outF: 8, ease: "BO",
    pose: ({ lf }) => {
      const k = Math.sin(Math.min(1, lf / 12) * Math.PI);
      return {
        aL: HIPS, aR: arms([0.45, 0.62], [0.85, 1.1]), propR: undefined, propL: undefined,
        legR: [[0.25 * k, 0.75], [0.55 * k, 1.45]], lean: -4 * k, headTilt: 6, expr: "grin",
      };
    },
  },
  // Arc 7: Sable dangling and dropping Tobin's lunchbox
  dangle_drop: {
    inF: 6, holdF: INF, outF: 8, ease: "SS",
    pose: ({ lf }) => {
      const open = lf > 18;
      return {
        aR: arms([0.62, 0.22], [1.28, 0.35]), aL: HIPS, propR: undefined, propL: undefined,
        handR: open ? "open" : "fist", handL: "fist", lean: 4, headTilt: 7, expr: "smug",
      };
    },
  },
  // Arc 8: Akira jumping up at the clay wall, then sliding down
  jump_wall: {
    inF: 4, holdF: 28, outF: 8, ease: "EI",
    pose: ({ lf }) => {
      const k = lf < 14 ? Math.sin((lf / 14) * Math.PI) : 0;
      return {
        aL: arms([0.52, -0.58], [0.35, -1.42]), aR: arms([0.52, -0.58], [0.35, -1.42]),
        handL: "open", handR: "open", propR: undefined, propL: undefined, dy: -0.55 * k, sq: lf < 3 ? 0.9 : 1 + 0.08 * k, headTilt: -12,
      };
    },
  },
  // Arc 8: Akira sitting huddled on the pit floor with knees up
  hug_knees: {
    inF: 14, holdF: INF, outF: 12, ease: "SS",
    pose: ({ lf }) => ({
      aL: arms([0.28, 0.72], [-0.45, 0.92]), aR: arms([0.28, 0.72], [-0.45, 0.92]),
      handL: "mitten", handR: "mitten", propR: undefined, propL: undefined, dy: 1.45, lowerSq: 0.36, pitch: 0.22,
      headTilt: -8 + 1.5 * Math.sin(lf * 0.1), headDy: 0.08,
      legL: [[-0.2, 0.15], [-0.12, 0.45]], legR: [[0.2, 0.15], [0.12, 0.45]],
    }),
  },
  // Arc 8 & 11: holding one open palm out gently (checking for rain / calming hounds)
  palm_out: {
    inF: 8, holdF: INF, outF: 8, ease: "SS",
    pose: ({ lf }) => ({
      aR: arms([0.48, 0.5], [1.18, 0.36 + 0.015 * Math.sin(lf * 0.14)]),
      aL: arms([0.21, 0.75], [0.09, 1.52]),
      handR: "palmUp", propR: undefined, propL: undefined, lean: 2, headTilt: -3,
    }),
  },
  // Arc 8: Lyra lifting one hand sharply to command her 50 soldiers
  drill_hand: {
    inF: 5, holdF: INF, outF: 8, ease: "BO",
    pose: () => ({
      aR: arms([0.65, -0.32], [0.95, -1.02]), aL: arms([0.21, 0.75], [0.09, 1.52]),
      handR: "open", propR: undefined, propL: undefined, lean: -2, headTilt: -4,
    }),
  },
  // Arc 9 & 10: sitting calmly on a bench or roof ledge, legs slightly bent
  roof_sit: {
    inF: 8, holdF: INF, outF: 8, ease: "SS",
    pose: ({ lf }) => ({
      aL: arms([0.24, 0.74], [0.12, 1.38]), aR: arms([0.24, 0.74], [0.12, 1.38]),
      propR: undefined, propL: undefined, dy: 0.78, lowerSq: 0.56, headTilt: 2 * Math.sin(lf * 0.08),
      legL: [[0.06, 0.3], [0.06, 1.05]], legR: [[0.06, 0.3], [0.06, 1.05]],
    }),
  },
  // Arc 9: tourists holding up phones to snap photos
  phone_snap: {
    inF: 6, holdF: INF, outF: 8, ease: "SS",
    pose: ({ lf, seed }) => ({
      aR: arms([0.52, -0.08], [0.82, -0.62 + 0.04 * Math.sin(lf * 0.3 + seed)]),
      aL: arms([0.44, 0.12], [0.68, -0.45]), handR: "fist", handL: "open", headTilt: -6,
    }),
  },
  // Arc 10: Magistrate Hollis ringing his brass hand bell
  bell_ring: {
    inF: 5, holdF: 36, outF: 8, ease: "BO",
    pose: ({ lf }) => {
      const sh = Math.sin(lf * 1.1) * 0.18;
      return {
        aR: arms([0.65, -0.18], [0.95 + sh, -0.85]), handR: "fist", propR: "cup",
        aL: arms([0.21, 0.75], [0.09, 1.52]), lean: 2, headTilt: -4,
      };
    },
  },
  // Arc 10: Anselm nervously staring straight down at his own shoes
  look_shoes: {
    inF: 8, holdF: INF, outF: 8, ease: "SS",
    pose: ({ lf }) => ({
      aL: arms([0.11, 0.77], [-0.55, 1.08]), aR: arms([0.11, 0.77], [-0.55, 1.08]),
      headDy: 0.16, headTilt: 14, pitch: 0.12, shoulderDy: 0.06, headDx: 0.03 * Math.sin(lf * 0.2), expr: "worried",
    }),
  },
  // Arc 10: Sable flipping a coin while taking bets
  coin_flip: {
    inF: 6, holdF: INF, outF: 8, ease: "BO",
    pose: ({ lf }) => {
      const up = Math.max(0, Math.sin(lf * 0.35));
      return {
        aR: arms([0.56, 0.32 - 0.3 * up], [1.05, 0.15 - 0.55 * up]), handR: "palmUp", propR: "coin",
        aL: arms([0.36, 0.66], [0.05, 1.05]), propL: "purse", lean: 3, headTilt: 6, expr: "smug",
      };
    },
  },
  // Arc 10: Tobin holding his lunchbox proudly
  hold_lunch: {
    inF: 6, holdF: INF, outF: 8, ease: "BO",
    pose: () => ({
      aL: arms([0.42, 0.58], [-0.25, 0.65]), aR: arms([0.42, 0.58], [-0.25, 0.65]),
      handL: "fist", handR: "fist", propR: "bread", lean: -2, headTilt: -4, expr: "happy",
    }),
  },
  // Arc 11: Tobin covering his eyes with both hands
  cover_eyes: {
    inF: 4, holdF: INF, outF: 8, ease: "EI",
    pose: ({ lf }) => ({
      aL: arms([-0.52, -0.52], [-0.26, -1.16 + 0.02 * Math.sin(lf * 0.6)]),
      aR: arms([-0.52, -0.52], [-0.26, -1.16 - 0.02 * Math.sin(lf * 0.6)]),
      handL: "open", handR: "open", shoulderDy: -0.05, headTilt: -4, expr: "worried",
    }),
  },
  // Arc 11: Akira calmly planting the shovel upright and letting go into a calm open palm
  calm_open: {
    inF: 10, holdF: INF, outF: 10, ease: "SS",
    pose: () => ({
      aL: arms([0.24, 0.72], [0.22, 1.38]), aR: arms([0.55, 0.38], [1.22, 0.12]),
      handL: "open", handR: "open", propR: undefined, propL: undefined, lean: 0, headTilt: 0, expr: "flat",
    }),
  },
  // Arc 11: Lyra standing tall and clapping slowly
  slow_clap: {
    inF: 6, holdF: INF, outF: 8, ease: "SS",
    pose: ({ lf }) => {
      const k = Math.pow((Math.sin(lf * 0.22) + 1) / 2, 2);
      return {
        aL: arms([0.48 - 0.3 * k, 0.62 + 0.12 * k], [-0.25 - 0.35 * k, 0.68]),
        aR: arms([0.48 - 0.3 * k, 0.62 + 0.12 * k], [-0.25 - 0.35 * k, 0.68]),
        handL: "open", handR: "open", propR: undefined, propL: undefined, headTilt: 3, expr: "happy",
      };
    },
  },
  // Arc 11: 4th-wall head turn straight into the lens
  turn_lens: {
    inF: 8, holdF: INF, outF: 8, ease: "SS",
    pose: () => ({
      turnAdd: 0.35, headTilt: 5, propR: undefined, propL: undefined,
      aL: arms([0.21, 0.75], [0.09, 1.52]), aR: arms([0.21, 0.75], [0.09, 1.52]), expr: "happy",
    }),
  },
});
