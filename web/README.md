# Narutibia Web

Estrutura atual da pasta `web/`. O cliente antigo (OT, com gateway) foi removido;
o histórico continua no Git.

| Pasta / arquivo | Conteúdo |
| --------------- | -------- |
| `idle/` | **Versão teste (alpha)**, roda só no navegador. Ver `idle/ALPHA.md`. |
| `idle/js/shinobi-system.js` | Regras de pontos, árvore shuriken, criação e rank (lógica pura). |
| `idle/js/idle-engine.js` | Motor de progresso: missões, etapas, sagas e ranks. |
| `idle/assets/` | Retratos provisórios, HUD e ícones reaproveitados do cliente Tibia e do site, e `manifest.json`. |
| `data/` | Dados do mundo: `items.json`, `palette.json` e `world/` (recorte de Konoha). |
| `tools/` | Extratores que geram `data/` e o manifesto de assets. |
| `tests/` | Testes da lógica (`node --test`). |
| `serve.py` | Servidor estático antigo do cliente removido. Hoje não tem uso. |
| `*.md` | Documentação de sprites, sistemas Shinobi, assets necessários e status. |

## Rodar a versão teste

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

## Documentos

- `idle/ALPHA.md`: escopo e critérios da fase alpha.
- `SPRITES-PENDENTE.md`: bloqueio do `Tibia.spr` (Git LFS).
- `SHINOBI-SISTEMAS.md`: regras e placeholders dos sistemas.
- `ASSETS-NECESSARIOS.md`: o que falta gerar para a base ativa.
