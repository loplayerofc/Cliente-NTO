# Narutibia — versão web (idle)

Projeto: versão idle do Narutibia que roda só no navegador. Sem servidor, sem
banco e sem conta. O progresso fica na memória do navegador.

## Estrutura

| Caminho | Conteúdo |
| ------- | -------- |
| `web/idle/` | Versão teste (alpha). Site estático, pronto para publicar. |
| `web/idle/js/shinobi-system.js` | Regras de pontos, árvore shuriken, criação e rank. |
| `web/idle/js/idle-engine.js` | Motor de progresso (missões, etapas, sagas e ranks). |
| `web/idle/assets/` | HUD e ícones reaproveitados do cliente Tibia e do site, mais retratos. |
| `web/idle/data/` | Dados do mundo (Konoha), itens e paleta. |
| `web/tools/` | Extratores que geram `web/idle/data/` e o manifesto de assets. |
| `web/tests/` | Testes da lógica (`node --test`). |
| `serv/data/` | Fontes usadas pelos extratores: `items/items.otb`, `items/items.xml`, `world/nowo.otbm`, `XML/outfits.xml`. |
| `OtClient 1.7/data/things/860/` | `Tibia.dat` (usado pelo extrator) e `Tibia.spr` (ponteiro do Git LFS, ver `web/SPRITES-PENDENTE.md`). |
| `web/*.md` | Documentação de sprites, sistemas, assets e status. |

## Rodar localmente

```bash
python3 -m http.server 8090 --directory web/idle
# abra http://localhost:8090
```

## Testes

```bash
node --test web/tests/shinobi-system.test.js web/tests/idle-engine.test.js
```

## Publicar

Site estático: no Render, Static Site com **Publish directory** `web/idle` e sem comando de build.

## Fase atual

Alpha. Ver `web/idle/ALPHA.md`.
