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

Os valores iniciais de afinidade são propostas de balanceamento da alpha. Os sprites atuais de personagem são mantidos até a etapa de arte. Os pisos da WONSR ainda exigem validação visual de camadas e as escadas originais permanecem pendentes.

## Entrega V3

Implementados: caça por recursos, experiência e níveis, três slots de equipamento, comparação de atributos, consumíveis, compra/venda, recuperação offline limitada a duas horas, exportação/importação de saves, controles de toque, padrões de chão ancorados ao mundo e correção da ordem dos quadrantes de objetos. Entidades sem arte final ganharam silhuetas originais em pixel art.

Pendências para fechar a beta: inspeção visual do mundo real com o atlas local, transições verticais originais, sprites direcionais específicos e efeitos de habilidade, chefes e regiões adicionais, testes completos em Chrome/Edge e celular e balanceamento longo. Nenhum teste unitário substitui um teste de jogabilidade em navegador real.
