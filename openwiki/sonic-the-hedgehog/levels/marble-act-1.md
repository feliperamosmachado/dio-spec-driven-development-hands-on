---
title: "Marble Act 1"
type: "Referência"
---

# Marble Act 1

Primeiro ato de Marble Zone. Ruínas com blocos de pedra sobre lava; mantenha o ritmo nas plataformas móveis.

## Dados

```yaml
type: level
id: marble-act-1
name: Marble Act 1
area: marble-zone
kind: main
exits:
  - kind: normal
    goes-to: marble-act-2
  - kind: special-stage
    goes-to: marble-act-2
    requirement: 50-rings
prerequisites: [green-hill-act-3]
rewards: [chaos-emerald-chance]
boss: false
```
