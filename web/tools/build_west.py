#!/usr/bin/env python3
"""Produce an additive, compact Z8 strip from the exact WONSR sources."""
import argparse, base64, gzip, hashlib, io, json, struct, subprocess, sys, tempfile
from pathlib import Path
import xml.etree.ElementTree as ET
from build_transitions import build, portal_rows
from build_world_art import build as art_build
ROOT=Path(__file__).resolve().parents[2]
DATA=ROOT/"web/idle/data"; WORLD=DATA/"world"; XML=ROOT/"serv/data/items/items.xml"
def pack(data):
    b=io.BytesIO()
    with gzip.GzipFile(fileobj=b,mode="wb",mtime=0) as f:f.write(data)
    return base64.b64encode(b.getvalue()).decode()
def layer(folder):
    g=(folder/"z8.bin").read_bytes();o=(folder/"z8.objects.bin").read_bytes()
    x,y,w,h=struct.unpack_from("<IIII",g)
    return x,y,w,h,g[16:],list(struct.iter_unpack("<IHHH",o[28:]))
def ground(x,y,w,h,body):return struct.pack("<IIII",x,y,w,h)+body
def objects(x,y,w,h,rows):return struct.pack("<4sHHIIIII",b"NTOB",1,10,x,y,w,h,len(rows))+b"".join(struct.pack("<IHHH",*r) for r in rows)
def main():
    p=argparse.ArgumentParser()
    p.add_argument("--map",type=Path,required=True);p.add_argument("--spawn-xml",type=Path,required=True)
    p.add_argument("--extracted",type=Path);p.add_argument("--out",type=Path,default=WORLD/"west-z8.json")
    a=p.parse_args()
    proof=json.loads((ROOT/"web/tools/reports/expansion-audit.json").read_text())["source"]
    assert hashlib.sha256(a.map.read_bytes()).hexdigest()==proof["otbmSha256"]
    assert hashlib.sha256(a.spawn_xml.read_bytes()).hexdigest()==proof["spawnXmlSha256"]
    with tempfile.TemporaryDirectory() as t:
        tmp=Path(t);ex=a.extracted or tmp/"extracted"
        if not a.extracted:
            subprocess.run([sys.executable,str(ROOT/"web/tools/extract_map.py"),"--map",str(a.map),"--x","1600","--y","2038","--r","400","--z","8","--out",str(ex)],check=True)
        x,y,w,h,g,o=layer(WORLD);sx,sy,sw,sh,sg,so=layer(ex)
        west=x-100;pw=100;neww=w+pw
        assert (x,y,w,h)==(1650,1638,801,801) and sy==y and sh==h and sx<=west and sx+sw>=x
        overlap=min(x+w,sx+sw)-x
        for dy in range(h):
            assert g[dy*w*3:dy*w*3+overlap*3]==sg[3*(dy*sw+x-sx):3*(dy*sw+x-sx+overlap)]
        def overlap_objects(rows,rx,rw):
            return sorted((rx+i%rw,i//rw,sid,cid,fl) for i,sid,cid,fl in rows if x<=rx+i%rw<x+overlap)
        assert overlap_objects(o,x,w)==overlap_objects(so,sx,sw)
        patch=b"".join(sg[3*(dy*sw+west-sx):3*(dy*sw+x-sx)] for dy in range(h))
        po=[(i//sw*pw+(sx+i%sw-west),sid,cid,fl) for i,sid,cid,fl in so if west<=sx+i%sw<x]
        assert len(patch)==240300 and len(po)==7629
        pg=ground(west,y,pw,h,patch);pb=objects(west,y,pw,h,po)
        merged=tmp/"data"/"world";merged.mkdir(parents=True)
        for z in range(4,8):
            for suffix in (".bin",".objects.bin"):
                f=f"z{z}{suffix}";(merged/f).symlink_to(WORLD/f)
        mg=b"".join(patch[dy*pw*3:(dy+1)*pw*3]+g[dy*w*3:(dy+1)*w*3] for dy in range(h))
        mo=[(i//pw*neww+i%pw,sid,cid,fl) for i,sid,cid,fl in po]+[(i//w*neww+pw+i%w,sid,cid,fl) for i,sid,cid,fl in o]
        mo.sort(key=lambda r:r[0])
        (merged/"z8.bin").write_bytes(ground(west,y,neww,h,mg));(merged/"z8.objects.bin").write_bytes(objects(west,y,neww,h,mo))
        (merged/"access-points.json").write_bytes((ex/"access-points.json").read_bytes())
        base=json.loads((WORLD/"transitions.json").read_text())
        expanded=build(merged,XML,DATA/"items.json",list(range(4,9)))
        occupied={tuple(r[:3]) for r in base["transitions"]+base["portals"]}
        stairs=[r for r in expanded["transitions"] if tuple(r[:3]) not in occupied and ((r[0]==8 and r[1]<x) or (r[3]==8 and r[4]<x))]
        portals,_=portal_rows(merged,merged,XML,DATA/"items.json",list(range(4,9)),base["transitions"]+stairs)
        expected={(8,1732,2265,8,1628,2075),(8,1732,2266,8,1628,2075),(8,2012,2350,8,1566,2065),(8,1570,2062,8,2014,2350)}
        portals=[r for r in portals if tuple(r[:6]) in expected]
        assert {tuple(r[:6]) for r in portals}==expected
        spawns=[]
        for area in ET.parse(a.spawn_xml).getroot():
            for unit in area:
                ux=int(area.get("centerx"))+int(unit.get("x"));uy=int(area.get("centery"))+int(unit.get("y"));uz=int(area.get("centerz"))
                if uz==8 and west<=ux<x and y<=uy<y+h:
                    spawns.append([unit.tag,unit.get("name").strip(),ux,uy,uz,int(unit.get("spawntime",60))])
        assert len(spawns)==41
        for file in ("items.json","tiles-referencia-visual.csv"):(merged.parent/file).symlink_to(DATA/file)
        art=art_build(merged.parent,XML);old=json.loads((WORLD/"art-catalog.json").read_text())
        art={k:{cid:spec for cid,spec in art[k].items() if cid not in old[k]} for k in ("ground","objects")}
        result={"version":1,"floor":"z8","groundGzip":pack(pg),"objectsGzip":pack(pb),"spawns":spawns,"stairs":stairs,"portals":portals,"art":art}
        a.out.write_text(json.dumps(result,ensure_ascii=False,separators=(",",":"))+"\n")
        print(f"patch {len(pg)} + {len(pb)} bytes; {len(stairs)} stairs, {len(portals)} portals, {len(spawns)} spawns; JSON {a.out.stat().st_size} bytes; art {len(art['ground'])}/{len(art['objects'])}")
if __name__=="__main__":main()
