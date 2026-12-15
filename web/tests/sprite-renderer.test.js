const test = require("node:test");
const assert = require("node:assert/strict");
const Renderer = require("../idle/js/sprite-renderer.js");

test("normaliza manifesto ausente sem inventar tiles", () => {
  const manifest = Renderer.normalizeManifest(null);
  assert.equal(manifest.tileSize, 32);
  assert.deepEqual(manifest.tiles, {});
  assert.deepEqual(manifest.objects, {});
  assert.equal(manifest.atlas, null);
});

test("normaliza dimensões e mantém mapa de tiles", () => {
  const manifest = Renderer.normalizeManifest({
    tileSize: 64, atlas: "assets/world/atlas.png",
    tiles: { "120": { sx: 64, sy: 0, sw: 64, sh: 64 } }
  });
  assert.equal(manifest.tileSize, 64);
  assert.equal(manifest.atlas, "assets/world/atlas.png");
  assert.equal(manifest.tiles["120"].sx, 64);
});

test("retorna definição apenas para clientId mapeado", () => {
  const renderer = Renderer.create({ manifest: { tiles: { "120": { src: "tile.png" } } } });
  assert.deepEqual(renderer.definitionFor(120), { src: "tile.png" });
  assert.equal(renderer.definitionFor(121), null);
});

test("consulta objetos e calcula margem para sprites grandes", () => {
  const renderer = Renderer.create({ manifest: { objects: {
    "100": { width: 2, height: 3, layers: 1, sprites: [1,2,3,4,5,6] },
    "101": { width: 1, height: 2, layers: 1, sprites: [7,8] }
  } } });
  assert.equal(renderer.objectDefinitionFor(100).width, 2);
  assert.equal(renderer.objectDefinitionFor(999), null);
  assert.equal(renderer.maxObjectWidth(), 2);
  assert.equal(renderer.maxObjectHeight(), 3);
});

test("não tenta desenhar sprite inexistente", () => {
  const renderer = Renderer.create({ manifest: { tiles: {} } });
  let called = false;
  const ctx = { drawImage: () => { called = true; } };
  assert.equal(renderer.drawTile(ctx, 999, 0, 0, 32), false);
  assert.equal(called, false);
});

test("desenha cada célula de um objeto multi-tile na posição ancorada", () => {
  const OriginalImage = global.Image;
  global.Image = class {
    constructor() {
      this.complete = true;
      this.naturalWidth = 32;
      this.naturalHeight = 32;
    }
    set src(value) { this._src = value; }
  };
  try {
    const renderer = Renderer.create({ manifest: {
      spritePath: "sprite_{id}.png",
      objects: { "100": { width: 2, height: 1, layers: 1, sprites: [11, 12] } }
    } });
    const calls = [];
    const ctx = { drawImage: (...args) => calls.push(args) };
    assert.equal(renderer.drawObject(ctx, { clientId: 100 }, 64, 96, 32), true);
    assert.equal(calls.length, 2);
    assert.equal(calls[0][0]._src, "sprite_11.png");
    assert.equal(calls[0][5], 64);
    assert.equal(calls[0][6], 96);
    assert.equal(calls[1][0]._src, "sprite_12.png");
    assert.equal(calls[1][5], 32);
    assert.equal(calls[1][6], 96);
  } finally {
    if (OriginalImage === undefined) delete global.Image;
    else global.Image = OriginalImage;
  }
});

test("seleciona variação 3x3 de acordo com vizinhos cardeais", () => {
  const renderer = Renderer.create({ manifest: { tiles: {
    "4515": { family: "grass", patternX: 3, patternY: 3, sprites: [1,2,3,4,5,6,7,8,9] },
    "4516": { family: "grass", patternX: 3, patternY: 3, sprites: [11,12,13,14,15,16,17,18,19] },
    "103": { family: "dirt", patternX: 4, patternY: 3, sprites: new Array(12).fill(20) }
  } } });
  const neighbors = { "-1,0": null, "1,0": 4515, "0,-1": 4515, "0,1": null };
  assert.equal(renderer.patternIndex(renderer.definitionFor(4515),
    (dx,dy) => neighbors[dx+","+dy] ?? null), 6);
  assert.equal(renderer.patternIndex(renderer.definitionFor(4515), () => null), 0);
});

test("famílias diferentes não se conectam no autotile", () => {
  const renderer = Renderer.create({ manifest: { tiles: {
    "4515": { family: "grass", patternX: 3, patternY: 3, sprites: [1,2,3,4,5,6,7,8,9] },
    "103": { family: "dirt", patternX: 4, patternY: 3, sprites: new Array(12).fill(20) }
  } } });
  assert.equal(renderer.patternIndex(renderer.definitionFor(4515), () => 103), 0);
});
