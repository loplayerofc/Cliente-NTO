# Parser Tibia.dat 8.60 estendido

O parser anterior assumia somente dois contadores de 16 bits e sprites de 16 bits.
Isso não corresponde ao arquivo 8.60 estendido usado neste projeto.

## Formato validado

- Assinatura: u32.
- Quatro contagens u16: itens, criaturas, efeitos e projéteis; cada valor é armazenado como quantidade menos um.
- IDs iniciais: itens começam em 100; demais categorias começam em 1.
- Atributos terminam em `0xFF`; payloads tipados seguem a tabela 8.60 do OTClient.
- Dimensões, camadas, padrões e fases precedem os índices de sprite u32.
- Criaturas deste arquivo usam o layout clássico sem frame-group adicional.

## Uso

```bash
node web/tools/parse-dat-860.js "OtClient 1.7/data/things/860/Tibia.dat"
node web/tests/parse-dat-860.test.js
```

A saída padrão é `web/idle/data/dat-860-index.json`, um índice compacto dos itens
com atributo Ground. Cada entrada contém clientId, spriteIds, dimensões, fases,
velocidade de chão e atributos relevantes para colisão.

## Resultado do arquivo recebido

- Assinatura: `0x4c2c7993`.
- Itens: 18.186; criaturas: 1.977; efeitos: 1.231; projéteis: 171.
- 1.400.414 bytes consumidos exatamente, sem bytes sobrando.
- 1.459 itens possuem atributo Ground.
- Os índices de sprite são u32 e alcançam o intervalo do SPR estendido.

O parser não exporta nem redistribui arte do cliente. O índice contém somente
metadados e referências numéricas para uso técnico. O próximo passo é cruzar
esses IDs com os CIDs presentes no mapa e selecionar os PNGs autorais que irão
substituir os placeholders visuais.

## Validação executada no arquivo real

Arquivo enviado pelo usuário: 1.400.414 bytes, assinatura `0x4c2c7993`.
A leitura integral terminou exatamente no byte 1.400.414, sem sobras nem
truncamentos. Contagens lidas (após aplicar o deslocamento do formato):
18.186 itens, 1.977 criaturas, 1.231 efeitos e 171 projéteis. Foram identificados
1.459 itens com atributo Ground.

Conferência de amostras contra os CIDs mais frequentes do mapa:
- CID 101: Ground speed 500; sprite IDs começam em 12508.
- CID 103: Ground speed 110; sprite IDs começam em 12512.
- CID 4515: Ground speed 150; sprite IDs 10848, 10842, 10845...
- CID 4609: 6 fases de animação; sprite IDs 10850–10855.
- CID 13278: 4 fases de animação; sprite IDs começam em 76466.
- CID 65277: fora do intervalo do DAT (máximo 18285); deve ser tratado como CID inválido e não exportado.

Teste automatizado: `node web/tests/parse-dat-860.test.js`.
## Conferência dos CIDs do mapa

Depois de gerar `tiles-cid-lista.csv`, execute:

```bash
node web/tools/validate-map-cids.js
node web/tests/validate-map-cids.test.js
```

O relatório classifica cada CID em:
- Ground válido no DAT: traz os sprite IDs e as propriedades do chão.
- CID inválido: não existe no intervalo de itens do DAT.
- Item não Ground: existe, mas não possui atributo de terreno.

O relatório não inventa sprite IDs e não altera o mapa. CIDs inválidos precisam ser
corrigidos na origem dos dados do mundo antes de qualquer renderização.
