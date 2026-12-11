#!/usr/bin/env python3
"""Gera PNGs locais e manifesto de autotiles a partir do Tibia 8.60.
Uso: python web/tools/build-autotile-assets.py "OtClient 1.7/data/things/860/Tibia.dat" "OtClient 1.7/data/things/860/Tibia.spr"
Os PNGs extraídos são referências locais. Não os versione nem redistribua sem autorização.
"""
from __future__ import annotations
import importlib.util, json, subprocess, argparse
from pathlib import Path

ROOT = Path(__file__).resolve().parents[2]
SELECTION = ROOT / "web/idle/data/autotile-selection.json"
PARSER = ROOT / "web/tools/parse-dat-860.js"
EXTRACTOR = ROOT / "web/tools/extract-spr.py"
DEFAULT_ASSETS = ROOT / "web/idle/assets/tiles-860"
DEFAULT_MANIFEST = ROOT / "web/idle/data/sprite-manifest.json"

def load_extractor():
    spec = importlib.util.spec_from_file_location("extract_spr", EXTRACTOR)
    module = importlib.util.module_from_spec(spec)
    spec.loader.exec_module(module)
    return module

def main():
    ap = argparse.ArgumentParser(description=__doc__)
    ap.add_argument("dat", type=Path)
    ap.add_argument("spr", type=Path)
    ap.add_argument("--assets", type=Path, default=DEFAULT_ASSETS)
    ap.add_argument("--manifest", type=Path, default=DEFAULT_MANIFEST)
    args = ap.parse_args()
    index_path = args.manifest.with_suffix(".dat-index.tmp.json")
    subprocess.run(["node", str(PARSER), str(args.dat), str(index_path)], check=True)
    index = json.loads(index_path.read_text(encoding="utf-8"))
    index_path.unlink(missing_ok=True)
    ground = {item["clientId"]: item for item in index["groundItems"]}
    selection = json.loads(SELECTION.read_text(encoding="utf-8"))
    extractor = load_extractor()
    data, signature, count, offsets, ends, _ = extractor.read_spr(args.spr)
    args.assets.mkdir(parents=True, exist_ok=True)
    manifest = {"version": 2, "sourceVersion": "Tibia 8.60",
        "sourceSignature": f"0x{signature:08x}", "tileSize": 32,
        "spritePath": "assets/tiles-860/sprite_{id}.png", "tiles": {}}
    exported, missing = set(), []
    for family, cids in selection["families"].items():
        for cid in cids:
            item = ground.get(cid)
            if not item:
                missing.append(cid)
                continue
            px, py = int(item["patternX"]), int(item["patternY"])
            sprite_ids = item["spriteIds"][:px * py]
            for sprite_id in set(sprite_ids):
                if sprite_id and sprite_id not in exported:
                    rgba, _ = extractor.decode_sprite(data, offsets, ends, sprite_id)
                    (args.assets / f"sprite_{sprite_id}.png").write_bytes(extractor.png_bytes(rgba))
                    exported.add(sprite_id)
            manifest["tiles"][str(cid)] = {
                "family": family, "patternX": px, "patternY": py,
                "sprites": sprite_ids}
    args.manifest.parent.mkdir(parents=True, exist_ok=True)
    args.manifest.write_text(json.dumps(manifest, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")
    print(json.dumps({"groundTiles": len(manifest["tiles"]),
        "exportedSprites": len(exported), "missingCids": missing,
        "assets": str(args.assets), "manifest": str(args.manifest),
        "notice": "PNGs locais; não versionar nem redistribuir."}, ensure_ascii=False, indent=2))

if __name__ == "__main__":
    main()
