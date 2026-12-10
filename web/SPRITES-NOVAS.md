# Sprites novas — o que precisa para o jogo (versão idle)

Este documento substitui, para a versão idle, o plano baseado nos assets do OtClient
(ver `ASSETS-NECESSARIOS.md`). Aqui a arte é **original**, criada do zero.
Os números abaixo saem dos dados reais do projeto (mapa, tabela de saque, HUD).

## 0. Decisões de arte (respondidas pelo usuário)

**Pipeline de sprites do `.spr` / atlas do Tibia: cancelada.** As spritesheets existentes só são
usadas onde já estão prontas (ver `web/ASSETS-NECESSARIOS.md`, política de reaproveitamento).

| # | Decisão | Escolha |
|---|---|---|
| D1 | Estilo | **Pixel art** |
| D2 | Câmera | Topo (90°), como o mapa atual |
| D3 | Tamanho base | **64 px** por tile e por personagem |
| D4 | Paleta | **Noite de Konoha** (fria, com luzes quentes) |
| D5 | Monstros e NPCs | **Entram nesta fase** |

**Aplicado:** `map-view.js` agora usa `TILE = 64` (padrão), com zoom de 32 a 96 px (passo de 8).
O campo de visão mostra menos tiles por tela. Os sprites ainda não existem, então o mapa
continua desenhado com cores da paleta, só na nova escala.

## 1. Mapa (prioridade 1)

**Dados:** 801×801 tiles por andar, andares z4 a z8. São **218 tipos de tile** distintos (lista completa em
`web/idle/data/tiles-cid-lista.csv`, com ocorrências e andares).

**Atenção — bug encontrado:** só **70** desses tipos têm cor na paleta atual (`palette.json`).
Os outros **148** aparecem com uma cor de fallback, por isso o mapa atual parece genérico.
A nova arte resolve isso, mas o mapeamento cid → sprite precisa existir antes.

| Asset | Especificação | Quantidade | Prioridade |
|---|---|---|---|
| Tiles de terreno (grama, terra, caminho, água animada 4 frames, madeira, pedra, areia) | 64×64 PNG, com variações para não repetir | ~40 tipos base (+ variações) | P0 |
| Bordas e cantos (autotile) entre terrenos | 16 variações por par de terreno | ~16 por par; começar com 3 pares | P0 |
| Paredes, muros e portões de Konoha | 64×64 ou 64×128 | ~25 | P0 |
| Telhados e casas | 128×128 ou 192×192 (multi-tile) | ~12 | P0 |
| Árvores, flores, rochas, arbustos | 64×64 ou 128×128 com sombra | ~20 | P1 |
| Decoração (lanternas, barris, placas, bancos) | 64×64 | ~15 | P2 |
| Mapeamento cid → sprite | JSON `cid → nome do sprite` para os 218 tipos | 1 arquivo | P0 |
| Flag de passabilidade por sprite | JSON `nome → bloqueia` (o motor já usa o bit 0) | 1 arquivo | P0 |

**Como começar:** agrupar os 218 tipos em famílias visuais (ex.: "grama", "parede de madeira") e
desenhar uma família por vez. Eu gero o agrupamento inicial a partir do CSV, se você quiser.

## 2. Personagens (prioridade 1)

| Asset | Especificação | Quantidade | Prioridade |
|---|---|---|---|
| Corpo por rank (Aluno, Genin, Chunin, Jounin) | 64×64; 4 direções × 4 frames de andar | 4 × 16 = **64 frames** | P0 |
| Pose parada | 4 direções, 1 frame (pode reaproveitar o frame 1 do andar) | 4 por rank | P0 |
| Cabelo (camada) | mesma grade; em cinza para tingir pela cor escolhida | 3 estilos × 16 frames | P0 |
| Olhos (camada) | mesma grade; em cinza para tingir | 2 estilos × 16 frames | P0 |
| Retratos (painel do personagem) | 256×256, fundo transparente | 4 (os provisórios já existem) | P0 |
| Roupas do Guarda-Roupa | camadas por slot (cabeça, corpo, pernas, pés) | a definir | P1 |

Observação: o personagem atual é um círculo colorido por rank. Quando os sprites entrarem,
o círculo sai e as camadas (corpo, cabelo, olhos) são desenhadas na ordem correta.

## 3. Itens e inventário (prioridade 1)

