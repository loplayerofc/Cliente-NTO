#!/usr/bin/env node
"use strict";
// ============================================================
//  parse-otb.js — converte serv/data/items/items.otb em JSON
//  Saída: web/client/data/items.json
//    { "100": { "cid": 100, "flags": 0, "stack": 0, "ground": 1 }, ... }
//  Referência: src/items.cpp::loadFromOtb + src/itemloader.h
// ============================================================
const fs = require("fs");
const path = require("path");

const ROOT = path.resolve(__dirname, "..", "..");
const IN = process.argv[2] || path.join(ROOT, "serv", "data", "items", "items.otb");
const OUT = process.argv[3] || path.join(ROOT, "web", "client", "data", "items.json");

const NODE_START = 0xfe;
const NODE_END = 0xff;
const ESCAPE = 0xfd;

// atributos relevantes (src/itemloader.h)
const ATTR = {
  0x10: "serverId",
  0x11: "clientId",
  0x12: "name",
  0x14: "speed",
  0x15: "slot",
  0x16: "maxItems",
  0x17: "weight",
  0x1d: "light",
  0x1e: "decay2",
  0x20: "armor",
  0x21: "writeable2",
  0x22: "light2",
  0x23: "topOrder",
  0x24: "writeable3",
  0x25: "wareId",
};

const FLAG = {
  BLOCK_SOLID: 1 << 0,
  BLOCK_PROJECTILE: 1 << 1,
  BLOCK_PATHFIND: 1 << 2,
  HAS_HEIGHT: 1 << 3,
  USABLE: 1 << 4,
  PICKUPABLE: 1 << 5,
  MOVABLE: 1 << 6,
  STACKABLE: 1 << 7,
  ALWAYSONTOP: 1 << 8,
  VERTICAL: 1 << 9,
  HORIZONTAL: 1 << 10,
  HANGABLE: 1 << 11,
  ALLOWDISTREAD: 1 << 12,
  ROTABLE: 1 << 13,
  READABLE: 1 << 14,
  LOOKTHROUGH: 1 << 15,
  ANIMATION: 1 << 16,
  WALKSTACK: 1 << 17,
};

// ---------- leitor de árvore de nós (FileLoader) ----------
function readTree(buf) {
  // cabeçalho: 4 bytes identificador + 4 bytes versão
  if (buf.toString("latin1", 0, 4) !== "OTBI" && buf.readUInt32LE(0) !== 0) {
    // aceita identificador 0 (wildcard)
  }
  let pos = 4;
  function parseNode() {
    if (buf[pos] !== NODE_START) throw new Error("esperado NODE_START em " + pos);
    pos++;
    const type = buf[pos++];
    const children = [];
    let propsStart = pos;
    let propsEnd = null;
    while (pos < buf.length) {
      const b = buf[pos];
      if (b === NODE_START) {
        if (propsEnd === null) propsEnd = pos;
        children.push(parseNode());
      } else if (b === NODE_END) {
        if (propsEnd === null) propsEnd = pos;
        pos++;
        break;
      } else if (b === ESCAPE) {
        pos += 2; // escape + byte literal
      } else {
        pos++;
      }
    }
    if (propsEnd === null) propsEnd = pos;
    return { type, props: buf.subarray(propsStart, propsEnd), children };
  }
  return parseNode();
}

// ---------- leitura de propriedades ----------
function propReader(props) {
  let i = 0;
  return {
    byte() { return props[i++]; },
    u16() { const v = props.readUInt16LE(i); i += 2; return v; },
    u32() { const v = props.readUInt32LE(i); i += 4; return v; },
    str(n) { const s = props.toString("latin1", i, i + n); i += n; return s; },
    skip(n) { i += n; },
    eof() { return i >= props.length; },
    canU16() { return i + 2 <= props.length; },
    pos() { return i; },
  };
}

function main() {
  const buf = fs.readFileSync(IN);
  const root = readTree(buf);

  // raiz: [u32 flags][attr 0x01][u16 len=sizeof(VERSIONINFO)][vi]
  const rp = propReader(root.props);
  rp.u32(); // flags
  const attrVersion = rp.byte(); // 0x01
  const viLen = rp.u16();
  const vi = {
    major: rp.u32(),
    minor: rp.u32(),
    build: rp.u32(),
  };
  rp.skip(viLen - 12); // resto do VERSIONINFO (string "OTB 3.32.26-8.60", datas, 128B padding)
  console.log(
    `items.otb: major=${vi.major} minor=${vi.minor} build=${vi.build} (attr 0x${attrVersion.toString(16)}, ${viLen}B)`
  );

  const items = {};
  let count = 0;
  let lastId = 99;

  for (const node of root.children) {
    const group = node.type; // item group
    const p = propReader(node.props);
    const flags = p.u32();
    let serverId = null;
    let clientId = null;
    let name = null;
    let mmColor = null;
    while (!p.eof()) {
      const attr = p.byte();
      if (attr === undefined) break;
      // a raiz não usa o par (tamanho, dado), mas os itens sim
      if (!p.canU16()) break;
      const len = p.u16();
      switch (attr) {
        case 0x10: serverId = p.u16(); break;
        case 0x11: clientId = p.u16(); break;
        case 0x12: name = p.str(len); break;
        case 0x21: mmColor = len === 4 ? p.u32() : null; if (len !== 4) p.skip(len); break;
        default: p.skip(len);
      }
    }
    if (serverId === null) continue;
    if (serverId > 20000 && serverId < 20100) continue; // dummy ids
    items[serverId] = {
      cid: clientId || serverId,
      g: group, // itemgroup_t
      f: flags,
      st: flags & FLAG.STACKABLE ? 1 : 0,
      gd: group === 1 ? 1 : 0, // ITEM_GROUP_GROUND
      bl: flags & FLAG.BLOCK_SOLID ? 1 : 0,
      ao: flags & FLAG.ALWAYSONTOP ? 1 : 0,
    };
    if (name) items[serverId].n = name;
    if (mmColor !== null) items[serverId].mm = mmColor;
    count++;
    lastId = serverId;
  }

  fs.mkdirSync(path.dirname(OUT), { recursive: true });
  fs.writeFileSync(OUT, JSON.stringify(items));
  const size = fs.statSync(OUT).size;
  console.log(`itens: ${count} (último serverId ${lastId}) -> ${OUT} (${(size / 1024).toFixed(0)} KB)`);
  const grounds = Object.values(items).filter((i) => i.gd).length;
  console.log(`itens de chão: ${grounds}`);
}

main();
