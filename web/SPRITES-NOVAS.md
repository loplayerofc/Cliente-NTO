# Sprites novas — o que precisa para o jogo (versão idle)

Este documento substitui, para a versão idle, o plano baseado nos assets do OtClient
(ver `ASSETS-NECESSARIOS.md`). Aqui a arte é **original**, criada do zero.
Os números abaixo saem dos dados reais do projeto (mapa, tabela de saque, HUD).

## 0. Decisões que travam a arte (preciso de resposta)

| # | Decisão | Opções | Recomendação |
|---|---|---|---|
| D1 | Estilo | pixel art · vetorial limpo · ilustrado | pixel art (combina com o mapa em grade e escala bem) |
| D2 | Câmera | topo (90°) · 3/4 | topo (90°), como o mapa atual |
| D3 | Tamanho base | 32 px · 48 px · 64 px | **32 px** (o mapa já usa 32 px por tile; zoom de 16 a 48 px) |
| D4 | Paleta | noite de Konoha (fria, com luzes quentes) · dia · cores livres | noite de Konoha, para combinar com a vinheta do mapa |
| D5 | Monstros e NPCs | entram nesta fase · só na fase de combate | fase de combate (hoje não há combate) |

## 1. Mapa (prioridade 1)

**Dados:** 801×801 tiles por andar, andares z4 a z8. São **218 tipos de tile** distintos (lista completa em
`web/idle/data/tiles-cid-lista.csv`, com ocorrências e andares).

**Atenção — bug encontrado:** só **70** desses tipos têm cor na paleta atual (`palette.json`).
Os outros **148** aparecem com uma cor de fallback, por isso o mapa atual parece genérico.
A nova arte resolve isso, mas o mapeamento cid → sprite precisa existir antes.

| Asset | Especificação | Quantidade | Prioridade |
|---|---|---|---|
| Tiles de terreno (grama, terra, caminho, água animada 4 frames, madeira, pedra, areia) | 32×32 PNG, com variações para não repetir | ~40 tipos base (+ variações) | P0 |
| Bordas e cantos (autotile) entre terrenos | 16 variações por par de terreno | ~16 por par; começar com 3 pares | P0 |
| Paredes, muros e portões de Konoha | 32×32 ou 32×64 | ~25 | P0 |
| Telhados e casas | 64×64 ou 96×96 (multi-tile) | ~12 | P0 |
| Árvores, flores, rochas, arbustos | 32×32 ou 64×64 com sombra | ~20 | P1 |
| Decoração (lanternas, barris, placas, bancos) | 32×32 | ~15 | P2 |
| Mapeamento cid → sprite | JSON `cid → nome do sprite` para os 218 tipos | 1 arquivo | P0 |
| Flag de passabilidade por sprite | JSON `nome → bloqueia` (o motor já usa o bit 0) | 1 arquivo | P0 |

**Como começar:** agrupar os 218 tipos em famílias visuais (ex.: "grama", "parede de madeira") e
desenhar uma família por vez. Eu gero o agrupamento inicial a partir do CSV, se você quiser.

## 2. Personagens (prioridade 1)

| Asset | Especificação | Quantidade | Prioridade |
|---|---|---|---|
| Corpo por rank (Aluno, Genin, Chunin, Jounin) | 32×32; 4 direções × 4 frames de andar | 4 × 16 = **64 frames** | P0 |
| Pose parada | 4 direções, 1 frame (pode reaproveitar o frame 1 do andar) | 4 por rank | P0 |
| Cabelo (camada) | mesma grade; em cinza para tingir pela cor escolhida | 3 estilos × 16 frames | P0 |
| Olhos (camada) | mesma grade; em cinza para tingir | 2 estilos × 16 frames | P0 |
| Retratos (painel do personagem) | 256×256, fundo transparente | 4 (os provisórios já existem) | P0 |
| Roupas do Guarda-Roupa | camadas por slot (cabeça, corpo, pernas, pés) | a definir | P1 |

Observação: o personagem atual é um círculo colorido por rank. Quando os sprites entrarem,
o círculo sai e as camadas (corpo, cabelo, olhos) são desenhadas na ordem correta.

## 3. Itens e inventário (prioridade 1)

| Asset | Especificação | Quantidade | Prioridade |
|---|---|---|---|
| Ícones dos itens da tabela de saque | 32×32 PNG | **104 ids únicos** (a tabela tem 106 entradas; os ids repetidos são 2) | P0 |
| Ícones de itens que a revisão pediu e ainda não têm imagem | 32×32 PNG | **21 ids** (ver `web/idle/data/REVISAO-APLICADA.md`); opcional, só se as trocas forem aceitas | P1 |
| Molduras de raridade (comum, incomum, raro, épico, lendário) | 32×32 | 5 (hoje há 4: falta a do incomum) | P0 |
| Moedas (ouro e Premium Points) | 32×32 | 2 | P0 |
| Ícones de categoria | arma, armadura, acessório, consumível, material, ferramenta, jutsu, tesouro | 8 | P1 |

**Total: 104 ícones para o pool atual, mais até 21 se as trocas da revisão forem aceitas (até 125).**
Com a arte nova, a tabela de saque deixa de depender dos ícones antigos.

## 4. HUD (prioridade 1)

| Asset | Especificação | Quantidade |
|---|---|---|
| Moldura dos painéis (9-slice, tema escuro) | PNG com cantos e bordas | 1 conjunto |
| Barras (etapa, saga, rank, e vida/chakra quando houver combate) | 256×24, com borda e preenchimento | 5 |
| Botões do topo (mochila, árvore, missões, zoom, sair, configurações) | 32×32 | 8 |
| Botões de modo (HUNT, TARGET, SEGUIR) | círculo 56×56, em estados ligado e desligado | 6 |
| Slot da barra de ação | 46×46 | 1 (o atual é do OtClient) |
| Moldura do chat e do minimapa | 9-slice | 2 |
| Badges de rank | 32×32 | 4 |
| Ícones dos cinco elementos (Fogo, Água, Vento, Terra, Raio) | 64×64 | 5 |
| Tema da árvore shuriken (hub, braços, nós) | 64×64 e 128×128 | ~25 |

## 5. Monstros e NPCs (só se D5 = agora)

Se entrarem nesta fase: 4 a 6 monstros por região (4 direções × 2 frames), 5 NPCs de Konoha (4 direções),
e um efeito de dano (4 frames, 32×32). Se ficarem para a fase de combate, não é preciso fazer nada agora.

## 6. Formato de entrega

- PNG com canal alfa; uma pasta por categoria (`tiles/`, `personagem/`, `itens/`, `hud/`).
- Nomes em minúsculas, sem espaço: `tile-grama-01.png`, `corpo-aluno-frame1.png`, `item-7588.png`.
- Atlas com JSON de índice quando passar de 40 imagens por categoria.
- Paleta única para o jogo inteiro (se fizer sentido, eu gero a lista de cores a partir de uma amostra).

## 7. O que eu faço enquanto a arte não chega

1. Corrigir o mapeamento de cores do mapa para os 148 tipos sem cor, para o mapa não parecer genérico.
2. Agrupar os 218 tipos em famílias visuais, para a ordem de desenho ficar clara.
3. Preparar o motor para ler os atlas (sprites) e cair para a cor atual se um sprite faltar.
4. Montar o sistema de camadas do personagem (corpo, cabelo, olhos), pronto para receber os PNGs.
5. Revisar bugs, sistemas e ajustes de mapa e personagem, como você pediu.
