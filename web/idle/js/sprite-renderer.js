/* Narutibia — renderizador de tiles 8.60 com autotile por vizinhança.
 * Os PNGs são extraídos localmente do SPR; o repositório guarda somente metadados. */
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
      spritePath: data.spritePath || "assets/tiles-860/sprite_{id}.png",
      tiles: data.tiles && typeof data.tiles === "object" ? data.tiles : {},
      objects: data.objects && typeof data.objects === "object" ? data.objects : {}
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
    function drawSprite(ctx, spriteId, x, y, tileSize) {
      if (!spriteId) return false;
      var src = manifest.spritePath.replace("{id}", String(spriteId));
      var img = imageFor(src);
      if (!img) return false;
      ctx.drawImage(img, 0, 0, img.naturalWidth || manifest.tileSize,
        img.naturalHeight || manifest.tileSize, x, y, tileSize, tileSize);
      return true;
    }
    function axisPattern(size, before, after) {
      if (size <= 1) return 0;
      if (size === 2) return before ? 1 : 0;
      if (size === 3) return !before ? 0 : (!after ? 2 : 1);
      return before && after ? 3 : (before ? 1 : (after ? 2 : 0));
    }
    function patternIndex(def, neighborAt) {
      var px = Math.max(1, Number(def.patternX) || 1);
      var py = Math.max(1, Number(def.patternY) || 1);
      function joins(dx, dy) {
        var cid = neighborAt(dx, dy);
        if (cid === null || cid === undefined) return false;
        var other = manifest.tiles[String(cid)];
        return !!other && other.family === def.family;
      }
      return axisPattern(py, joins(0, -1), joins(0, 1)) * px +
        axisPattern(px, joins(-1, 0), joins(1, 0));
    }
    function drawAutotile(ctx, clientId, neighborAt, x, y, tileSize) {
      var def = definitionFor(clientId);
      if (!def || !Array.isArray(def.sprites) || !def.family) return false;
      var index = patternIndex(def, neighborAt);
      var spriteId = def.sprites[index];
      if (!spriteId) spriteId = def.sprites.find(function (id) { return Number(id) > 0; });
      return drawSprite(ctx, spriteId, x, y, tileSize);
    }
    // Os padrões DAT do chão são alinhados à posição global do mapa.
    function groundIndex(def, worldX, worldY) {
      var px=Math.max(1,Number(def.patternX)||1),py=Math.max(1,Number(def.patternY)||1);
      return ((worldY%py+py)%py)*px + (worldX%px+px)%px;
    }
    function drawGround(ctx,clientId,worldX,worldY,x,y,tileSize) {
      var def=definitionFor(clientId);
      if(!def||!Array.isArray(def.sprites))return false;
      return drawSprite(ctx,def.sprites[groundIndex(def,worldX,worldY)]||def.sprites.find(function(id){return id>0;}),x,y,tileSize);
    }
    function drawTile(ctx, clientId, x, y, tileSize) {
      var def = definitionFor(clientId);
      if (!def) return false;
      if (Array.isArray(def.sprites)) {
        var first = def.sprites.find(function (id) { return Number(id) > 0; });
        return drawSprite(ctx, first, x, y, tileSize);
      }
      var img = imageFor(def.src || manifest.atlas);
      if (!img) return false;
      var sw = Number(def.sw) || Number(def.width) || manifest.tileSize;
      var sh = Number(def.sh) || Number(def.height) || manifest.tileSize;
      var sx = Number(def.sx) || 0;
      var sy = Number(def.sy) || 0;
      ctx.drawImage(img, sx, sy, sw, sh,
        x + (Number(def.offsetX) || 0), y + (Number(def.offsetY) || 0),
        Number(def.drawWidth) || tileSize, Number(def.drawHeight) || tileSize);
      return true;
    }
    function objectDefinitionFor(clientId) {
      return manifest.objects[String(clientId)] || null;
    }
    function drawObject(ctx, object, x, y, tileSize) {
      var def = object && objectDefinitionFor(object.clientId);
      if (!def || !Array.isArray(def.sprites)) return false;
      var width = Math.max(1, Number(def.width) || 1);
      var height = Math.max(1, Number(def.height) || 1);
      var layers = Math.max(1, Number(def.layers) || 1);
      var drawn = false;
      // A célula (0,0) do DAT está na âncora inferior direita.
      var originX = x, originY = y;
      // A primeira combinação de padrão/fase é a representação estática do item.
      // Cada célula 32x32 ocupa seu próprio sprite no DAT, não uma imagem ampliada.
      for (var layer = 0; layer < layers; layer++) {
        for (var row = 0; row < height; row++) {
          for (var col = 0; col < width; col++) {
            var spriteId = def.sprites[layer * width * height + row * width + col];
            if (drawSprite(ctx, spriteId, originX - col * tileSize,
                originY - row * tileSize, tileSize)) drawn = true;
          }
        }
      }
      return drawn;
    }
    function maxObjectDimension(field) {
      var max = 1;
      Object.keys(manifest.objects).forEach(function (id) {
        max = Math.max(max, Number(manifest.objects[id][field]) || 1);
      });
      return max;
    }
    return {
      drawTile: drawTile, drawGround: drawGround, groundIndex: groundIndex, drawAutotile: drawAutotile, drawObject: drawObject,
      patternIndex: patternIndex, definitionFor: definitionFor,
      objectDefinitionFor: objectDefinitionFor,
      maxObjectWidth: function () { return maxObjectDimension("width"); },
      maxObjectHeight: function () { return maxObjectDimension("height"); },
      manifest: manifest, clearCache: function () { imageCache = Object.create(null); }
    };
  }
  return { normalizeManifest: normalizeManifest, create: create };
});
