import type { HatId } from "./brainstormGraph.js";

const ROUND_STEP_POSITIONS: Record<
  1 | 2 | 3,
  Array<{
    x: number;
    y: number;
  }>
> = {
  1: [
    { x: 120, y: 70 },
    { x: 120, y: 320 },
    { x: 120, y: 570 }
  ],
  2: [
    { x: 560, y: 70 },
    { x: 560, y: 320 },
    { x: 560, y: 570 }
  ],
  3: [
    { x: 1020, y: 40 },
    { x: 850, y: 290 },
    { x: 1190, y: 290 },
    { x: 1020, y: 530 },
    { x: 1020, y: 780 }
  ]
};

const ROUND_FALLBACK_Y: Record<HatId, number> = {
  blue: 70,
  white: 320,
  red: 570,
  yellow: 70,
  black: 570,
  green: 320
};

export function getNodePosition(hatId: HatId, round: 1 | 2 | 3, index: number) {
  const stepPosition = ROUND_STEP_POSITIONS[round][index];

  if (stepPosition) {
    return stepPosition;
  }

  return {
    x: round === 1 ? 120 : round === 2 ? 560 : 1020,
    y: ROUND_FALLBACK_Y[hatId] + Math.max(index - 2, 0) * 36
  };
}
