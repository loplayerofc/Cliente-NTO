#!/usr/bin/env python3
"""Derive conservative floor transitions from the WONSR item definitions and map layers.

The original server determines floor change through item flags, not visual names.
This mirrors the directional cases in src/tile.cpp::__queryDestination from the
historical WONSR source (9c5a5156ec8abeac8cadb38cb3bb9d940346506a).
The ground layer only contains client IDs, so ambiguous aliases are excluded.
No Lua actions or teleports are inferred. The destination must be walkable in
the exact browser collision model, rather than bypassing collisions.
"""
import argparse
import collections
import json
import struct
from pathlib import Path
import xml.etree.ElementTree as ET

ROOT = Path(__file__).resolve().parents[2]
WORLD = ROOT / "web/idle/data/world"
DIRECTIONS = {"north": (0, -1), "south": (0, 1), "east": (1, 0), "west": (-1, 0)}
ALL_FLAGS = {"down", *DIRECTIONS, *(key + "ex" for key in DIRECTIONS)}


def read_flags(xml_file):
    result = {}
    for item in ET.parse(xml_file).getroot().findall("item"):
        flags = frozenset(a.get("value", "").lower() for a in item.findall("attribute")
                          if a.get("key", "").lower() == "floorchange") & ALL_FLAGS
        if not flags:
            continue
        start = int(item.get("id") or item.get("fromid"))
        end = int(item.get("id") or item.get("toid"))
        for sid in range(start, end + 1):
            result[sid] = result.get(sid, frozenset()) | flags
    return result


def ground_flags(item_catalog, flags):
    # The legacy extract_map.py selected ground by bool(g) and wrote its CID.
    candidates = collections.defaultdict(set)
    for sid, item in item_catalog.items():
        if item.get("g"):
            candidates[item.get("cid", int(sid))].add(flags.get(int(sid), frozenset()))
    return {cid: next(iter(choices)) for cid, choices in candidates.items()
            if len(choices) == 1 and next(iter(choices))}


def load_floor(folder, z, sid_flags, cid_flags):
    data = (folder / f"z{z}.bin").read_bytes()
    x0, y0, w, h = struct.unpack_from("<IIII", data)
    if len(data) != 16 + 3 * w * h:
        raise ValueError(f"invalid floor z{z}")
    solid = set()
    object_tiles = set()
    by_tile = collections.defaultdict(set)
    sidecar = (folder / f"z{z}.objects.bin").read_bytes()
    magic, ver, size, ox, oy, ow, oh, count = struct.unpack_from("<4sHHIIIII", sidecar)
    if ((magic, ver, size, ox, oy, ow, oh) != (b"NTOB", 1, 10, x0, y0, w, h)
            or len(sidecar) != 28 + count * size):
        raise ValueError(f"invalid object layer z{z}")
    for idx, sid, cid, flags in struct.iter_unpack("<IHHH", sidecar[28:]):
        if idx >= w * h:
            raise ValueError("invalid tile index")
        object_tiles.add(idx)
        if flags & 1:
            solid.add(idx)
        by_tile[idx].update(sid_flags.get(sid, ()))
    # Map only the unambiguous ground CIDs via data/items.json.
    for idx, (cid, flags) in enumerate(struct.iter_unpack("<HB", data[16:])):
        if cid in cid_flags:
            by_tile[idx].update(cid_flags[cid])

    class Floor:
        def index(self, x, y):
            if not (x0 <= x < x0+w and y0 <= y < y0+h):
                return None
            return (y-y0)*w+x-x0

        def tile(self, x, y):
            idx = self.index(x, y)
            return struct.unpack_from("<HB", data, 16 + idx*3) if idx is not None else (0, 1)

        def exists(self, x, y):
            return bool(self.tile(x, y)[0]) or self.index(x, y) in object_tiles

        def walkable(self, x, y):
            cid, flags = self.tile(x, y)
            return bool(cid) and not (flags & 1) and self.index(x, y) not in solid

        def flags(self, x, y):
            return by_tile.get(self.index(x, y), set())

        def candidates(self):
            for idx, flags in sorted(by_tile.items()):
                if flags:
                    yield x0 + idx % w, y0 + idx // w, flags

    return Floor()


def destination(floors, z, x, y, flags):
    if "down" in flags:
        target_z = z + 1
        target = floors.get(target_z)
        if target is None:
            return None
        # Descending through extended stairs first checks the adjacent tile
        # with the matching extended flag, then the next tile along the axis.
        for direction, (dx, dy) in DIRECTIONS.items():
            if direction + "ex" in target.flags(x-dx, y-dy):
                if target.exists(x-2*dx, y-2*dy):
                    return target_z, x-2*dx, y-2*dy
                break
        if not target.exists(x, y):
            return None
        fx, fy = x, y
        down_flags = target.flags(x, y)
        for direction, (dx, dy) in DIRECTIONS.items():
            if direction in down_flags or direction+"ex" in down_flags:
                fx -= dx
                fy -= dy
        return target_z, fx, fy
    target_z = z - 1
    target = floors.get(target_z)
    if target is None:
        return None
    for direction, (dx, dy) in DIRECTIONS.items():
        if direction+"ex" in flags:
            first = x+dx, y+dy
            second = x+2*dx, y+2*dy
            if target.exists(*first):
                if "down" in target.flags(*first) and target.exists(*second):
                    return target_z, *second
                return target_z, *first
            break
    fx, fy = x, y
    for direction, (dx, dy) in DIRECTIONS.items():
        if direction in flags:
            fx += dx
            fy += dy
    return target_z, fx, fy


def build(folder, xml_file, items_file, zs):
    sid_flags = read_flags(xml_file)
    cid_flags = ground_flags(json.loads(items_file.read_text(encoding="utf8")), sid_flags)
    floors = {z: load_floor(folder, z, sid_flags, cid_flags) for z in zs}
    rejected = collections.Counter()
    transitions = []
    for z, floor in floors.items():
        for x, y, flags in floor.candidates():
            if not floor.walkable(x, y):
                rejected["originBlocked"] += 1
                continue
            dest = destination(floors, z, x, y, flags)
            if not dest:
                rejected["missingFloorOrTile"] += 1
                continue
            tz, tx, ty = dest
            if not floors[tz].walkable(tx, ty):
                rejected["destinationBlocked"] += 1
                continue
            transitions.append([z, x, y, tz, tx, ty])
    return {"version": 1, "source": "WONSR items.xml + items.json + z*.bin + z*.objects.bin",
            "rejected": dict(rejected), "transitions": transitions}


def main():
    ap = argparse.ArgumentParser(description=__doc__)
    ap.add_argument("--world", type=Path, default=WORLD)
    ap.add_argument("--xml", type=Path, default=ROOT/"serv/data/items/items.xml")
    ap.add_argument("--items", type=Path, default=ROOT/"web/idle/data/items.json")
    ap.add_argument("--z", nargs="+", type=int, default=[4, 5, 6, 7, 8])
    args = ap.parse_args()
    result = build(args.world, args.xml, args.items, sorted(set(args.z)))
    path = args.world/"transitions.json"
    path.write_text(json.dumps(result, ensure_ascii=False, separators=(",", ":"))+"\n", encoding="utf8")
    print(f"{len(result['transitions'])} validated floor transitions; excluded {result['rejected']}")


if __name__ == "__main__":
    main()
