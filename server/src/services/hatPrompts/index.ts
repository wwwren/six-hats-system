import type { HatId } from "../../types.js";

import { blackHatTemplate } from "./black.js";
import { blueHatTemplate } from "./blue.js";
import { greenHatTemplate } from "./green.js";
import { redHatTemplate } from "./red.js";
import type { HatTemplate } from "./types.js";
import { whiteHatTemplate } from "./white.js";
import { yellowHatTemplate } from "./yellow.js";

export const HAT_TEMPLATES: Record<HatId, HatTemplate> = {
  blue: blueHatTemplate,
  white: whiteHatTemplate,
  red: redHatTemplate,
  yellow: yellowHatTemplate,
  black: blackHatTemplate,
  green: greenHatTemplate
};

export type { HatTemplate } from "./types.js";
