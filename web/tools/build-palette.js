#!/usr/bin/env node
"use strict";
// ============================================================
//  build-palette.js — gera a paleta de cores do mapa web
//
//  O sprite sheet (Tibia.spr, 177 MB) é um ponteiro LFS e não
//  acompanha o repositório. Para o mapa ficar legível sem sprites,
//  derivamos uma cor por item de chão a partir do NOME em
//  serv/data/items/items.xml + id do item.
//
//  Saída: web/client/data/palette.json { "<clientId>": "#rrggbb" }
// ============================================================
const fs = require("fs");
const path = require("path");

const ROOT = path.resolve(__dirname, "..", "..");
const ITEMS_JSON = path.join(ROOT, "web", "client", "data", "items.json");
const ITEMS_XML = path.join(ROOT, "serv", "data", "items", "items.xml");
const OUT = path.join(ROOT, "web", "client", "data", "palette.json");

// família de cor por palavra-chave (ordem importa)
const RULES = [
  [/lava|magma/i, [190, 60, 20]],
  [/blood/i, [130, 20, 20]],
  [/water|river|ocean|lake/i, [30, 90, 165]],
  [/swamp|marsh|bog|mud/i, [70, 85, 40]],
  [/snow|ice/i, [225, 235, 245]],
  [/sand|desert|beach/i, [205, 185, 130]],
  [/grass|meadow|lawn/i, [60, 115, 45]],
  [/jungle|dense|tropical/i, [35, 90, 40]],
  [/stone|rock|granite|mountain|cobble/i, [120, 120, 118]],
  [/marble|tiled|ceramic/i, [180, 180, 175]],
  [/wood|plank|timber|board/i, [125, 90, 55]],
  [/dirt|earth|soil|mud/i, [110, 85, 55]],
  [/gravel|pebble/i, [120, 110, 95]],
  [/brick/i, [150, 80, 60]],
  [/carpet|rug/i, [140, 60, 70]],
  [/metal|steel|iron/i, [140, 145, 150]],
  [/gold|treasure/i, [205, 170, 60]],
  [/void/i, [8, 8, 12]],
];

function hash(str) {
  let h = 2166136261;
  for (let i = 0; i < str.length; i++) {
    h ^= str.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

function jitter([r, g, b], seed) {
  const d = (seed % 21) - 10; // -10..+10
  const dg = ((seed >> 8) % 15) - 7;
  return [
    Math.max(0, Math.min(255, r + d)),
    Math.max(0, Math.min(255, g + dg)),
    Math.max(0, Math.min(255, b + d)),
  ];
}

function hex([r, g, b]) {
  return "#" + [r, g, b].map((n) => n.toString(16).padStart(2, "0")).join("");
}

// ---------- nomes do items.xml ----------
function loadNames() {
  const xml = fs.readFileSync(ITEMS_XML, "utf8");
  const names = new Map();

  // <item id="X" ... name="Y" ... />  e  <item fromid="A" toid="B" ... name="Y">
  const re = /<item\s+([^>]*?)\/?>/g;
  let m;
  while ((m = re.exec(xml))) {
    const attrs = m[1];
    const nameM = /name="([^"]*)"/.exec(attrs);
    if (!nameM) continue;
    const name = nameM[1];
    const idM = /\bid="(\d+)"/.exec(attrs);
    if (idM) {
      names.set(Number(idM[1]), name);
      continue;
    }
    const fromM = /\bfromid="(\d+)"/.exec(attrs);
    const toM = /\btoid="(\d+)"/.exec(attrs);
    if (fromM && toM) {
      const from = Number(fromM[1]), to = Number(toM[1]);
      if (to - from < 4096) {
        for (let id = from; id <= to; id++) names.set(id, name);
      }
    }
  }
  return names;
}

// ---------- detecta "chão" sem .otb: usa o items.json (grupo 1) ----------
function main() {
  const items = JSON.parse(fs.readFileSync(ITEMS_JSON, "utf8"));
  const names = loadNames();
  console.log(`itens: ${Object.keys(items).length} • nomes no items.xml: ${names.size}`);

  const palette = {};
  let mapped = 0, keyworded = 0;

  for (const key of Object.keys(items)) {
    const it = items[key];
    const name = (names.get(Number(key)) || it.n || "").toLowerCase();
    const seed = hash(name + ":" + key);

    let base = null;
    for (const [re, color] of RULES) {
      if (re.test(name)) { base = color; keyworded++; break; }
    }
    if (!base) {
      // grounds sem nome no items.xml: base do servidor (grama/piso custom do Narutibia)
      const id = Number(key);
      if (id >= 4500 && id <= 4700) { base = [70, 110, 50]; keyworded++; }
      else if (id >= 6800 && id <= 6900) { base = [110, 110, 105]; keyworded++; }
      else if (id >= 900 && id <= 1000) { base = [75, 95, 60]; keyworded++; }
      else if (id >= 1800 && id <= 1900) { base = [95, 85, 70]; keyworded++; }
    }
    if (!base) {
      const id = Number(key);
      if (id >= 900 && id <= 1400) base = [60, 100, 50];
      else if (id >= 4500 && id <= 4700) base = [70, 110, 50]; // grama custom (Narutibia)
      else if (id >= 6800 && id <= 6900) base = [105, 105, 100]; // piso custom
      else base = [55, 95, 50];
    }
    palette[it.cid] = hex(jitter(base, seed));
    mapped++;
  }

  fs.writeFileSync(OUT, JSON.stringify(palette));
  console.log(`paleta: ${mapped} cores (${keyworded} por nome) -> ${OUT}`);
  const byCid = Object.keys(palette).length;
  console.log(`clientIds distintos: ${byCid}`);
}

main();
