#!/usr/bin/env python3
"""
build-tiles-cid-lista.py — lista os tipos de chão (cid) dos andares z4–z8.

Lê web/idle/data/world/z<z>.bin e gera web/idle/data/tiles-cid-lista.csv:
    cid, cor_na_paleta, tem_cor, andares, ocorrencias,
    ocorrencias_com_bloqueio, bloqueio_em_alguma_ocorrencia

Ordenado por ocorrências (maior primeiro). cid 0 (sem chão) fica de fora.
"""
import csv
import json
import os
import struct
from collections import defaultdict

ROOT = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
WORLD = os.path.join(ROOT, "web", "idle", "data", "world")
PALETTE = os.path.join(ROOT, "web", "idle", "data", "palette.json")
OUT = os.path.join(ROOT, "web", "idle", "data", "tiles-cid-lista.csv")


def main():
    meta = json.load(open(os.path.join(WORLD, "meta.json"), encoding="utf-8"))
    palette = json.load(open(PALETTE, encoding="utf-8"))

    total = defaultdict(int)
    blocked = defaultdict(int)
    floors = defaultdict(set)

    for fl in meta["floors"]:
        z = fl["z"]
        data = open(os.path.join(WORLD, fl["file"]), "rb").read()
        x0, y0, w, h = struct.unpack_from("<IIII", data, 0)
        cells = memoryview(data)[16:]
        for i in range(w * h):
            cid = cells[i * 3] | (cells[i * 3 + 1] << 8)
            if not cid:
                continue
            total[cid] += 1
            floors[cid].add(z)
            if cells[i * 3 + 2] & 1:
                blocked[cid] += 1

    rows = []
    for cid in sorted(total, key=lambda c: (-total[c], c)):
        cor = palette.get(str(cid), "")
        b = blocked[cid]
        if b == 0:
            flag = "nenhuma"
        elif b == total[cid]:
            flag = "todas"
        else:
            flag = "parcial"
        rows.append({
            "cid": cid,
            "cor_na_paleta": cor,
            "tem_cor": "sim" if cor else "nao",
            "andares": " ".join(f"z{z}" for z in sorted(floors[cid])),
            "ocorrencias": total[cid],
            "ocorrencias_com_bloqueio": b,
            "bloqueio_em_alguma_ocorrencia": flag,
        })

    with open(OUT, "w", newline="", encoding="utf-8") as f:
        wr = csv.DictWriter(f, fieldnames=list(rows[0].keys()))
        wr.writeheader()
        wr.writerows(rows)
    print(f"{len(rows)} tipos de chão -> {os.path.relpath(OUT, ROOT)}")


if __name__ == "__main__":
    main()
