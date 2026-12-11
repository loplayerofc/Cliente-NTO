#!/usr/bin/env python3
"""Diagnóstico textual da área de Konoha sem precisar de captura de tela.

Uso:
  python web/tools/inspect-konoha.py
  python web/tools/inspect-konoha.py --radius 28 --floor 7
  python web/tools/inspect-konoha.py --x 2051 --y 2038 --radius 20 --floor 5

Lê os z*.bin e z*.objects.bin locais e imprime uma planta ASCII,
frequência de pisos e objetos para planejar o remapeamento com coordenadas reais.
Não altera nenhum arquivo.
"""
import argparse
import json
import struct
import xml.etree.ElementTree as ET
from collections import Counter, defaultdict
from pathlib import Path

ROOT = Path(__file__).resolve().parents[2]
WORLD = ROOT / "web/idle/data/world"
MANIFEST = ROOT / "web/idle/data/sprite-manifest.json"
ITEMS = ROOT / "web/idle/data/items.json"
ITEMS_XML = ROOT / "serv/data/items/items.xml"
ITEMS_CSV = ROOT / "web/idle/data/items-xml-lista.csv"


def read_region(path):
    data = path.read_bytes()
    if len(data) < 16:
        raise ValueError(f"Mapa truncado: {path}")
    x0, y0, w, h = struct.unpack_from("<IIII", data)
    count = w * h
    if len(data) != 16 + count * 3:
        raise ValueError(f"Tamanho inesperado em {path}")
    tiles = []
    for i in range(count):
        cid, flags = struct.unpack_from("<HB", data, 16 + i * 3)
        tiles.append((cid, flags))
    return x0, y0, w, h, tiles


def read_objects(path, expected):
    result = defaultdict(list)
    if not path.exists():
        return result
    data = path.read_bytes()
    if len(data) < 28:
        raise ValueError(f"Sidecar truncado: {path}")
    magic, version, size, x0, y0, w, h, count = struct.unpack_from("<4sHHIIIII", data)
    if magic != b"NTOB" or version != 1 or size != 10:
        raise ValueError(f"Formato NTOB inválido: {path}")
    if (x0, y0, w, h) != expected or len(data) != 28 + count * size:
        raise ValueError(f"Dimensões/tamanho divergentes: {path}")
    for i in range(count):
        tile, sid, cid, flags = struct.unpack_from("<IHHH", data, 28 + i * size)
        result[tile].append((sid, cid, flags))
    return result


