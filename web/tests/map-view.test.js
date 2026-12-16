"use strict";

const test = require("node:test");
const assert = require("node:assert/strict");
const MapView = require("../idle/js/map-view.js");

test("painter do mapa ordena primeiro profundidade, depois X e camada", () => {
  const entries = [
    { id: "player", depth: 12, x: 5, order: 2, sequence: 3 },
    { id: "tree-front", depth: 13, x: 4, order: 0, sequence: 0 },
    { id: "npc", depth: 12, x: 5, order: 1, sequence: 2 },
    { id: "wall-left", depth: 12, x: 4, order: 0, sequence: 1 },
    { id: "object-behind", depth: 11, x: 9, order: 0, sequence: 4 }
  ];

  entries.sort(MapView.compareDepth);
  assert.deepEqual(entries.map((entry) => entry.id), [
    "object-behind",
    "wall-left",
    "npc",
    "player",
    "tree-front"
  ]);
});

test("painter mantém a ordem original entre objetos empilhados na mesma âncora", () => {
  const entries = [
    { id: "top", depth: 20, x: 30, order: 0, sequence: 1 },
    { id: "base", depth: 20, x: 30, order: 0, sequence: 0 }
  ];

  entries.sort(MapView.compareDepth);
  assert.deepEqual(entries.map((entry) => entry.id), ["base", "top"]);
});


test("arte genérica de bloqueio fica contida no tile em todos os zooms",()=>{
  for(const T of [32,64,96]){
    const calls=[],ctx={fillRect:(...v)=>calls.push(v)};
    MapView.drawBlockingPlaceholder(ctx,100,200,T);
    assert.equal(calls.length,5);
    for(const [x,y,w,h] of calls) {
      assert.ok(w>0&&h>0);
      assert.ok(x>=100&&y>=200&&x+w<=100+T&&y+h<=200+T);
    }
  }
});

test("efeito do novo piso não é descartado se a ação anteceder o primeiro frame",()=>{
  const MC=require("../idle/js/map-core"),EL=require("../idle/js/elemental");
  const noop=()=>{},ctx=new Proxy({},{
    get(o,k){if(k in o)return o[k];if(k==="measureText")return ()=>({width:24});
      if(k==="createRadialGradient")return ()=>({addColorStop:noop});
      return noop;},
    set(o,k,v){o[k]=v;return true;}
  });
  function canvas(){return {width:96,height:96,clientWidth:96,clientHeight:96,getContext:()=>ctx};}
  const old=global.document;global.document={createElement:canvas};
  try {
    const b=new Uint8Array(16+16*16*3),v=new DataView(b.buffer);
    v.setUint32(8,16,true);v.setUint32(12,16,true);for(let i=0;i<256;i++)b[16+i*3]=1;
    const w={floorId:"z7",region:MC.parseRegion(b),player:{x:8,y:8},npcs:[],monsters:[]},
     g={world:w,character:{name:"Teste",rank:"aluno"},elemental:EL.create(),now:0};
    const view=MapView.create(canvas());
    view.draw(g);
    const cast=(element)=>view.hit({type:"jutsu",element,x:8,y:8,floor:w.floorId,heal:2},w.floorId,w);
    cast("agua");assert.equal(view.effectStats().length,1);
    w.floorId="z8";cast("raio");view.draw(g);
    assert.deepEqual(view.effectStats().map(x=>x.element),["raio"]);
  } finally {if(old===undefined)delete global.document;else global.document=old;}
});

test("nomes adjacentes priorizam inimigo e respeitam atores, HP, bordas e outros nomes",()=>{
  const reserved=[{x:96,y:85,w:22,h:35},{x:128,y:85,w:22,h:35},{x:128,y:79,w:22,h:3}];
  const requests=[
    {id:"player",cx:107,cy:100,top:62,w:128,h:16,priority:1,distance:0},
    {id:"target",cx:139,cy:100,top:62,w:140,h:16,priority:0,distance:1},
    {id:"npc",cx:171,cy:100,top:62,w:135,h:16,priority:3,distance:2},
    {id:"too-wide",cx:0,cy:10,top:0,w:300,h:16,priority:0,distance:2}
  ];
  const labels=MapView.placeLabels(requests,reserved,200,140);
  assert.equal(labels[0].id,"target");
  assert.ok(!labels.some(l=>l.id==="too-wide"));assert.ok(labels.length>=2);
  const overlaps=(a,b)=>a.x<b.x+b.w&&a.x+a.w>b.x&&a.y<b.y+b.h&&a.y+a.h>b.y;
  for(let i=0;i<labels.length;i++){
    const l=labels[i];
    assert.ok(l.x>=2&&l.y>=2&&l.x+l.w<=198&&l.y+l.h<=138);
    assert.ok(!reserved.concat(labels.slice(0,i)).some(o=>overlaps(l,o)));
  }
  assert.deepEqual(MapView.placeLabels(requests,reserved,200,140),labels);
});

test("somente o minimapa usa recorte circular; mundo retangular e pilha de contexto estáveis",()=>{
  const MC=require("../idle/js/map-core"),EL=require("../idle/js/elemental");
  function context(){
    const calls={clips:0,saves:0,restores:0,rects:[]},noop=()=>{};
    const ctx=new Proxy({
      clip(){calls.clips++},save(){calls.saves++},restore(){calls.restores++},
      fillRect(...v){calls.rects.push(v)},measureText:()=>({width:24}),
      createRadialGradient:()=>({addColorStop:noop})
    },{get(o,k){return k in o?o[k]:noop;},set(o,k,v){o[k]=v;return true;}});
    return {ctx,calls};
  }
  function canvas(w,h,ctx){return {width:w,height:h,clientWidth:w,clientHeight:h,getContext:()=>ctx};}
  const main=context(), mini=context(), previous=global.document;
  global.document={createElement:()=>canvas(32,32,context().ctx)};
  try {
    const b=new Uint8Array(16+32*32*3),v=new DataView(b.buffer);
    v.setUint32(8,32,true);v.setUint32(12,32,true);
    for(let i=0;i<1024;i++)b[16+i*3]=1;
    const world={floorId:"z7",region:MC.parseRegion(b),player:{x:16,y:16},npcs:[],monsters:[]};
    const game={world,character:{name:"Teste",rank:"aluno"},elemental:EL.create(),now:0};
    const wide=canvas(480,270,main.ctx),radar=canvas(183,183,mini.ctx);
    const view=MapView.create(wide,radar);
    for(let i=0;i<3;i++){view.draw(game);view.zoom(1);}
    assert.equal(main.calls.clips,0,"mapa principal jamais pode receber clip circular");
    assert.equal(mini.calls.clips,3,"um clip por frame somente no minimapa");
    assert.equal(main.calls.saves,main.calls.restores,"sem vazamento de estado no mundo");
    assert.equal(mini.calls.saves,mini.calls.restores,"restaurar clip do radar a cada frame");
    assert.ok(main.calls.rects.some(r=>r[0]===0&&r[1]===0&&r[2]===480&&r[3]===270));
    wide.clientWidth=270;wide.clientHeight=480;
    view.draw(game);
    assert.equal(main.calls.clips,0);
    assert.equal(mini.calls.clips,4);
    assert.ok(main.calls.rects.some(r=>r[0]===0&&r[1]===0&&r[2]===270&&r[3]===480));
    assert.equal(main.calls.saves,main.calls.restores);
    assert.equal(mini.calls.saves,mini.calls.restores);
  } finally {if(previous===undefined)delete global.document;else global.document=previous;}
});
