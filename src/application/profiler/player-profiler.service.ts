import { Inject, Injectable, Optional } from "@nestjs/common";
import {
  GAME_TOPIC,
  type GameEvent,
  type PlayerProfile,
} from "../../domain/events/game-events.js";
import { EventBusService } from "../event-bus/event-bus.service.js";
import {
  observe,
  type ProfileResult,
} from "../../domain/profiler/infer-profile.js";
import {
  GAME_STRATEGY,
  type GameStrategy,
} from "../../domain/game/game-strategy.js";
import { SuperMarioWorldStrategy } from "../../domain/game/super-mario-world.strategy.js";

interface ProfileSnapshot {
  profile: PlayerProfile;
  confidence: number;
  signals: string[];
}

/**
 * Assina a telemetria no construtor, agrega os sinais da sessão e publica
 * `game/profile_changed` — na primeira inferência (após o bootstrap) e em
 * mudanças. As regras de inferência são puras (`domain/profiler`).
 */
@Injectable()
export class PlayerProfilerService {
  private readonly sessions = new Map<string, GameEvent[]>();
  private readonly inferred = new Map<string, ProfileSnapshot>();

  constructor(
    @Inject(EventBusService) private readonly bus: EventBusService,
    @Optional()
    @Inject(GAME_STRATEGY)
    private readonly strategy: GameStrategy = new SuperMarioWorldStrategy(),
  ) {
    this.bus.subscribe(GAME_TOPIC.areaEntered, (e) => this.onTelemetry(e));
    this.bus.subscribe(GAME_TOPIC.levelStarted, (e) => this.onTelemetry(e));
    this.bus.subscribe(GAME_TOPIC.levelCompleted, (e) => this.onTelemetry(e));
    this.bus.subscribe(GAME_TOPIC.inventoryOpened, (e) => this.onTelemetry(e));
    this.bus.subscribe(GAME_TOPIC.bossEngaged, (e) => this.onTelemetry(e));
  }

  onModuleInit(): void {
    this.bus.subscribe(GAME_TOPIC.areaEntered, (e) => this.onTelemetry(e));
    this.bus.subscribe(GAME_TOPIC.levelStarted, (e) => this.onTelemetry(e));
    this.bus.subscribe(GAME_TOPIC.levelCompleted, (e) => this.onTelemetry(e));
    this.bus.subscribe(GAME_TOPIC.inventoryOpened, (e) => this.onTelemetry(e));
    this.bus.subscribe(GAME_TOPIC.bossEngaged, (e) => this.onTelemetry(e));
  }

  private onTelemetry(event: GameEvent): void {
    const state = this.sessions.get(event.sessionId) ?? [];
    const next = observe(state, event);
    this.sessions.set(event.sessionId, next);

    const result: ProfileResult | undefined = this.strategy.inferProfile(next);
    if (!result) return;

    const previous = this.inferred.get(event.sessionId);
    if (previous?.profile === result.profile) return;

    const snapshot: ProfileSnapshot = {
      profile: result.profile,
      confidence: result.confidence,
      signals: result.signals,
    };
    this.inferred.set(event.sessionId, snapshot);
    this.bus.publish({
      type: GAME_TOPIC.profileChanged,
      sessionId: event.sessionId,
      ts: event.ts,
      data: snapshot,
    });
  }
}
