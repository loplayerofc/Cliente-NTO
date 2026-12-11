# Assets necessários — base ativa (solo)

Este documento lista o que já existe no repositório e o que precisa ser criado
para a versão web ficar ativa: personagem, mapa, inventário e HUD.

> **Política de reaproveitamento (atualizada):** a arte do jogo é nova (`web/SPRITES-NOVAS.md`).
> O que já existe e está pronto para uso pode continuar em uso: botões, fontes e molduras
> do cliente Tibia, e os ícones de item já casados com o pool de saque. Nada é apagado de
> `web/idle/assets` sem pedido explícito. A pipeline de sprites do `.spr` está cancelada.

## 1. Já existe no repositório (reaproveitável)

| Pasta | Conteúdo | Qtd. PNG | Uso |
| ----- | -------- | -------- | --- |
| `OtClient 1.7/data/images/game/` | slots de ação, estados, minimapa, batalha, modos de combate, console, emblemas, imbuement, mobile, escudos, skulls, VIP | 142 | HUD e inventário |
| `OtClient 1.7/data/images/ui/` | elementos de interface | 48 | janelas, botões, painéis |
| `OtClient 1.7/data/images/topbuttons/` | botões do topo | 29 | barra superior |
| `OtClient 1.7/data/images/` (raiz) | fundos de login, ícones, loading | 6 | telas iniciais |
| `OtClient 1.7/data/images/flags/`, `crosshair/`, `optionstab/` | bandeiras, mira, abas de opções | 14 | configurações |
| `OtClient 1.7/data/fonts/` | fontes bitmap (cipsoft, terminus, verdana, sans, small) | — | textos |
| `OtClient 1.7/data/styles/*.otui` | layout e estilos da interface do cliente antigo | — | referência de layout |
| `site Wonsr Close/layout/img/items/` | ícones de itens 32×32 (GIF), por ID de servidor | 864 | inventário |
| `site Wonsr Close/layout/img/items/` | molduras de raridade (`common/normal`, `rare`, `epic`, `legendary`) | — | inventário |
| `web/idle/assets/rank-*.png` | retratos de rank (provisórios, gerados por IA) | 4 | painel |

**Atenção:** as imagens do OtClient e do site vêm do projeto original do Tibia/OTClient.
Confirme os direitos de uso antes de publicar.

**Não existe no repositório:** sprites de criaturas, objetos e terreno do mapa. O
`Tibia.spr` é ponteiro do Git LFS e não está disponível aqui (ver `web/SPRITES-PENDENTE.md`).

## 2. Personagem

Formato sugerido: frames de **32×32** (escalados 2× na tela), uma spritesheet por
parte, com a mesma grade em todas as camadas para empilhar.

| Asset | Especificação | Qtd. mínima | Prioridade |
| ----- | ------------- | ----------- | ---------- |
| Corpo base por rank (Aluno, Genin, Chunin, Jounin) | 4 direções × 4 frames de andar; PNG com alfa; 128×128 por sheet | 4 sheets | P0 |
| Cabelo (camada) | mesma grade do corpo; versão em tons de cinza para tingir pela cor escolhida | 3 estilos (placeholder) | P0 |
| Olhos (camada) | mesma grade; cinza para tingir | 2 estilos (placeholder) | P0 |
| Acessórios do Guarda-Roupa | camadas por slot (cabeça, corpo, pernas, pés, costas) | a definir | P1 |
| Retratos | 256×256 PNG com fundo transparente, um por rank | 4 | P0 (provisórios feitos) |
| Pose parada (idle) | 4 direções, 1 frame | 4 por sheet | P0 |

## 3. Mapa

