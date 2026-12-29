import { type DynamicModule, Module } from "@nestjs/common";
import { GAME_STRATEGY } from "../../domain/game/game-strategy.js";
import { resolveGameStrategy } from "../../domain/game/game-registry.js";
import { EventBusModule } from "../event-bus/event-bus.module.js";
import { PlayerProfilerService } from "./player-profiler.service.js";

@Module({
  imports: [EventBusModule],
  providers: [
    PlayerProfilerService,
    {
      provide: GAME_STRATEGY,
      useFactory: () => resolveGameStrategy(),
    },
  ],
  exports: [PlayerProfilerService],
})
export class ProfilerModule {
  static forGame(gameSlug: string): DynamicModule {
    return {
      module: ProfilerModule,
      imports: [EventBusModule],
      providers: [
        PlayerProfilerService,
        {
          provide: GAME_STRATEGY,
          useFactory: () => resolveGameStrategy(gameSlug),
        },
      ],
      exports: [PlayerProfilerService],
    };
  }
}
