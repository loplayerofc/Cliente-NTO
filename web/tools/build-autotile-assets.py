#!/usr/bin/env python3
"""Gera PNGs locais e manifesto de autotiles a partir do Tibia 8.60.
Uso: python web/tools/build-autotile-assets.py "OtClient 1.7/data/things/860/Tibia.dat" "OtClient 1.7/data/things/860/Tibia.spr"
Os PNGs extraídos são referências locais. Não os versione nem redistribua sem autorização.
"""
from __future__ import annotations
import importlib.util, json, subprocess, argparse, struct
from pathlib import Path

ROOT = Path(__file__).resolve().parents[2]
SELECTION = ROOT / "web/idle/data/autotile-selection.json"
PARSER = ROOT / "web/tools/parse-dat-860.js"
EXTRACTOR = ROOT / "web/tools/extract-spr.py"
DEFAULT_ASSETS = ROOT / "web/idle/assets/tiles-860"
DEFAULT_MANIFEST = ROOT / "web/idle/data/sprite-manifest.json"
DEFAULT_WORLD = ROOT / "web/idle/data/world"

def load_extractor():
    spec = importlib.util.spec_from_file_location("extract_spr", EXTRACTOR)
    module = importlib.util.module_from_spec(spec)
    spec.loader.exec_module(module)
    return module

def read_object_client_ids(world_dir: Path):
    """Lê os clientIds preservados nos sidecars NTOB, sem depender do navegador."""
    ids = set()
    if not world_dir.exists():
        return ids
    for path in sorted(world_dir.glob("z*.objects.bin")):
        data = path.read_bytes()
        if len(data) < 28:
            raise ValueError(f"Sidecar NTOB truncado: {path}")
        magic, version, record_size, x0, y0, w, h, count = struct.unpack_from("<4sHHIIIII", data)
        if magic != b"NTOB" or version != 1 or record_size != 10:
            raise ValueError(f"Formato NTOB não suportado: {path}")
        if len(data) != 28 + count * record_size:
            raise ValueError(f"Tamanho inválido no sidecar: {path}")
        for index in range(count):
            _, _, client_id, _ = struct.unpack_from("<IHHH", data, 28 + index * record_size)
            if client_id:
                ids.add(client_id)
    return ids


def read_ground_client_ids(world_dir: Path):
    """Lê os CIDs de piso dos mapas extraídos (z*.bin), ignorando sidecars NTOB."""
    ids = set()
    if not world_dir.exists():
        return ids
    for path in sorted(world_dir.glob("z*.bin")):
        if path.name.endswith(".objects.bin"):
            continue
        data = path.read_bytes()
        if len(data) < 16:
            raise ValueError(f"Mapa truncado: {path}")
        x0, y0, width, height = struct.unpack_from("<IIII", data)
        count = width * height
        expected = 16 + count * 3
        if len(data) < expected:
            raise ValueError(f"Mapa truncado: {path} (esperado ao menos {expected} bytes)")
        for index in range(count):
            client_id = struct.unpack_from("<H", data, 16 + index * 3)[0]
            if client_id:
                ids.add(client_id)
    return ids

def main():
    ap = argparse.ArgumentParser(description=__doc__)
    ap.add_argument("dat", type=Path)
    ap.add_argument("spr", type=Path)
    ap.add_argument("--assets", type=Path, default=DEFAULT_ASSETS)
    ap.add_argument("--manifest", type=Path, default=DEFAULT_MANIFEST)
    ap.add_argument("--world", type=Path, default=DEFAULT_WORLD,
                    help="Pasta com z*.objects.bin gerados por extract_map.py")
    args = ap.parse_args()
    args.manifest.parent.mkdir(parents=True, exist_ok=True)
    index_path = args.manifest.with_suffix(".dat-index.tmp.json")
    objects_path = args.manifest.with_suffix(".objects-index.tmp.json")
    ids_path = args.manifest.with_suffix(".objects-ids.tmp.json")
    object_ids = sorted(read_object_client_ids(args.world))
    ids_path.write_text(json.dumps(object_ids), encoding="utf-8")
    subprocess.run(["node", str(PARSER), str(args.dat), str(index_path),
                    str(objects_path), str(ids_path)], check=True)
    index = json.loads(index_path.read_text(encoding="utf-8"))
    object_index = json.loads(objects_path.read_text(encoding="utf-8"))
    for temporary in (index_path, objects_path, ids_path):
        temporary.unlink(missing_ok=True)
    ground = {item["clientId"]: item for item in index["groundItems"]}
    selection = json.loads(SELECTION.read_text(encoding="utf-8"))
    selected_families = {
        int(cid): family
        for family, cids in selection["families"].items()
        for cid in cids
    }
    # Inclui todo piso válido usado na região, além da seleção manual.
    used_ground_ids = read_ground_client_ids(args.world)
    tile_ids = sorted(set(selected_families) | used_ground_ids)
    extractor = load_extractor()
    data, signature, count, offsets, ends, _ = extractor.read_spr(args.spr)
    args.assets.mkdir(parents=True, exist_ok=True)
    manifest = {"version": 2, "sourceVersion": "Tibia 8.60",
        "sourceSignature": f"0x{signature:08x}", "tileSize": 32,
        "spritePath": "assets/tiles-860/sprite_{id}.png", "tiles": {}, "objects": {}}
    exported, missing = set(), []
    for cid in tile_ids:
        item = ground.get(cid)
        if not item:
            if cid in selected_families:
                missing.append(cid)
            continue
        px, py = int(item["patternX"]), int(item["patternY"])
        sprite_ids = item["spriteIds"][:px * py]
        for sprite_id in set(sprite_ids):
            if sprite_id and sprite_id not in exported:
                rgba, _ = extractor.decode_sprite(data, offsets, ends, sprite_id)
                (args.assets / f"sprite_{sprite_id}.png").write_bytes(extractor.png_bytes(rgba))
                exported.add(sprite_id)
        family = selected_families.get(cid, f"ground-{cid}")
        manifest["tiles"][str(cid)] = {
            "family": family, "patternX": px, "patternY": py,
            "sprites": sprite_ids}
    object_exported_before = len(exported)
    for item in object_index["items"]:
        sprite_ids = item["sprites"]
        for sprite_id in set(sprite_ids):
            if sprite_id and sprite_id not in exported:
                rgba, _ = extractor.decode_sprite(data, offsets, ends, sprite_id)
                (args.assets / f"sprite_{sprite_id}.png").write_bytes(extractor.png_bytes(rgba))
                exported.add(sprite_id)
        manifest["objects"][str(item["clientId"])] = {
            "width": item["width"], "height": item["height"],
            "realSize": item["realSize"], "layers": item["layers"],
            "patternX": item["patternX"], "patternY": item["patternY"],
            "patternZ": item["patternZ"], "phases": item["phases"],
            "sprites": sprite_ids
        }
    args.manifest.parent.mkdir(parents=True, exist_ok=True)
    args.manifest.write_text(json.dumps(manifest, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")
    print(json.dumps({"groundTiles": len(manifest["tiles"]),
        "groundCidsFoundInWorld": len(used_ground_ids),
        "mapObjects": len(manifest["objects"]),
        "missingObjectCids": object_index["missingClientIds"],
        "objectSprites": len(exported) - object_exported_before,
        "exportedSprites": len(exported), "missingCids": missing,
        "assets": str(args.assets), "manifest": str(args.manifest),
        "notice": "PNGs locais; não versionar nem redistribuir."}, ensure_ascii=False, indent=2))

if __name__ == "__main__":
    main()
