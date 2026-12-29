# Spec · Sonic the Hedgehog (1991) no Game Copilot

## 1. Objetivo
Suportar **Sonic the Hedgehog (1991, Mega Drive)** como segundo jogo no Game Copilot (`openwiki/sonic-the-hedgehog/`), reutilizando o mesmo barramento, loader de conhecimento, serviços de aplicação e console, sem duplicar o motor de regras.

## 2. Escopo do MVP (3 Zonas)
Para manter a base enxuta e bem testada, cobrimos as 3 primeiras Zonas:
1. `green-hill-zone` — Green Hill Zone (Atos 1, 2 e 3 + Boss Dr. Eggman)
2. `marble-zone` — Marble Zone (Atos 1, 2 e 3 + Boss Dr. Eggman)
3. `spring-yard-zone` — Spring Yard Zone (Atos 1, 2 e 3 + Boss Dr. Eggman)

## 3. Contratos e Eventos
Os tópicos `game/#` permanecem os mesmos:
- `game/telemetry/area_entered` (`area`: slug da Zona, ex.: `green-hill-zone`)
- `game/telemetry/level_started` (`level`: slug do Ato, ex.: `green-hill-act-1`)
- `game/telemetry/level_completed` (`level`, `exit`: `"normal" | "special-stage"`, `durationMs`)
- `game/telemetry/inventory_opened` (`reason`: `"check" | "collect"` — coleta de rings/escudo/esmeralda)
- `game/telemetry/boss_engaged` (`boss`: `"eggman"`, `level`: Ato 3 da Zona)

## 4. Inferência de Perfil (`sonic-the-hedgehog`)
Após `BOOTSTRAP_EVENTS` (5 eventos):
- **speedrunner**: mediana de `durationMs` < `45_000` ms e nenhuma entrada em Special Stage (`exit === "special-stage"`). Sinais: `["mediana-rapida", "sem-special-stage"]`.
- **completionist**: ao menos 2 entradas em Special Stage (`exit === "special-stage"`) OU ao menos 4 coletas (`inventory_opened` com `reason: "collect"`). Sinais: `["special-stage", "coletas"]`.
- **casual**: demais casos. Sinais: `["sem-special-stage", "sem-pressa"]`.

## 5. Regras de Progressão (`ProgressionAdvisor`)
Ordem de prioridade das recomendações (sempre com `evidence.wikiPage` apontando para `openwiki/sonic-the-hedgehog/...`):
1. **Special Stage / Chaos Emerald**: se o jogador completou um Ato 1 ou Ato 2 com saída `"normal"` (sem entrar no Special Stage) e o perfil for `completionist` (ou ainda não visitou Special Stage na Zona), recomendar juntar 50+ Rings antes do anel gigante no fim do Ato.
2. **Boss (Dr. Eggman)**: se `bossEngaged` estiver ativo, recomendar o power-up/escudo e a tática básica para o boss da Zona (`openwiki/sonic-the-hedgehog/power-ups/shield.md` ou página do boss).
3. **Próxima Zona**: indicar a próxima Zona em ordem cujo Eggman ainda não foi derrotado (`openwiki/sonic-the-hedgehog/areas/<zone>.md`).

## 6. Non-goals (fora desta entrega)
- Zonas após Spring Yard (Labyrinth, Star Light, Scrap Brain, Final Zone).
- Contagem em tempo real de Rings, vidas ou pontuação.
- Adaptação do agente `WorldAdvisor` em Python (opcional / fora do escopo mínimo).

## 7. Tickets planejados
1. **Ticket 1**: Criar `docs/adr/0003-multi-game-strategy.md` e `docs/specs/sonic-1991.md` (este documento).
2. **Ticket 2**: Criar wiki `openwiki/sonic-the-hedgehog/` e validar com `npm run check:wiki`.
3. **Ticket 3**: Extrair interface `GameStrategy` no domínio e adaptar `PlayerProfiler`, `ProgressionAdvisor`, `KnowledgeLoader` e `AppModule` para selecionar o jogo por `gameSlug` (mantendo SMW 100% compatível).
4. **Ticket 4**: Implementar `SonicStrategy`, 3 fitas JSON (`casual`, `completionist`, `speedrunner`) em `src/game/fitas/sonic-the-hedgehog/` e suporte a `--game=` na demo.
5. **Ticket 5**: Testes unitários/integração do Sonic, atualização do `README.md` e validação completa.
