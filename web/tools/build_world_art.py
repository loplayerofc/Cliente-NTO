#!/usr/bin/env python3
"""Classify *existing* WONSR map data for the game's original procedural art.

No sprites are read, extracted or reconstructed. The XML name is evidence of
a server item's category; ground CIDs may have multiple server ID aliases.
The existing descriptive CSV supplies visual material hints (not artwork).
For unnamed, repeated solid objects, adjacency gives only a generic barrier
motif, never a claim about the original sprite or actual building material.
"""
import argparse
import collections as C
import csv
import json
import re
import struct
import unicodedata
import xml.etree.ElementTree as ET
from pathlib import Path

ROOT = Path(__file__).resolve().parents[2]
DATA = ROOT / "web/idle/data"

def norm(value):
    return "".join(c for c in unicodedata.normalize("NFKD", value.lower()) if not unicodedata.combining(c))

def names_from_xml(path):
    out = {}
    for item in ET.parse(path).getroot().findall("item"):
        ids = item.get("id") or (item.get("fromid", "") + "-" + item.get("toid", ""))
        for entry in ids.split(";"):
            m = re.fullmatch(r"(\d+)(?:-(\d+))?", entry.strip())
            if not m:
                continue
            low, high = int(m[1]), int(m[2] or m[1])
            if 0 <= low <= high <= 65535:
                for sid in range(low, high + 1):
                    out[sid] = norm(item.get("name", ""))
    return out

# Order matters: e.g. a wooden wall is not a plank floor; a flower pot is
# furniture before flowers. Categories are purposely broader than item names.
GROUND = [
    (r"void", "void"), (r"lava|magma", "lava"), (r"water|agua|river|ocean", "water"),
    (r"snow|ice|gelo|neve", "ice"), (r"roof|telha", "roof"),
    (r"marble|ceramic|stone tile|piso (?:de pedra|claro)|piso$|tiled", "paving"),
    (r"brick|tijolo", "brick"), (r"wood|plank|timber|board|madeira|drawbridge", "wood"),
    (r"mountain|stone|rock|pedra|gravel|cascalho", "stone"),
    (r"sand|areia", "sand"), (r"grass|grama|lawn|flowers|moss", "grass"),
    (r"earth|dirt|terra|mud|soil", "earth"),
]
OBJECT = [
    (r"carpet|rug|tapete", "carpet"),
    (r"wooden roof|flat roof|roof tiles", "roof"),
    (r"tapestry|^picture$", "hanging"),
    (r"striped marquee", "awning"),
    (r"^metal fittings$", "fitting"),
    (r"^dustbin$", "barrel"),
    (r"stairs|staircase|ladder|trapdoor|escada", "stairs"),
    (r"door|gate|porta|portao", "door"),
    (r"wooden wall|wood wall|wooden fence", "woodwall"),
    (r"fence|railing|palisade|cerca", "fence"),
    (r"wall|parede", "wall"), (r"mountain|stalagmit|boulder|large rock|cliff", "rock"),
    (r"tree|arvore|pine|sycamore|palm|fir|cedar|cypress|oak|willow|bamboo|\bbeech\b|\bpoplar\b", "tree"),
    (r"bush|shrub|hedge|arbusto|fern|cactus", "bush"),
    (r"flower pot|flowerpot|vase|planter|vaso", "plantpot"),
    (r"flower|mushroom|flores|meadow star|tulip|blossom|lill[yi]|lily", "flower"), (r"grass|moss|grama|\balgae\b", "grass"),
    (r"table|counter|desk|mesa|balcao", "table"),
    (r"bookcase|bookshelf|shelf|estante", "shelf"),
    (r"bed|cama", "bed"), (r"chair|bench|stool|banco", "chair"),
    (r"crate|chest|box|caixa|depot|\blocker\b", "crate"), (r"barrel|barril", "barrel"),
    (r"torch|lantern|lamp|candel|tocha|lampiao", "lamp"),
    (r"statue|pillar|column|estatua|pilar", "pillar"),
    (r"water|agua", "water"), (r"snow|ice|gelo", "ice"),
    (r"debris|rubble|loose stone|rocks|pebbles|^stones$", "rubble"),
]

def classify(value, rules):
    for pattern, category in rules:
        if re.search(pattern, value):
            return category
    return None

def tone(text):
    if re.search(r"green|verde|musgo", text):
        return "green"
    if re.search(r"red|vermelh|brown|marrom", text):
        return "warm"
    if re.search(r"dark|escura|black|preto", text):
        return "dark"
    if re.search(r"light|clar[ao]|white|branc", text):
        return "light"
    if re.search(r"gray|grey|cinza|blue|azul|frozen", text):
        return "cool"
    return "base"

