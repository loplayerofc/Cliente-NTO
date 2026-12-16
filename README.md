# Narutibia — versão web (idle)

Projeto: versão idle do Narutibia que roda só no navegador. Dispensa servidor de jogo e conta. Há uma partida por navegador, perfil e endereço do site.
O jogo salva a cada cinco segundos, ao criar o personagem, trocar de andar, ocultar ou sair da página.
Usa IndexedDB e uma cópia em localStorage. Limpar os dados do site apaga a partida.
Use uma aba por vez. O modo de desenvolvimento (?dev=1) fica separado.
O botão Nova partida no painel substitui o progresso ao confirmar o novo personagem.

Em Konoha, use o seletor Z4–Z8 para viajar. Cada andar guarda a última posição válida.
A caça viaja até o andar de cada NPC de missão. Caminhe sobre os marcadores ↑/↓ para atravessar as passagens extraídas das flags de piso da WONSR; a caça pausa ao entrar. Uma chegada ocupada bloqueia a passagem, sem deslocamento aproximado.
Os monstros são recriados ao reabrir o jogo. Se a caça estava ligada, a recuperação offline simula até 2 horas pelo motor real. Exporte e importe saves no painel de personagem.

## Estrutura

| Caminho | Conteúdo |
| ------- | -------- |
| `web/idle/` | Versão teste (alpha). Site estático, pronto para publicar. |
| `web/idle/js/shinobi-system.js` | Regras de pontos, árvore shuriken, criação e rank. |
| `web/idle/js/idle-engine.js` | Motor de progresso (missões, etapas, sagas e ranks). |
| `web/idle/js/world-art.js` | Arte de mapa original, determinística, desenhada em código. |
| `web/idle/assets/` | HUD e ícones reaproveitados do cliente Tibia e do site, mais retratos. |
| `web/idle/data/` | Dados do mundo (Konoha), itens, paleta e catálogo de categorias visuais. |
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

## Konoha e spawns da WONSR

Execute `python web/tools/play_local.py` com Python 3 para abrir o jogo em http://localhost:8090/.
Para um arquivo portátil, execute `python web/tools/build_portable.py` e abra `Narutibia-Idle.html` em Chrome ou Edge atualizado.
A edição portátil inclui os mesmos materiais e objetos procedurais originais do cliente web, sem depender de atlas externo. O armazenamento local depende do navegador e do caminho do arquivo.

- Use **Viajar** para visitar o depot, caçadas por espécie e andar, ou NPCs. Viagem manual pausa a caça.
- **Z/X/C/V/B** ou toque usam jutsus de Fogo/Água/Vento/Terra/Raio; aprenda a maestria correspondente. O botão Auto alterna jutsus durante a caça, com recarga persistida. **F1/F2** mantêm as fusões.
- **H** alterna a caça automática. Viajar para uma espécie seleciona o modo recursos; o botão Modo retorna às missões. **T** conversa com o NPC próximo.
- As viagens do seletor são instantâneas. As áreas são agrupamentos dos pontos originais por espécie e piso.
- As passagens naturais dos pisos Z4–Z8 são geradas por `python web/tools/build_transitions.py` usando as definições originais e as camadas do recorte. Não incluem teleporte por script nem ligações a pisos fora desse recorte.
- O XML fornece nomes, posições e tempos de renascimento. As seis espécies de missão mantêm os atributos idle. As demais usam provisoriamente os atributos do Boxer. Os outros NPCs permitem conversa simples, sem os scripts Lua.
- O cliente mantém até seis monstros ativos por piso e grava o tempo restante para renascer. O relógio avança durante a partida e na recuperação offline.

Fonte: [nowo-spawn.xml](https://github.com/loplayerofc/Cliente-NTO/blob/9c5a5156ec8abeac8cadb38cb3bb9d940346506a/serv/data/world/nowo-spawn.xml).
Para regenerar o recorte, execute `python web/tools/extract_spawns.py caminho/nowo-spawn.xml`.
Cada linha contém tipo, nome, X, Y, Z e intervalo em segundos. Dos 2.272 registros do recorte, três ficam em tiles bloqueados.

## Progressão e economia

- Ganhe XP por abate e aumente o nível. A caça por recursos gera ouro e tem chance de obter itens, sem avançar etapas.
- A mochila tem arma, armadura e acessório equipáveis. Compare atributos, use consumíveis de cura, venda unidades e compre poções.
- O desenho do mapa usa materiais e objetos procedurais próprios, orientados pelos metadados da WONSR. Gere o catálogo com `python web/tools/build_world_art.py`. Os chãos, tapetes, paredes, árvores e demais categorias têm rasters originais; a posição e a colisão continuam vindas das camadas do mapa. Objetos sem categoria segura mantêm representação genérica ou ficam sem decoração. Não precisa baixar/extrair PNGs do atlas antigo.
- A recuperação offline reproduz a caça com o mesmo motor, máximo de 2 horas, somente quando a caça estava ativa e a ausência excede 15 segundos. Não simula enquanto o jogo está aberto numa aba em segundo plano.

## Testes

```bash
node --test web/tests/*.test.js
```

## Publicar

Site estático: no Render, Static Site com **Publish directory** `web/idle` e sem comando de build.

## Fase atual

Alpha. Ver `web/idle/ALPHA.md`.

## Direção de desenvolvimento

Consulte [web/PROJETO.md](web/PROJETO.md) para a visão, prioridades e critérios de teste. A criação usa duas afinidades iniciais escolhidas pelo jogador; cada natureza modifica atributos reais da partida.
