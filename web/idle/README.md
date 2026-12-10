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