def build(data, xml):
    names = names_from_xml(xml)
    items = json.loads((data/"items.json").read_text(encoding="utf8"))
    aliases = C.defaultdict(list)
    for sid, value in items.items():
        if value.get("g"):
            aliases[value["cid"]].append(names.get(int(sid), ""))
    refs = {}
    with (data/"tiles-referencia-visual.csv").open(encoding="utf-8-sig", newline="") as f:
        for row in csv.DictReader(f):
            desc = norm(row["familia_provavel"] + " " + row["descricao_visual"])
            fam = classify(norm(row["familia_provavel"]), GROUND)
            if fam and row["confianca"] in ("alta", "media"):
                refs[int(row["cid"])] = (fam, tone(desc), "ref-" + row["confianca"])
    ground_counts, obj_counts = C.Counter(), C.Counter()
    adjacency = C.defaultdict(lambda:[0,0])
    for z in range(4,9):
        path = data/"world"/f"z{z}"
        raw = path.with_suffix(".bin").read_bytes()
        _,_,w,h = struct.unpack_from("<IIII", raw)
        if len(raw) != 16+w*h*3:
            raise ValueError("invalid ground: "+str(path))
        ground_counts.update(cid for cid,_ in struct.iter_unpack("<HB",raw[16:]) if cid)
        raw = path.with_suffix(".objects.bin").read_bytes()
        magic,ver,size,_,_,ow,oh,n = struct.unpack_from("<4sHHIIIII",raw)
        if (magic,ver,size,ow,oh,len(raw)) != (b"NTOB",1,10,w,h,28+n*10):
            raise ValueError("invalid objects: "+str(path))
        by = C.defaultdict(set)
        for i,sid,cid,flags in struct.iter_unpack("<IHHH",raw[28:]):
            if i >= w*h: raise ValueError("invalid index")
            obj_counts[sid] += 1
            if flags & 1: by[i].add(sid)
        for i,sids in by.items():
            neighbors = [i-w, i+w]
            if i%w: neighbors.append(i-1)
            if i%w<w-1: neighbors.append(i+1)
            joined = sum(j in by for j in neighbors)
            for sid in sids:
                adjacency[sid][0] += 1
                adjacency[sid][1] += joined >= 2
    grounds, objects = {}, {}
    ground_sources, object_sources = C.Counter(), C.Counter()
    for cid,n in sorted(ground_counts.items()):
        # Descriptive visual reference (if usable) takes priority for material;
        # visual choice does not change liquid/solid flags (e.g. ice vs water).
        spec = refs.get(cid)
        if not spec:
            variants = aliases.get(cid,[])
            families = {classify(v,GROUND) for v in variants}
            if len(families)==1 and None not in families:
                tones = {tone(v) for v in variants}
                spec = (next(iter(families)),next(iter(tones)) if len(tones)==1 else "base","xml")
        if not spec: spec=("unknown","base","unknown")
        grounds[str(cid)] = spec
        ground_sources[spec[2]] += n
    for sid,n in sorted(obj_counts.items()):
        name=names.get(sid,"")
        fam=classify(name,OBJECT)
        if fam:
            spec=(fam,tone(name),"xml")
        else:
            total,connected=adjacency[sid]
            # Only unnamed objects with repeated, connected collision evidence.
            # Named but unclassified objects never get this inference.
            if not name and total>=20 and connected*100>=85*total:
                spec=("barrier","base","adjacency")
            else:
                spec=("unknown","base","unknown")
        objects[str(sid)] = spec
        object_sources[spec[2]] += n
    return {"version":1,"ground":grounds,"objects":objects,
            "counts":{"ground":dict(sorted(ground_sources.items())),
                      "objects":dict(sorted(object_sources.items()))}}

def main():
    p=argparse.ArgumentParser(description=__doc__)
    p.add_argument("--data",type=Path,default=DATA)
    p.add_argument("--xml",type=Path,default=ROOT/"serv/data/items/items.xml")
    p.add_argument("--output",type=Path,default=DATA/"world/art-catalog.json")
    args=p.parse_args()
    result=build(args.data,args.xml)
    args.output.write_text(json.dumps(result,ensure_ascii=False,separators=(",",":"))+"\n",encoding="utf8")
    print(f"{len(result['ground'])} CIDs, {len(result['objects'])} SIDs; occurrences {result['counts']}")

if __name__=="__main__":
    main()
