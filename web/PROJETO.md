# Narutibia Idle — direção do projeto

O jogo é um RPG idle de navegador centrado em um ninja personalizável. A perspectiva é de RPG 2D em tiles; o diferencial é a progressão por afinidades, missões e ranks. O diretório TopIdle serve como referência de gênero para sessões curtas, caça, recompensas e decisões de evolução. A interface e a arte adicional têm identidade própria.

## Princípios

- Uma classe: ninja. A aparência é cosmética; as duas afinidades iniciais definem bônus e maestrias.
- Uma experiência jogável desde a criação, sem conta ou instalação obrigatória.
- Mundo navegável e combate compreensível: o mapa fornece contexto, os destinos de caça reduzem deslocamento repetitivo.
- Evolução com decisões claras: missão, equipamento, árvore elemental, fusões e rank.
- Preservar saves locais e validar as mudanças com testes.

## Entregas e sequência

| Prioridade | Entrega | Critério de aceite |
|---|---|---|
| P0 | Criação e natureza elemental | Prévia responde à customização, duas afinidades distintas, atributos reais, inicia partida. |
| P0 | HUD e combate legíveis | Missão e progresso visíveis, caça ativa/pausada, dano visível no mapa. |
| P1 | Mundo e arte | Corrigir ordem/posição das camadas do mapa, validar portas e pisos, criar sprites originais de ninja, NPCs e monstros com animações direcionais. |
| P1 | Ciclo idle | Escolher missão ou caça de recurso, estimar recompensas, combate equilibrado, retorno de progresso offline com limite explícito. |
| P1 | Inventário e equipamentos | Slots de equipamento, comparação de atributos, raridade e drops relevantes; ouro com utilidade real. |
| P2 | Progressão | Jutsus elementais, fusões, chefes, novas regiões e eventos. Balancear ganhos por sessão e rank. |
| P2 | Conta e publicação | Exportar/importar save, testes em desktop e celular; decidir se sincronização por conta é necessária. |

## Organização técnica

- `web/idle/js/affinity.js` define as cinco naturezas, escolhas e bônus iniciais.
- `create-ui.js` e `personagem-*.js` cuidam da criação e da prévia.
- `game-core.js`, `combat-core.js`, `idle-engine.js`, `boss-core.js` executam a lógica sem DOM.
- `wonsr.js`, `world-core.js`, `map-core.js` adaptam dados do mundo.
- `map-view.js` desenha o mapa e efeitos; `app.js` liga UI à partida.
- `progress.js` guarda a partida; o rascunho de aparência é separado.
- `web/tests/` reúne testes automatizados.
- `web/tools/` reúne extração de dados e execução local.

## Validação manual de cada versão

1. Crie personagem em resolução desktop e celular, altere cabelo/olhos e troque as afinidades.
2. Confira os bônus e inicie a partida.
3. Ative a caça, acompanhe abates e missão; viaje, converse, retorne ao depot.
4. Feche/reabra o mesmo endereço e verifique inventário, missão, posição e afinidades.
5. Registre falhas com resolução de tela, navegador e passos para reproduzir.

Os valores iniciais de afinidade são propostas de balanceamento da alpha. Os sprites atuais de personagem são mantidos até a etapa de arte. Os pisos da WONSR ainda exigem validação visual de camadas. As passagens verticais derivadas dos dados disponíveis estão integradas na V4.

## Entrega V3

Implementados: caça por recursos, experiência e níveis, três slots de equipamento, comparação de atributos, consumíveis, compra/venda, recuperação offline limitada a duas horas, exportação/importação de saves, controles de toque, padrões de chão ancorados ao mundo e correção da ordem dos quadrantes de objetos. Entidades sem arte final ganharam silhuetas originais em pixel art.

Pendências para fechar a beta: inspeção visual do mundo real com o atlas local, transições verticais originais (V4 integra o subconjunto verificável), sprites direcionais específicos e efeitos de habilidade, chefes e regiões adicionais, testes completos em Chrome/Edge e celular e balanceamento longo. Nenhum teste unitário substitui um teste de jogabilidade em navegador real.


## Entrega V4 — passagens entre pisos

