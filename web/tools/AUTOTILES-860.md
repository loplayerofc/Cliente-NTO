# Autotiles e HUD Shinobi — base Tibia 8.60

## O que foi conectado

- O renderizador do mapa e do minimapa consulta os quatro vizinhos cardeais.
- Os vizinhos são considerados conectados quando pertencem à mesma família visual (grama, terra, pedra, água, madeira ou areia).
- O índice X/Y escolhe a variante correspondente do item Ground no DAT 8.60.
- O mapa não gera mais textura procedural. Quando não existe PNG extraído para um CID, usa apenas a cor técnica do minimapa/paleta até o asset local estar disponível.
- Colisão, bloqueios, flags, coordenadas e movimentação permanecem no MapCore/WorldCore, sem alteração.
- O HUD recebeu uma identidade ninja em preto, vermelho escuro e dourado, preservando IDs, controles e comportamento existentes do OTC.

## Seleção inicial

A seleção está em `web/idle/data/autotile-selection.json`. Ela prioriza os CIDs de terreno mais frequentes e as famílias que dão base a uma vila ninja: gramado, terra/caminhos, pedra, água, madeira e areia. O gerador cruza cada CID com o DAT real; não inventa sprite IDs.

## Gerar os PNGs locais

Na raiz do projeto, com o cliente 8.60 instalado localmente:

```bash
python web/tools/build-autotile-assets.py "OtClient 1.7/data/things/860/Tibia.dat" "OtClient 1.7/data/things/860/Tibia.spr"
```

O script:
1. valida/gera o índice Ground pelo parser DAT 8.60;
2. seleciona os sprite IDs declarados para cada CID;
3. extrai PNG RGBA 32×32 para `web/idle/assets/tiles-860/`;
4. gera `web/idle/data/sprite-manifest.json`.

Depois, abra a tela de jogo e aguarde o carregamento dos PNGs. O renderizador carrega os arquivos sob demanda.

## Licença e distribuição

Os PNGs extraídos do SPR são somente referências locais do cliente 8.60. Eles ficam ignorados pelo Git e não devem ser enviados ao repositório ou redistribuídos sem autorização do titular. O repositório mantém apenas o código, a seleção de CIDs e o procedimento de geração.

## Limite desta etapa

A seleção é uma primeira camada de autotile baseada nos padrões X/Y do DAT. Itens decorativos, paredes altas, árvores e objetos multi-tile exigem uma etapa separada de renderização em camadas e ordenação por profundidade; não são tratados como chão nesta etapa.
