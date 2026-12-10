#!/usr/bin/env python3
"""
extract_map.py — extrator do nowo.otbm (87 MB) para o cliente web.

Percorre o arquivo com cursor plano + pilha de nós (sem montar árvore),
copiando apenas o recorte geográfico pedido para buffers compactos.

Uso:
    python3 web/tools/extract_map.py --x 2050 --y 2038 --r 400 --z 4 5 6 7 8

Saída em web/client/data/world/:
    meta.json    { x0, y0, w, h, floors:[{z,file,tiles}], towns, waypoints }
    z<z>.bin     u32 x0,u32 y0,u32 w,u32 h + w*h*(u16 clientId, u8 flags)
                 flags: bit0 = item bloqueante, bit1 = líquido
"""
import argparse
import json
import os
import struct
import sys

ROOT = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
NODE_START, NODE_END, ESCAPE = 0xFE, 0xFF, 0xFD

# OTBM node types
T_ROOT, T_MAP_DATA, T_ITEM_DEF, T_TILE_AREA, T_TILE, T_ITEM = 1, 2, 3, 4, 5, 6
T_TOWNS, T_TOWN, T_HOUSETILE, T_WAYPOINTS, T_WAYPOINT = 12, 13, 14, 15, 16

# OTBM attributes
A_DESC, A_TILE_FLAGS, A_ITEM = 1, 3, 9
A_EXT_SPAWN, A_EXT_HOUSE = 11, 13
A_COUNT, A_CHARGES, A_DURATION = 15, 22, 16
A_TELE_DEST, A_ACTION_ID, A_UNIQUE_ID = 8, 4, 5
A_TEXT, A_DESC2 = 6, 7


def u16(d, i):
    return struct.unpack_from("<H", d, i)[0]


def u32(d, i):
    return struct.unpack_from("<I", d, i)[0]


def read_str(d, i):
    n = u16(d, i)
    return d[i + 2:i + 2 + n].decode("latin1"), i + 2 + n


