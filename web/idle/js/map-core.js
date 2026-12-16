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

  // Formato lateral NTOB v1: header 28 bytes + registros de 10 bytes.
  // Cada registro: tileIndex u32, serverId u16, clientId u16, flags u16.
  function parseObjects(buf, region) {
    var bytes = buf instanceof Uint8Array ? buf : new Uint8Array(buf);
    var dv = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
    if (bytes.byteLength < 28) throw new Error("arquivo de objetos truncado");
    if (String.fromCharCode(bytes[0], bytes[1], bytes[2], bytes[3]) !== "NTOB") {
      throw new Error("assinatura de objetos inválida");
    }
    var version = dv.getUint16(4, true);
    var recordSize = dv.getUint16(6, true);
    var x0 = dv.getUint32(8, true);
    var y0 = dv.getUint32(12, true);
    var w = dv.getUint32(16, true);
    var h = dv.getUint32(20, true);
    var count = dv.getUint32(24, true);
    if (version !== 1 || recordSize !== 10) {
      throw new Error("versão/formato de objetos não suportado");
    }
    if (bytes.byteLength !== 28 + count * recordSize) {
      throw new Error("arquivo de objetos truncado ou com tamanho inválido");
    }
    if (region && (x0 !== region.x0 || y0 !== region.y0 ||
        w !== region.w || h !== region.h)) {
      throw new Error("região dos objetos não corresponde ao mapa");
    }
    var byTile = new Array(w * h);
    for (var i = 0; i < count; i++) {
      var offset = 28 + i * recordSize;
      var tileIndex = dv.getUint32(offset, true);
      if (tileIndex >= w * h) throw new Error("índice de tile inválido nos objetos");
      var item = {
        serverId: dv.getUint16(offset + 4, true),
        clientId: dv.getUint16(offset + 6, true),
        flags: dv.getUint16(offset + 8, true)
      };
      if (!byTile[tileIndex]) byTile[tileIndex] = [];
      byTile[tileIndex].push(item);
    }
    return {
      version: version, x0: x0, y0: y0, w: w, h: h,
      count: count, byTile: byTile
    };
  }

  // Additive patch: absolute coordinates and all original tile/object records
  // remain unchanged. New arrays invalidate component caches deliberately.
  function mergeWest(region, patch){
    if(!region||!patch||!region.objects||!patch.objects||patch.x0+patch.w!==region.x0||
      patch.y0!==region.y0||patch.h!==region.h||patch.w!==100)throw new Error("Recorte oeste incompatível");
    var w=region.w+patch.w,h=region.h,n=w*h;
    var out={x0:patch.x0,y0:region.y0,w:w,h:h,cid:new Uint16Array(n),flags:new Uint8Array(n)};
    var byTile=new Array(n);
    for(var y=0;y<h;y++){
      var start=y*w,p=y*patch.w,r=y*region.w;
      out.cid.set(patch.cid.subarray(p,p+patch.w),start);out.cid.set(region.cid.subarray(r,r+region.w),start+patch.w);
      out.flags.set(patch.flags.subarray(p,p+patch.w),start);out.flags.set(region.flags.subarray(r,r+region.w),start+patch.w);
      for(var x=0;x<patch.w;x++)if(patch.objects.byTile[p+x])byTile[start+x]=patch.objects.byTile[p+x];
      for(var x=0;x<region.w;x++)if(region.objects.byTile[r+x])byTile[start+patch.w+x]=region.objects.byTile[r+x];
    }
    out.objects={version:1,x0:out.x0,y0:out.y0,w:w,h:h,count:region.objects.count+patch.objects.count,byTile:byTile};
    return out;
  }
  async function decodeWest(data){
    if(!data||data.version!==1||data.floor!=="z8"||!Array.isArray(data.spawns)||!Array.isArray(data.portals)||!Array.isArray(data.stairs))throw new Error("Extensão Z8 inválida");
    async function unpack(raw){
      var b=Uint8Array.from(atob(raw),function(c){return c.charCodeAt(0);});
      return new Response(new Blob([b]).stream().pipeThrough(new DecompressionStream("gzip"))).arrayBuffer();
    }
    var parts=await Promise.all([unpack(data.groundGzip),unpack(data.objectsGzip)]);
    var r=parseRegion(parts[0]);
    if(r.x0!==1550||r.y0!==1638||r.w!==100||r.h!==801)throw new Error("Coordenadas oeste inválidas");
    r.objects=parseObjects(parts[1],r);
    if(r.objects.count!==7629||data.spawns.length!==41)throw new Error("Extensão Z8 incompleta");
    return r;
  }

  function objectsAt(objects, region, x, y) {
    if (!objects || !region || x < region.x0 || y < region.y0 ||
        x >= region.x0 + region.w || y >= region.y0 + region.h) return [];
    var index = (y - region.y0) * region.w + (x - region.x0);
    return objects.byTile[index] || [];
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
  if (!t || t.cid === 0 || (t.flags & FLAG_BLOCK) !== 0) return false;

  var objects = objectsAt(r.objects, r, x, y);
  for (var i = 0; i < objects.length; i++) {
    if ((objects[i].flags & 1) !== 0) return false;
  }

  return true;
}

