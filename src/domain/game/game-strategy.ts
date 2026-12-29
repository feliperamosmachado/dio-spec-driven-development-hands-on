import { type GameEvent } from "../events/game-events.js";
import { type KnowledgeIndex } from "../knowledge/knowledge-index.js";
import { type ProfileResult } from "../profiler/infer-profile.js";
import {
  type PlayerWorldState,
  type ProgressionRecommendation,
} from "../progression/progression-rules.js";

/** Token de DI para a estratégia do jogo ativo. */
export const GAME_STRATEGY = Symbol("GameStrategy");

/**
 * Fronteira entre o motor comum (barramento, loader, serviços de aplicação)
 * e as regras específicas de cada jogo.
 */
export interface GameStrategy {
  readonly gameSlug: string;
  readonly initialArea: string;
  inferProfile(events: readonly GameEvent[]): ProfileResult | undefined;
  recommend(
    index: KnowledgeIndex,
    state: PlayerWorldState,
  ): ProgressionRecommendation | undefined;
}
