# NaruTibia — Tabela de Saque Curada

Arquivos deste pacote:

| Arquivo | Para quê serve |
|---|---|
| `drop-table.json` | Regras + pool de itens. É o que o jogo carrega em runtime. |
| `pool-itens.csv` | Mesmo pool em planilha, para você preencher o `itemId` mapeando contra o seu `items.xml`. |
| `TABELA-DE-SACUE.md` | Este documento: regras, algoritmo e passo a passo de integração. |

---

## 1. Regras gerais

1. Ao concluir uma etapa, rola-se **35% de chance de item** (como hoje).
2. Se acertar, o item é sorteado **pela nova tabela** — nunca mais "qualquer um dos 838".
3. **Ouro** continua rendo sempre e cresce com o rank (fórmula sugerida na §6).
4. Itens **empilham por tipo + raridade até 100**, como já está implementado.
5. **Nunca caem**: grupos `missao`, `evento` e `loja` (definido em `rules.excludeGroups`).

---

## 2. Faixas de etapa

A progressão é dividida em 5 faixas. Cada faixa libera grupos novos:

| Faixa | Nome | Etapas | Grupos liberados |
|---|---|---|---|
| **A** | Iniciante | 1–5 | consumível, material, ferramenta |
| **B** | Chunin | 6–12 | + arma, armadura, acessório |
| **C** | Jonin | 13–20 | + jutsu (pergaminhos) |
| **D** | Elite/ANBU | 21–30 | + tesouro (emblemas, máscaras, selos) |
| **E** | Kage | 31+ | tudo |

> Os cortes (`etapaMin`/`etapaMax`) estão no JSON e são só números — ajuste à vontade para casar com o ritmo do seu jogo.

---

## 3. Pesos de raridade por faixa

Depois de saber a faixa da etapa, sorteia-se a **raridade** com estes pesos (somam 100):

| Faixa | Comum | Incomum | Raro | Épico | Lendário |
|---|---|---|---|---|---|
| A (1–5) | 70 | 25 | 5 | 0 | 0 |
| B (6–12) | 55 | 30 | 13 | 2 | 0 |
| C (13–20) | 40 | 32 | 20 | 7 | 1 |
| D (21–30) | 25 | 30 | 28 | 14 | 3 |
| E (31+) | 15 | 25 | 32 | 21 | 7 |

**Bônus por rank** (`rankBonus` no JSON): a cada rank do jogador, some **+1 ao peso de raro, +0,5 de épico e +0,2 de lendário** (teto de +10 no total) e renormalize. Assim o rank "faz o saque melhorar", como o ouro já faz.

---

## 4. Grupos

| Grupo | Conteúdo | Onde cai |
|---|---|---|
| `consumivel` | poções de vida/chakra, comidas, antídoto | A+ |
| `material` | pergaminhos em branco, ervas, venenos, lacres | A+ |
| `ferramenta` | kunai, shuriken, fuma, papel explosivo | A+ |
| `arma` | espadas, kusarigama, lâminas dos Sete Espadachins | B+ |
| `armadura` | coletes, roupas de rank, mantos | B+ |
| `acessorio` | bandanas, anéis, colares, tiaras | B+ |
| `jutsu` | pergaminhos de jutsu (Henge → Chibaku Tensei) | C+ |
| `tesouro` | emblemas, máscara ANBU, selos, estátua Gedō | D+ |

---

## 5. Algoritmo de sorteio (pseudocódigo)

```js
function sortearSaque(etapa, rank) {
  const faixa  = faixas.find(f => etapa >= f.etapaMin &&
                     (f.etapaMax === null || etapa <= f.etapaMax));
  const pesos  = aplicarBonusRank(rarityWeightsByFaixa[faixa.id], rank);

  let candidatos = [];
  for (let t = 0; t < rules.maxRarityRetries; t++) {        // retry evita "caiu vazio"
    const raridade = sortearPorPeso(pesos);
    candidatos = pool.filter(i =>
      faixa.grupos.includes(i.group) &&
      i.rarity === raridade &&
      i.etapaMin <= etapa
    );
    if (candidatos.length) break;
  }
  if (!candidatos.length) {                                 // fallback final
    candidatos = pool.filter(i =>
      i.group === rules.fallback.group && i.rarity === rules.fallback.rarity);
  }
  return sortear(candidatos);                               // peso 1 por item
}
```

