import {
  GAME_TOPIC,
  type GameEvent,
} from "../events/game-events.js";
import {
  areasInOrder,
  type KnowledgeIndex,
  type KnowledgeLevel,
} from "../knowledge/knowledge-index.js";
import { BOOTSTRAP_EVENTS, type ProfileResult } from "../profiler/infer-profile.js";
import {
  type PlayerWorldState,
  type ProgressionRecommendation,
} from "../progression/progression-rules.js";
import { type GameStrategy } from "./game-strategy.js";

const SONIC_SPEED_MEDIAN_MS = 45_000;
const SONIC_COMPLETION_SPECIAL_STAGES = 2;
const SONIC_COMPLETION_COLLECTS = 4;

type LevelCompletedEvent = Extract<
  GameEvent,
  { type: typeof GAME_TOPIC.levelCompleted }
>;
type InventoryOpenedEvent = Extract<
  GameEvent,
  { type: typeof GAME_TOPIC.inventoryOpened }
>;

function medianOf(values: number[]): number {
  if (values.length === 0) return Number.POSITIVE_INFINITY;
  const sorted = [...values].sort((a, b) => a - b);
  const mid = Math.floor(sorted.length / 2);
  return sorted.length % 2 === 1
    ? (sorted[mid] as number)
    : ((sorted[mid - 1] as number) + (sorted[mid] as number)) / 2;
}

function nextGoalZone(
  index: KnowledgeIndex,
  state: PlayerWorldState,
): { area: string; bossAct: KnowledgeLevel } | undefined {
  for (const area of areasInOrder(index)) {
    const bossAct = index.levels.find(
      (level) => level.area === area.id && level.boss && level.kind === "main",
    );
    if (!bossAct) continue;
    if (state.bossesDefeated.includes(bossAct.id)) continue;
    if (state.completedLevels.includes(bossAct.id)) continue;
    return { area: area.id, bossAct };
  }
  return undefined;
}

/** Estratégia determinística para Sonic the Hedgehog (1991). */
export class SonicTheHedgehogStrategy implements GameStrategy {
  readonly gameSlug = "sonic-the-hedgehog";
  readonly initialArea = "green-hill-zone";

  inferProfile(events: readonly GameEvent[]): ProfileResult | undefined {
    if (events.length < BOOTSTRAP_EVENTS) return undefined;

    const completions = events.filter(
      (e): e is LevelCompletedEvent => e.type === GAME_TOPIC.levelCompleted,
    );
    const durations = completions.map((e) => e.data.durationMs);
    const specialStages = completions.filter(
      (e) => e.data.exit === "special-stage",
    ).length;
    const collects = events.filter(
      (e): e is InventoryOpenedEvent =>
        e.type === GAME_TOPIC.inventoryOpened && e.data.reason === "collect",
    ).length;

    const medianFast =
      durations.length > 0 && medianOf(durations) < SONIC_SPEED_MEDIAN_MS;
    const noSpecialStages = specialStages === 0;
    const plentySpecialStages =
      specialStages >= SONIC_COMPLETION_SPECIAL_STAGES;
    const plentyCollects = collects >= SONIC_COMPLETION_COLLECTS;

    if (medianFast && noSpecialStages) {
      return {
        profile: "speedrunner",
        confidence: 1,
        signals: ["mediana-rapida", "sem-special-stage"],
      };
    }
    if (plentySpecialStages || plentyCollects) {
      const confidence = plentySpecialStages && plentyCollects ? 1 : 0.5;
      return {
        profile: "completionist",
        confidence,
        signals: ["special-stage", "coletas"],
      };
    }
    return {
      profile: "casual",
      confidence: 1,
      signals: ["sem-special-stage", "sem-pressa"],
    };
  }

  recommend(
    index: KnowledgeIndex,
    state: PlayerWorldState,
  ): ProgressionRecommendation | undefined {
    // 1. Boss (Dr. Eggman): recomendar Shield ao engajar o boss da Zona.
    if (state.bossEngaged !== undefined) {
      const act = index.levels.find(
        (level) => level.id === state.bossEngaged?.level,
      );
      const shield = index.powerUps.find((p) =>
        p.recommendedFor.includes("bosses"),
      );
      if (shield !== undefined) {
        return {
          source: "progression-advisor",
          profile: state.profile,
          message: `Boss em ${act?.name ?? state.bossEngaged.level}: garanta o ${shield.name} — ${shield.effect}.`,
          evidence: {
            wikiPage: `openwiki/sonic-the-hedgehog/power-ups/${shield.id}.md`,
          },
        };
      }
    }

    // 2. Special Stage / Chaos Emerald: para completionist que completou Ato 1/2 sem Special Stage.
    if (state.profile === "completionist") {
      const missedEmeraldAct = [...state.completedLevels]
        .reverse()
        .find((levelId) => {
          if (state.secretExitsTaken.includes(levelId)) return false;
          const level = index.levels.find((l) => l.id === levelId);
          return level?.exits.some((e) => e.kind === "special-stage") ?? false;
        });
      if (missedEmeraldAct !== undefined) {
        return {
          source: "progression-advisor",
          profile: state.profile,
          message: `Em ${missedEmeraldAct}, junte 50+ Rings antes do fim do ato para abrir o anel gigante do Special Stage e buscar a Chaos Emerald.`,
          evidence: {
            wikiPage: `openwiki/sonic-the-hedgehog/levels/${missedEmeraldAct}.md`,
          },
        };
      }
    }

    // 3. Próxima Zona: primeira zona em ordem cujo Ato 3 (boss) ainda não foi concluído.
    const goal = nextGoalZone(index, state);
    if (goal !== undefined) {
      return {
        source: "progression-advisor",
        profile: state.profile,
        message: `Próximo objetivo: avançar pela zona ${goal.area} até o boss em ${goal.bossAct.name}.`,
        evidence: {
          wikiPage: `openwiki/sonic-the-hedgehog/areas/${goal.area}.md`,
        },
      };
    }

    return undefined;
  }
}