def main():
    ap = argparse.ArgumentParser(description=__doc__)
    ap.add_argument("--x", type=int, default=2051)
    ap.add_argument("--y", type=int, default=2038)
    ap.add_argument("--radius", type=int, default=22)
    ap.add_argument("--floor", type=int, default=7)
    ap.add_argument("--world", type=Path, default=WORLD)
    ap.add_argument("--manifest", type=Path, default=MANIFEST)
    ap.add_argument("--items", type=Path, default=ITEMS,
                    help="items.json do servidor (serverId -> clientId)")
    ap.add_argument("--xml", type=Path, default=ITEMS_XML,
                    help="items.xml do servidor (serverId -> nome)")
    ap.add_argument("--csv", type=Path, default=ITEMS_CSV,
                    help="items-xml-lista.csv (clientId -> nome)")
    args = ap.parse_args()

    manifest = {}
    if args.manifest.exists():
        manifest = json.loads(args.manifest.read_text(encoding="utf-8"))
    tiles_meta = manifest.get("tiles", {})
    server_names = {}
    if args.xml.exists():
        root = ET.parse(args.xml).getroot()
        for node in root.findall(".//item"):
            name = node.get("name", "")
            if not name:
                continue
            raw_id = node.get("id")
            raw_from = node.get("fromid")
            raw_to = node.get("toid")
            if raw_id and "-" in raw_id:
                first_text, last_text = raw_id.split("-", 1)
            else:
                first_text = raw_id or raw_from or "0"
                last_text = raw_to or first_text
            try:
                first = int(first_text)
                last = int(last_text)
            except ValueError:
                continue
            if last < first:
                first, last = last, first
            for server_id in range(first, last + 1):
                server_names[server_id] = name

    client_names = {}
    if args.csv.exists():
        for line in args.csv.read_text(encoding="utf-8-sig").splitlines()[1:]:
            parts = line.split(",", 1)
            if len(parts) != 2:
                continue
            ids, name = parts[0].strip(), parts[1].strip()
            if not name:
                continue
            bounds = ids.split("-", 1)
            try:
                first = int(bounds[0])
                last = int(bounds[1]) if len(bounds) > 1 else first
            except ValueError:
                continue
            for client_id in range(first, last + 1):
                client_names[client_id] = name

    item_names = {}
    if args.items.exists():
        raw_items = json.loads(args.items.read_text(encoding="utf-8"))
        for server_id, item in raw_items.items():
            sid = int(server_id)
            client_id = int(item.get("cid", sid))
            item_names.setdefault(client_id, []).append({
                "serverId": sid, "name": client_names.get(client_id) or server_names.get(sid, ""),
                "blocking": bool(item.get("bl")), "ground": bool(item.get("g"))
            })
    symbols = {"grass": "g", "dirt": "d", "stone": "s", "water": "~",
               "wood": "w", "sand": "a"}
    floor_files = sorted(args.world.glob("z[0-9]*.bin"))
    floor_files = [p for p in floor_files if not p.name.endswith(".objects.bin")]
    print(f"KONOHA center=({args.x},{args.y}) radius={args.radius}")
    print(f"World folder: {args.world}")
    print("Floors found:", ", ".join(p.stem for p in floor_files))
    target = args.world / f"z{args.floor}.bin"
    if not target.exists():
        raise SystemExit(f"Andar não encontrado: {target}")

    x0, y0, w, h, tiles = read_region(target)
    objects = read_objects(args.world / f"z{args.floor}.objects.bin", (x0, y0, w, h))
    x1, y1 = max(x0, args.x - args.radius), max(y0, args.y - args.radius)
    x2, y2 = min(x0 + w - 1, args.x + args.radius), min(y0 + h - 1, args.y + args.radius)
    print(f"Floor z{args.floor}: origin=({x0},{y0}) size={w}x{h}")
    print(f"ASCII bounds: x={x1}..{x2}, y={y1}..{y2}")
    print("Legend: g grass | d dirt | s stone | ~ water | w wood | a sand | x other | # blocking object | o other object | space empty")
    print("     " + "".join(str((x // 10) % 10) for x in range(x1, x2 + 1)))
    print("     " + "".join(str(x % 10) for x in range(x1, x2 + 1)))

    ground_counts = Counter()
    object_counts = Counter()
    object_examples = defaultdict(list)
    for y in range(y1, y2 + 1):
        row = []
        for x in range(x1, x2 + 1):
            idx = (y - y0) * w + (x - x0)
            cid, flags = tiles[idx]
            if cid:
                ground_counts[cid] += 1
                meta = tiles_meta.get(str(cid), {})
                family = meta.get("family", "")
                char = symbols.get(family, "x")
            else:
                char = " "
            stack = objects.get(idx, [])
            if stack:
                for sid, ocid, oflags in stack:
                    object_counts[(sid, ocid, oflags)] += 1
                    if len(object_examples[(sid, ocid, oflags)]) < 4:
                        object_examples[(sid, ocid, oflags)].append((x, y))
                char = "#" if any(o[2] & 1 for o in stack) else "o"
            elif flags & 1:
                char = "#"
            row.append(char)
        print(f"{y:4d} " + "".join(row))

    print("\nTOP GROUND CIDs in shown area:")
    for cid, count in ground_counts.most_common(24):
        family = tiles_meta.get(str(cid), {}).get("family", "unclassified")
        names = item_names.get(cid, [])
        label = " / ".join(dict.fromkeys(v["name"] for v in names[:3])) or "nome não encontrado em items.json"
        print(f"  cid={cid:5d} count={count:4d} family={family} name={label}")
    print("\nTOP OBJECTS in shown area (serverId / clientId / flags / count / sample coordinates):")
    for (sid, cid, flags), count in object_counts.most_common(40):
        points = object_examples[(sid, cid, flags)]
        names = [v["name"] for v in item_names.get(cid, []) if v["serverId"] == sid]
        label = names[0] if names else "nome não encontrado"
        print(f"  server={sid:5d} client={cid:5d} flags={flags:04b} count={count:4d} name={label} at={points}")

    print("\nSTAIRS / HOLES / RAMPS / TELEPORTS (por nome em CSV/XML):")
    keywords = ("stair", "ladder", "hole", "ramp", "down", "up", "teleport", "escada", "buraco")
    found = 0
    for (sid, cid, flags), count in sorted(object_counts.items(), key=lambda pair: (-pair[1], pair[0])):
        names = [v["name"] for v in item_names.get(cid, []) if v["serverId"] == sid]
        label = names[0] if names else ""
        if label and any(word in label.lower() for word in keywords):
            print(f"  server={sid} client={cid} count={count} name={label} at={object_examples[(sid, cid, flags)]}")
            found += 1
    if not found:
        print("  Nenhum nome de escada encontrado no CSV/XML; confira os arquivos de catálogo.")
    print("\nOTHER FLOOR COVERAGE near same coordinates:")
    for path in floor_files:
        fx0, fy0, fw, fh, ftiles = read_region(path)
        inside = 0
        for y in range(max(fy0, y1), min(fy0 + fh, y2 + 1)):
            for x in range(max(fx0, x1), min(fx0 + fw, x2 + 1)):
                if ftiles[(y - fy0) * fw + (x - fx0)][0]:
                    inside += 1
        print(f"  {path.stem}: {inside} non-empty ground tiles in this rectangle")


if __name__ == "__main__":
    main()
