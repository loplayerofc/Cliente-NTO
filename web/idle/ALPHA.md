# Narutibia Idle — Fase Alpha

Status: **versão teste**. O progresso não é salvo, e vilas, estilos, tempos,
nomes e visuais são provisórios.

## Objetivo da alpha

Provar o loop principal no navegador: criar o shinobi, deixar as missões
rodarem, acumular etapas, sagas e ranks, e gastar os pontos na árvore shuriken.

## Dentro do escopo

| Área | Entrega | Status |
| ---- | ------- | ------ |
| Criação | nome, vila, cabelo, olhos, cores; nível 8; spawn na town 12 | pronto |
| Progresso | missões → etapas → sagas → ranks (idle) | pronto |
| Árvore shuriken | maestria dos 5 elementos e 10 fusões | pronto |
| Retratos | 4 ranks (provisórios, IA) | pronto |
| HUD | barra de missão, contadores, registro | pronto |
| HUD reaproveitado | slots, estados, botões e fontes do cliente Tibia | copiado, ainda não usado |
| Ícones de itens | 850 ícones do site, com manifesto | copiado, ainda não usado |

## Fora do escopo da alpha

- Mapa e movimentação.
- Inventário e loja funcionais.
- Guarda-Roupa e acessórios.
- Combate.
- Salvamento e contas.
- Respec (sem moeda definida).
- Combos e itens.

## Critérios de aceite

1. A criação recusa dados inválidos e aceita dados válidos.
2. Com o tempo, a missão gera etapas, sagas e ranks, sem passar de Jounin.
3. Os pontos disponíveis batem com a fórmula `etapas + 2×sagas + 2×ranks`.
4. A árvore não deixa gastar mais pontos do que o disponível.
5. Uma fusão só desbloqueia com os dois elementos base em Mestre.
6. A lógica tem testes: `node --test web/tests/shinobi-system.test.js web/tests/idle-engine.test.js`.

## Próxima fase (beta)

- Usar os ícones de HUD e de itens reaproveitados.
- Mapa de Konoha, a partir de `web/client/data/world/`.
- Salvamento local.
