/* Narutibia — renderer de sprites para o mapa web.
 * Aceita atlas (recorte por sprite) e PNGs individuais.
 */
(function (root, factory) {
  if (typeof module === "object" && module.exports) module.exports = factory();
  else root.SpriteRenderer = factory();
})(typeof self !== "undefined" ? self : this, function () {
  "use strict";
  function normalizeManifest(input) {
    var data = input || {};
    return {
      tileSize: Number(data.tileSize) || 32,
      atlas: data.atlas || null,
      tiles: data.tiles && typeof data.tiles === "object" ? data.tiles : {}
    };
  }
  function create(options) {
    options = options || {};
    var manifest = normalizeManifest(options.manifest);
    var imageCache = Object.create(null);
    var onAssetError = options.onAssetError || function () {};
    function imageFor(src) {
      if (!src || typeof Image === "undefined") return null;
      if (!imageCache[src]) {
        var img = new Image();
        img.onerror = function () { onAssetError(src); };
        img.src = src;
        imageCache[src] = img;
      }
      var image = imageCache[src];
      return image.complete && image.naturalWidth > 0 ? image : null;
    }
    function definitionFor(clientId) {
      return manifest.tiles[String(clientId)] || null;
    }
    function drawTile(ctx, clientId, x, y, tileSize) {
      var def = definitionFor(clientId);
      if (!def) return false;
      var img = imageFor(def.src || manifest.atlas);
      if (!img) return false;
      var sw = Number(def.sw) || Number(def.width) || manifest.tileSize;
      var sh = Number(def.sh) || Number(def.height) || manifest.tileSize;
      var sx = Number(def.sx) || 0;
      var sy = Number(def.sy) || 0;
      var dw = Number(def.drawWidth) || tileSize;
      var dh = Number(def.drawHeight) || tileSize;
      ctx.drawImage(img, sx, sy, sw, sh,
        x + (Number(def.offsetX) || 0), y + (Number(def.offsetY) || 0), dw, dh);
      return true;
    }
    return {
      drawTile: drawTile,
      definitionFor: definitionFor,
      manifest: manifest,
      clearCache: function () { imageCache = Object.create(null); }
    };
  }
  return { normalizeManifest: normalizeManifest, create: create };
});
