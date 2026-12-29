import { type GameEvent } from "../events/game-events.js";
import { type KnowledgeIndex } from "../knowledge/knowledge-index.js";
import { inferProfile, type ProfileResult } from "../profiler/infer-profile.js";
import {
  progressionRecommendation,
  type PlayerWorldState,
  type ProgressionRecommendation,
} from "../progression/progression-rules.js";
import { type GameStrategy } from "./game-strategy.js";

/** Estratégia determinística para Super Mario World. */
export class SuperMarioWorldStrategy implements GameStrategy {
  readonly gameSlug = "super-mario-world";
  readonly initialArea = "yoshis-island";

  inferProfile(events: readonly GameEvent[]): ProfileResult | undefined {
    return inferProfile(events);
  }

  recommend(
    index: KnowledgeIndex,
    state: PlayerWorldState,
  ): ProgressionRecommendation | undefined {
    return progressionRecommendation(index, state);
  }
}
