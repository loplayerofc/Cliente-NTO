#!/usr/bin/env python3
"""
Preenche o `itemId` do pool da tabela de saque a partir do items.xml.

Uso (na raiz do repositório):
  python3 web/tools/map-drop-table.py \
      --pool /tmp/arena-coding-uploads/drop-table.json \
      --xml serv/data/items/items.xml \
      --catalog web/idle/data/items-catalog.json \
      --out web/idle/data/drop-table.json \
      --csv web/idle/data/pool-itens.csv

Regras de casamento (nesta ordem):
  1. ALIASES (nome equivalente escolhido à mão no items.xml);
  2. nome exato;
  3. nome sem acento e sem pontuação.
Só conta como casamento um ID que tenha ícone no catálogo do navegador.
Nomes sem casamento saem do pool (o doc da tabela manda apagar esses).
Os IDs são escolhidos pelo primeiro item do XML com aquele nome.
"""
import argparse
import csv
import json
import re
import unicodedata
import xml.etree.ElementTree as ET


# Nome da tabela -> nome equivalente no items.xml (escolha manual).
# Itens "Vocation" não são usados: sistema sem vocações.
ALIASES = {
    "Pocao de Vida Pequena": "Small Health Potion",
    "Pocao de Chakra Pequena": "Small Chakra Potion",
    "Onigiri": "bread",
    "Bandagem": "erva medicinal",
    "Pocao de Vida Media": "Great Health Potion",
    "Pocao de Chakra Media": "Great Chakra Potion",
    "Antidoto": "antidote potion",
    "Bolo de Ramen": "cake",
    "Pocao de Vida Forte": "strong health potion",
    "Pocao de Chakra Forte": "strong mana potion",
    "Elixir de Cura": "great spirit potion",
    "Kit Medico de Senju": "life crystal",
    "Pocao Major": "Divine Health Potion",
    "Elixir de Chakra": "Demonic Chakra Potion",
    "Elixir do Sapo Sennin": "Divine Health Potion",
    "Pergaminho em Branco": "blank paper",
    "Papel de Selado": "pergaminho secreto",
    "Corda Shinobi": "rope",
    "Tinta Sumi": "special flask",
    "Raiz Medicinal": "blood herb",
    "Fragmento de Ferramenta": "shard",
    "Vial de Veneno": "vial",
    "Pergaminho Selado": "Shukaku Selead",
    "Ampola de Veneno Puro": "Demon Dust",
    "Lacre de Selado": "Matatabi Selead",
    "Pedra de Aficao": "crystal of power",
    "Pergaminho Ancestral": "spellbook of Dragha",
    "Fragmento do Selo Uzumaki": "Kurama Selead",
    "Essencia de Bijuu": "Mistic Flame Essence",
    "Kunai de Treino": "Elite Kunai",
    "Shuriken Comum": "Shuriken",
    "Papel Explosivo": "Bomb Explosive",
    "Senbon": "Senbone",
    "Kunai Padrao": "Sand Shuriken",
    "Shuriken de Aco": "Demonic Shuriken",
    "Bo Shuriken": "Bashousen",
    "Estilete": "Senbone",
    "Fuma Shuriken": "Doton Shuriken",
    "Kunai Composta": "Kunai Explosive",
    "Shuriken Gigante": "Densetsu No Kaze",
    "Shuriken Giratoria": "Kage Raiton Shuriken",
    "Shuriken de Placa Pesada": "Kage Fire Shuriken",
    "Fuma de Aco Negro": "Doton Shuriken",
    "Hiraishin no Kunai": "Hiraishin Kunai",
    "Espada Curta": "Bandit Sword",
    "Luva de Treino": "Gennin Glover",
    "Nodachi": "Ninja Sword",
    "Luva de Taijutsu": "Lee Glover",
    "Kusarigama": "Blade Scythe",
    "Tanto Anbu": "Dual Sword",
    "Kiba": "Katana",
    "Nuibari": "Spectro Sword",
    "Kubikiriboucho": "Kubikiribocho",
    "Hiramekarei": "Raijin Sword",
    "Samehada": "[Selead]Samehada",
    "Espada Kusanagi": "Chidori Katana",
    "Colete de Treino": "[N]Naruto Gennin Shirt",
    "Roupa Genin": "[N]Kiba Gennin Shirt",
    "Sandalias Shinobi": "[N]Gennin Boots",
    "Colete Konoha": "[N]Tsunade Shirt",
    "Roupa Chunin": "[N]Orochimaru Tunic",
    "Manto Leve": "[N]Haku Coat",
    "Roupa Jonin": "[N]Jiraya Shirt",
    "Colete Pesado": "[N]Chouji Armor",
    "Colete ANBU": "[N]Anbu Armor",
    "Jaqueta Uzumaki": "[N]Yonbi Armor",
    "Manto Akatsuki": "[N]Akatsuki Tunic",
    "Traje Anbu Negro": "[N]Anbu Armor",
    "Traje do Modo Sennin": "[N]Naruto Sennin Tunic",
    "Bandana Konoha": "[-]Konoha ForeHead",
    "Pulseira Simples": "Kote",
    "Cinto de Corda": "elvenhair rope",
    "Anel de Chakra": "Red Ring",
    "Colar de Contas": "Star Necklace",
    "Cinta Shinobi": "Scarf Of Asuma",
    "Bracelete de Aco": "Raikage Bracelet",
    "Corrente de Selado": "Uzumaki Necklace",
    "Tiara Uzumaki": "[N]Uchiha ForeHead",
    "Anel Uchiha": "Akatsuki Ring",
    "Colar Senju": "Hokage Necklace",
    "Anel Rinnegan": "Blue Ring",
    "Pergaminho: Henge no Jutsu": "pergaminho secreto",
    "Pergaminho: Kawarimi no Jutsu": "gemmed book",
    "Pergaminho: Bunshin no Jutsu": "grey small book",
    "Pergaminho: Shunshin no Jutsu": "gemmed book",
    "Pergaminho: Kage Bunshin no Jutsu": "purple tome",
    "Pergaminho: Katon: Gokakyu no Jutsu": "spellbook of Dragha",
    "Pergaminho: Doton: Yomi Numa": "witches' grimoire",
    "Pergaminho: Suiton: Suiryudan": "poem scroll",
    "Pergaminho: Rasengan": "poem scroll",
    "Pergaminho: Chidori": "witches' grimoire",
    "Pergaminho: Amaterasu": "Demon Flame Essence",
    "Pergaminho: Kamui": "Giant Eye",
    "Pergaminho: Rasenshuriken": "Magic Essence",
    "Pergaminho: Tsukuyomi": "Ghost's Tear",
    "Pergaminho: Chibaku Tensei": "Blue Sphere Piece",
    "Emblema Konoha": "[-]Konoha ForeHead",
    "Distintivo de Jonin": "medal of honour",
    "Mascara ANBU": "[-]Anbu Mask",
    "Selo Kage": "Juubi Selead",
    "Selo do Kyuubi": "Kyubi Tail",
    "Estatua Gedo": "Yata No Kagami",
}


