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