- **Implementado e verificado em lógica:** 696 passagens direcionadas entre Z4–Z8, extraídas de `items.xml`, `items.json` e camadas binárias do recorte WONSR. A regra de deslocamento segue `src/tile.cpp::__queryDestination` do histórico (commit `9c5a5156ec8abeac8cadb38cb3bb9d940346506a`). A extração exclui ground IDs ambíguos e 26 candidatos com origem/destino bloqueado, tile ou piso ausente; não inventa destinos.
- **Aceite das passagens:** passo manual sobre o marcador ↑/↓, piso e coordenadas exatas de chegada, componente recalculado, caça pausada, colisão em destino ocupado, autosave e restauração da posição em ambos os pisos. NPCs/monstros não atravessam automaticamente. O seletor de viagem continua disponível.
- **Limites:** teleporte com atributos do OTBM/Lua, portas que mudam estado e pisos fora do recorte não estão implementados. É necessária inspeção visual das escadas e camadas com atlas local; a versão portátil usa paleta procedural.
- **Testes:** 163 testes Node de lógica (incluindo todos os pontos reais e restauração de saves). Corrigida expectativa antiga do teste de ordem dos dois quadrantes, agora coerente com a âncora inferior direita e a ordem dos sprites. A CI deve reproduzir a extração e executar a integração em Chromium desktop e em contexto móvel com toque, incluindo passagem e recarga; a execução [49662956899](https://github.com/loplayerofc/Cliente-NTO/actions/runs/49662956899) confirmou 163 testes de lógica e reprodução do arquivo; Chromium detectou o primeiro clique de afinidade perdido ao sair do campo nome. Corrigido o redesenho durante o blur, com asserção específica no teste; a correção passou no [workflow 49663357322](https://github.com/loplayerofc/Cliente-NTO/actions/runs/49663357322) (163 testes Node, extração, integração real Chromium desktop 1440×900 e móvel 390×844 com toque, save e captura).
- **Próximo aceite pendente:** revisar capturas da CI e falhas de navegação, finalizar correção visual de camadas e pisos com dados disponíveis; sprites originais direcionais e animações, jutsus elementais específicos, chefes e distribuição de recompensas por sessão/rank. Testes completos e balanceamento continuam obrigatórios antes de declarar beta pronta.


### Inspeção de captura e correções de interface

As [capturas da CI](https://github.com/loplayerofc/Cliente-NTO/actions/runs/49663357322/artifacts/16937567625) confirmaram a travessia e a recarga, mas também mostraram o HUD sobreposto no celular. O log HTTP registrou 404 para PNGs do atlas que não estão no repositório (o manifesto contém referências, não a arte); portanto essa execução não provou paredes e objetos do cliente com o atlas completo.

- Corrigidos os painéis compactos: mochila fechada inicialmente e aberta sob demanda, cabeçalho separado da navegação, barra de itens rolável, controles de movimento e registro separados. O teste móvel verifica área central livre, não sobreposição, abertura/fechamento e travessia.
- Arte provisória original de bloqueios: objetos sólidos sem PNG disponível agora têm geometria genérica visível, sem alterar as colisões nem inventar objetos/portas. O atlas local, se presente, tem prioridade. Não é uma reconstrução visual da WONSR; objetos não bloqueadores sem PNG ainda carecem de arte.
- **Validado no código `7c92d856fc5e96904c4121068b064e83fa6d732b`:** [workflow 49664242609](https://github.com/loplayerofc/Cliente-NTO/actions/runs/49664242609) passou com 164/164 testes Node, reprodução de 696 passagens e integração Chromium real com teclado e toque em contexto emulado de celular. A [captura do depot, mochila e travessia](https://github.com/loplayerofc/Cliente-NTO/actions/runs/49664242609/artifacts/16938086974) foi inspecionada: perfil e navegação não se sobrepõem, o mapa central está livre, a mochila abre e fecha e os bloqueios provisórios estão visíveis. Não houve teste em celular físico/Edge.

### Estado verificável da beta (16/12/2026)

| Entrega | Estado / próximo critério |
|---|---|
| Criação, cinco elementos, HUD, save | Fluxo inicial e escolha verificadas em Chromium; manter schema de save v1 compatível. |
| Passagens entre pisos | Subconjunto com flags e destino caminhável concluído; 26 candidatos rejeitados conservadoramente; teleporte/portas com estado dependem de dados disponíveis. |
| Mundo visual | **V5 validada:** materiais, arquitetura e objetos de arte própria por metadados; capturas reais de depot, caça e celular. Ainda há chão/objetos sem categoria e barreiras genéricas; refinar leitura de ambientes e passagens conforme dados confiáveis, sem copiar atlas. |
| Entidades | **V6 validada em lógica e Chromium:** arte original, quatro direções, passos/golpes e customização consistente. Refinar tipos sem descrição específica. |
| Jutsus e chefes | **V7 validada em lógica e Chromium:** cinco efeitos, recargas, modo automático opt-in e save compatível; **V8 validada em lógica e Chromium:** três chefes originais com fases, marcas, selos e save; combate real de Granito, recuperação de prova, desafio por toque e portátil verificados. |
| Idle / balanceamento longo | **V9 validada em lógica e Chromium:** 78 espécies com níveis/perfis, retirada no depot, loja, escala de ganhos e 28h de sessões simuladas. Compra, equipamento e recuperação verificados em navegador; ampliar balanceamento de equipamento/árvore e investigar rota lenta. |
| Testes finais | **Pendente:** repetir integração com todas as entregas, físico/Edge quando disponível, verificar estabilidade longa e abrir pacote jogável gerado sem publicação externa. |

A beta não está concluída. A V5 avançou a arte sem dependência de PNGs ausentes; a V6 valida sprites próprios e animações direcionais em Chromium; a V7 valida o combate elemental; a V8 valida provas de chefe; a V9 refina progressão e economia. Próxima etapa: acabamento visual, investigação de rotas lentas, regressão final e pacote local. Não confundir as passagens verificadas com a conclusão de toda a arte do mapa.


## Entrega V5 — materiais e arquitetura originais

- **Implementação:** `web/tools/build_world_art.py` gera `world/art-catalog.json` a partir dos cinco pisos binários, metadados `items.json`, nomes de `items.xml` e referências **textuais** de `tiles-referencia-visual.csv`. Nenhuma imagem de jogo foi copiada, extraída ou reconstituída. O cliente usa `world-art.js` para desenhar materiais e objetos em pixel art próprios; a versão web e o HTML portátil usam o mesmo catálogo.
- **Cobertura:** 444 client IDs de chão e 2.900 server IDs de objetos efetivamente presentes no recorte. Das 992.014 ocorrências de chão, 970.324 possuem categoria visual; 21.690 ficam desconhecidas. Das 322.859 ocorrências de objetos, 254.757 são classificadas por nome e 32.791 recebem somente motivo neutro de barreira por adjacência de bloqueios, sem afirmar a identidade original. Permanecem 35.311 sem categoria. CID 65277 continua desconhecido por ambiguidade. A classificação muda exclusivamente o desenho, não posições, colisões, spawns, passagens ou saves.
- **Render:** terra/grama com bordas, madeira, tijolo, pedra, pavimento, água/gelo; tapetes contínuos, paredes conectadas ao vizinho sólido, portas com representação de abertura conforme flag, plantas, mobiliário e outros motivos. Decorações rasteiras são pintadas antes dos objetos e entidades; árvores usam profundidade. Variação fixa por coordenada, cache limitado, minimapa com materiais/colisão. Não consulta `sprite-manifest.json` nem os PNGs ausentes. Não se trata de uma reconstrução exata das imagens antigas.
- **Testes pré-commit:** 169/169 testes Node, incluindo cobertura e fontes do catálogo, limites dos desenhos, determinismo, bordas, conexões e flags. Extração de 696 passagens reproduzida sem diff; HTML portátil de 3,7 MB gerado. Inspeção de uma prévia rasterizada local dos materiais e objetos do depot (não é captura de navegador): caminhos, tábuas e interiores distinguíveis, barreiras ainda genéricas em trechos sem nomes. O Chromium local não está instalado e a rede não permite baixá-lo, portanto a CI executará o navegador real, inclusive arquivo `file://` sem servidor.
- **Validação real da V5 (commit `a747b9e4f887c0858652639b9fe3e243a45c761c`):** [workflow 49673854394](https://github.com/loplayerofc/Cliente-NTO/actions/runs/49673854394) concluído com sucesso. Confirmou 169/169 testes Node (zero falhas), reprodução determinística das 696 passagens e do catálogo, e Chromium (Chrome for Testing 160) em desktop 1440×900 e contexto móvel emulado 390×844 com toque. A integração percorreu criação, afinidades, arte, passagens por teclado/toque, caça, HUD e save; asserções confirmaram ausência de solicitações ao atlas antigo. O HTML portátil foi aberto via `file://`, criou personagem, renderizou e restaurou o save sem servidor HTTP. Não houve teste em aparelho físico ou Edge.
- **Inspeção visual:** [capturas do navegador](https://github.com/loplayerofc/Cliente-NTO/actions/runs/49673854394/artifacts/16941403682) de depot desktop/celular, caça e HTML portátil revisadas. Chão e objetos conhecidos são distinguíveis (madeira, tijolo, terra, tapete, vegetação, portas/móveis); o centro continua visível no celular. A caça subterrânea ainda é visualmente austera e há blocos genéricos no depot. O recorte desktop do depot contém 114 ocorrências de chão desconhecido, 44 objetos sólidos e 426 decorações sem categoria. A geometria de colisão original foi preservada; não supor a identidade de itens desconhecidos. A meta de eliminar a dependência de PNGs ausentes está atendida, mas detalhes e refinamento ambiental seguem pendentes.
- **Próxima etapa:** após a validação, sprites/animações direcionais originais de ninja e entidades; depois jutsus dos cinco elementos, chefes, progressão e balanceamento. A beta ainda não está concluída.

## Entrega V6 — personagens e criaturas originais

- **Arte:** `entity-art.js` cria quadros de 48×48 pixels com âncora comum nos pés, sem utilizar PNGs de corpos/cabelos/acessórios anteriores. A prévia, cartões, retrato e mapa usam o mesmo código; cabelo, cores, olhos, acessórios e traje de rank são preservados por ID/índice no save v1. A arte antiga permanece no repositório, sem remoção de arquivos do usuário.
- **Entidades:** os 78 nomes de monstros e 46 nomes de NPCs da tabela de spawns têm representação determinística; animais recebem silhuetas de rato, lobo, urso, tigre, serpente, inseto, peixe e dragão; humanoides usam roupas, paletas, armas e acessórios por função. São designs próprios, não retratos dos personagens originais. Nomes sem descrição confiável continuam com aparência de humanoide genérico; o balanceamento das espécies não foi alterado.
- **Animação:** quatro direções cardinais, quadros de espera, passos e golpes. A direção responde ao deslocamento real e ao alvo do ataque; o evento de dano inclui as coordenadas do atacante. A memória visual é mantida fora de GameCore em WeakMap e reiniciada na troca de piso, sem modificar posição, ritmo de combate ou formato de save.
- **Critério de aceite V6:** sprites e poses distintos, limites do desenho em todas as direções, preservação das escolhas, ataque e caminhada reais por teclado/toque, retrato e HTML portátil sem consulta aos PNGs antigos. A CI captura uma folha dos sprites além do mapa e ataque real.
- **Validação pré-commit:** 174 testes Node (169 anteriores + 5), incluindo todos os nomes de spawn e opções de rank/cabelo, poses e isolamento da animação. HTML portátil gerado com ~3,4 MB, sem empacotar as antigas imagens de corpos, cabelos ou retratos de rank. Prévia rasterizada inspecionada localmente; o binário do Chromium não está disponível no ambiente local, então a integração deverá ser confirmada na CI.
- **Limites e próximos passos:** arte de espécies sem detalhes e ambientes desconhecidos ainda precisa de refinamento. Implementar jutsus dos cinco elementos, chefes e curvas de recompensas/rank; melhorar a riqueza dos detalhes dos sprites e a legibilidade dos nomes em combates adjacentes. Nenhum aviso de conclusão da beta nesta etapa.

- **Validação real da V6 (commit `5e06aaf99fc6255ab875d5750b249b988ed3f716`):** [workflow 49682870319](https://github.com/loplayerofc/Cliente-NTO/actions/runs/49682870319) concluído com sucesso. 174/174 testes Node, reprodução das 696 transições e do catálogo de arte; Chromium desktop 1440×900 e móvel emulado 390×844 com toque passaram pela criação/customização, caminhada e direção, passagem de piso e recarga, ataque real em caça, HUD, save e abertura do HTML portátil via `file://`, sem requisições aos PNGs antigos do personagem/atlas ou HTTP externo na versão portátil. Não houve teste em aparelho físico/Edge.
- **Inspeção de capturas da CI:** [sprites, criação, mapa, ataque e celular](https://github.com/loplayerofc/Cliente-NTO/actions/runs/49682870319/artifacts/16945373836). As opções de cabelo são visíveis na criação, o retrato e o personagem do mapa são consistentes, as silhuetas de animais são diferenciadas e o golpe contra Mouse tem feedback de dano. A estética é pixel art compacta, ainda simples em detalhes de rostos/roupas; rótulos de entidades muito próximas podem encostar e o ambiente de caça ainda é austero. Não declarar beta finalizada.

## Entrega V7 — combate elemental

- Cinco jutsus originais de uma única classe ninja: **Brasa Cortante** (fogo, dano de 1,65× ataque a um alvo, 8s); **Fonte Serena** (água, cura até 10% de HP máximo, 12s); **Anel de Vendaval** (vento, 0,85× ataque por alvo, até três adjacentes, 9s); **Manto de Granito** (terra, escudo de 12% do HP máximo, até 6s, recarga 14s); **Pulso Estático** (raio, 1,1× ataque e atraso de 1,2s do próximo ataque do monstro, 8s). São valores propostos de nível 1; maestrias elevam a potência.
- Recarga global de 1,4s; habilidade não aprendida, alvo fora de alcance/atrás de canto bloqueado, dano ofensivo na zona segura, cura com HP cheio ou escudo já ativo não consomem recarga. Ataques básicos e fusões existentes foram mantidos; abates elementais seguem a mesma lógica de XP, missão, loot e renascimento.
- Barra de cinco elementos (Z/X/C/V/B e toque), cores, estado de maestria e recarga, efeitos originais de partículas/linhas/anéis e indicador de escudo. Auto OFF por padrão (inclusive saves antigos); ON usa jutsus durante caça automática e simulação offline, priorizando cura/proteção em risco. O campo opcional `game.elemental` do save v1 registra recargas, escudo e preferência; dados já existentes permanecem válidos.
- **Validação pré-commit:** 186/186 testes Node, incluindo 12 novos de aquisição, cooldown, efeitos, colisão, recompensas, save antigo/novo, recuperação offline e geometria dos efeitos. HTML portátil gerado (3,4 MB). Teste dirigido no Chromium CI será executado para confirmar uso real por teclado/toque, cooldown, efeito, ajuste de HUD, auto persistido e arquivo portátil.
- **Prévia de balanceamento, não aceite final:** `node web/tools/sim-elemental.js` roda 10 minutos reais simulados de caça Mouse Z8, seed 19, Aluno. Fogo+raio 292→366 abates (auto OFF→ON); água+terra 256→256, HP mínimo 94→96%; vento+fogo 292→331 abates. Nenhuma morte/invariante violada. Repetir com espécies/ranks/áreas de risco e sessões mais longas após chefes.
- **Próximo aceite:** implementar adversários chefes originais (mecânicas telegráficas, recompensas únicas, acesso e persistência), depois ampliar balanceamento e acabamento de interface/arte de mapa. A beta ainda não está concluída.

- **Validação real (commit `a47c2006cd91b8e6036a5be9dd20d65b39df5b3e`):** [workflow 49707245439](https://github.com/loplayerofc/Cliente-NTO/actions/runs/49707245439) concluído com sucesso. 186/186 testes Node, reprodução das 696 passagens e catálogo de arte. Chromium desktop 1440×900 usou Pulso Estático com B após viagem real ao Mouse Z8; celular emulado 390×844 com toque usou Fonte Serena após preparação de HP perdido. Asserções verificaram recarga visível, efeito em canvas, cura, disponibilidade por maestria, preferência automática restaurada ao recarregar, ausência de sobreposição móvel, navegação, caça, save e HTML portátil via `file://` sem HTTP. Não houve teste em aparelho físico/Edge.
- **Capturas revisadas:** [efeitos originais, jutsu desktop e celular](https://github.com/loplayerofc/Cliente-NTO/actions/runs/49707245439/artifacts/16958207416). A fileira de elementos mostra os cinco estados e recargas sem ocupar o centro do mapa; raio e cura foram capturados em uso real. A folha de efeitos confirma desenho distinto de cada elemento. A arte é ainda compacta e os jutsus de dano são de alcance adjacente; expansão/balanceamento será avaliado junto aos chefes. A beta não está concluída.

## Entrega V8 — provas de chefe

Três adversários de design próprio, sem alterar os spawns da WONSR nem adicionar classes. O botão ◆ Provas de chefes no HUD abre uma lista de desafios, níveis, prêmios e registros de vitória. A prova usa uma instância de 7×7 tiles caminháveis do piso real (49 células verificadas em cada recorte); mantém a posição, os monstros, NPCs, missões e recurso do mundo normal em memória. Ao sair, volta ao ponto de origem com caça pausada. Não se trata de chefes ou arenas originais da WONSR.

| Prova | Nível | Recorte WONSR | Ataque sinalizado | Primeiro prêmio | Repetição |
|---|---:|---|---|---|---|
| Guardião do Granito | 8 | Z8 (2095,2056) | Impacto sísmico, quadrado 3×3 | 75 ouro, 50 XP, Selo de Granito | 20 ouro, 5 min |
| Fera da Brasa | 15 | Z6 (2113,2131) | Cruz incandescente, cruz de raio 2 | 160 ouro, 120 XP, Selo de Brasa | 45 ouro, 8 min |
| Vigia da Tempestade | 25 | Z5 (2185,2117) | Ruptura elétrica, diagonais de raio 2 | 360 ouro, 240 XP, Selo de Tempestade | 90 ouro, 12 min |

- Os recortes partem de coordenadas com spawns reais Mouse, Boxer e Master Shinobi, sem modificar seus dados. Na fase 2 (50% de HP) o aviso fica 300 ms mais curto, os intervalos diminuem e o especial causa 25% mais dano. H liga combate e esquiva automáticos; no modo manual o jogador usa movimento e jutsus para evitar as áreas marcadas. A desistência ou derrota tem recarga de 30 s. Recargas seguem o relógio do jogo.
- O selo é um troféu persistente no registro de provas, não um item de mochila; só é concedido pela primeira vitória. XP vale também em repetições. A prova não concede progresso de missão, não gera loot normal nem altera a tabela de renascimento. O dano especial respeita escudo e defesa.
- O save v1 recebe o campo opcional `game.boss` (registro, melhor tempo, recarga, posição/HP do chefe e aviso ativo). O save continua guardando o mundo normal e o recurso de caça. Reabrir retoma a luta em modo manual, sem recuperação offline de chefe; a prova inválida é descartada sem apagar o progresso normal. A arte de golem, fera e vigia é procedural original em quatro direções; borda da arena e áreas perigosas são desenhadas em canvas.
- **Aceite de lógica pré-commit:** 195 testes Node, incluindo 9 novos para acesso, todos os recortes, isolamento, recompensa, recarga, fase, esquiva, derrota, save legado e retorno de prova, mais cobertura estendida de sprites. Reprodução das passagens e do catálogo sem diff; HTML portátil de 3,4 MB gerado. O Chromium local não possui executável funcional; o teste de navegador rodará na CI, cobrindo desktop (vitória, reload, selo), toque (desistência), marcações em canvas e arquivo portátil. A validação em navegador permanece pendente até resultado real.
- **Prévia de balanceamento:** sem equipamento, Aluno no nível de acesso e jutsus em auto, 9 simulações (três pares de afinidades): Granito 9,2–15,8 s; Brasa 16,4–29,2 s; Tempestade 20,9–33,9 s. Todas venceram e evitaram os especiais. São parâmetros preliminares para a próxima etapa, não a curva final da beta.
- **Próximo aceite:** balanceamento longo por rank, regiões/espécies, sessões idle, economia e risco dos chefes; refinar legibilidade/arte residual de mapa e completar regressões em navegador e pacote jogável. A beta continua incompleta; não publicar externamente.

- **Primeira execução Chromium V8 ([workflow 49709939293](https://github.com/loplayerofc/Cliente-NTO/actions/runs/49709939293), commit `b4b971dbe1c71d09462ecc1f498edab40748dd4b`):** 195 testes e reprodução passaram; no desktop, lista, entrada, marcas, autosave/reload, vitória e selo foram confirmados. A regressão do jutsu em piso recém-alterado falhou: o reset visual da cena podia apagar um efeito enfileirado antes do primeiro frame. Corrigido para sincronizar a cena antes do evento e adicionada regressão automatizada (196 testes). A captura inicial mostrou sobreposição do rótulo do próprio ninja com a arena; durante a prova, o nome do jogador fica apenas no perfil. Celular e portátil ainda precisam de aceite no workflow de correção.

- **Validação real V8 (commit `d396167987a2e52816866ca89ba7692dfd95014f`):** [workflow 49710224817](https://github.com/loplayerofc/Cliente-NTO/actions/runs/49710224817) concluído com sucesso. 196/196 testes Node (zero falhas), reprodução das 696 passagens e do catálogo, Chromium (Chrome for Testing 160) desktop 1440×900 e contexto móvel emulado 390×844 com toque. O desktop entrou na prova, acionou H, viu o marcador, recarregou o save ativo, retomou o modo automático, venceu Granito e verificou o selo, ouro e retorno exato. O celular entrou, acionou auto por toque, viu o marcador e desistiu; o pacote portátil abriu via `file://`, entrou/saiu da prova e restaurou a partida sem conexões HTTP. A regressão de jutsus após viagem, a criação, passagens e caça normal passaram. As provas Brasa e Tempestade têm cobertura de lógica em todos os níveis/pares descritos, não combate completo em navegador. Não houve teste em aparelho físico ou Edge.
- **Inspeção visual:** [capturas reais das provas desktop/celular, menus e combate](https://github.com/loplayerofc/Cliente-NTO/actions/runs/49710224817/artifacts/16959875072). Borda, marcas de perigo, sprite e indicador de HP legíveis, diálogo cabe no celular, área central livre; o nome do ninja não encobre o chefe. As áreas ainda são pequenas e procedurais; especial e chefes posteriores precisam de acabamento e validação em sessões longas. Os dados/colisões da WONSR foram preservados. Próxima execução deve começar pelo balanceamento de sessões reais, riscos, regiões, progressão, rank e economia; depois acabamento residual e regressão final. Não há aceite de conclusão da beta.

## Entrega V9 — risco, progressão idle e economia

- **Fichas próprias:** as seis espécies das missões conservam vida/dano e recebem nível recomendado (8–20). Os 72 nomes restantes presentes na WONSR recebem perfis web explícitos de nível 10/14/20/28/36, de 30 a 205 HP e 2 a 11 de ataque. Todos os 78 nomes estão cobertos; não são atributos originais de servidor (o XML de spawns fornece nomes, posições e recargas, não fichas de combate). A tabela de 2.200 pontos caminháveis, 129 combinações espécie/piso e o mapa Z4–Z8 não são modificados. O menu de viagem mostra o nível recomendado, sem bloquear a exploração.
- **Alvo e ganhos:** ataques básicos e jutsus usam adjacência real sem atravessar cantos ou zona segura. A caça dá preferência ao alvo da missão/recurso, sem abandonar a luta adjacente para saltar de spawn; a rota continua baseada na WONSR. XP vem dos abates (HP/3, mínimo 4 antes do multiplicador); ouro e saque em modo recurso vêm **apenas** da espécie e piso escolhidos, mesmo no modo manual, e não avançam a missão. Ouro esperado = max(1, piso(HP/15)) por alvo, chance de item de 12%, multiplicados por eficiência: 100% até cinco níveis acima do recomendado; queda linear até 15% ao superar 25 níveis. Frações de ouro têm arredondamento probabilístico pelo RNG do jogo, XP arredondado com mínimo 1. O HUD exibe a %; não há desconto retroativo em saldo ou experiência.
- **Retirada:** com caça automática e HP ≤25% (ou derrota), o ninja retorna a um tile caminhável/livre do depot Z7 e recupera vida sem consumir bens. Aguarda no mínimo 12s e até ≥85% de HP, então retoma o objetivo automaticamente. H permite cancelar, e abrir a loja durante a caça pausa a caça para comprar. Sem simulação de retirada na prova de chefe. O campo opcional `game.recoveryUntil` preserva o descanso no save v1, se ainda estiver na zona segura e com caça ativa; saves anteriores continuam aceitos. Derrotas contam normalmente. Nenhuma perda de XP, ouro ou item por retirada/morte.
- **Progressão:** as missões continuam com quatro caças e uma conversa por saga, três sagas por rank. A necessidade de abates passa de 4 + sagaIndex × 1 (teto 15) a 4 + sagaIndex × 2 (teto 24); o contador já salvo não é zerado. Ouro de etapa preserva fórmula até etapa 50, depois para de crescer (4 + 2 × min(etapa,50)) × (1 + 0,10 × rank). O saque fallback respeita etapa mínima e grupos excluídos. O usuário mantém nível, rank, pontos, equipamento, inventário e ouro atuais.
- **Loja:** no depot, seis ofertas de IDs válidos da tabela existente, sem arte importada: Kunai de Treino (30), Colete de Treino (45), Bandana Konoha (35); na etapa 6, Katana (110), Colete Konoha (140) e Anel de Chakra (120). Mostra atributos, preços, bloqueios e mochila cheia. Compra coloca item na mochila; equipar é explícito. Preço de revenda inferior à compra, falha por falta de espaço/saldo não debita ouro. As poções e o equipamento já salvos continuam válidos.

### Medição reprodutível

`node web/tools/sim-balance.js --json` compara 44 sessões do motor real (4 × 120 min de missões e 40 × 30 min de recursos; total 28h), com sementes 19 e 43, fogo+raio/água+terra, Aluno/Genin/Chunin/Jounin e áreas distribuídas por cinco pisos. Perfis de recurso começam no rank/nível indicados (8/15/25/35), sem equipamento, compra de pontos ou poções; o perfil de missão parte da criação. O mesmo conjunto foi executado contra o código V8 antes das alterações. Invariantes verificadas a cada tick de 200 ms: HP/vida de monstros, moeda inteira, mochila, limites de entidades, tiles andáveis e não sobreposição.

| Métrica (sementes/afinidades testadas) | V8 | V9 |
|---|---:|---:|
| Tempo até Genin, missão desde a criação | 4,6–6,2 min | 8,7–9,6 min |
| Tempo até Jounin, mesma sessão | 16,4–21,8 min | 31,9–38,8 min |
| Nível após 2h de missões | 54–64 | 40–42 |
| Ouro de missão após 2h | 67.527–128.234 | 12.819–16.869 |
| Mortes nas 44 sessões | 220 | 0 |
| Ouro em Mouse Z8, Jounin em 30 min | 1.793–1.899 | 225–276 |
| Ouro em Master Shinobi Z5, Jounin em 30 min | 766–780 | 1.721–1.959 |

Agora a caça fraca ainda é possível e rende menos por hora, enquanto alvos adequados ao nível compensam a vida alta com mais XP e ouro. A retirada substitui mortes repetitivas por custo de tempo; o risco em modo manual permanece. Um caso de missão teve intervalo de até 166s sem abate; investigar rotas/congestionamento residual no acabamento. A pressão sobre slots de mochila ainda existe em sessões longas (sem descarte automático de itens do usuário). Não interpretar os números como promessa de ganho em toda sessão, nem como balanceamento final de equipamento/árvore completa.

- A simulação inclui comparações de chefes no nível de acesso: seis ensaios com auto e seis sem movimento/jutsu. Os seis automáticos venceram sem receber especiais; permanecer parado venceu Granito, mas perdeu Brasa e Tempestade em ambas as duplas. A esquiva e a cura importam; o jogador não é forçado a usar auto.
- A execução offline de 2h coincidiu exatamente com a sessão online de referência (seed 19, fogo+raio): 2.624 abates, 151 etapas, 16.869 ouro, 27 itens, nível 42/Jounin. A CI passa a executar e guardar `balance-report.json` com os cenários, ensaios de chefes e equivalência offline.
- **Validação pré-commit:** 204/204 testes Node (oito novos, incluindo perfis, saque, retomar descanso, compatibilidade, compras e sessões reais); reprodução das 696 passagens e do catálogo sem diff; pacote HTML portátil ~3,4 MB gerado. Chromium local sem executável; workflow de integração testará loja com compra/equipar reais desktop e toque, persistência e rotina de HP crítico/retorno ao depot, além da regressão anterior. A validação em navegador permanece pendente até o resultado real.
- **Próximo aceite:** acabamento residual do mapa, interface e legibilidade de entidades, incluindo casos de rota lenta; melhorar arte sem inferir identidade de objetos desconhecidos, testar novamente pacote jogável e a integração completa da beta. Pisos/teleportes fora do recorte dependem de dados originais. Não publicar externamente, não declarar beta concluída.

- **Validação real V9 (commit `394786e028c0d7c7c7027c952bd5e19cc58b4a0e`):** [workflow 49718414279](https://github.com/loplayerofc/Cliente-NTO/actions/runs/49718414279) concluído com sucesso. 204/204 testes Node, 44 sessões de balanceamento (relatório JSON idêntico ao local), reprodução das 696 passagens e catálogo de arte sem diff. Chromium desktop 1440×900: vitória e recompensa de prova, compra real de colete por 45 ouro, equipamento e persistência após recarga; cenário preparado de HP crítico confirmou retirada automática, descanso, persistência e retorno ao objetivo. Chromium móvel emulado 390×844 com toque: compra/equipar (saldo de teste preparado), prova e desistência, criação, movimentação, viagem, jutsu e save. O HTML portátil abriu via `file://`, sem servidor nem requisições externas. Não houve teste em dispositivo físico ou Edge.
- **Inspeção visual:** [relatório, HTML e capturas reais](https://github.com/loplayerofc/Cliente-NTO/actions/runs/49718414279/artifacts/16963146048). A loja apresenta preços/atributos legíveis e ofertas bloqueadas, cabe integralmente na tela móvel; o aviso de recuperação fica acima do mapa principal, sem cobrir o personagem. Ainda há muitos blocos de arquitetura genéricos no depot e o HUD ocupa parte da tela; melhorar riqueza visual, contraste e rótulos no mundo. A versão V9 é uma etapa testada, não um aceite integral ou publicação da beta.
