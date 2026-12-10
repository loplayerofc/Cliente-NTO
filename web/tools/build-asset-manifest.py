#!/usr/bin/env python3
"""
build-asset-manifest.py — gera web/idle/assets/manifest.json.

Varre web/idle/assets/ e registra cada arquivo com categoria, dimensões e,
para os ícones de itens, o ID do item (nome numérico do arquivo).
Só usa a biblioteca padrão.

Uso:
    python3 web/tools/build-asset-manifest.py
"""
import json
import os
import re
import struct
import sys

ROOT = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
ASSETS = os.path.join(ROOT, "web", "idle", "assets")
OUT = os.path.join(ASSETS, "manifest.json")
IMG_EXT = (".png", ".gif", ".jpg", ".jpeg")


def image_size(path):
    """Largura e altura lendo só o cabeçalho (PNG e GIF)."""
    with open(path, "rb") as f:
        head = f.read(32)
    if head[:8] == b"\x89PNG\r\n\x1a\n":
        w, h = struct.unpack(">II", head[16:24])
        return w, h
    if head[:6] in (b"GIF87a", b"GIF89a"):
        w, h = struct.unpack("<HH", head[6:10])
        return w, h
    return None


def scan(category_dir, rel_root):
    entries = []
    for dirpath, _, files in os.walk(category_dir):
        for name in sorted(files):
            if not name.lower().endswith(IMG_EXT):
                continue
            full = os.path.join(dirpath, name)
            rel = os.path.relpath(full, ASSETS).replace(os.sep, "/")
            size = image_size(full)
            entries.append({
                "file": rel,
                "width": size[0] if size else None,
                "height": size[1] if size else None,
            })
    return entries


def main():
    if not os.path.isdir(ASSETS):
        print("pasta de assets não encontrada:", ASSETS, file=sys.stderr)
        return 1

    categories = {}
    for cat in ("tibia/game", "tibia/ui", "tibia/topbuttons", "items"):
        full = os.path.join(ASSETS, cat)
        if os.path.isdir(full):
            categories[cat] = scan(full, ASSETS)

    # índice de itens: ID numérico -> arquivo
    items = {}
    for e in categories.get("items", []):
        m = re.match(r"^items/(\d+)\.(gif|png)$", e["file"], re.IGNORECASE)
        if m:
            items[int(m.group(1))] = e["file"]

    # molduras de raridade (já estão no diretório de itens)
    rarity = {}
    for key in ("normal", "rare", "epic", "legendary"):
        for ext in ("png", "gif"):
            rel = "items/%s.%s" % (key, ext)
            if os.path.exists(os.path.join(ASSETS, rel)):
                rarity[key] = rel
                break

    manifest = {
        "generated_by": "web/tools/build-asset-manifest.py",
        "source": {
            "tibia": "OtClient 1.7/data/images e data/fonts (reaproveitado)",
            "items": "site Wonsr Close/layout/img/items (reaproveitado)"
        },
        "counts": {k: len(v) for k, v in categories.items()},
        "categories": categories,
        "items": {str(k): v for k, v in sorted(items.items())},
        "rarity": rarity,
        "fonts": sorted(
            os.path.relpath(os.path.join(dp, n), ASSETS).replace(os.sep, "/")
            for dp, _, fs in os.walk(os.path.join(ASSETS, "tibia", "fonts"))
            for n in fs
        ) if os.path.isdir(os.path.join(ASSETS, "tibia", "fonts")) else [],
    }

    with open(OUT, "w", encoding="utf-8") as f:
        json.dump(manifest, f, ensure_ascii=False, indent=1)
    print("manifest:", OUT)
    print("categorias:", manifest["counts"])
    print("itens indexados:", len(items), "| raridades:", sorted(rarity))
    return 0


if __name__ == "__main__":
    sys.exit(main())