# Revisão de equivalências (REVISAO-EQUIVALENCIAS.md), só com IDs que têm ícone
# no catálogo. Trocas sem ícone foram recusadas (ver web/idle/data/REVISAO-APLICADA.md).
# Override tem prioridade sobre ALIASES e é checado contra o catálogo.
OVERRIDES = {
    "Colete ANBU": 13676,                       # [R]Anbu Armor (raro = [R])
    "Traje Anbu Negro": 13677,                  # [E]Anbu Armor (épico = [E])
    "Tiara Uzumaki": 2335,                      # ForeHead ornament (clã errado antes)
    "Pergaminho: Rasenshuriken": 10378,         # Chakra Blade
    "Bandagem": 12382,                          # white piece of cloth (faixa de pano)
    "Papel de Selado": 2599,                    # label (tira de selo)
    "Pergaminho: Katon: Gokakyu no Jutsu": 14381,  # Magic Flame Essence (fogo)
    "Pergaminho: Kawarimi no Jutsu": 2175,      # jutsusbook (saía de gemmed book duplicado)
    "Pergaminho: Doton: Yomi Numa": 12266,      # Desert Sulphur (terra)
    "Pergaminho: Suiton: Suiryudan": 12267,     # Blue Sulphurs (água)
    "Kiba": 5467,                               # Canine Fang (Kiba = presa)
    "Estilete": 8309,                           # nail (lâmina pequena)
    "Elixir do Sapo Sennin": 9141,              # blood crystal (sem poção livre com ícone)
    "Fuma de Aco Negro": 12292,                 # Shuriken Shield (saía de Doton Shuriken duplicado; encaixe fraco)
    "Emblema Konoha": 2341,                     # ForeHead adornment (saía de Konoha ForeHead duplicado; encaixe fraco)
}

