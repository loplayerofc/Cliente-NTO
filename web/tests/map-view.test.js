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
