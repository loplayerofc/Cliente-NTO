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
- `js/map-core.js`, `js/map-view.js`: mapa de Konoha (`data/world/z7.bin`, andar de caminhada) e desenho em canvas (tile 64 px).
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

## Ajuste ao vivo e simulação

- Rodar com recarga automática: `node web/tools/dev-server.js --port 8090 --host 0.0.0.0`, e abrir `/?dev=1`. Ao salvar um arquivo, a página recarrega e mantém o personagem e a mochila (a posição volta ao spawn).
- Painel DEV (botão no canto ou F10): aba **Ajustes** (valores de `js/tuning-params.js` com prévia de 10 min; **Salvar no arquivo** grava `data/tuning.json`, só com o que difere do padrão), **Simulação**, **Partida** (números ao vivo) e **Erros**.
- Sem o servidor de desenvolvimento, o painel funciona mas não salva nem recarrega.
- Simulação pelo terminal: `node web/tools/sim-idle.js --minutes 20 --seeds 1,2,3` (aplica `data/tuning.json`; use `--no-tuning` para ignorar, `--json` para saída estruturada). Sai com código 1 se houver violação de invariante.
- Monstros e spawns: o jogador só nasce e caça dentro da área conectada do mapa (`MapCore.components`), para não ficar preso em bolsões fechados (o andar 5 é quase todo vazio). Um monstro só nasce se o jogador achar caminho até ele, então muros longos não geram monstros inalcançáveis.
- Testes novos: `spawn-reachable.test.js`, `tuning-params.test.js`; smoke de desenvolvimento: `NODE_PATH=... node web/tests/dev-smoke.js`.

## Personagem (aparência, 64 px, sem cliente OT)

- Catálogo: `data/personagem/catalogo.json` (cabelos, paleta de cabelo em hex, addons dos slots 1 e 2).
- Imagens: `assets/personagem/`. Cabelo em tons de cinza, tingido pela cor escolhida (multiplicação no canvas).
  Addons são coloridos e não são tingidos.
- Para acrescentar um cabelo ou addon: inclua a entrada no catálogo e o PNG 64×64. Não é preciso mudar código.
- Addons com `custo: 0` são gratuitos e podem ser escolhidos na criação. Addon pago só se compra depois.
- Lógica e validação: `js/personagem-core.js` (testes em `tests/personagem-core.test.js`).
- Ainda sem arte: corpo por rank (o círculo colorido segue como corpo provisório) e olhos (paleta antiga 0–132).
- Corpo por rank: `corpos` no catálogo (`aluno`, `genin`, `chunin`, `jounin`), PNG 64×64 em `assets/personagem/corpo-<rank>.png`.
  Proporção padrão (cabeça de cerca de 16 px). Só a pose parada, de frente, 1 frame.
- Cabelo e addons são desenhados para a caixa da cabeça: cabelo x 22–42, y 0–26; faixa x 22–42, y 5–11; máscara x 25–39, y 12–19.
- Pendente: direções (4) e frames de andar.
- Olhos: `olhos` (2 estilos) e `coresOlhos` (6 cores hex) no catálogo. Não são PNG: cada estilo é uma lista de pixels
  do quadro 64×64, pintada na cor escolhida. O rosto tem cerca de 16 px, então os estilos diferem só por 1–2 px.
