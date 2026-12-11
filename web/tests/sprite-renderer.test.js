const test = require("node:test");
const assert = require("node:assert/strict");
const Renderer = require("../idle/js/sprite-renderer.js");

test("normaliza manifesto ausente sem inventar tiles", () => {
  const manifest = Renderer.normalizeManifest(null);
  assert.equal(manifest.tileSize, 32);
  assert.deepEqual(manifest.tiles, {});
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

test("não tenta desenhar sprite inexistente", () => {
  const renderer = Renderer.create({ manifest: { tiles: {} } });
  let called = false;
  const ctx = { drawImage: () => { called = true; } };
  assert.equal(renderer.drawTile(ctx, 999, 0, 0, 32), false);
  assert.equal(called, false);
});