**Reaproveitamento:** os 106 itens do pool de saque já têm ícone e ID distinto
(`web/idle/data/drop-table.json`). Como estão prontos para uso, continuam em uso. Nenhum ícone de
item precisa ser criado para o pool atual. Ícones novos só entram se você pedir a troca de arte.

| Asset | Especificação | Quantidade | Prioridade |
|---|---|---|---|
| Ícones dos itens do pool de saque | já existem (reaproveitados) | 0 novos (106 em uso) | — |
| Molduras de raridade (comum, incomum, raro, épico, lendário) | 64×64 | 5 (hoje há 4: falta a do incomum) | P0 |
| Moedas (ouro e Premium Points) | 64×64 | 2 | P0 |
| Ícones de categoria | arma, armadura, acessório, consumível, material, ferramenta, jutsu, tesouro | 8 | P1 |
| Ícones para as 20 sugestões da revisão sem ícone | 64×64 PNG | 20, só se você aceitar essas trocas | P2 |

## 4. HUD (prioridade 1)

O HUD é interface, não escala de mundo. As medidas abaixo são de tela.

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

## 5. Monstros e NPCs (prioridade 1 — entram nesta fase)

| Asset | Especificação | Quantidade | Prioridade |
|---|---|---|---|
| Monstros de Konoha | 64×64; 4 direções × 2 frames de andar | **6 tipos** = 48 frames | P0 |
| NPCs de Konoha | 64×64; 4 direções | **5** = 20 frames | P0 |
| Efeito de dano / impacto | 64×64; 4 frames | 1 | P0 |
| Efeito de elemento (fogo, água, vento, terra, raio) | 64×64; 4 frames cada | 5 | P1 |

**Lista escolhida** (dos monstros e NPCs que já existem no projeto; os XMLs estão no histórico
do commit `ee7a617`, pastas `serv/data/monster/1 a 100/` e `serv/data/npc/`, porque foram removidos
do working tree em `c22c632`). Os looktypes são só referência de aparência: a arte é original.

**Monstros** (são os mais frequentes na região de Konoha entre os de nível baixo; contagem de spawns no mapa):

| Monstro | Looktype (ref.) | Experiência (ref.) | Spawns na região | Arte |
|---|---|---|---|---|
| Mouse | 798 | 10 | 204 | rato |
| Boxer | 647 | 35 | 134 | lutador |
| Samurai | 529 | 150 | 102 | samurai |
| Bandit Sword | 648 | 55 | 63 | bandido com espada |
| Wolf | 652 | 15 | 45 | lobo |
| Ice Wolf | 1236 | 25 | 46 | lobo de gelo |

**NPCs principais** (posição de spawn em `serv/data/world/nowo-spawn.xml`, mesmo commit):

| NPC | Looktype (ref.) | Posição (x, y, z) |
|---|---|---|
| III Hokage | 713 | 2050, 1970, 4 |
| Tsunade | 477 | 2049, 1958, 5 |
| Iruka Sensei | 587 | 1984, 1946, 7 |
| Kakashi | 165 | 2055, 2095, 7 |
| Anko | 590 | 1972, 2029, 7 |

Se você quiser trocar algum monstro ou NPC, é só dizer; a arte é feita depois da lista fechada.

## 6. Formato de entrega

- PNG com canal alfa; uma pasta por categoria (`tiles/`, `personagem/`, `itens/`, `hud/`, `monstros/`, `npcs/`, `efeitos/`).
- Nomes em minúsculas, sem espaço: `tile-grama-01.png`, `corpo-aluno-frame1.png`, `item-7588.png`.
- Atlas com JSON de índice quando passar de 40 imagens por categoria.
- Paleta única para o jogo inteiro, no tom noite de Konoha (se fizer sentido, eu gero a lista de cores a partir de uma amostra).

## 7. O que eu faço enquanto a arte não chega

1. Corrigir o mapeamento de cores do mapa para os 148 tipos sem cor, para o mapa não parecer genérico.
2. Agrupar os 218 tipos em famílias visuais, para a ordem de desenho ficar clara.
3. Preparar o motor para ler os atlas (sprites) e cair para a cor atual se um sprite faltar.
4. ~~Preparar `TILE = 64`~~ — feito (ver seção 0).
5. Montar o sistema de camadas do personagem (corpo, cabelo, olhos), pronto para receber os PNGs.
6. Revisar bugs, sistemas e ajustes de mapa e personagem, como você pediu.
