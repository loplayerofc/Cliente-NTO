# Narutibia — Etapa 1: renderizador de mundo

Branch: `feature/world-renderer-otc`. Base sincronizada com o `main` atual.

## Decisão de arte e fontes

- **PNG próprios Naruto** são a arte final do jogo: terrenos, autotiles, construções,
  personagens, monstros, NPCs e efeitos.
- **Tibia 8.60 / Tibia.spr** será usado como referência técnica auxiliar para
  estudar organização, IDs, dimensões e estrutura de sprites. Não substitui a
  identidade visual Naruto nem os PNGs próprios.
- A integração não deve depender do binário SPR em tempo de execução no navegador:
  a pipeline converte/organiza os dados para PNG/atlas e JSON.
- A decisão atual do usuário nesta branch passa a incluir o uso técnico do SPR,
  substituindo a anotação histórica de cancelamento em `web/SPRITES-PENDENTE.md`.

## Estado do repositório confirmado

- O mapa já tem dados binários por andar em `web/idle/data/world/`.
- O núcleo do mapa usa registros `clientId + flags`; colisões são determinadas
  pelos flags, não pela imagem.
- O renderizador atual usa `TileArt` procedural por `clientId`, com fallback
  para cor. O personagem já tem um pipeline de camadas; monstros/NPCs ainda
  aparecem como formas provisórias.
- O arquivo `OtClient 1.7/data/things/860/Tibia.spr` no GitHub é somente um
  ponteiro Git LFS: objeto de 177,390,042 bytes, SHA-256
  `973e70e8e7e70090efe03183f39a94ed807d6304ac98b9e02ccc4967a204f319`.
  O binário real ainda precisa ser baixado com Git LFS ou enviado pelo usuário.

## Implementação desta etapa

- `sprite-renderer.js` aceita atlas PNG ou PNG individual por `clientId`.
- `sprite-manifest.json` inicia vazio; nenhuma associação de ID foi presumida.
- `map-view.js` tenta PNG próprio primeiro, mantém `TileArt` procedural como
  segunda opção e a paleta de cor como fallback final.
- O minimapa também usa o manifesto, com suavização desligada para preservar pixels.
- Testes unitários cobrem normalização, lookup e ausência de sprite.

## Manifesto

```json
{
  "version": 1,
  "tileSize": 32,
  "atlas": "assets/world/terrain-atlas.png",
  "tiles": {
    "1234": { "sx": 0, "sy": 0, "sw": 32, "sh": 32 },
    "5678": {
      "src": "assets/world/tiles/stone-floor.png",
      "sw": 64, "sh": 64,
      "drawWidth": 32, "drawHeight": 32,
      "offsetX": 0, "offsetY": 0
    }
  }
}
```

- Chave = `clientId` do mapa.
- `atlas` é opcional; cada tile pode usar `src` próprio.
- `sx/sy/sw/sh` recortam o atlas; dimensões `draw*` e offsets controlam
  escala/ancoragem.
- Manifesto vazio até cada ID ser validado com imagem real.

## Próximas tarefas P0

1. Receber o objeto real `Tibia.spr` (ou executar `git lfs pull` localmente).
2. Conferir o formato 8.60 e validar o `Tibia.dat` antes de gerar qualquer
   associação `clientId → spriteId`.
3. Gerar atlas/PNG + índice JSON de forma reprodutível.
4. Priorizar os tiles de chão da região inicial de Konoha.
5. Produzir PNGs próprios para substituir terrenos e objetos sem arte adequada.
6. Testar as bordas/autotiles em mosaicos reais, sem declarar seamless sem teste.
7. Implementar camadas de objetos altos, paredes e construções multi-tile.
8. Substituir formas provisórias de jogador, monstros e NPCs por spritesheets.

## Critérios de aceite

- Tile sem PNG continua visível pelo fallback atual.
- Colisão continua independente da arte.
- IDs sem mapeamento não são inventados.
- PNG com alpha mantém transparência.
- Testes: `node --test web/tests/sprite-renderer.test.js web/tests/map-core.test.js`.
- Validar visualmente o mapa em navegador antes de marcar a etapa como concluída.
