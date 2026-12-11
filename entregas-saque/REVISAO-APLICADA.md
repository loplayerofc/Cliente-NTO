# Revisão de equivalências — o que foi aplicado

Base: `REVISAO-EQUIVALENCIAS.md` (24 sugestões). O `swap-sugestoes.csv` citado na revisão não veio no anexo; a lista abaixo foi reconstruída da tabela do documento.

**Regra aplicada:** só entra no pool um item que tenha ícone no catálogo (`items-catalog.json`). Sem ícone, o item aparece na mochila sem imagem.

**Resultado:** 13 entradas trocadas (4 diretas da revisão + 9 alternativas com ícone), mais 2 trocas para eliminar as duplicatas. Os 106 itens têm `itemId` distinto e ícone. Nenhum ID repetido.

## Trocas aplicadas

| Entrada | Antes | Agora | Origem |
|---|---|---|---|
| Colete ANBU | [N]Anbu Armor #12289 | [R]Anbu Armor #13676 | revisão #8 |
| Traje Anbu Negro | [N]Anbu Armor #12289 | [E]Anbu Armor #13677 | revisão #9 |
| Tiara Uzumaki | [N]Uchiha ForeHead #14327 | ForeHead ornament #2335 | revisão MÉDIA (clã errado) |
| Pergaminho: Rasenshuriken | Magic Essence #11155 | Chakra Blade #10378 | revisão MÉDIA |

## Trocas por alternativa com ícone (sugestão recusada, substituto escolhido)

| Entrada | Sugestão da revisão (sem ícone) | Agora | Motivo |
|---|---|---|---|
| Bandagem | sasuke bandage #7886 | white piece of cloth #12382 | faixa de pano; sai da duplicata com Erva Medicinal |
| Elixir do Sapo Sennin | ultimate health potion #8473 | blood crystal #9141 | sai da duplicata com Pocao Major. **Escolha fraca**: não há poção livre com ícone |
| Papel de Selado | scroll #1949 | label #2599 | sai da duplicata com Henge |
| Pergaminho: Katon | red tome #1986 | Magic Flame Essence #14381 | fogo; sai da duplicata com Pergaminho Ancestral |
| Pergaminho: Kawarimi | brown book #1950 | jutsusbook #2175 | sai da duplicata com Shunshin |
| Pergaminho: Doton | green tome #1983 | Desert Sulphur #12266 | terra; sai da duplicata com Chidori |
| Pergaminho: Suiton | blue tome #1984 | Blue Sulphurs #12267 | água; sai da duplicata com Rasengan |
| Estilete | knife #2566 | nail #8309 | sai da duplicata com Senbon |
| Kiba | cobrafang dagger #2351 | Canine Fang #5467 | Kiba = presa; sai da duplicata com Katana |

## Trocas recusadas (sem ícone)

| Entrada | Sugestão | Motivo | Mantido |
|---|---|---|---|
| Fuma Shuriken | War Shuriken #11080 | sem ícone | Doton Shuriken #7426 (mantido) |
| Emblema Konoha | emblem #1820 | sem ícone | [-]Konoha ForeHead #2480 (mantido) |
| Pergaminho: Chidori | thunderstorm rune #2315 | sem ícone | witches' grimoire #8702 |
| Pergaminho: Rasengan | Blue Orb #10201 | sem ícone | poem scroll #5952 |
| Espada Kusanagi | Kusanagi #10524 | sem ícone | Chidori Katana #10493 |
| Kunai de Treino | Kunai Staff #12293 | sem ícone | Elite Kunai #12295 |
| Kunai Padrão | Shunshin Kunai #12287 | sem ícone | Sand Shuriken #12392 |
| Tinta Sumi | inkwell #2600 | sem ícone | special flask #8205 |
| Pergaminho: Tsukuyomi | Sharingan Selo #10528 | sem ícone | Ghost's Tear #9662 |
| Estátua Gedo | demon trophy #1882 / monument #1445 | sem ícone | Yata No Kagami #11057 |
| Ampola de Veneno Puro (baixa) | green flask #2009 | sem ícone | Demon Dust #5527 |
| Jaqueta Uzumaki (baixa) | — | sem substituto | Yonbi Armor #11678 (decisão pendente) |

## Pendências

1. **Ícones dos 20 IDs sugeridos.** Os ícones não estão no repositório nem no histórico. Dá para extrair do `Tibia.spr` no PC (pipeline de sprites, ainda pendente) ou gerar provisórios por IA. Com os ícones, as trocas recusadas podem ser aplicadas.
2. **Duplicatas resolvidas:** Fuma de Aço Negro passou a Shuriken Shield #12292 e Emblema Konoha passou a ForeHead adornment #2341 (ambos com ícone). **Encaixes fracos, revisar:** o nome do Shuriken Shield é de escudo, não de shuriken; o ForeHead adornment é um enfeite de testa, não um emblema de vila.
3. **Jaqueta Uzumaki:** renomear a entrada para "Armadura Yonbi" ou manter o nome.
4. **Elixir do Sapo Sennin → blood crystal:** é um substituto fraco. Trocar quando houver poção com ícone.
