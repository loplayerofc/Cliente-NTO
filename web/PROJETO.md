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
- `game-core.js`, `combat-core.js`, `idle-engine.js` executam a lógica sem DOM.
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
- Pendência de validação: CI atualizada com capturas do depot e mochila, 164 testes Node passaram na [execução 49663933097](https://github.com/loplayerofc/Cliente-NTO/actions/runs/49663933097); o teste móvel apontou que posições fixas ainda sobrepunham o perfil. Cabeçalho e navegação foram agrupados em grid de fluxo, a validar em nova execução. Depois: arte original por categoria e animações direcionais.
