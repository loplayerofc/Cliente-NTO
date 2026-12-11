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
