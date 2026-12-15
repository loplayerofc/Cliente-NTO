# Narutibia Idle — Fase Alpha

Status: **versão teste**. O progresso é salvo neste navegador. Vilas, estilos, tempos,
nomes e visuais são provisórios.

## Objetivo da alpha

Provar o loop principal no navegador: criar o shinobi, deixar as missões
rodarem, acumular etapas, sagas e ranks, e gastar os pontos na árvore shuriken.

## Dentro do escopo

| Área | Entrega | Status |
| ---- | ------- | ------ |
| Criação | nome, vila, cabelo, olhos, cores; nível 8; entrada direta em Konoha (town 1) | pronto |
| Progresso | missões → etapas → sagas → ranks (idle, sem penalidade de morte) | pronto |
| Recompensa | ouro e 35% de saque por etapa concluída (não por abate) | pronto |
| Mapa | Konoha (Z4 a Z8, seletor de andar), tile de 64 px, minimapa, zoom | pronto (sem sprites reais) |
| Combate | caça automática, spawns WONSR (78 espécies e 69 NPCs), morte e regeneração; a caça viaja até o NPC de missão | protótipo, números não equilibrados |
| Árvore shuriken | maestria dos 5 elementos, 10 fusões, layout, equipar 2 ativas e 1 passiva, respec com PP | pronto |
| Mochila | 20 slots, ícones do site, descarte, atalhos 1–0 | pronto |
| HUD | HP, etapa/saga/rank, chat, minimapa, botões de caça, falar e fusões | pronto |
| Loja | regras prontas (`shop-core.js`) | sem tela |
| Retratos | 4 ranks (provisórios, IA) | pronto |

## Fora do escopo da alpha

- Guarda-Roupa e acessórios (lógica de PP existe; sem tela).
- Loja em tela.
- Contas, sincronização entre dispositivos e progresso offline.
- Sprites reais de monstros e NPCs (formas provisórias no canvas).
- Tutorial como mapa (a town 12 não foi extraída; o treino é em Konoha).

## Critérios de aceite

1. A criação recusa dados inválidos e aceita dados válidos.
2. A partida começa em Konoha no Z7 e retoma o andar salvo após recarregar.
3. Com a caça ligada, há abates; cada etapa concluída rende ouro e 35% de chance de item. A morte volta ao spawn sem perder itens.
4. Com o tempo, as missões geram etapas, sagas e ranks, sem passar de Jounin.
5. Os pontos disponíveis batem com a fórmula `etapas + 2×sagas + 2×ranks`.
6. A árvore não deixa gastar mais pontos do que o disponível, e a fusão só desbloqueia com os dois elementos em Mestre.
7. Uma fusão equipada (F1/F2) dispara com recarga.
8. Os testes passam: `node --test` por arquivo (ver README) e `app-smoke.js`.

## Próxima fase (beta)

- Sprites novas (ver `web/SPRITES-NOVAS.md`).
- Tela de loja e Guarda-Roupa.
- Equilíbrio de combate (dano, vida e regeneração dos monstros).
- Escadas e transições do mapa original.
