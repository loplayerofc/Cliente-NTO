#!/usr/bin/env python3
"""Prove a compact return route for the historical Z8 -> Z6 west portal.
Study only: do not activate stairs, spawns or map data in the live client.
"""
import argparse
from collections import Counter, deque
import hashlib
import itertools
import json
from pathlib import Path
import struct
import subprocess
import sys
import tempfile
import xml.etree.ElementTree as ET
from build_transitions import build, read_flags, ground_flags, load_floor

ROOT = Path(__file__).resolve().parents[2]
WORLD = ROOT / "web/idle/data/world"
XML = ROOT / "serv/data/items/items.xml"
ITEMS = WORLD.parent / "items.json"
RECTS = {5: (1450, 1775, 200, 59), 6: (1450, 1775, 200, 59), 7: (1300, 1735, 350, 141)}
STAIRS = [[6,1499,1814,5,1499,1813],[5,1500,1808,6,1500,1807],[6,1464,1790,7,1463,1790]]
PORTAL = [8,1700,1927,6,1500,1818,1387]
DIRS = [(1,0,"E"),(-1,0,"W"),(0,1,"S"),(0,-1,"N")]

def inside(rect, x, y):
    a,b,w,h=rect
    return a<=x<a+w and b<=y<b+h

def find_path(floor, banned, rect, start, goal, boundary=False):
    """Cardinal steps, never cross an unintended stair/portal.
    Allow the single legacy boundary column as the final step only.
    """
    if not inside(rect,*start) or not floor.walkable(*start):return None
    queue=deque([start]);prev={start:None}
    while queue:
        p=queue.popleft()
        if goal(p):
            route=[]
            while p is not None:
                route.append(p);p=prev[p]
            return route[::-1]
        for dx,dy,_ in DIRS:
            n=p[0]+dx,p[1]+dy
            if n in prev or not (inside(rect,*n) or (boundary and n[0]==1650 and goal(n))):continue
            if (n in banned and not (goal(n) and not boundary)) or not floor.walkable(*n):continue
            prev[n]=p;queue.append(n)
    return None

def route_report(z, route):
    if route is None:raise ValueError(f"no compact path on Z{z}")
    codes={(dx,dy):c for dx,dy,c in DIRS}
    steps=[codes[(b[0]-a[0],b[1]-a[1])] for a,b in zip(route,route[1:])]
    return {"z":z,"from":list(route[0]),"to":list(route[-1]),"steps":len(steps),
            "moves":[[c,len(list(group))] for c,group in itertools.groupby(steps)]}

