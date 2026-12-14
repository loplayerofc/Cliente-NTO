#!/usr/bin/env python3
"""
extract_map.py — extrator do nowo.otbm (87 MB) para o cliente web.

Percorre o arquivo com cursor plano + pilha de nós (sem montar árvore),
copiando apenas o recorte geográfico pedido para buffers compactos.

Leitura com escape: no OTBM, todo byte de dado igual a FD, FE ou FF vem
precedido de FD (FD x -> x). Só os marcadores de nó (FE = início, FF = fim)
são crus. Todo campo lido passa por u8/u16/u32, que removem o escape.

Nós ITEM (tipo 6) carregam o id do item como u16 logo após o tipo: é o chão
(ou o item) do tile. O id é lido sempre; antes ele era ignorado e ~14 mil
tiles de z7 ficavam sem chão.

Uso:
    python3 web/tools/extract_map.py --x 2050 --y 2038 --r 400 --z 4 5 6 7 8

Saída em web/idle/data/world/:
    meta.json           { x0, y0, w, h, floors:[...], towns, waypoints }
    towns.json          { towns:[...] } (mesmos dados de meta.towns)
    z<z>.bin            u32 x0,u32 y0,u32 w,u32 h + w*h*(u16 clientId, u8 flags)
    z<z>.objects.bin    NTOB v1: header 28 bytes + registros de 10 bytes
                        tileIndex u32, serverId u16, clientId u16, flags u16
    flags: bit0 = item bloqueante, bit1 = líquido
    O arquivo z<z>.bin permanece compatível; objetos desconhecidos mantêm serverId
    e usam clientId=0 até serem mapeados em items.json.
"""
import argparse
import collections
import json
import os
import re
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

# tamanho do valor de cada atributo (nao-string)
ATTR_FIXED = {3: 4, 4: 2, 5: 2, 8: 5, 10: 2, 12: 2, 14: 1, 15: 1, 16: 4,
              17: 1, 18: 4, 20: 4, 21: 4, 22: 2}
ATTR_STR = {1, 2, 6, 7, 11, 13, 19}


