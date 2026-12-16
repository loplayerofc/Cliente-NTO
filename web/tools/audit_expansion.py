#!/usr/bin/env python3
"""Reproduce expansion audit from authoritative map and historical spawn XML.
Only temporary map bytes are produced; no live game maps are changed."""
import argparse
import hashlib
import json
import struct
import subprocess
import sys
import tempfile
from pathlib import Path
import xml.etree.ElementTree as ET

ROOT = Path(__file__).resolve().parents[2]
WORLD = ROOT/"web/idle/data/world"
FLOORS = [4,5,6,7,8,11]
HISTORY = "9c5a5156ec8abeac8cadb38cb3bb9d940346506a"

def digest(file):
    return hashlib.sha256(file.read_bytes()).hexdigest()

def main():
    ap=argparse.ArgumentParser(description=__doc__)
    ap.add_argument("--map",type=Path,required=True)
    ap.add_argument("--spawn-xml",type=Path,required=True)
    ap.add_argument("--extracted",type=Path,help="reuse study extraction and transitions")
    ap.add_argument("--out",type=Path,default=ROOT/"web/tools/reports/expansion-audit.json")
    args=ap.parse_args()
    x,y,w,h=struct.unpack_from("<IIII",(WORLD/"z7.bin").read_bytes())
    old={"x0":x,"y0":y,"w":w,"h":h,"z":[4,5,6,7,8]}
    def inside(p):
        z,xp,yp=p
        return z in old["z"] and x<=xp<x+w and y<=yp<y+h
    spawns=[]
    for area in ET.parse(args.spawn_xml).getroot():
        for unit in area:
            spawns.append([unit.tag,unit.get("name").strip(),int(area.get("centerx"))+int(unit.get("x")),
                           int(area.get("centery"))+int(unit.get("y")),int(area.get("centerz")),int(unit.get("spawntime",60))])
    legacy=json.loads((WORLD/"spawns.json").read_text())
    subset=[s for s in spawns if inside([s[4],s[2],s[3]])]
    with tempfile.TemporaryDirectory() as td:
        study=args.extracted or Path(td)
        if not args.extracted:
            subprocess.run([sys.executable,str(ROOT/"web/tools/extract_map.py"),"--map",str(args.map),"--x","2050","--y","2400","--r","800","--z",*map(str,FLOORS),"--out",str(study)],check=True)
            subprocess.run([sys.executable,str(ROOT/"web/tools/build_transitions.py"),"--world",str(study),"--z",*map(str,FLOORS),"--extracted",str(study)],check=True)
        # Current and expanded ground must match exactly in the overlap; object
        # records are compared after translating flattened indices into coords.
        for z in old["z"]:
            name=f"z{z}.bin";small=(WORLD/name).read_bytes();large=(study/name).read_bytes()
            lx,ly,lw,lh=struct.unpack_from("<IIII",large)
            for dy in range(h):
                start=16+3*((y+dy-ly)*lw+x-lx)
                if small[16+dy*w*3:16+(dy+1)*w*3]!=large[start:start+w*3]:
                    raise ValueError(f"ground mismatch {z} row {dy}")
            def obj_rows(folder):
                raw=(folder/f"z{z}.objects.bin").read_bytes()
                ox,oy,ow,oh=struct.unpack_from("<IIII",raw,8)
                return sorted((ox+i%ow,oy+i//ow,sid,cid,flags)
                  for i,sid,cid,flags in struct.iter_unpack("<IHHH",raw[28:])
                  if inside([z,ox+i%ow,oy+i//ow]))
            if obj_rows(WORLD)!=obj_rows(study):raise ValueError(f"object mismatch z{z}")
        access=json.loads((study/"access-points.json").read_text())["accessPoints"]
        def pos(p):return [p["z"],p["x"],p["y"]]
        candidates=[]
        for item in access:
            if item["teleportDestination"] is None:continue
            start,end=pos(item["origin"]),pos(item["teleportDestination"])
            if inside(start) and not inside(end):
                candidates.append({"from":start,"to":end,"sid":item["serverId"]})
        candidates.sort(key=lambda c:c["from"])
        input={"old":old,"floors":FLOORS,"spawns":spawns,"candidates":candidates,
               "legacySpawns":{"current":len(legacy),"historicalCrop":len(subset),"identical":legacy==subset},
               "source":{"otbmSha256":digest(args.map),"spawnXmlSha256":digest(args.spawn_xml),"spawnCommit":HISTORY}}
        inp=Path(td)/"input.json";inp.write_text(json.dumps(input))
        args.out.parent.mkdir(parents=True,exist_ok=True)
        subprocess.run(["node",str(ROOT/"web/tools/audit-expansion.cjs"),str(study),str(inp),str(args.out)],check=True)

if __name__=="__main__":
    main()
