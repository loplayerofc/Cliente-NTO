/* ============================================================
 *  Narutibia Idle — núcleo do mapa (lógica pura, sem DOM)
 *
 *  Lê o formato gerado por web/tools/extract_map.py:
 *    cabeçalho: u32 x0, u32 y0, u32 w, u32 h  (little-endian, 16 bytes)
 *    tiles:     w*h registros de 3 bytes: u16 clientId + u8 flags
 *    flags:     bit0 = bloqueia passagem, bit1 = líquido
 * ============================================================ */
(function (root, factory) {
  if (typeof module === "object" && module.exports) {
    module.exports = factory();
  } else {
    root.MapCore = factory();
  }
})(typeof self !== "undefined" ? self : this, function () {
  "use strict";

  var HEADER = 16;
  var REC = 3;
  var FLAG_BLOCK = 1;
  var FLAG_LIQUID = 2;

  function parseRegion(buf) {
    var bytes = buf instanceof Uint8Array ? buf : new Uint8Array(buf);
    var dv = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
    var x0 = dv.getUint32(0, true);
    var y0 = dv.getUint32(4, true);
    var w = dv.getUint32(8, true);
    var h = dv.getUint32(12, true);
    var n = w * h;
    if (bytes.byteLength < HEADER + n * REC) {
      throw new Error("arquivo de mapa truncado");
    }
    var cid = new Uint16Array(n);
    var flags = new Uint8Array(n);
    for (var i = 0; i < n; i++) {
      var o = HEADER + i * REC;
      cid[i] = bytes[o] | (bytes[o + 1] << 8);
      flags[i] = bytes[o + 2];
    }
    return { x0: x0, y0: y0, w: w, h: h, cid: cid, flags: flags };
  }

  function inBounds(r, x, y) {
    return x >= r.x0 && y >= r.y0 && x < r.x0 + r.w && y < r.y0 + r.h;
  }

  function indexOf(r, x, y) {
    return (y - r.y0) * r.w + (x - r.x0);
  }

  function tileAt(r, x, y) {
    if (!inBounds(r, x, y)) return null;
    var i = indexOf(r, x, y);
    return { cid: r.cid[i], flags: r.flags[i] };
  }

  function isWalkable(r, x, y) {
    var t = tileAt(r, x, y);
    return !!t && t.cid !== 0 && (t.flags & FLAG_BLOCK) === 0;
  }

  function tileColor(palette, t) {
    if (!t || t.cid === 0) return "#000000";
    if (palette && palette[t.cid]) return palette[t.cid];
    if (t.flags & FLAG_BLOCK) return "#3a3a3a";
    if (t.flags & FLAG_LIQUID) return "#2e86de";
    return "#4a7a3a";
  }

  // Procura o tile andável mais próximo, em anéis crescentes.
  function findWalkableNear(r, x, y, radius) {
    for (var d = 0; d <= radius; d++) {
      for (var dy = -d; dy <= d; dy++) {
        for (var dx = -d; dx <= d; dx++) {
          if (Math.max(Math.abs(dx), Math.abs(dy)) !== d) continue;
          if (isWalkable(r, x + dx, y + dy)) return { x: x + dx, y: y + dy };
        }
      }
    }
    return null;
  }

  return {
    HEADER: HEADER,
    REC: REC,
    FLAG_BLOCK: FLAG_BLOCK,
    FLAG_LIQUID: FLAG_LIQUID,
    parseRegion: parseRegion,
    inBounds: inBounds,
    indexOf: indexOf,
    tileAt: tileAt,
    isWalkable: isWalkable,
    tileColor: tileColor,
    findWalkableNear: findWalkableNear
  };
});