def norm(s):
    s = unicodedata.normalize("NFKD", s).encode("ascii", "ignore").decode()
    return re.sub(r"[^a-z0-9]+", " ", s.lower()).strip()


def load_xml_names(path):
    """Devolve {nome: [ids...]} para itens com id numérico (inclui fromid..toid)."""
    names = {}
    root = ET.parse(path).getroot()
    for it in root.iter("item"):
        name = it.get("name")
        if not name:
            continue
        if it.get("id") and it.get("id").isdigit():
            ids = [int(it.get("id"))]
        elif it.get("fromid") and it.get("toid") and it.get("fromid").isdigit() and it.get("toid").isdigit():
            ids = list(range(int(it.get("fromid")), int(it.get("toid")) + 1))
        else:
            continue
        names.setdefault(name, []).extend(ids)
    return names


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--pool", required=True)
    ap.add_argument("--xml", required=True)
    ap.add_argument("--catalog", required=True)
    ap.add_argument("--out", required=True)
    ap.add_argument("--csv", required=True)
    a = ap.parse_args()

    with open(a.pool, encoding="utf-8") as f:
        table = json.load(f)
    with open(a.catalog, encoding="utf-8") as f:
        catalog_ids = {it["id"] for it in json.load(f)["items"]}

    names = load_xml_names(a.xml)
    by_norm = {}
    for n, ids in names.items():
        by_norm.setdefault(norm(n), []).extend(ids)

    id_to_name = {}
    for n, ids in names.items():
        for i in ids:
            id_to_name.setdefault(i, n)

    kept, dropped, rows = [], [], []
    for p in table["pool"]:
        ids = []
        how = "alias"
        if p["name"] in OVERRIDES:
            oid = OVERRIDES[p["name"]]
            if oid not in catalog_ids:
                raise SystemExit(f"override sem ícone: {p['name']} -> {oid}")
            ids = [oid]
            how = "revisao"
        alias = ALIASES.get(p["name"]) if not ids else None
        if alias:
            ids = [i for i in names.get(alias, []) if i in catalog_ids]
        if not ids:
            how = "exato"
            ids = [i for i in names.get(p["name"], []) if i in catalog_ids]
        if not ids:
            how = "normalizado"
            ids = [i for i in by_norm.get(norm(p["name"]), []) if i in catalog_ids]
        if ids:
            p["itemId"] = ids[0]
            kept.append(p)
            rows.append([p["name"], p["group"], p["rarity"], p["etapaMin"], ids[0], id_to_name.get(ids[0], ""), how])
        else:
            p["itemId"] = None
            dropped.append(p)
            rows.append([p["name"], p["group"], p["rarity"], p["etapaMin"], "", "", "SEM CORRESPONDENCIA"])

    table["pool"] = kept
    table["_mapeamento"] = {
        "casados": len(kept),
        "removidos": [p["name"] for p in dropped],
        "fonte": "serv/data/items/items.xml",
    }

    with open(a.out, "w", encoding="utf-8") as f:
        json.dump(table, f, ensure_ascii=False, indent=2)
        f.write("\n")
    with open(a.csv, "w", encoding="utf-8", newline="") as f:
        w = csv.writer(f)
        w.writerow(["name", "group", "rarity", "etapaMin", "itemId", "nomeNoItemsXml", "casamento"])
        w.writerows(rows)

    print(f"casados: {len(kept)} | removidos: {len(dropped)}")
    for p in dropped:
        print("  sem correspondência:", p["group"], p["rarity"], p["name"])


if __name__ == "__main__":
    main()