def audit(study, source, spawn_xml):
    sf=read_flags(XML);cf=ground_flags(json.loads(ITEMS.read_text()),sf)
    floors={z:load_floor(study,z,sf,cf) for z in RECTS}
    stairs=build(study,XML,ITEMS,list(RECTS))["transitions"]
    assert all(s in stairs for s in STAIRS)
    access=json.loads((study/"access-points.json").read_text())["accessPoints"]
    def pos(p):return [p["z"],p["x"],p["y"]]
    at_source=[r for r in access if pos(r["origin"])==PORTAL[:3]]
    literal=[r for r in at_source if r["teleportDestination"] is not None]
    assert len(literal)==1 and pos(literal[0]["teleportDestination"])==PORTAL[3:6]
    assert literal[0]["serverId"]==PORTAL[-1] and all(r.get("actionId") is None and r.get("uniqueId") is None for r in at_source)
    assert floors[6].walkable(*PORTAL[4:6])
    old8=load_floor(WORLD,8,sf,cf)
    assert old8.walkable(*PORTAL[1:3]) and not old8.flags(*PORTAL[1:3])
    assert any(old8.walkable(PORTAL[1]+dx,PORTAL[2]+dy) for dx,dy,_ in DIRS)
    def rows(folder,z):
        raw=(folder/f"z{z}.objects.bin").read_bytes()
        x,y,w,h=struct.unpack_from("<IIII",raw,8)
        return [(x+i%w,y+i//w,sid,cid,fl) for i,sid,cid,fl in struct.iter_unpack("<IHHH",raw[28:])]
    assert any(r[:3]==(PORTAL[1],PORTAL[2],PORTAL[-1]) for r in rows(WORLD,8))
    banned={z:{(x,y) for x,y,_ in f.candidates()} for z,f in floors.items()}
    for r in access:
        p=pos(r["origin"])
        if r["teleportDestination"] is not None and p[0] in floors:banned[p[0]].add(tuple(p[1:]))
    patches=[]
    historical=[]
    for s in ET.parse(spawn_xml).getroot():
        z=int(s.get("centerz"))
        if z not in RECTS:continue
        for u in s:
            x=int(s.get("centerx"))+int(u.get("x"));y=int(s.get("centery"))+int(u.get("y"))
            if inside(RECTS[z],x,y):historical.append([u.tag,u.get("name").strip(),x,y,z,int(u.get("spawntime",60))])
    for z,rect in RECTS.items():
        a,b,w,h=rect
        assert a+w==1650
        g=(study/f"z{z}.bin").read_bytes();old=(WORLD/f"z{z}.bin").read_bytes()
        sx,sy,sw,sh=struct.unpack_from("<IIII",g);ox,oy,ow,oh=struct.unpack_from("<IIII",old)
        assert (ox,oy,ow,oh)==(1650,1638,801,801)
        assert sx<=a and sy<=b and b+h<=sy+sh and sx+sw>1650
        overlap=(1650,oy,min(ox+ow,sx+sw)-ox,min(oy+oh,sy+sh)-oy)
        _,_,width,height=overlap
        for y in range(oy,oy+height):
            i=16+3*((y-sy)*sw+ox-sx);j=16+3*((y-oy)*ow)
            assert g[i:i+width*3]==old[j:j+width*3],f"ground mismatch Z{z}"
        obj=rows(study,z)
        assert sorted(r for r in obj if inside(overlap,*r[:2]))==sorted(r for r in rows(WORLD,z) if inside(overlap,*r[:2]))
        count=sum(inside(rect,*r[:2]) for r in obj)
        spawn_rows=[s for s in historical if s[4]==z]
        assert all(floors[z].walkable(s[2],s[3]) for s in spawn_rows)
        patches.append({"z":z,"rect":list(rect),"tiles":w*h,"groundBytes":3*w*h,"objectRecords":count,"objectBytes":10*count,
                        "walkableTiles":sum(floors[z].walkable(x,y) for y in range(b,b+h) for x in range(a,a+w)),
                        "spawnCounts":dict(sorted(Counter(s[1] for s in spawn_rows).items()))})
    routes=[]
    for z,start,end in [(6,(1500,1818),(1499,1814)),(5,(1499,1813),(1500,1808)),(6,(1500,1807),(1464,1790))]:
        routes.append(route_report(z,find_path(floors[z],banned[z],RECTS[z],start,lambda p:p==end)))
    end_goal=lambda p:p[0]==1650
    # The obvious 200-wide strip cannot return even when all 801 rows are included.
    narrow=find_path(floors[7],banned[7],(1450,1638,200,801),(1463,1790),end_goal,True)
    assert narrow is None
    routes.append(route_report(7,find_path(floors[7],banned[7],RECTS[7],(1463,1790),end_goal,True)))
    assert load_floor(WORLD,7,sf,cf).walkable(*routes[-1]["to"])
    return {"version":1,"source":source,"portal":PORTAL,"stairs":STAIRS,"patches":patches,
            "narrow200Returns":False,"routes":routes,"totalSteps":sum(r["steps"] for r in routes),
            "historicalSpawns":historical,"activated":False}

def main():
    p=argparse.ArgumentParser(description=__doc__)
    p.add_argument("--map",type=Path,required=True);p.add_argument("--spawn-xml",type=Path,required=True)
    p.add_argument("--extracted",type=Path);p.add_argument("--out",type=Path,default=ROOT/"web/tools/reports/west-z6-audit.json")
    a=p.parse_args();source=json.loads((ROOT/"web/tools/reports/expansion-audit.json").read_text())["source"]
    assert hashlib.sha256(a.map.read_bytes()).hexdigest()==source["otbmSha256"]
    assert hashlib.sha256(a.spawn_xml.read_bytes()).hexdigest()==source["spawnXmlSha256"]
    with tempfile.TemporaryDirectory() as tmp:
        study=a.extracted or Path(tmp)
        if not a.extracted:
            subprocess.run([sys.executable,str(ROOT/"web/tools/extract_map.py"),"--map",str(a.map),"--x","1500","--y","2038","--r","400","--z","5","6","7","--out",str(study)],check=True)
        report=audit(study,source,a.spawn_xml)
        a.out.write_text(json.dumps(report,ensure_ascii=False,separators=(",",":"))+"\n")
        subprocess.run(["node",str(ROOT/"web/tools/verify-west-z6.cjs"),str(study),str(a.out)],check=True)
        print(f"Compact study: {sum(r['tiles'] for r in report['patches'])} tiles, {len(report['historicalSpawns'])} historical spawns, {report['totalSteps']} cardinal steps; not activated")
if __name__=="__main__":main()
