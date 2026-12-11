#!/usr/bin/env node
/* ============================================================
 *  Simulação do Narutibia Idle pelo terminal.
 *
 *  Uso:
 *    node web/tools/sim-idle.js                       # 20 min, sementes 1,2,3
 *    node web/tools/sim-idle.js --minutes 60 --seeds 1,2,3,4
 *    node web/tools/sim-idle.js --no-tuning           # ignora data/tuning.json
 *    node web/tools/sim-idle.js --json                # saída em JSON
 *
 *  Aplica data/tuning.json (o mesmo arquivo que o painel salva), então
 *  o resultado no terminal bate com o que o painel mostra.
 *  Sai com código 1 se houver violação de invariante.
 * ============================================================ */
"use strict";

const fs = require("fs");
const path = require("path");

const IDLE = path.resolve(__dirname, "..", "idle");
const J = (f) => require(path.join(IDLE, "js", f));

const SS = J("shinobi-system.js");
const CC = J("combat-core.js");
const WC = J("world-core.js");
const MC = J("map-core.js");
const IE = J("idle-engine.js");
const IC = J("inventory-core.js");
const DC = J("drop-core.js");
const GC = J("game-core.js");
const SIM = J("sim-core.js");
const TP = J("tuning-params.js");

function arg(name, def) {
  const i = process.argv.indexOf("--" + name);
  if (i < 0) return def;
  const v = process.argv[i + 1];
  return v === undefined || v.startsWith("--") ? true : v;
}

const minutes = Number(arg("minutes", 20));
const seeds = String(arg("seeds", "1,2,3")).split(",").map(Number).filter((n) => isFinite(n));
const useTuning = !process.argv.includes("--no-tuning");
const asJson = process.argv.includes("--json");
const tuningFile = path.resolve(String(arg("tuning", path.join(IDLE, "data", "tuning.json"))));

function loadTable() {
  return JSON.parse(fs.readFileSync(path.join(IDLE, "data", "drop-table.json"), "utf8"));
}

function loadRegion() {
  const buf = fs.readFileSync(path.join(IDLE, "data", "world", "z7.bin"));
  return MC.parseRegion(new Uint8Array(buf.buffer, buf.byteOffset, buf.byteLength));
}

function main() {
  const table = loadTable();
  const region = loadRegion();

  let overrides = {};
  if (useTuning && fs.existsSync(tuningFile)) {
    overrides = JSON.parse(fs.readFileSync(tuningFile, "utf8"));
  }
  // Aplica os ajustes nos módulos (efeito nos objetos carregados, não em disco).
  TP.buildWith({ CC, IE, WC, GC, DC, IC, table }, overrides);

  const res = SIM.runSeeds({ region, table, minutes, character: null }, seeds);
  const report = {
    minutes,
    seeds,
    overrides: Object.keys(overrides).length,
    avg: res.avg,
    violations: res.violations,
    runs: res.runs.map((r) => ({
      seed: r.seed,
      kills: r.kills,
      deaths: r.deaths,
      etapas: r.etapas,
      sagas: r.sagas,
      gold: r.gold,
      dropCount: r.dropCount,
      maxNoKillSec: r.maxNoKillSec,
      firstEtapaSec: r.firstEtapaSec,
      minHpPct: r.minHpPct,
      violations: r.violations,
      violationSamples: r.violationSamples
    }))
  };

  if (asJson) {
    console.log(JSON.stringify(report, null, 2));
  } else {
    console.log(`Simulação: ${minutes} min, sementes ${seeds.join(", ")}, ajustes ${report.overrides}`);
    console.log(`abates ${res.avg.kills} • mortes ${res.avg.deaths} • etapas ${res.avg.etapas} • sagas ${res.avg.sagas}`);
    console.log(`ouro ${res.avg.gold} • itens ${res.avg.dropCount} • 1ª etapa ${res.avg.firstEtapaSec}s • maior gap sem abate ${res.avg.maxNoKillSec}s`);
    res.runs.forEach((r) => {
      console.log(`  semente ${r.seed}: abates ${r.kills}, mortes ${r.deaths}, etapas ${r.etapas}, ouro ${r.gold}, gap ${r.maxNoKillSec}s, violações ${r.violations}`);
      r.violationSamples.forEach((s) => console.log(`    ${s.sec}s: ${s.msg}`));
    });
    console.log(res.violations ? `VIOLAÇÕES: ${res.violations}` : "invariantes: ok");
  }
  process.exitCode = res.violations ? 1 : 0;
}

main();
