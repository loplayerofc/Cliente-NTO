# Narutibia Web

Estrutura atual da pasta `web/`. O cliente antigo (OT, com gateway) foi removido;
o histórico continua no Git.

| Pasta / arquivo | Conteúdo |
| --------------- | -------- |
| `idle/` | **Versão teste (alpha)**, roda só no navegador. Ver `idle/ALPHA.md`. |
| `idle/js/shinobi-system.js` | Regras de pontos, árvore shuriken, criação e rank (lógica pura). |
| `idle/js/idle-engine.js` | Motor de progresso: missões, etapas, sagas e ranks. |
| `idle/assets/` | Arquivos históricos do cliente fornecido e ícones; mapa e entidades usam o renderer original em código. |
| `data/` | Dados do mundo: `items.json`, `palette.json` e `world/` (recorte de Konoha). |
| `tools/` | Extratores que geram `data/` e o manifesto de assets. |
| `tests/` | Testes da lógica (`node --test`). |
| `*.md` | Documentação de sprites, sistemas Shinobi, assets necessários e status. |

## Rodar a versão teste

```bash
python3 -m http.server 8090 --directory web/idle
# abra http://localhost:8090
```

Acesse **◆ Provas de chefes** no HUD para desafiar três adversários próprios, desbloqueados nos níveis 8, 15 e 25. H alterna combate/esquiva automática; a prova retorna ao local anterior ao terminar. Os selos, cooldowns e progresso são salvos localmente. Veja critérios e pendências em [PROJETO.md](PROJETO.md).

Para gerar uma cópia portátil local: `python3 web/tools/build_portable.py Narutibia-Idle.html`. Abra o arquivo em Chromium. A CI de teste também guarda esse HTML e seu SHA-256 no artefato `browser-screenshots`; não é uma publicação do jogo. As partidas ficam locais ao navegador/endereço; use exportação/importação para transferi-las entre versões ou origens.

No depot Z7, a mochila oferece a **Loja de equipamento** (três suprimentos iniciais e três da etapa 6). A caça automática retorna ao depot para recuperar HP crítico e depois retoma o alvo escolhido. O menu de destinos exibe o nível recomendado e o HUD informa a eficiência dos ganhos da caça de recursos. A caça escolhe o menor caminho real local e prioriza a missão/recurso; rótulos de inimigos no mapa deixam de disputar o mesmo espaço.

A árvore permite gastar pontos em maestria, layout e fusões. F1/F2 ou toque preparam uma fusão ativa por vez; com **Auto ON**, a fusão equipada é usada quando o próximo golpe é válido e o ataque normal não basta.

## Testes

```bash
node --test web/tests/*.test.js
node web/tools/sim-balance.js --json  # 44 sessões de 30/120 min, chefes e equivalência offline
node web/tools/sim-builds.js          # 10 afinidades, árvore, compras, equipamentos, chefes e offline
```

## Publicar

Site estático: no Render, Static Site com **Publish directory** `web/idle` e sem comando de build.

## Documentos

- `idle/ALPHA.md`: escopo e critérios da fase alpha.
- `SPRITES-PENDENTE.md`: bloqueio do `Tibia.spr` (Git LFS).
- `SHINOBI-SISTEMAS.md`: regras e placeholders dos sistemas.
- `ASSETS-NECESSARIOS.md`: o que falta gerar para a base ativa.
