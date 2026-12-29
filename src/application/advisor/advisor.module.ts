import { type DynamicModule, Module } from "@nestjs/common";
import { EventBusModule } from "../event-bus/event-bus.module.js";
import { KNOWLEDGE_INDEX } from "../../domain/knowledge/knowledge-index.js";
import { GAME_STRATEGY } from "../../domain/game/game-strategy.js";
import { resolveGameStrategy } from "../../domain/game/game-registry.js";
import { loadKnowledge } from "../../infrastructure/knowledge/knowledge-loader.js";
import { ProgressionAdvisorService } from "./progression-advisor.service.js";

/**
 * O advisor de progressão: assina a telemetria e o perfil, consulta o
 * KnowledgeIndex (carregado da wiki no boot) e publica recomendações.
 */
@Module({
  imports: [EventBusModule],
  providers: [
    ProgressionAdvisorService,
    {
      provide: GAME_STRATEGY,
      useFactory: () => resolveGameStrategy(),
    },
    {
      provide: KNOWLEDGE_INDEX,
      useFactory: () => loadKnowledge(resolveGameStrategy().gameSlug),
    },
  ],
  exports: [ProgressionAdvisorService],
})
export class AdvisorModule {
  static forGame(gameSlug: string): DynamicModule {
    return {
      module: AdvisorModule,
      imports: [EventBusModule],
      providers: [
        ProgressionAdvisorService,
        {
          provide: GAME_STRATEGY,
          useFactory: () => resolveGameStrategy(gameSlug),
        },
        {
          provide: KNOWLEDGE_INDEX,
          useFactory: () => loadKnowledge(gameSlug),
        },
      ],
      exports: [ProgressionAdvisorService],
    };
  }
}
