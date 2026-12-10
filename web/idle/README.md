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
node --test web/tests/shinobi-system.test.js web/tests/idle-engine.test.js
```

## Publicar

É um site estático. No Render, crie um Static Site apontando para este repositório,
com **Publish directory** `web/idle` e sem comando de build.

## Estrutura

- `index.html`, `css/style.css`: telas de criação, painel principal e árvore shuriken.
- `js/shinobi-system.js`: regras de pontos, árvore, criação e rank (lógica pura).
- `js/idle-engine.js`: missões, etapas, sagas e ranks (lógica pura).
- `js/app.js`: interface.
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