| Asset | Especificação | Qtd. mínima | Prioridade |
| ----- | ------------- | ----------- | ---------- |
| Tileset de terreno | atlas PNG 32×32; grama, caminho, areia, água (4 frames de animação), madeira, pedra, ponte | ~64 tiles | P0 |
| Transições (bordas e cantos) | autotile, 47 variações para cada terreno de borda | ~47 por par | P1 |
| Paredes e telhados | casas, muros, portões de Konoha | ~20 | P0 |
| Árvores, flores, rochas | objetos de 32×32 ou 64×64 com colisão | ~20 | P1 |
| Decoração | bancos, lanternas, placas, barris | ~15 | P2 |
| Objetos de cenário com colisão | arquivo JSON com `passable` por tile | 1 arquivo | P0 |
| NPCs | sheet 32×32, 4 direções, 1 frame por direção | 5 (tutorial e Konoha) | P1 |
| Layout da vila de tutorial (town 12) | mapa exportado do `nowo.otbm` ou desenhado | 1 mapa | P0 |

O mapa de Konoha já existe em forma de dados (`web/idle/data/world/`), mas só com
IDs de terreno do cliente, sem sprite. Para desenhar, é preciso mapear esses IDs
para o tileset novo.

## 4. Inventário

| Asset | Especificação | Qtd. mínima | Prioridade |
| ----- | ------------- | ----------- | ---------- |
| Ícones de itens | 32×32 PNG; reaproveitar os GIFs do site quando o ID existir | 40 para o MVP | P0 |
| Molduras de raridade | 32×32, uma por raridade | 4 (já há no site) | P0 |
| Fundo da grade do inventário | painel e slots | 1 conjunto | P0 (já há slots no OtClient) |
| Moedas | ouro e Premium Points, 32×32 | 2 | P0 |
| Ícones por categoria | arma, armadura, capacete, acessório, consumível, material | 6 | P1 |

## 5. HUD

| Asset | Especificação | Qtd. mínima | Prioridade |
| ----- | ------------- | ----------- | ---------- |
| Barras de vida, chakra e XP | 256×24 PNG, borda, fundo e preenchimento | 3 | P0 |
| Barra de missão | 256×16 PNG, com preenchimento | 1 | P0 |
| Badges de rank | 32×32 (Aluno, Genin, Chunin, Jounin) | 4 | P0 |
| Ícones dos cinco elementos | 64×64, um por elemento | 5 | P0 (provisórios por IA ou chips) |
| Estados dos nós da árvore | moldura de 64×64: bloqueado, disponível, comprado, máximo | 4 | P1 |
| Hub e braços da árvore | sigilo central 128×128; braços 64×64 | 5 | P1 |
| Anéis e keystones | 64×64 | 12 + 4 | P1 |
| Ícone de saga, respec e Premium Points | 32×32 | 3 | P1 |
| Botões e painéis do tema novo | 9-slice PNG, tema escuro | 1 conjunto | P0 |
| Fontes para títulos | bitmap ou web font (já há fontes no OtClient) | 1 | P0 |

## 6. Efeitos e áudio (P2, opcional para a base)

- Efeitos de ataque e de level up: sprite sheets de 64×64, 4–8 frames.
- Sons: `OtClient 1.7/data/sounds/` já tem sons; confirmar quais servem.

## 7. Formato e entrega

- PNG com canal alfa. Atlas com potência de 2 e no máximo 2048 px por lado.
- Cada atlas com um JSON de índice: nome, x, y, largura, altura e quadros.
- Nomes em minúsculas, sem espaços (`corpo-aluno.png`, `tile-grama-01`).
- Paleta de cores coerente com o tema escuro do `web/idle`.

## 8. O que eu preciso para a base ficar ativa

1. **Decisão de estilo:** os retratos gerados são anime-style. Confirmar se o restante segue esse estilo.
2. **Prioridade P0:** o amigo ou você produz os itens da tabela marcados como P0.
3. **Mapa da vila de tutorial (town 12):** confirmar se ele existe no `nowo.otbm`.
4. **Lista de itens do MVP:** quais IDs entram no inventário inicial.
5. **Direitos das imagens do OtClient e do site:** confirmar antes de publicar.