**Ordem importa:** sorteia-se a *raridade primeiro* (para respeitar a tabela da §3), depois o *grupo entre os que têm item naquela raridade*, depois o *item*. A simulação de 100k sorteios na etapa 25/rank 5 ficou em ~30% raro, ~15% épico, ~3,6% lendário, sem nenhum retry.

Os únicos casos em que a raridade sai temporariamente sem candidato são **etapa 6–9 (épico, 2%)** e **etapa 13–14 (lendário, 1%)** — o retry cai em outra raridade e o jogador nem percebe.

---

## 6. Fórmula de ouro (sugestão)

Hoje o ouro já cresce com o rank. Caso queira referência:

```
ouro = arredondar( (4 + 2 × min(etapa, 50)) × (1 + 0,10 × rank) )
# V9: teto de crescimento na etapa 50, sem alterar ouro já acumulado.
```

- Etapa 1, rank 0 → 6 de ouro · Etapa 10, rank 5 → 70 · Etapa 25, rank 10 → 285.

---

## 7. Integração passo a passo

1. **Carregue** o `drop-table.json` junto dos seus assets (mesmo jeito que você carrega os ícones).
2. **Substitua** o sorteio atual ("qualquer um dos 838") pela chamada `sortearSaque(etapa, rank)` da §5.
3. **Mantenha** o roll de 35% e a lógica de empilhamento como estão — só o *pool* muda.
4. **Plugar o ouro**: some o resultado da fórmula (ou a sua fórmula atual) a cada etapa, com ou sem item.
5. **Console**: registre no console do jogo algo como
   `[SAQUE] Etapa 12 → Poção de Vida Forte (raro) + 46 de ouro`.
6. **Testes** (os seus 39 + novos):
   - etapa 1 nunca devolve arma/armadura/jutsu/tesouro;
   - etapa 5 nunca devolve raro acima do peso (estatístico, ~5%);
   - item com `etapaMin > etapa` nunca aparece;
   - grupos de `excludeGroups` nunca aparecem;
   - stack nunca passa de 100.

---

## 8. Mapear para o seu `items.xml`

Os 106 nomes do pool são **sugestões temáticas** (canônicas de Naruto). O passo real é ligá-los aos seus 838 itens:

1. Abra `pool-itens.csv` no LibreOffice/Excel.
2. Para cada linha, procure no seu `items.xml` (ou na lista dos 710 nomes conhecidos) e preencha a coluna **`itemId`**.
3. Estratégia de busca em ordem:
   - nome exato ("Kunai de Treino");
   - por trecho ("Kunai", "Poção de Vida", "Pergaminho");
   - se não existir: **apague a linha** — o retry cobre, ou troque por um item equivalente que exista.
4. Copie os `itemId` preenchidos de volta para o JSON (`itemId` de cada entrada do `pool`) — ou faça o jogo ler direto o CSV.
5. Itens que aparecem como `Item #id` (os 128 sem nome) também servem, se você souber o que são: renomeie-os no `items.xml` e use-os no pool.

---

## 9. Ajustes finos (opcionais)

- **Peso por item**: hoje todos os itens do mesmo grupo+raridade têm peso 1. Se quiser que "Poção de Vida Pequena" caia mais que "Kit Médico de Senju", adicione `"weight": 3` na entrada e some no `sortearPorPeso`.
- **Lendários únicos**: marque `"unique": true` nos 12 lendários e, no inventário, bloqueie o segundo exemplar.
- **Só cai o que você não tem**: filtre o pool por itens já coletados antes de sortear (bom para tesouros de coleção).
- **Fim de etapa bônus**: dobre a chance (35% → 70%) na última etapa de cada saga para dar recompensa de marco.
- **Missões de resgate de item**: use o mesmo `pool`, mas com `faixa` fixa — em vez da etapa atual.
