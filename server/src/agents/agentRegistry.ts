import type { HatId } from "../types.js";

import { createAgentState, type AgentState } from "./agentState.js";

const HAT_IDS: HatId[] = ["blue", "white", "red", "yellow", "black", "green"];

export type AgentRegistry = Record<HatId, AgentState>;

export function createAgentRegistry(): AgentRegistry {
  return HAT_IDS.reduce<AgentRegistry>((registry, hatId) => {
    registry[hatId] = createAgentState(hatId);
    return registry;
  }, {} as AgentRegistry);
}
