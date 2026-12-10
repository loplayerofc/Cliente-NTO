// ============================================================
// Narutibia Web — Mundo real (extraído de nowo.otbm)
//
// Carrega web/client/data/world/meta.json + z<z>.bin gerados por
// web/tools/extract-map.js. Cada .bin é:
//   [u32 x0][u32 y0][u32 w][u32 h] + w*h*(u16 groundClientId, u8 flags)
// As cores vêm da paleta clássica 8.60 por ground id (o .otb não traz
// minimapColor; os IDs de chão são os mesmos do cliente 8.60 oficial).
// ============================================================
(function () {
  "use strict";

  // Paleta gerada por web/tools/build-palette.js a partir de items.xml
  var PALETTE = {};
  var paletteReady = false;
  function loadPalette(cb) {
    if (paletteReady) return cb();
    fetch("data/palette.json", { cache: "force-cache" })
      .then(function (r) { return r.ok ? r.json() : {}; })
      .then(function (data) { PALETTE = data || {}; paletteReady = true; cb(); })
      .catch(function () { paletteReady = true; cb(); });
  }

  function colorFor(groundClientId, seed) {
    var c = PALETTE[groundClientId];
    if (c) return c;
    // fallback por faixa
    if (groundClientId >= 4500 && groundClientId <= 4700) return "#3c6b29";
    if (groundClientId >= 6800 && groundClientId <= 6900) return "#6e6e69";
    if (groundClientId >= 900 && groundClientId <= 1000) return "#4b5f3c";
    if (groundClientId >= 351 && groundClientId <= 366) return "#8d6e63";
    return "#355f30";
  }

  function World() {
    this.meta = null;
    this.floors = new Map(); // z -> { x0, y0, w, h, ground: Uint16Array, flags: Uint8Array }
    this.ready = false;
    this.loading = false;
  }

  World.prototype.load = function (basePath, cb) {
    var self = this;
    basePath = basePath || "data/world/";
    if (this.ready) { cb(null, this); return; }
    if (this.loading) return;
    this.loading = true;

    loadPalette(function () { self._loadWorld(basePath, cb); });
  };

  World.prototype._loadWorld = function (basePath, cb) {
    var self = this;
    fetch(basePath + "meta.json", { cache: "force-cache" })
      .then(function (r) {
        if (!r.ok) throw new Error("meta.json não encontrado (rode web/tools/extract-map.js)");
        return r.json();
      })
      .then(function (meta) {
        self.meta = meta;
        var floors = meta.floors || [];
        return Promise.all(
          floors.map(function (f) {
            return fetch(basePath + f.file, { cache: "force-cache" })
              .then(function (r) {
                if (!r.ok) throw new Error("falha ao carregar " + f.file);
                return r.arrayBuffer();
              })
              .then(function (buf) {
                var dv = new DataView(buf);
                var x0 = dv.getUint32(0, true);
                var y0 = dv.getUint32(4, true);
                var w = dv.getUint32(8, true);
                var h = dv.getUint32(12, true);
                var n = w * h;
                var ground = new Uint16Array(n);
                var flags = new Uint8Array(n);
                var off = 16;
                for (var i = 0; i < n; i++) {
                  ground[i] = dv.getUint16(off, true);
                  flags[i] = dv.getUint8(off + 2);
                  off += 3;
                }
                self.floors.set(f.z, { z: f.z, x0: x0, y0: y0, w: w, h: h, ground: ground, flags: flags });
              });
          })
        ).then(function () {
          self.ready = true;
          self.loading = false;
          cb(null, self);
        });
      })
      .catch(function (err) {
        self.loading = false;
        cb(err);
      });
  };

  World.prototype.hasFloor = function (z) { return this.floors.has(z); };
  World.prototype.floor = function (z) { return this.floors.get(z); };

  World.prototype.groundAt = function (x, y, z) {
    var f = this.floors.get(z);
    if (!f) return 0;
    var lx = x - f.x0, ly = y - f.y0;
    if (lx < 0 || ly < 0 || lx >= f.w || ly >= f.h) return 0;
    return f.ground[ly * f.w + lx];
  };

  World.prototype.flagsAt = function (x, y, z) {
    var f = this.floors.get(z);
    if (!f) return 0x01; // fora do recorte: tratado como bloqueado
    var lx = x - f.x0, ly = y - f.y0;
    if (lx < 0 || ly < 0 || lx >= f.w || ly >= f.h) return 0x01;
    return f.flags[ly * f.w + lx];
  };

  World.prototype.walkable = function (x, y, z) {
    var g = this.groundAt(x, y, z);
    if (!g) return false;
    var fl = this.flagsAt(x, y, z);
    if (fl & 1) return false;   // item de cima bloqueante (muro/árvore)
    if (fl & 2) return false;   // líquido do ground
    return true;
  };

  World.prototype.colorAt = function (x, y, z) {
    var g = this.groundAt(x, y, z);
    return colorFor(g, x * 7919 + y * 104729);
  };

  // encontra um ponto andável próximo (respawn seguro)
  World.prototype.findSpawn = function (preferX, preferY, z) {
    for (var r = 0; r < 40; r++) {
      for (var dy = -r; dy <= r; dy++) {
        for (var dx = -r; dx <= r; dx++) {
          if (Math.max(Math.abs(dx), Math.abs(dy)) !== r) continue;
          if (this.walkable(preferX + dx, preferY + dy, z)) {
            return { x: preferX + dx, y: preferY + dy, z: z };
          }
        }
      }
    }
    return { x: preferX, y: preferY, z: z };
  };

  World.prototype.towns = function () {
    return (this.meta && this.meta.towns) || [];
  };

  window.NarutibiaWorld = new World();
  window.NarutibiaGroundColors = { colorFor: colorFor };
})();
