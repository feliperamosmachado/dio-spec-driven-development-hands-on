# Game Copilot

Assistente de gameplay: **telemetria de gameplay → barramento de eventos → motor de regras determinístico → recomendações no console**. Desenvolvido em estágios, um por ticket, cada um passando pelo ciclo das Skills do Matt Pocock (`@grill-with-docs` → `@to-spec` → `@to-tickets` → `@implement`/`@tdd`/`@code-review` → `@retro`).

> Curso: [Spec-Driven Development (DIO)](https://github.com/thpoiani/dio-spec-driven-development) · Slides desta aula: [Spec-Driven Development: da spec ao produto](https://thpoiani.github.io/dio-spec-driven-development-hands-on/).

## Como executar

Requisitos: **Node 22+**, npm e **Podman com `podman compose`** (broker MQTT na porta 1883).

```bash
npm install
```

### Demo (o momento canônico)

O comando sobe o EMQX, espera o MQTTX CLI confirmar a subscrição em `game/#`, publica a fita no broker e imprime as recomendações no console enquanto os eventos aparecem no MQTTX — tudo sem comandos extras:

```bash
npm run demo
```

Uma fita específica, acelerada (o recomendado para ver o loop do casual na Forest of Illusion):

```bash
npm run demo -- fita=casual speed=2
```

Para rodar a demo com o segundo jogo (**Sonic the Hedgehog**):

```bash
npm run demo -- --game=sonic-the-hedgehog --fita=casual --speed=2
npm run demo -- --game=sonic-the-hedgehog --fita=completionist --speed=2
npm run demo -- --game=sonic-the-hedgehog --fita=speedrunner --speed=2
```

O broker também pode ser controlado à parte:

```bash
npm run broker:up     # podman compose up -d
npm run broker:down   # podman compose down
```

### App Nest

Microserviço MQTT puro (sem HTTP); exige broker já rodando:

```bash
npm run broker:up
npm start
```

A URL do broker é configurável por `MQTT_URL` (padrão: `mqtt://127.0.0.1:1883`). O broker é stock, sem usuário/senha — somente a porta 1883 é publicada. Ver [ADR-0001](./docs/adr/0001-mqtt-emqx.md).

### Qualidade

```bash
npm test             # suíte (vitest)
npm run test:watch   # suíte em watch
npm run typecheck    # tsc --noEmit
npm run check:wiki   # valida o schema da wiki OpenWiki
```

### Wiki visual (grafo do conhecimento)

A base de conhecimento (`openwiki/`) pode ser explorada como grafo interativo com leitor Markdown lado a lado:

```bash
npm install -g openwiki   # CLI (uma vez; Node 22.22+)
openwiki visualize        # abre o navegador (loopback, padrão porta 4321)
```

O grafo é construído dos links Markdown entre as páginas (`## Conexões` em cada conceito) e atualiza ao vivo conforme a wiki é editada. Opções úteis:

```bash
openwiki visualize --port 4400 --no-open    # porta específica, sem abrir o browser
openwiki visualize openwiki --export site/graph   # export estático (hospedável)
```

## O que roda hoje (`v0.8`)

| Componente | O que faz |
|---|---|
| **MqttEventBus** | contrato `EventBusService` sobre `@nestjs/microservices`: `ClientProxy.emit` com QoS 1, ponte `@EventPattern('game/#')`, `drain()` com ack antes de fechar |
| **EMQX + MQTTX CLI** | broker local sem credenciais (`compose.yaml`) e observador aberto automaticamente pela demo |
| **PlayerProfiler** | infere o perfil (`casual`, `completionist`, `speedrunner`) pela agregação dos eventos com timestamps |
| **ProgressionAdvisor** | gating (o loop da Forest of Illusion), power-up por contexto, objetivo da área — com `source` e `evidence` da wiki |
| **knowledge-loader** | wiki OpenWiki (OKF) → `KnowledgeIndex`, fail fast por arquivo/campo |
| **WorldAdvisor** | agente Python separado: assina `game/profile_changed`, lê a prosa da wiki via MCP e publica dica em pt-BR com `evidence.wikiPage` real — [como rodar](./agents/world-advisor/README.md) |
| **Console UI** | imprime perfis e recomendações com a origem e a evidência |

O contrato de eventos (7 tópicos, payloads tipados) está em `src/domain/events/game-events.ts` e documentado no [ARCHITECTURE.md](./ARCHITECTURE.md).

## Estrutura

```text
src/
├── domain/          # puro, sem Nest: tipos de evento, regras do profiler, KnowledgeIndex
├── application/     # serviços Nest: EventBus, profiler, advisor
├── infrastructure/  # adapters: knowledge-loader + mqtt (config e lifecycle do broker)
├── presentation/    # console-ui
└── game/            # fitas de playthrough (JSON), runner e demo
```

O transporte in-memory (`@nestjs/event-emitter`) foi removido; os testes usam um double síncrono do contrato em `tests/helpers/`.

## Segundo jogo: Sonic the Hedgehog (1991)

O Game Copilot foi evoluído para suportar **Sonic the Hedgehog (1991)** em `openwiki/sonic-the-hedgehog/` ao lado do **Super Mario World**, sem duplicar o motor de regras.

### Decisões da Spec ([docs/specs/sonic-1991.md](./docs/specs/sonic-1991.md))
- **Escopo do MVP**: 3 Zonas iniciais (`green-hill-zone`, `marble-zone`, `spring-yard-zone`), cada uma com Atos 1, 2 e 3 + Boss do Dr. Eggman.
- **Perfis**:
  - `speedrunner`: mediana < 45s e sem entradas em Special Stage.
  - `completionist`: 2+ entradas em Special Stage (`exit: "special-stage"`) ou 4+ coletas.
  - `casual`: ritmo normal, sem foco em Special Stages.
- **Recomendações**: prioridade para Shield ao engajar o Dr. Eggman no Ato 3, dica de 50+ Rings para Special Stage (Chaos Emerald) no perfil `completionist`, e próxima Zona na ordem.
- **Fora do escopo (Non-goals)**: Zonas após Spring Yard (Labyrinth, Star Light, Scrap Brain, Final Zone), contagem em tempo real de Rings/vidas/pontos e adaptação do `WorldAdvisor` em Python.

### Como o motor separa o comum do específico ([ADR-0003](./docs/adr/0003-multi-game-strategy.md))
- **Comum (Motor)**: `EventBusService`/`MqttEventBus`, `KnowledgeLoader`, `PlayerProfilerService`, `ProgressionAdvisorService`, `PlaythroughRunner` e `ConsoleUI`.
- **Específico de cada jogo**: interface `GameStrategy` (`src/domain/game/game-strategy.ts`) implementada por `SuperMarioWorldStrategy` e `SonicTheHedgehogStrategy`, selecionada via `AppModule.forGame(gameSlug)` / `GAME_SLUG` / `--game=`.

## Documentação

| Documento | Conteúdo |
|---|---|
| [SCOPE.md](./SCOPE.md) | Escopo, decisões, non-goals, estágios |
| [ARCHITECTURE.md](./ARCHITECTURE.md) | Arquitetura, componentes, contratos (eventos, perfis), fitas de demo |
| [GLOSSARY.md](./GLOSSARY.md) | Vocabulário canônico e lista de *Avoid* (naming) |
| [ADR-0001](./docs/adr/0001-mqtt-emqx.md) | Decisão do transporte MQTT/EMQX |
| [ADR-0003](./docs/adr/0003-multi-game-strategy.md) | Separação do motor de regras por jogo (`GameStrategy`) |
| [Spec do Sonic](./docs/specs/sonic-1991.md) | Spec do segundo jogo (Sonic the Hedgehog 1991) |
| [slides/outline.md](./slides/outline.md) | Esqueleto da apresentação (skill dio-slides) |
| [AGENTS.md](./AGENTS.md) | Guia para sessões de agente: estado, fluxo, decisões vinculantes |

## Como acompanhar

- **Issues**: specs e tickets de cada estágio (issue-pai + sub-issues com dependências nativas) — labels `ready-for-agent` / `ready-for-human`.
- **Pull Requests**: um PR por ticket, merged em ordem — os PRs merged são a evolução do projeto (as branches são removidas após o merge).
- **Wiki**: `openwiki/` (OpenWiki, formato OKF) — a base de conhecimento do mundo do jogo (Super Mario World).
