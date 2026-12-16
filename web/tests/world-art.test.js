"use strict";

const test=require("node:test");
const assert=require("node:assert/strict");
const path=require("node:path");
const fs=require("node:fs");
const WA=require("../idle/js/world-art.js");
const MC=require("../idle/js/map-core.js");
const catalog=require("../idle/data/world/art-catalog.json");

function commands(draw){
  const out=[], ctx={fillStyle:null,fillRect(x,y,w,h){out.push([x,y,w,h,this.fillStyle]);}};
  const result=draw(ctx);
  return {out,result};
}

test("catálogo cobre todos os ids efetivamente presentes no recorte WONSR, sem tocar nas flags",()=>{
  const ground=new Set(), objects=new Set();
  const counts={ground:{},objects:{}};
  function count(bucket,source){bucket[source]=(bucket[source]||0)+1;}
  for(let z=4;z<=8;z++){
    const dir=path.join(__dirname,"../idle/data/world");
    const r=MC.parseRegion(fs.readFileSync(path.join(dir,"z"+z+".bin")));
    const side=MC.parseObjects(fs.readFileSync(path.join(dir,"z"+z+".objects.bin")),r);
    for(const cid of r.cid)if(cid){ground.add(String(cid));assert.ok(catalog.ground[cid]);count(counts.ground,catalog.ground[cid][2]);}
    for(const stack of side.byTile)if(stack)for(const o of stack){
      objects.add(String(o.serverId));assert.ok(catalog.objects[o.serverId]);
      count(counts.objects,catalog.objects[o.serverId][2]);
    }
  }
  assert.equal(ground.size,444);assert.equal(objects.size,2900);
  assert.deepEqual(Object.keys(catalog.ground).sort(),[...ground].sort());
  assert.deepEqual(Object.keys(catalog.objects).sort(),[...objects].sort());
  assert.deepEqual(counts,catalog.counts);
  assert.ok(counts.ground.unknown<25000);
  assert.ok(counts.objects.xml>250000);
  assert.ok(counts.objects.adjacency>30000);
});

test("depot recebe materiais a partir das referências; CID ambíguo permanece desconhecido",()=>{
  assert.deepEqual(catalog.ground[11012],["earth","light","ref-media"]);
  assert.deepEqual(catalog.ground[10567],["grass","green","ref-media"]);
  assert.deepEqual(catalog.ground[11008],["wood","dark","ref-alta"]);
  assert.equal(catalog.ground[65277][0],"unknown");
  assert.equal(catalog.objects[11693][2],"adjacency");
  assert.equal(catalog.objects[16140][0],"tree");
  assert.equal(catalog.objects[5582][0],"carpet");
  assert.equal(catalog.objects[12183][0],"door");
  assert.equal(WA.ground(catalog,{cid:0,flags:1})[0],"void");
  assert.equal(WA.ground({}, {cid:123,flags:2})[0],"water");
});

test("rasters de solo são determinísticos, distintos, opacos e limitados a 32 pixels",()=>{
  const families=new Set(Object.values(catalog.ground).map(a=>a[0]));
  for(const family of families){
    const spec=[family,"base","test"];
    const a=commands(c=>WA.drawTerrain(c,spec,3)).out;
    const b=commands(c=>WA.drawTerrain(c,spec,3)).out;
    assert.deepEqual(a,b);
    assert.deepEqual(a[0].slice(0,4),[0,0,32,32]);
    for(const [x,y,w,h,color] of a){
      assert.ok(x>=0&&y>=0&&w>0&&h>0&&x+w<=32&&y+h<=32, family+" "+[x,y,w,h]);
      assert.match(color,/^#[0-9a-f]{6}$/i);
    }
  }
  const wood=commands(c=>WA.drawTerrain(c,["wood","base"],3)).out;
  const earth=commands(c=>WA.drawTerrain(c,["earth","base"],3)).out;
  assert.notDeepEqual(wood,earth);
  assert.notEqual(WA.color(["wood","dark"]),WA.color(["wood","light"]));
  for(let x=-4;x<4;x++)for(let y=-4;y<4;y++){
    const v=WA.variantAt(x,y);assert.ok(v>=0&&v<WA.VARIANTS);
    assert.equal(v,WA.variantAt(x,y));
  }
});

test("bordas só seguem grama adjacente e não atravessam paredes",()=>{
  const grass=["grass"], wood=["wood"], earth=["earth"];
  assert.equal(WA.edgeMask(earth,(dx,dy)=>dx===1||dy===-1?grass:earth),3);
  assert.equal(WA.edgeMask(wood,()=>grass),0);
  for(let mask=1;mask<16;mask++)for(const [x,y,w,h] of commands(c=>WA.drawEdges(c,mask,1)).out){
    assert.ok(x>=0&&y>=0&&x+w<=32&&y+h<=32);
  }
  assert.equal(WA.wallMask((dx,dy)=>dy===0),10);
  const closed=commands(c=>WA.drawObject(c,["door","base"],10,true,0));
  const open=commands(c=>WA.drawObject(c,["door","base"],10,false,0));
  assert.ok(closed.out.length>open.out.length);
  assert.ok(!open.out.some(([x,y,w,h])=>x<=16&&x+w>16&&y<=16&&y+h>16));
});

test("todo objeto classificado desenha dentro da margem do painter; desconhecido não inventa arte",()=>{
  const specs=new Map(Object.values(catalog.objects).map(a=>[a.slice(0,2).join(":"),a]));
  for(const spec of specs.values())for(const blocked of [false,true])for(const mask of [0,3,5,10,15]){
    const {out,result}=commands(c=>WA.drawObject(c,spec,mask,blocked,2));
    assert.equal(result,spec[0]!=="unknown",spec);
    for(const [x,y,w,h] of out)
      assert.ok(x>=-8&&y>=-24&&x+w<=40&&y+h<=32,spec+" "+[x,y,w,h]);
  }
  const carpet=catalog.objects[5582];
  assert.ok(commands(c=>WA.drawObject(c,carpet,0,false,0)).out.length >
            commands(c=>WA.drawObject(c,carpet,15,false,0)).out.length);

  assert.equal(WA.isOverlay(carpet,{flags:0}),true);
  assert.equal(WA.isOverlay(carpet,{flags:1}),false);
  assert.equal(WA.isOverlay(catalog.objects[16140],{flags:1}),false);
});

test("nomes XML adicionais têm motivos originais, sem promover SIDs sem nome",()=>{
  for(const [sid,category] of [[3353,"roof"],[921,"roof"],[2707,"tree"],[2708,"tree"],[4153,"flower"],[5773,"fitting"],[5166,"awning"],[1878,"hanging"]]){
    assert.equal(catalog.objects[sid][0],category);assert.equal(catalog.objects[sid][2],"xml");
  }
  assert.equal(catalog.objects[12972][0],"unknown");
  assert.ok(catalog.counts.objects.unknown<27000);
  // Um beiral andável não pinta o centro da passagem.
  const roof=commands(c=>WA.drawObject(c,["roof","base"],0,false,0)).out;
  assert.ok(roof.every(([x,y,w,h])=>y+h<=9));
});
