# Camadas de objetos do mapa

O extrator preserva o formato legado `z<z>.bin` e grava os itens adicionais de cada tile em um arquivo lateral `z<z>.objects.bin`. Isso permite migrar a renderização em etapas sem invalidar o cliente atual.

## Formato NTOB v1

Todos os inteiros são little-endian.

| Offset | Tipo | Campo |
|---:|---|---|
| 0 | 4 bytes | Assinatura ASCII `NTOB` |
| 4 | u16 | Versão: `1` |
| 6 | u16 | Tamanho do registro: `10` |
| 8 | u32 | x0 |
| 12 | u32 | y0 |
| 16 | u32 | largura |
| 20 | u32 | altura |
| 24 | u32 | quantidade de objetos |

Após o cabeçalho, cada registro de 10 bytes contém:

| Offset relativo | Tipo | Campo |
|---:|---|---|
| 0 | u32 | índice linear do tile: `(y-y0)*width+(x-x0)` |
| 4 | u16 | serverId original do OTBM |
| 6 | u16 | clientId resolvido em `items.json`; zero quando ainda não mapeado |
| 8 | u16 | flags do objeto: bit 0 bloqueante, bit 1 líquido |

Os registros mantêm a ordem em que os itens aparecem no OTBM. Objetos sem entrada em `items.json` não são descartados: seu `serverId` continua disponível para mapeamento posterior.

## Regeneração

A execução do extrator continua usando o mesmo comando e os mesmos argumentos de antes. Para cada andar selecionado, ele atualiza o arquivo legado e cria também o arquivo lateral de objetos. O cliente lê `z<z>.bin` para o chão e, quando disponível, `z<z>.objects.bin` para desenhar os objetos empilhados. Mapas antigos continuam funcionando sem o sidecar.

## API e renderização do cliente

`MapCore.parseObjects(buffer, region)` valida assinatura, versão, tamanho e dimensões. O retorno agrupa os objetos por índice de tile. `MapCore.objectsAt(objects, region, x, y)` consulta a pilha preservando a ordem original.

`app.js` carrega o sidecar de forma opcional. `SpriteRenderer` usa `sprite-manifest.json` para desenhar as células 32×32 de cada item, respeitando largura, altura e camadas do DAT. Objetos maiores que um tile são ancorados pelo canto inferior direito e podem começar fora da área visível; o `MapView` amplia a área de leitura para incluí-los.

## Compatibilidade e segurança

- Não modifica a lógica de caminhada nem os flags agregados do mapa legado.
- Não substitui nem remove os arquivos `z<z>.bin`.
- Não inventa clientIds para itens desconhecidos.
- O parser rejeita arquivos truncados, regiões incompatíveis e índices fora dos limites.
- Itens sem clientId resolvido são preservados no sidecar, mas não são desenhados até serem mapeados.