function canStep(r, fromX, fromY, toX, toY) {
  var dx = toX - fromX;
  var dy = toY - fromY;

  if (Math.abs(dx) > 1 || Math.abs(dy) > 1 || (dx === 0 && dy === 0)) {
    return false;
  }

  if (!isWalkable(r, toX, toY)) return false;

  // Diagonais só são permitidas quando os dois lados estão livres.
  if (dx !== 0 && dy !== 0) {
    if (!isWalkable(r, fromX + dx, fromY)) return false;
    if (!isWalkable(r, fromX, fromY + dy)) return false;
  }

  return true;
}

  function tileColor(palette, t) {
    if (!t || t.cid === 0) return "#000000";
    if (palette && palette[t.cid]) return palette[t.cid];
    if (t.flags & FLAG_BLOCK) return "#3a3a3a";
    if (t.flags & FLAG_LIQUID) return "#2e86de";
    return "#4a7a3a";
  }

  // Procura o tile andável mais próximo, em anéis crescentes.
  // Se compId for dado, só aceita tiles desse componente conectado.
  function findWalkableNear(r, x, y, radius, compId) {
    for (var d = 0; d <= radius; d++) {
      for (var dy = -d; dy <= d; dy++) {
        for (var dx = -d; dx <= d; dx++) {
          if (Math.max(Math.abs(dx), Math.abs(dy)) !== d) continue;
          var px = x + dx;
          var py = y + dy;
          if (!isWalkable(r, px, py)) continue;
          if (compId !== undefined && componentAt(r, px, py) !== compId) continue;
          return { x: px, y: py };
        }
      }
    }
    return null;
  }

  // Componentes conectados de andáveis (8 direções), calculados uma vez por mapa.
  // Um tile isolado (bolsão) não alcança o resto do mapa; o jogo usa isso para
  // nascer e caçar só onde dá para chegar.
  function components(r) {
    if (r._comp) return r;
    var W = r.w;
    var H = r.h;
    var comp = new Int32Array(W * H).fill(-1);
    var sizes = [];
    var dirs = [[1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [1, -1], [-1, 1], [-1, -1]];
    var queue = new Int32Array(W * H);
    for (var s = 0; s < W * H; s++) {
      if (comp[s] !== -1) continue;
      var sx = s % W;
      var sy = (s / W) | 0;
      if (!isWalkable(r, r.x0 + sx, r.y0 + sy)) continue;
      var id = sizes.length;
      var head = 0;
      var tail = 0;
      queue[tail++] = s;
      comp[s] = id;
      while (head < tail) {
        var c = queue[head++];
        var cx = c % W;
        var cy = (c / W) | 0;
        for (var i = 0; i < dirs.length; i++) {
          var nx = cx + dirs[i][0];
          var ny = cy + dirs[i][1];
          if (nx < 0 || ny < 0 || nx >= W || ny >= H) continue;
          var n = ny * W + nx;
          if (comp[n] !== -1) continue;
            if (!canStep(
            r,
            r.x0 + cx,
            r.y0 + cy,
            r.x0 + nx,
            r.y0 + ny
          )) continue;
          comp[n] = id;
          queue[tail++] = n;
        }
      }
      sizes.push(tail);
    }
    r._comp = comp;
    r._sizes = sizes;
    return r;
  }

  // Id do componente do tile (-1 se não andável ou fora do mapa).
  function componentAt(r, x, y) {
    if (!r._comp) components(r);
    if (!inBounds(r, x, y) || !isWalkable(r, x, y)) return -1;
    return r._comp[(y - r.y0) * r.w + (x - r.x0)];
  }

  function componentSize(r, id) {
    if (!r._comp) components(r);
    return id >= 0 && id < r._sizes.length ? r._sizes[id] : 0;
  }

  // Tile andável mais próximo de (x, y) que pertence a um componente com pelo menos minSize tiles.
  function spawnNear(r, x, y, minSize, radius) {
    if (!r._comp) components(r);
    for (var d = 0; d <= radius; d++) {
      for (var dy = -d; dy <= d; dy++) {
        for (var dx = -d; dx <= d; dx++) {
          if (Math.max(Math.abs(dx), Math.abs(dy)) !== d) continue;
          var id = componentAt(r, x + dx, y + dy);
          if (id >= 0 && r._sizes[id] >= minSize) return { x: x + dx, y: y + dy, comp: id };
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
    mergeWest: mergeWest,
    decodeWest: decodeWest,
    parseObjects: parseObjects,
    objectsAt: objectsAt,
    inBounds: inBounds,
    indexOf: indexOf,
    tileAt: tileAt,
    isWalkable: isWalkable,
    canStep: canStep,
    tileColor: tileColor,
    findWalkableNear: findWalkableNear,
    components: components,
    componentAt: componentAt,
    componentSize: componentSize,
    spawnNear: spawnNear
  };
});
