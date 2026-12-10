#!/usr/bin/env python3
"""
build-items-catalog.py — gera web/idle/data/items-catalog.json.

Junta os nomes de serv/data/items/items.xml aos ícones de
web/idle/assets/items (listados em web/idle/assets/manifest.json).
Só entram itens que têm ícone, para o saque e a mochila não mostrarem
slots sem imagem.

Uso:
    python3 web/tools/build-items-catalog.py
"""
import json
import os
import re
import sys

ROOT = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
ITEMS_XML = os.path.join(ROOT, "serv", "data", "items", "items.xml")
MANIFEST = os.path.join(ROOT, "web", "idle", "assets", "manifest.json")
OUT = os.path.join(ROOT, "web", "idle", "data", "items-catalog.json")


def main():
    if not os.path.exists(ITEMS_XML) or not os.path.exists(MANIFEST):
        print("fontes não encontradas (items.xml ou manifest.json)", file=sys.stderr)
        return 1

    names = {}
    with open(ITEMS_XML, encoding="latin1") as f:
        text = f.read()
    for m in re.finditer(r'<item\s+id="(\d+)"([^>]*)>', text):
        n = re.search(r'\bname="([^"]*)"', m.group(2))
        if n:
            names[int(m.group(1))] = n.group(1)

    with open(MANIFEST, encoding="utf-8") as f:
        manifest = json.load(f)

    items = []
    for key, rel in manifest["items"].items():
        sid = int(key)
        if sid < 100:  # IDs abaixo de 100 não são itens válidos no Tibia
            continue
        items.append({
            "id": sid,
            "name": names.get(sid) or ("Item #%d" % sid),
            "icon": "assets/" + rel,
        })
    items.sort(key=lambda it: it["id"])

    out = {
        "generated_by": "web/tools/build-items-catalog.py",
        "count": len(items),
        "rarity": {k: "assets/" + v for k, v in manifest.get("rarity", {}).items()},
        "items": items,
    }
    with open(OUT, "w", encoding="utf-8") as f:
        json.dump(out, f, ensure_ascii=False, separators=(",", ":"))
    print("catálogo:", OUT, "| itens:", len(items), "| com nome do XML:", sum(1 for it in items if it["id"] in names))
    return 0


if __name__ == "__main__":
    sys.exit(main())