def load_item_info(path):
    """serverId -> (clientId, blockSolid, liquid)"""
    raw = json.load(open(path, encoding="utf-8"))
    info = {}
    for k, v in raw.items():
        name = (v.get("n") or "").lower()
        liquid = bool(__import__("re").search(r"water|river|ocean|lake|lava|magma|swamp", name))
        info[int(k)] = (v.get("cid", int(k)), bool(v.get("bl")), liquid)
    return info


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--map", default=os.path.join(ROOT, "serv", "data", "world", "nowo.otbm"))
    ap.add_argument("--x", type=int, default=2050)
    ap.add_argument("--y", type=int, default=2038)
    ap.add_argument("--r", type=int, default=400)
    ap.add_argument("--z", type=int, nargs="+", default=[4, 5, 6, 7, 8])
    ap.add_argument("--out", default=os.path.join(ROOT, "web", "client", "data", "world"))
    ap.add_argument("--items", default=os.path.join(ROOT, "web", "client", "data", "items.json"))
    args = ap.parse_args()

    x0, y0 = args.x - args.r, args.y - args.r
    w = h = args.r * 2 + 1
    zlist = sorted(args.z)
    floors = {z: [bytearray(w * h * 3), 0] for z in zlist}

    items = load_item_info(args.items)
    print(f"itens: {len(items)} • recorte {w}x{h} em ({x0},{y0}) • andares {zlist}")

    d = open(args.map, "rb").read()
    print(f"mapa: {len(d)/1048576:.1f} MB • header {u16(d,10)}x{u16(d,12)}")

    towns, waypoints = [], []
    spawn_file = house_file = None

    i = 22  # após props do nó raiz
    area = (0, 0, -1)
    cur = None          # tile em construção
    stack = []
    tile_count = 0
    n = len(d)

    while i < n - 1:
        b = d[i]
        if b == NODE_START:
            t = d[i + 1]
            i += 2
            stack.append(t)

            if t == T_MAP_DATA:
                while i < n and d[i] not in (NODE_START, NODE_END):
                    a = d[i]
                    if a == ESCAPE:
                        i += 2
                    elif a == A_DESC:
                        _, i = read_str(d, i + 1)
                    elif a == A_EXT_SPAWN:
                        spawn_file, i = read_str(d, i + 1)
                    elif a == A_EXT_HOUSE:
                        house_file, i = read_str(d, i + 1)
                    else:
                        i += 1

            elif t == T_TILE_AREA:
                area = (u16(d, i), u16(d, i + 2), d[i + 4])
                i += 5

            elif t in (T_TILE, T_HOUSETILE):
                dx, dy = d[i], d[i + 1]
                i += 2
                if t == T_HOUSETILE:
                    i += 4
                cur = [area[0] + dx, area[1] + dy, area[2], 0, []]  # x,y,z,ground,items
                tile_count += 1
                while i < n and d[i] not in (NODE_START, NODE_END):
                    a = d[i]
                    if a == ESCAPE:
                        i += 2
                    elif a == A_ITEM:
                        # o servidor só consome o id (Item::CreateItem); os demais
                        # bytes pertencem a atributos subsequentes do próprio tile
                        sid = u16(d, i + 1)
                        if not cur[3]:
                            cur[3] = sid
                        else:
                            cur[4].append(sid)
                        i += 3
                    elif a == A_TILE_FLAGS:
                        i += 5
                    else:
                        i += 1

            elif t == T_ITEM:
                # props do nó ITEM: id (u16) + atributos; o servidor lê só o id
                while i < n and d[i] not in (NODE_START, NODE_END):
                    a = d[i]
                    if a == ESCAPE:
                        i += 2
                    elif a == A_ITEM:
                        sid = u16(d, i + 1)
                        if cur is not None:
                            if not cur[3]:
                                cur[3] = sid
                            else:
                                cur[4].append(sid)
                        i += 3
                    else:
                        i += 1

            elif t == T_TOWN:
                tid = u32(d, i)
                name, i = read_str(d, i + 4)
                tx, ty, tz = u16(d, i), u16(d, i + 2), d[i + 4]
                towns.append({"id": tid, "name": name, "x": tx, "y": ty, "z": tz})
                i += 5

            elif t == T_WAYPOINT:
                name, i = read_str(d, i)
                wx, wy, wz = u16(d, i), u16(d, i + 2), d[i + 4]
                waypoints.append({"name": name, "x": wx, "y": wy, "z": wz})
                i += 5

            continue

        if b == NODE_END:
            i += 1
            if stack:
                closed = stack.pop()
                if closed in (T_TILE, T_HOUSETILE):
                    # grava o tile assim que fecha
                    if cur and cur[3] and cur[2] in floors:
                        cx, cy, cz = cur[0], cur[1], cur[2]
                        if x0 <= cx < x0 + w and y0 <= cy < y0 + h:
                            ground, items_here = cur[3], cur[4]
                            cid, _, _ = items.get(ground, (ground, False, False))
                            block = any(items.get(sid, (0, False, False))[1] for sid in items_here)
                            liquid = items.get(ground, (0, False, False))[2] or any(
                                items.get(sid, (0, False, False))[2] for sid in items_here
                            )
                            flags = (1 if block else 0) | (2 if liquid else 0)
                            idx = ((cy - y0) * w + (cx - x0)) * 3
                            buf = floors[cz][0]
                            buf[idx:idx + 2] = struct.pack("<H", cid)
                            buf[idx + 2] = flags
                            floors[cz][1] += 1
                    cur = None
            continue

        i += 1
        if i > n:
            print(f"!! cursor estourou em {i:,} (n={n:,}); último tile {cur}")
            break

    print(f"tiles lidos: {tile_count:,} • offset final {i:,}/{n:,}")
    print("towns:", ", ".join(f"{t['name']}@{t['x']},{t['y']},{t['z']}" for t in towns) or "(nenhuma)")

    os.makedirs(args.out, exist_ok=True)
    meta = {
        "source": "nowo.otbm",
        "mapWidth": u16(d, 10),
        "mapHeight": u16(d, 12),
        "x0": x0, "y0": y0, "w": w, "h": h,
        "tileCount": tile_count,
        "spawnFile": spawn_file,
        "houseFile": house_file,
        "towns": towns,
        "waypoints": waypoints,
        "floors": [],
    }
    for z in zlist:
        buf, count = floors[z]
        head = struct.pack("<IIII", x0, y0, w, h)
        fname = f"z{z}.bin"
        with open(os.path.join(args.out, fname), "wb") as f:
            f.write(head + bytes(buf))
        meta["floors"].append({"z": z, "file": fname, "tiles": count})
        print(f"  z={z}: {count:,} tiles -> {fname}")

    with open(os.path.join(args.out, "meta.json"), "w", encoding="utf-8") as f:
        json.dump(meta, f, indent=1, ensure_ascii=False)
    print("meta.json escrito")


if __name__ == "__main__":
    main()
