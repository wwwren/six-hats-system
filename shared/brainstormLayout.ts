import type { HatId } from "./brainstormGraph.js";

const ROUND_X: Record<1 | 2 | 3, number> = {
  1: 120,
  2: 460,
  3: 800
};

const ROUND_Y: Record<HatId, number> = {
  blue: 80,
  white: 240,
  red: 400,
  yellow: 160,
  black: 320,
  green: 520
};

export function getNodePosition(hatId: HatId, round: 1 | 2 | 3, index: number) {
  return {
    x: ROUND_X[round] + index * 24,
    y: ROUND_Y[hatId]
  };
}
