# Sprites reais do Tibia — CANCELADO

> **Status: cancelado** (decisão do usuário). Não usaremos as spritesheets do Tibia
> (`Tibia.spr`, atlas do `.spr`, ícones do site) como fonte de arte do jogo. A arte
> será nova; ver `web/SPRITES-NOVAS.md`. O conteúdo abaixo fica só como histórico.

Este documento registra o estado da integração de sprites reais no cliente web
e o que falta para concluí-la. A versão anterior deste trabalho não foi salva no
repositório; esta é a retomada a partir do branch base.

## Bloqueio: `Tibia.spr` é um ponteiro do Git LFS

```
OtClient 1.7/data/things/860/Tibia.spr   → 134 bytes (ponteiro LFS, não o binário)
  oid sha256:973e70e8e7e70090efe03183f39a94ed807d6304ac98b9e02ccc4967a204f319
  size 177390042  (≈ 177 MB)
```

O `.gitattributes` marca `*.spr` como `filter=lfs`. Sem `git-lfs` instalado (e
sem o objeto baixado), o arquivo não tem os sprites. Não é possível baixá-lo no
ambiente de desenvolvimento atual: o host de download do LFS
(`github-cloud.githubusercontent.com`) e `media.githubusercontent.com` não são
acessíveis.

Sem o `.spr`, não há como gerar o atlas de sprites do terreno nem dos itens.

### Alternativas avaliadas e descartadas

| Fonte | Por que não serve |
| ----- | ----------------- |
| `OLD/Tibia.pic` | Assinatura `0x4ae5c3d3`, formato de cliente antigo; não é o `.spr` 8.60 |
| `site Wonsr Close/layout/img/items/*.gif` | 850 ícones indexados pelo ID do item, mas só 11 dos 443 IDs de chão usados no mapa têm imagem |

## O que já está validado

- **`Tibia.dat` 8.60** (`OtClient 1.7/data/things/860/Tibia.dat`, 1,4 MB, íntegro,
  idêntico ao cópia em `OLD/`). Cabeçalho: `signature=0x4c2c7993`,
  `items=18285`, `outfits=1977`, `effects=1231`, `missiles=171`.
- **IDs de chão do mapa**: o recorte de Konoha (`web/idle/data/world/`) usa
  443 `clientId` distintos de chão (faixa 100–65533).
- **Gateway** (`web/gateway/server.js`) sobe em `0.0.0.0:8080` e responde:
  `/health`, `/api/config`, `/api/status`, páginas estáticas, `items.json`,
  `palette.json`, `world/meta.json`, `world/z5.bin`, e WebSocket `/ws` (ping/pong).
- Sintaxe de todos os `.js` do cliente, do gateway e dos extratores, e
  `extract_map.py` compila.

## Bug conhecido: `web/tools/parse-dat.js`

O cabeçalho é lido na ordem errada. O código trata o primeiro `u16` como
`spriteCount` e o segundo como `itemCount`, mas a ordem real do `Tibia.dat` é
`items, outfits, effects, missiles`. Resultado: só 1977 itens são percorridos
(de 18285) e apenas 40 cores de minimapa são extraídas, com valores suspeitos.

A correção do cabeçalho sozinha não basta: o laço de itens também depende da
tabela de atributos do 8.60, que não foi verificada. Por isso o código não foi
alterado. Para corrigir, é preciso (1) ler o cabeçalho com a ordem real e
(2) validar a tabela de atributos percorrendo todos os itens até o fim do
arquivo. O `dat.json` gerado pelo script não é usado pelo cliente.

## Próximos passos (quando o `.spr` estiver disponível)

1. Obter o binário real: `git lfs pull` na máquina do desenvolvedor (ou
   enviar `Tibia.spr` para o workspace).
2. Escrever `web/tools/build-sprites.js` para decodificar o `.spr` 8.60 e
   montar um atlas PNG (sem dependências externas) com um índice JSON
   `spriteId → (x, y)`.
3. Usar o `.dat` corrigido para mapear cada `clientId` aos seus `spriteIds`.
4. No cliente (`web/client/js/map.js`), desenhar o chão e os itens com
   `drawImage` a partir do atlas, mantendo a cor de terreno como fallback quando
   o sprite não existir.
5. Validar visualmente o atlas (PNG) e o render no navegador antes de commitar.
