# Narutibia Idle

Versão idle que roda só no navegador. Sem servidor, sem banco e sem conta:
o progresso fica na memória e some ao recarregar a página.

## Rodar localmente

```bash
python3 -m http.server 8090 --directory web/idle
# abra http://localhost:8090
```

## Testes

```bash
# um arquivo por vez (no Node 22, `node --test web/tests/` falha)
node --test web/tests/shinobi-system.test.js
node --test web/tests/idle-engine.test.js
node --test web/tests/combat-world-game.test.js
node --test web/tests/map-core.test.js
node --test web/tests/inventory-core.test.js
node --test web/tests/drop-core.test.js

# fumaça em DOM simulado (precisa de jsdom)
NODE_PATH=/caminho/node_modules node web/tests/app-smoke.js
```

## Publicar

É um site estático. No Render, crie um Static Site apontando para este repositório,
com **Publish directory** `web/idle` e sem comando de build.

## Estrutura

- `index.html`, `css/style.css`: telas de criação, painel principal, árvore shuriken e HUD de jogo.
- `js/shinobi-system.js`: regras de pontos, árvore, criação e rank (lógica pura).
- `js/idle-engine.js`: missões, etapas, sagas e ranks (lógica pura).
- `js/combat-core.js`: jogador e monstros (HP, ataque, fusões, maestria). PLACEHOLDER de números.
- `js/world-core.js`: NPCs, spawn de monstros e perseguição (BFS limitado).
- `js/game-core.js`: partida em Konoha: tick, caça automática, saque, morte e regeneração.
- `js/map-core.js`, `js/map-view.js`: mapa de Konoha (`data/world/z5.bin`) e desenho em canvas (tile 64 px).
- `js/inventory-core.js`, `js/drop-core.js`: mochila e tabela de saque.
- `js/shop-core.js`: loja (lógica pronta, ainda sem tela).
- `js/app.js`: interface, ligada ao GameCore.

## Controles (em Konoha)

WASD ou setas andam • H liga/desliga a caça • T fala com o NPC perto • F1/F2 usam as fusões ativas equipadas • 1–0 selecionam slot da mochila • + / − zoom.
- `assets/`: retratos provisórios gerados por IA.
- Lógica da árvore: `web/idle/js/shinobi-system.js`.

## Placeholders

Vilas, estilos, cores, tempos de etapa, número de etapas por saga, sagas por rank,
nomes de sagas e textos de missão. Todos marcados como `PLACEHOLDER` no código.

## Tabela de saque

- `data/drop-table.json`: regras, faixas, pesos por raridade, bônus de rank e os 106 itens do pool (todos com `itemId` do `items.xml`).
- `js/drop-core.js` (`DropCore`): sorteio conforme `TABELA-DE-SACUE.md` (seções 3, 5 e 6). Testes em `web/tests/drop-core.test.js`.
- `data/pool-itens.csv`: o mesmo pool em planilha, com a coluna `casamento` mostrando como cada `itemId` foi achado (`alias` = equivalente escolhido à mão).
- `web/tools/map-drop-table.py`: regera o JSON e o CSV a partir da tabela original e do `items.xml`. Os equivalentes ficam no dicionário `ALIASES`.
- `TABELA-DE-SACUE.md`: guia completo (regras, algoritmo, integração).
