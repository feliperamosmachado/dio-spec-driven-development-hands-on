# ADR-0003 — Separação do motor de regras por jogo (`GameStrategy`)

- **Status**: aceito
- **Data**: dez/2026
- **Contexto**: Evolução do Game Copilot para suportar um segundo jogo (`sonic-the-hedgehog`) ao lado de `super-mario-world`.

## Contexto

Na versão inicial (`v0.8`), o motor determinístico acoplava diretamente regras e vocabulário do Super Mario World:
- `emptyWorldState` iniciava `currentArea` em `"yoshis-island"`.
- `infer-profile.ts` usava thresholds fixos de SMW (`SPEED_MEDIAN_MS = 60_000`, `exit !== "normal"`).
- `progression-rules.ts` codificava regras específicas de SMW (loop da Forest of Illusion, `star-road`, power-up `"castelos"` e caminhos `openwiki/super-mario-world/...`).

Duplicar `PlayerProfilerService`, `ProgressionAdvisorService` ou o barramento para um segundo jogo violaria o princípio de não duplicar o motor.

## Decisão

1. **Interface `GameStrategy` no domínio** (`src/domain/game/game-strategy.ts`):
   - `gameSlug: string`
   - `initialArea: string`
   - `inferProfile(events: readonly GameEvent[]): ProfileResult | undefined`
   - `recommend(index: KnowledgeIndex, state: PlayerWorldState): ProgressionRecommendation | undefined`
2. **Camada comum inalterada**:
   - `EventBusService` / `MqttEventBus`, `PlayerProfilerService`, `ProgressionAdvisorService`, `KnowledgeLoader`, `PlaythroughRunner` e `ConsoleUI` passam a depender apenas do contrato `GameStrategy` e de `KnowledgeIndex`.
3. **Estratégias por jogo**:
   - `SuperMarioWorldStrategy` preserva integralmente o comportamento e os testes existentes de SMW.
   - `SonicTheHedgehogStrategy` implementa os thresholds de tempo/Special Stage e regras de progressão das Zonas do Sonic.
4. **Seleção do jogo**:
   - Via `GAME_SLUG` (ou argumento `--game=<slug>` na CLI da demo), com default `"super-mario-world"` para retrocompatibilidade.
5. **Wiki por jogo**:
   - Cada jogo vive em `openwiki/<game-slug>/` e o `scripts/check-wiki.mjs` valida todas as pastas de jogos presentes em `openwiki/`.

## Consequências

- **Positivas**: adicionar um terceiro jogo exige apenas uma nova pasta em `openwiki/<game-slug>/` e uma nova implementação de `GameStrategy`, sem tocar nos serviços de aplicação nem no transporte MQTT.
- **Negativas**: `AreaId` e `ExitKind` em `game-events.ts` passam a aceitar strings/tipos mais abrangentes para não travar novos jogos em uniões literais exclusivas de SMW.
