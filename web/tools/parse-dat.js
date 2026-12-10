#!/usr/bin/env node
"use strict";
// ============================================================
//  parse-dat.js — extrai do Tibia.dat 8.60 (cliente desktop)
//  as cores de minimapa de cada item.
//
//  Formato 8.60 (OtClient/tibia): signature u32, spriteCount u16,
//  itemCount u16, então por item: flags u32 + atributos;
//  atributo 0x1A = minimap color (u16 BGR/565).
//
//  Uso: node web/tools/parse-dat.js ["OtClient 1.7/data/things/860/Tibia.dat"]
//  Saída: web/client/data/dat.json { spriteCount, itemCount, colors:{id:"#hex"} }
// ============================================================
const fs = require("fs");
const path = require("path");

const ROOT = path.resolve(__dirname, "..", "..");
const IN = process.argv[2] || path.join(ROOT, "OtClient 1.7", "data", "things", "860", "Tibia.dat");
const OUT = process.argv[3] || path.join(ROOT, "web", "client", "data", "dat.json");

// atributos que têm payload
const U16 = new Set([0x1a, 0x1b, 0x1e, 0x1f, 0x20]);
const U8 = new Set([]);

function rgb565(v) {
  // Tibia.dat guarda o minimap color como 0x0RGB em 16 bits com escala 5/6/5? Na
  // prática os clientes antigos usam 15-bit: rrrrr ggggg bbbbb (BGR 565 invertido).
  const r = (v >> 11) & 0x1f;
  const g = (v >> 5) & 0x3f;
  const b = v & 0x1f;
  return (
    "#" +
    [Math.round((r * 255) / 31), Math.round((g * 255) / 63), Math.round((b * 255) / 31)]
      .map((n) => n.toString(16).padStart(2, "0"))
      .join("")
  );
}

function main() {
  const d = fs.readFileSync(IN);
  if (d.toString("latin1", 0, 4).indexOf("version") === 0) {
    console.error("Tibia.dat é um ponteiro LFS (não baixado). Rode git lfs pull.");
    process.exit(1);
  }
  let i = 0;
  const signature = d.readUInt32LE(i); i += 4;
  const spriteCount = d.readUInt16LE(i); i += 2;
  const itemCount = d.readUInt16LE(i); i += 2;
  console.log(`Tibia.dat: signature=0x${signature.toString(16)} • sprites=${spriteCount} • itens=${itemCount}`);

  // 8.60: 4 "outfit" blobs? Não: logo após os itens vêm as criaturas.
  const colors = {};
  let withColor = 0;
  for (let id = 100; id < 100 + itemCount; id++) {
    if (i + 4 > d.length) break;
    const flags = d.readUInt32LE(i); i += 4;
    let color = null;
    // lê atributos enquanto houver
    for (;;) {
      if (i >= d.length) break;
      const attr = d[i++];
      if (attr === 0xff) break; // fim do item
      if (attr === 0x1a) {
        color = d.readUInt16LE(i); i += 2;
      } else if (U16.has(attr)) {
        i += 2;
      } else if (U8.has(attr)) {
        i += 1;
      } else if (attr === 0x10) {
        // light: level u16 + color u16
        i += 4;
      } else {
        // atributo booleano sem payload
      }
    }
    if (color !== null) {
      colors[id] = rgb565(color);
      withColor++;
    }
  }

  fs.mkdirSync(path.dirname(OUT), { recursive: true });
  fs.writeFileSync(OUT, JSON.stringify({ signature, spriteCount, itemCount, colors }));
  console.log(`cores de minimapa: ${withColor} itens -> ${OUT}`);
  const sample = Object.keys(colors).slice(0, 6).map((k) => `${k}=${colors[k]}`);
  console.log("amostra:", sample.join(" "));
}

main();
