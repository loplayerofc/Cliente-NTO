# Sistemas Shinobi — estado e necessidades

## O que está pronto

Lógica pura em `web/client/js/shinobi-system.js`, com 16 testes em
`web/tests/shinobi-system.test.js`.

Rodar os testes:

```bash
node --test web/tests/shinobi-system.test.js
```

| Regra | Implementação |
| ----- | ------------- |
| Pontos: etapa = 1, saga = +2, rank = +2 | `pointsTotal` |
| Teto da árvore ≈ 1,6× o total | `treeCostCeiling` |
| Sagas contam sempre, sem trava de nível | `addSaga` |
| 5 elementos base, escolhe 2 na criação | `ELEMENTS` (escolha de 2 ainda não implementada na criação) |
| Maestria até Mestre, com máximo | `upgradeMastery` |
| 10 fusões (todos os pares de base) | `fusionList` |
| Fusão exige os dois base em Mestre | `canUnlockFusion`, `unlockFusion` |
| Respec com custo, em outra moeda | `respec(state, wallet, price)` |
| Criação: nível 8, spawn no tutorial (town 12), Konoha (town 1) depois | `createCharacter`, `townAfterTutorial` |
| Validação de nome, vila, estilos e cores | `createCharacter` (erros agregados em `err.details`) |
| Rank visual sem vocação, troca só entre desbloqueados | `rankLooktype`, `canSwitchRank` |

Regras fixas respeitadas nesta parte: nenhuma vocação, nenhuma permissão
`Everyone`, `Tibia.dat` não editado, looktypes propostos só entre os IDs livres
de `outfits.xml`.

## Placeholders que precisam de decisão

Estão marcados no código com `PLACEHOLDER` ou com "a confirmar".

1. Número e nomes dos estágios de maestria (hoje: 4 — iniciante, intermediario, avancado, mestre).
2. Nomes das 5 vilas (hoje: `vila1`…`vila5`).
3. Custo de cada avanço de maestria (`MASTERY_STEP_COST = 1`) e de cada fusão (`FUSION_COST = 1`), em pontos.
4. Moeda e preço do respec.
5. Regra de nome (hoje: 3 a 20 letras, espaço simples entre palavras).
6. Rank inicial (hoje: Aluno).
7. Nomes das fusões. Bakuton (Fogo + Raio), Kōton (Terra + Raio) e Subaton (Vento + Raio) têm fontes a confirmar. As outras 7 não têm nome.
8. Interpretação do "1,6×": hoje é só um teto calculado (`treeCostCeiling`). Ainda não há custo por nó, porque o design não define os nós.
9. Capacidade do personagem novo (o design não diz o valor).

## O que falta para o jogo funcionar

### Sprites (o que eu preciso que o seu amigo produza)

A lista completa está em `SPRITES-NECESSARIOS` na conversa. Resumo:

- 4 outfits base (um por rank), com direções e frames do template de outfit do 8.60.
- Estilos de cabelo e de olhos, só os que já existem no 8.60. Confirmar se há camada de olhos separada.
- Acessórios do Guarda-Roupa, limitados a 2 addons por outfit no 8.60.
- Ícones da árvore (~100 com 4 estágios): elementos, estágios, habilidades de Mestre, 40 ícones de fusão, braços, anéis, keystones, estados de nó, badges de rank.
- 5 emblemas de vila e miniaturas.

**Atenção:** IDs livres em `outfits.xml` não garantem que o ID está livre no `Tibia.dat`. O `.dat` tem 1977 outfits, então os looktypes 21–24 propostos já têm algum visual ali. Antes de usar, é preciso confirmar com o amigo.

### Tiles

Nenhum tile novo é necessário para os sistemas. Falta confirmar se a vila de tutorial (town 12) existe no `nowo.otbm`, porque o `meta.json` do cliente só lista as 7 cidades do recorte.

### Servidor (não feito)

- Migração SQL: colunas de rank, cabelo, olhos, vila e árvore (contadores, maestria, fusões, saldo de respec).
- `createcharacter.php`: remover a escolha de vocação, gravar nível 8, town 12, rank Aluno e os novos campos. O design cita `createchar.php`, mas o arquivo no projeto é `createcharacter.php`.
- Scripts Lua da árvore e do Guarda-Roupa. O protótipo `012-ShinobiCustomization.lua` não está no repositório.
- Comandos e grupos: qualquer comando novo precisa de grupo próprio em `groups.xml`, sem `Everyone`. Preciso do conteúdo de `groups.xml` para desenhar isso.

### Cliente (não feito)

- Telas de criação, Guarda-Roupa, loja e árvore. Só há lógica, sem DOM.
- Protocolo entre cliente e gateway para enviar a árvore e o Guarda-Roupa ao servidor.

## Para eu seguir adiante, preciso de

1. Decisões dos placeholders acima (principalmente 1–4 e 7).
2. Conteúdo de `serv/data/XML/groups.xml`, para os comandos respeitarem a regra de `Everyone`.
3. O protótipo `012-ShinobiCustomization.lua` e o documento de design, se existirem fora do repositório. Sem eles, a lógica se baseia só no que foi descrito na conversa.
4. Confirmação de que os sprites serão produzidos com o amigo, ou o `Tibia.spr` real (ver `web/SPRITES-PENDENTE.md`).
