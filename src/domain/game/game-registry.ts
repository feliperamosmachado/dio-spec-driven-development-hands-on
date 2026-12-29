import { type GameStrategy } from "./game-strategy.js";
import { SonicTheHedgehogStrategy } from "./sonic-the-hedgehog.strategy.js";
import { SuperMarioWorldStrategy } from "./super-mario-world.strategy.js";

const STRATEGIES: Record<string, () => GameStrategy> = {
  "super-mario-world": () => new SuperMarioWorldStrategy(),
  "sonic-the-hedgehog": () => new SonicTheHedgehogStrategy(),
};

export const SUPPORTED_GAMES = Object.keys(STRATEGIES);

export function resolveGameStrategy(
  slug = process.env.GAME_SLUG ?? "super-mario-world",
): GameStrategy {
  const factory = STRATEGIES[slug];
  if (!factory) {
    throw new Error(
      `Jogo desconhecido "${slug}". Suportados: ${SUPPORTED_GAMES.join(", ")}`,
    );
  }
  return factory();
}
