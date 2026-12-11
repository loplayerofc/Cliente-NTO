# SPR estendido — inspeção local

O utilitário `extract-spr.py` foi criado para inspecionar o formato SPR estendido
usado pelo cliente fornecido, com cabeçalho de contagem e tabela de offsets de
32 bits. Ele não modifica o cliente e não adiciona sprites extraídos ao jogo.

## Uso

Na raiz do repositório:

```bash
python web/tools/extract-spr.py "OtClient 1.7/data/things/860/Tibia.spr"
python web/tools/extract-spr.py "OtClient 1.7/data/things/860/Tibia.spr" --validate-all
python web/tools/extract-spr.py "OtClient 1.7/data/things/860/Tibia.spr" --ids 86,3124,18285 --out "%TEMP%/spr-reference"
```

- Sem opções, mostra assinatura, contagem e tamanho da tabela.
- `--validate-all` verifica os registros RLE sem exportar todos os PNGs.
- `--ids` exporta somente os IDs pedidos em PNG RGBA 32×32 e cria `index.json`.
- Os arquivos exportados ficam na pasta local indicada por `--out`; não os copie
  para `web/idle/assets` nem os versione sem autorização do titular dos direitos.

## Validação do arquivo enviado

- Tamanho: 177.390.042 bytes.
- Assinatura SPR: `0x4c220594`.
- Contagem: 132.900 sprites.
- Offsets: 32 bits; início da área de dados em 531.608 bytes.
- A validação RLE completa do arquivo enviado passou para os 132.900 registros.
- Os pixels são reconstruídos em 32×32 com alpha real; a cor-chave magenta é
  metadado de transparência, não um fundo para o PNG exportado.

## Próxima etapa: DAT

O SPR agora está validado estruturalmente, mas isso não associa sozinho um
`clientId` do mapa a um `spriteId`. Essa relação precisa vir do DAT da mesma
versão. O script antigo `parse-dat.js` não deve ser usado para criar o manifesto:
ele interpreta o cabeçalho como apenas dois contadores e usa índices de atributos
que não correspondem ao formato 8.60. O parser DAT precisa ser atualizado e
validado contra todas as categorias antes de gerar qualquer mapeamento.