def load_item_info(path):
    """serverId -> (clientId, blockSolid, liquid)"""
    raw = json.load(open(path, encoding="utf-8"))
    info = {}
    for k, v in raw.items():
        name = (v.get("n") or "").lower()
        liquid = bool(re.search(r"water|river|ocean|lake|lava|magma|swamp", name))
        info[int(k)] = (v.get("cid", int(k)), bool(v.get("bl")), liquid, bool(v.get("g")))
    return info


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--map", default=os.path.join(ROOT, "serv", "data", "world", "nowo.otbm"))
    ap.add_argument("--x", type=int, default=2050)
    ap.add_argument("--y", type=int, default=2038)
    ap.add_argument("--r", type=int, default=400)
    ap.add_argument("--z", type=int, nargs="+", default=[4, 5, 6, 7, 8])
    ap.add_argument("--out", default=os.path.join(ROOT, "web", "idle", "data", "world"))
    ap.add_argument("--items", default=os.path.join(ROOT, "web", "idle", "data", "items.json"))
    args = ap.parse_args()

    x0, y0 = args.x - args.r, args.y - args.r
    w = h = args.r * 2 + 1
    zlist = sorted(args.z)
    floors = {z: [bytearray(w * h * 3), 0] for z in zlist}
    # Objetos adicionais ficam em arquivo lateral para manter z<z>.bin compatível.
    objects_by_floor = {z: [] for z in zlist}
    unmapped_objects = collections.Counter()
    access_points = []

    items = load_item_info(args.items)
    print(f"itens: {len(items)} • recorte {w}x{h} em ({x0},{y0}) • andares {zlist}")

    d = open(args.map, "rb").read()
    n = len(d)
    print(f"mapa: {n/1048576:.1f} MB • header {d[10] | d[11] << 8}x{d[12] | d[13] << 8}")

    def u8(i):
        if d[i] == ESCAPE:
            return d[i + 1], i + 2
        return d[i], i + 1

    def u16(i):
        lo, i = u8(i)
        hi, i = u8(i)
        return lo | (hi << 8), i

    def u32(i):
        lo, i = u16(i)
        hi, i = u16(i)
        return lo | (hi << 16), i

    def rstr(i):
        k, i = u16(i)
        s = bytearray(k)
        for j in range(k):
            s[j], i = u8(i)
        return s.decode("latin1"), i

    def skip_attr(i, a_id):
        if a_id in ATTR_STR:
            return rstr(i)[1]
        if a_id == A_ITEM:
            return u16(i)[1]
        k = ATTR_FIXED.get(a_id)
        if k is None:
            print(f"!! atributo desconhecido {a_id} em {i}; parse pode desalinhar")
            return i
        for _ in range(k):
            _, i = u8(i)
        return i

    towns, waypoints = [], []
    spawn_file = house_file = None

    i = 22  # após props do nó raiz
    area = (0, 0, -1)
    cur = None          # tile em construção: [x, y, z, ground, items]
    stack = []
    tile_count = 0

    while i < n - 1:
        b = d[i]
        if b == NODE_START:
            t, i = u8(i + 1)
            stack.append(t)

            if t == T_MAP_DATA:
                while i < n and d[i] not in (NODE_START, NODE_END):
                    a, i = u8(i)
                    if a == A_DESC:
                        _, i = rstr(i)
                    elif a == A_EXT_SPAWN:
                        spawn_file, i = rstr(i)
                    elif a == A_EXT_HOUSE:
                        house_file, i = rstr(i)
                    else:
                        i = skip_attr(i, a)

            elif t == T_TILE_AREA:
                ax, i = u16(i)
                ay, i = u16(i)
                az, i = u8(i)
                area = (ax, ay, az)

            elif t in (T_TILE, T_HOUSETILE):
                dx, i = u8(i)
                dy, i = u8(i)
                if t == T_HOUSETILE:
                    _, i = u32(i)  # id da casa
                cur = [area[0] + dx, area[1] + dy, area[2], 0, []]
                tile_count += 1
                while i < n and d[i] not in (NODE_START, NODE_END):
                    a, i = u8(i)
                    if a == A_ITEM:
                        sid, i = u16(i)
                        if not cur[3]:
                            cur[3] = sid
                        else:
                            cur[4].append(sid)
                    else:
                        i = skip_attr(i, a)

            elif t == T_ITEM:
                # Nó ITEM: id (u16) + atributos do próprio item.
                sid, i = u16(i)

                if cur is not None:
                    is_ground = items.get(
                        sid, (0, False, False, False)
                    )[3]

                    if not cur[3] and is_ground:
                        cur[3] = sid
                    else:
                        cur[4].append(sid)

                item_data = {
                    "serverId": sid,
                    "teleportDestination": None,
                    "actionId": None,
                    "uniqueId": None,
                }

                while i < n and d[i] not in (NODE_START, NODE_END):
                    a, i = u8(i)

                    if a == A_TELE_DEST:
                        dest_x, i = u16(i)
                        dest_y, i = u16(i)
                        dest_z, i = u8(i)
                        item_data["teleportDestination"] = {
                            "x": dest_x,
                            "y": dest_y,
                            "z": dest_z,
                        }

                    elif a == A_ACTION_ID:
                        item_data["actionId"], i = u16(i)

                    elif a == A_UNIQUE_ID:
                        item_data["uniqueId"], i = u16(i)

                    else:
                        i = skip_attr(i, a)

                if cur is not None and (
                    item_data["teleportDestination"] is not None
                    or item_data["actionId"] is not None
                    or item_data["uniqueId"] is not None
                ):
                    access_points.append({
                        "origin": {
                            "x": cur[0],
                            "y": cur[1],
                            "z": cur[2],
                        },
                        **item_data,
                    })

            elif t == T_TOWN:
                tid, i = u32(i)
                name, i = rstr(i)
                tx, i = u16(i)
                ty, i = u16(i)
                tz, i = u8(i)
                towns.append({"id": tid, "name": name, "x": tx, "y": ty, "z": tz})

            elif t == T_WAYPOINT:
                name, i = rstr(i)
                wx, i = u16(i)
                wy, i = u16(i)
                wz, i = u8(i)
                waypoints.append({"name": name, "x": wx, "y": wy, "z": wz})

            continue

        if b == NODE_END:
            i += 1
            if stack:
                closed = stack.pop()
                if closed in (T_TILE, T_HOUSETILE):
                    # grava o tile assim que fecha
                    if cur and cur[2] in floors:
                        cx, cy, cz = cur[0], cur[1], cur[2]
                        if x0 <= cx < x0 + w and y0 <= cy < y0 + h:
                            ground, items_here = cur[3], cur[4]
                            tile_index = (cy - y0) * w + (cx - x0)

                            # O ground permanece no arquivo legado quando existe.
                            if ground:
                                cid, _, _, _ = items.get(ground, (ground, False, False, False))
                                block = any(items.get(sid, (0, False, False, False))[1] for sid in items_here)
                                liquid = items.get(ground, (0, False, False, False))[2] or any(
                                    items.get(sid, (0, False, False, False))[2] for sid in items_here
                                )
                                flags = (1 if block else 0) | (2 if liquid else 0)
                                idx = tile_index * 3
                                buf = floors[cz][0]
                                buf[idx:idx + 2] = struct.pack("<H", cid)
                                buf[idx + 2] = flags
                                floors[cz][1] += 1

                            # Preserva todos os itens acima do ground, na ordem OTBM.
                            # Guardamos serverId e clientId: itens ainda sem mapeamento
                            # não são perdidos e podem ser resolvidos posteriormente.
                            for sid in items_here:
                                object_info = items.get(sid)
                                if object_info is None:
                                    unmapped_objects[sid] += 1
                                    object_cid = 0
                                    object_block = False
                                    object_liquid = False
                                else:
                                    object_cid, object_block, object_liquid, _ = object_info
                                object_flags = (1 if object_block else 0) | (2 if object_liquid else 0)
                                objects_by_floor[cz].append(
                                    (tile_index, sid, object_cid, object_flags)
                                )
                    cur = None
            continue

        i += 1

    print(f"tiles lidos: {tile_count:,} • offset final {i:,}/{n:,}")
    print("towns:", ", ".join(f"{t['name']}@{t['x']},{t['y']},{t['z']}" for t in towns) or "(nenhuma)")
    if unmapped_objects:
        print(
            f"objetos sem mapeamento em items.json: {sum(unmapped_objects.values()):,} "
            f"instâncias • {len(unmapped_objects)} serverIds distintos"
        )
        for sid, quantity in unmapped_objects.most_common(20):
            print(f"  serverId={sid}: {quantity}")
    else:
        print("objetos sem mapeamento: 0")

    os.makedirs(args.out, exist_ok=True)
    meta = {
        "source": "nowo.otbm",
        "mapWidth": d[10] | d[11] << 8,
        "mapHeight": d[12] | d[13] << 8,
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

        # Formato lateral NTOB v1: header fixo de 28 bytes + registros de 10 bytes.
        # Cada registro preserva a posição, serverId, clientId e flags do objeto.
        object_records = objects_by_floor[z]
        object_head = struct.pack(
            "<4sHHIIIII",
            b"NTOB", 1, 10, x0, y0, w, h, len(object_records)
        )
        object_name = f"z{z}.objects.bin"
        with open(os.path.join(args.out, object_name), "wb") as f:
            f.write(object_head)
            for tile_index, server_id, client_id, object_flags in object_records:
                f.write(struct.pack(
                    "<IHHH", tile_index, server_id, client_id, object_flags
                ))

        meta["floors"].append({
            "z": z, "file": fname, "tiles": count,
            "objectsFile": object_name, "objects": len(object_records)
        })
        print(
            f"  z={z}: {count:,} tiles -> {fname} • "
            f"{len(object_records):,} objetos -> {object_name}"
        )

    with open(os.path.join(args.out, "meta.json"), "w", encoding="utf-8") as f:
        json.dump(meta, f, indent=1, ensure_ascii=False)
    with open(os.path.join(args.out, "towns.json"), "w", encoding="utf-8") as f:
        json.dump({"towns": towns}, f, indent=2, ensure_ascii=False)
        f.write("\n")

    access_path = os.path.join(args.out, "access-points.json")
    with open(access_path, "w", encoding="utf-8") as f:
        json.dump(
            {"accessPoints": access_points},
            f,
            indent=2,
            ensure_ascii=False,
        )
        f.write("\n")

    print("meta.json e towns.json escritos")
    print(f"access-points.json: {len(access_points)} registros")


if __name__ == "__main__":
    main()