/*
 * tile-art.js — textura procedural dos tiles de chão (sem arte nova).
 *
 * Cada cid de chão recebe um quadro 32×32 gerado em código:
 *   - a família (grama, terra, pedra, água, neve, areia, lava) sai da cor da paleta;
 *   - o padrão é determinístico pelo cid (mesmo tile, mesma textura em qualquer execução).
 * Quando a arte final de cada tipo existir, basta trocar a função pixelsDoTile.
 * Lógica pura (sem DOM), testável em Node.
 */
(function (root, factory) {
  if (typeof module === "object" && module.exports) {
    module.exports = factory();
  } else {
    root.TileArt = factory();
  }
})(typeof self !== "undefined" ? self : this, function () {
  "use strict";

  var SIZE = 32;

  function rgb(hex) {
    var h = hex.replace("#", "");
    return [parseInt(h.substr(0, 2), 16), parseInt(h.substr(2, 2), 16), parseInt(h.substr(4, 2), 16)];
  }

  function clamp(v) {
    return v < 0 ? 0 : v > 255 ? 255 : Math.round(v);
  }

  function shade(c, f) {
    return [clamp(c[0] * f), clamp(c[1] * f), clamp(c[2] * f)];
  }

  // Gerador determinístico (mulberry32).
  function rng(seed) {
    var s = seed >>> 0;
    return function () {
      s = (s + 0x6d2b79f5) >>> 0;
      var t = s;
      t = Math.imul(t ^ (t >>> 15), t | 1);
      t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }

  // Família visual a partir da cor da paleta.
  function familia(hex) {
    var c = rgb(hex);
    var r = c[0], g = c[1], b = c[2];
    var mx = Math.max(r, g, b), mn = Math.min(r, g, b);
    var sat = mx - mn;
    var lum = (r + g + b) / 3;
    if (lum > 200 && sat < 40) return "neve";
    if (b > r + 25 && b >= g) return "agua";
    if (r > 150 && g < 110 && b < 90) return "lava";
    if (g > r + 8 && g >= b + 15) return "grama";
    if (r > 185 && g > 165 && b < 170 && sat > 30) return "areia";
    if (sat < 26) return "pedra";
    return "terra";
  }

  // Preenche o quadro 32×32 (RGBA) de um tile, a partir do cid e da cor da paleta.
  function pixelsDoTile(cid, hex) {
    var base = rgb(hex || "#4a7a3a");
    var fam = familia(hex || "#4a7a3a");
    var R = rng(cid * 2654435761);
    var out = new Uint8ClampedArray(SIZE * SIZE * 4);

    var grid = new Array(SIZE * SIZE);
    for (var i = 0; i < SIZE * SIZE; i++) grid[i] = base;

    function put(x, y, c) {
      if (x < 0 || y < 0 || x >= SIZE || y >= SIZE) return;
      grid[y * SIZE + x] = c;
    }

    var n;
    if (fam === "grama") {
      for (n = 0; n < 150; n++) put(R() * SIZE | 0, R() * SIZE | 0, shade(base, R() < 0.5 ? 1.18 : 0.82));
      for (n = 0; n < 8; n++) {
        var tx = R() * SIZE | 0, ty = R() * SIZE | 0;
        put(tx, ty, shade(base, 0.7));
        put(tx, ty - 1, shade(base, 0.85));
      }
    } else if (fam === "terra") {
      for (n = 0; n < 120; n++) put(R() * SIZE | 0, R() * SIZE | 0, shade(base, R() < 0.5 ? 1.12 : 0.85));
      for (n = 0; n < 6; n++) {
        var px = R() * SIZE | 0, py = R() * SIZE | 0;
        put(px, py, [150, 146, 140]);
        put(px + 1, py, [120, 116, 112]);
      }
    } else if (fam === "pedra") {
      for (var y = 0; y < SIZE; y++) {
        var off = (y >> 3) % 2 ? 8 : 0;
        for (var x = 0; x < SIZE; x++) {
          var edge = (y % 8 === 0) || ((x + off) % 16 === 0);
          var v = 0.95 + R() * 0.1;
          put(x, y, shade(base, edge ? 0.7 : v));
        }
      }
    } else if (fam === "agua") {
      for (var yy = 0; yy < SIZE; yy++) {
        var wave = (yy % 6 === 0);
        for (var xx = 0; xx < SIZE; xx++) {
          var k = wave ? 1.22 : 0.96 + R() * 0.08;
          put(xx, yy, shade(base, k));
        }
      }
      for (n = 0; n < 10; n++) put(R() * SIZE | 0, R() * SIZE | 0, [200, 235, 245]);
    } else if (fam === "neve") {
      for (n = 0; n < 90; n++) put(R() * SIZE | 0, R() * SIZE | 0, shade(base, 0.9 + R() * 0.08));
      for (n = 0; n < 24; n++) put(R() * SIZE | 0, R() * SIZE | 0, [190, 210, 225]);
    } else if (fam === "areia") {
      for (var ay = 0; ay < SIZE; ay++) {
        for (var ax = 0; ax < SIZE; ax++) {
          var ripple = ((ax + ay) % 7 === 0) ? 0.9 : 1.03;
          put(ax, ay, shade(base, ripple * (0.98 + R() * 0.04)));
        }
      }
    } else if (fam === "lava") {
      for (n = 0; n < 60; n++) {
        var lx = R() * SIZE | 0, ly = R() * SIZE | 0;
        put(lx, ly, [255, 200, 60]);
        put(lx + 1, ly, [255, 120, 20]);
      }
    }

    for (var j = 0; j < SIZE * SIZE; j++) {
      var c = grid[j];
      out[j * 4] = c[0];
      out[j * 4 + 1] = c[1];
      out[j * 4 + 2] = c[2];
      out[j * 4 + 3] = 255;
    }
    return out;
  }

  return {
    SIZE: SIZE,
    familia: familia,
    pixelsDoTile: pixelsDoTile
  };
});
