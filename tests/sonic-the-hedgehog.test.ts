import "reflect-metadata";
import { readFileSync } from "node:fs";
import { Test } from "@nestjs/testing";
import { describe, expect, it } from "vitest";
import { AppModule } from "../src/app.module.js";
import { ProgressionAdvisorService } from "../src/application/advisor/progression-advisor.service.js";
import { PlayerProfilerService } from "../src/application/profiler/player-profiler.service.js";
import { GAME_TOPIC, type GameEvent } from "../src/domain/events/game-events.js";
import { resolveGameStrategy } from "../src/domain/game/game-registry.js";
import { SonicTheHedgehogStrategy } from "../src/domain/game/sonic-the-hedgehog.strategy.js";
import { parseFita, runPlaythrough } from "../src/game/playthrough-runner.js";
import { loadKnowledge } from "../src/infrastructure/knowledge/knowledge-loader.js";
import { EventBusDouble } from "./helpers/event-bus-double.js";

describe("Sonic the Hedgehog (GameStrategy + OpenWiki)", () => {
  it("carrega a wiki de sonic-the-hedgehog e compila AppModule.forGame", async () => {
    const index = loadKnowledge("sonic-the-hedgehog");
    expect(index.areas).toHaveLength(3);
    expect(index.levels).toHaveLength(9);
    expect(index.powerUps).toHaveLength(2);
    expect(index.bosses).toHaveLength(3);

    const moduleRef = await Test.createTestingModule({
      imports: [AppModule.forGame("sonic-the-hedgehog")],
    }).compile();
    expect(moduleRef.get(AppModule)).toBeInstanceOf(AppModule);
  });

  it("resolveGameStrategy retorna SonicTheHedgehogStrategy", () => {
    const strategy = resolveGameStrategy("sonic-the-hedgehog");
    expect(strategy).toBeInstanceOf(SonicTheHedgehogStrategy);
    expect(strategy.initialArea).toBe("green-hill-zone");
  });

  it("fita speedrunner: infere perfil speedrunner e recomenda próxima zona", async () => {
    const bus = new EventBusDouble();
    const strategy = new SonicTheHedgehogStrategy();
    const index = loadKnowledge("sonic-the-hedgehog");
    new PlayerProfilerService(bus, strategy);
    new ProgressionAdvisorService(bus, index, strategy);

    const profiles: string[] = [];
    const recs: { message: string; wikiPage: string }[] = [];
    bus.subscribe(GAME_TOPIC.profileChanged, (e) => profiles.push(e.data.profile));
    bus.subscribe(GAME_TOPIC.recommendations, (e) =>
      recs.push({ message: e.data.message, wikiPage: e.data.evidence.wikiPage }),
    );

    const json = readFileSync(
      "src/game/fitas/sonic-the-hedgehog/speedrunner.json",
      "utf8",
    );
    await runPlaythrough(parseFita(json), bus, { speed: 1000 });

    expect(profiles).toContain("speedrunner");
    expect(recs.some((r) => r.wikiPage.startsWith("openwiki/sonic-the-hedgehog/"))).toBe(true);
    expect(recs.some((r) => r.message.includes("marble-zone"))).toBe(true);
  });

  it("fita completionist: infere completionist e recomenda Special Stage (50+ Rings)", async () => {
    const bus = new EventBusDouble();
    const strategy = new SonicTheHedgehogStrategy();
    const index = loadKnowledge("sonic-the-hedgehog");
    new PlayerProfilerService(bus, strategy);
    new ProgressionAdvisorService(bus, index, strategy);

    const profiles: string[] = [];
    const recs: { message: string; wikiPage: string }[] = [];
    bus.subscribe(GAME_TOPIC.profileChanged, (e) => profiles.push(e.data.profile));
    bus.subscribe(GAME_TOPIC.recommendations, (e) =>
      recs.push({ message: e.data.message, wikiPage: e.data.evidence.wikiPage }),
    );

    const json = readFileSync(
      "src/game/fitas/sonic-the-hedgehog/completionist.json",
      "utf8",
    );
    await runPlaythrough(parseFita(json), bus, { speed: 1000 });

    expect(profiles).toContain("completionist");
    expect(recs.some((r) => r.message.includes("50+ Rings"))).toBe(true);
    expect(recs.some((r) => r.wikiPage === "openwiki/sonic-the-hedgehog/levels/marble-act-1.md")).toBe(true);
  });

  it("fita casual: infere casual e recomenda Shield ao engajar Eggman", async () => {
    const bus = new EventBusDouble();
    const strategy = new SonicTheHedgehogStrategy();
    const index = loadKnowledge("sonic-the-hedgehog");
    new PlayerProfilerService(bus, strategy);
    new ProgressionAdvisorService(bus, index, strategy);

    const profiles: string[] = [];
    const recs: { message: string; wikiPage: string }[] = [];
    bus.subscribe(GAME_TOPIC.profileChanged, (e) => profiles.push(e.data.profile));
    bus.subscribe(GAME_TOPIC.recommendations, (e) =>
      recs.push({ message: e.data.message, wikiPage: e.data.evidence.wikiPage }),
    );

    const json = readFileSync(
      "src/game/fitas/sonic-the-hedgehog/casual.json",
      "utf8",
    );
    await runPlaythrough(parseFita(json), bus, { speed: 1000 });

    expect(profiles).toContain("casual");
    expect(recs.some((r) => r.message.includes("Shield"))).toBe(true);
    expect(recs.some((r) => r.wikiPage === "openwiki/sonic-the-hedgehog/power-ups/shield.md")).toBe(true);
  });
});
