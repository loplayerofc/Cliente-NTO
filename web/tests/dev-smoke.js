// Teste de fumaça do modo de desenvolvimento (?dev=1): painel, prévia, simulação e recarga.
// Uso: NODE_PATH=/caminho/node_modules node web/tests/dev-smoke.js
"use strict";

const fs = require("fs");
const path = require("path");
const { JSDOM } = require("jsdom");

const ROOT = path.join(__dirname, "..", "idle");
const errors = [];
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

(async () => {
  let html = fs.readFileSync(path.join(ROOT, "index.html"), "utf8");
  const scripts = [...html.matchAll(/<script src="([^"]+)"><\/script>/g)].map((m) => m[1]);
  html = html.replace(/<script src="[^"]+"><\/script>/g, "");

  const dom = new JSDOM(html, { runScripts: "outside-only", pretendToBeVisual: true, url: "http://localhost/?dev=1" });
  const w = dom.window;
  w.console.error = (...a) => errors.push("console.error: " + a.join(" "));
  w.addEventListener("error", (e) => errors.push("error event: " + (e.message || e)));

  const ctxStub = new Proxy({}, {
    get: (t, k) => (k in t ? t[k] : (k === "measureText" ? () => ({ width: 10 }) : () => {}))
  });
  w.HTMLCanvasElement.prototype.getContext = function () { return ctxStub; };

  w.fetch = (url) => {
    const p = String(url).replace(/^\.?\//, "");
    const full = path.join(ROOT, p);
    if (!fs.existsSync(full)) return Promise.resolve({ ok: false, status: 404, json: async () => ({}) });
    const buf = fs.readFileSync(full);
    const ab = buf.buffer.slice(buf.byteOffset, buf.byteOffset + buf.byteLength);
    return Promise.resolve({ ok: true, status: 200, json: async () => JSON.parse(buf.toString("utf8")), arrayBuffer: async () => ab });
  };

  // Sorteio determinístico: o jogo usa Math.random; sem semente o teste oscila.
  let seedState = 42;
  w.Math.random = () => (seedState = (seedState * 1103515245 + 12345) & 0x7fffffff) / 0x7fffffff;
  for (const s of scripts) w.eval(fs.readFileSync(path.join(ROOT, s), "utf8"));
  await sleep(300);

  const $ = (id) => w.document.getElementById(id);
  const click = (el) => el.dispatchEvent(new w.Event("click", { bubbles: true }));
  const check = (cond, msg) => { if (!cond) errors.push(msg); };
  const app = w.NarutibiaApp;

  check(!!w.DevPanel && w.DevPanel.isDevUrl(), "modo dev não detectado");
  await sleep(100);
  check(!!$("dev-toggle"), "botão DEV não apareceu");
  check(!!$("dev-panel"), "painel não foi montado");
  check(!!w.TuningParams && !!w.SimCore, "módulos de ajuste/simulação ausentes");

  // Cria personagem e entra em Konoha.
  const form = $("create-form");
  form.elements.namedItem("name").value = "Dev";
  form.dispatchEvent(new w.Event("submit", { cancelable: true, bubbles: true }));
  await sleep(20);
  click($("btn-konoha"));
  check(!!app.state.g, "partida não começou");
  click($("btn-hunt"));

  // Painel: abre, lista ajustes e mostra prévia.
  click($("dev-toggle"));
  await sleep(700);
  const panelBody = $("dev-body");
  check(panelBody.querySelectorAll(".row").length > 40, "painel deveria listar muitos ajustes");
  const preview = $("dev-preview");
  check(!!preview && /invariantes/.test(preview.textContent), "prévia não apareceu: " + (preview && preview.textContent));

  // Ajuste ao vivo: mexe no slider de Vida do mouse e confere o módulo.
  const row = [...panelBody.querySelectorAll(".row")].find((r) => /monstro\.mouse\.hp/.test(r.textContent));
  check(!!row, "linha do monstro.mouse.hp não encontrada");
  const num = row.querySelector("input[type=number]");
  num.value = "60";
  num.dispatchEvent(new w.Event("change", { bubbles: true }));
  check(w.CombatCore.MONSTERS.mouse.hp === 60, "ajuste não chegou ao módulo");
  check(row.classList.contains("changed"), "linha não marcou como alterada");
  check(/alterados: 1/.test(panelBody.textContent), "contagem de alterados errada");

  // Restaurar padrão: volta ao valor do código.
  row.querySelector("button").dispatchEvent(new w.Event("click", { bubbles: true }));
  check(w.CombatCore.MONSTERS.mouse.hp === 20, "↺ não restaurou o padrão");

  // Simulação pela aba.
  const simTab = [...$("dev-panel").querySelectorAll("nav button")].find((b) => b.textContent === "Simulação");
  click(simTab);
  const runBtn = [...panelBody.querySelectorAll("button")].find((b) => b.textContent === "Rodar");
  check(!!runBtn, "botão Rodar não apareceu");
  click(runBtn);
  await sleep(1500);
  check(/invariantes: ok|VIOLAÇÕES/.test(panelBody.textContent), "simulação não mostrou resultado");
  check(/VIOLAÇÕES/.test(panelBody.textContent) === false, "simulação com violação");

  // Partida ao vivo.
  const liveTab = [...$("dev-panel").querySelectorAll("nav button")].find((b) => b.textContent === "Partida");
  click(liveTab);
  await sleep(50);
  check(/abates/.test($("dev-live").textContent), "aba Partida sem dados");

  // Recarga: salva e restaura o personagem e a mochila.
  const name = app.state.character.name;
  app.state.inv.gold = 77;
  app.saveSnapshot();
  const saved = w.sessionStorage.getItem(w.DevPanel.SNAPSHOT_KEY);
  check(!!saved && saved.includes('"Dev"'), "snapshot não foi guardado");
  app.state.character = null;
  app.state.g = null;
  app.state.inv = null;
  check(app.restoreSnapshot() === true, "restauração não rodou");
  check(app.state.character && app.state.character.name === name, "personagem não voltou");
  check(app.state.inv.gold === 77, "mochila não voltou");
  check(!!app.state.g && app.state.g.hunt === true, "partida/caça não voltou");

  // Erros capturados aparecem na aba Erros.
  console.log("erros capturados:", errors.length ? errors : "nenhum");
  process.exit(errors.length ? 1 : 0);
})().catch((e) => {
  console.error("FALHA:", e);
  process.exit(1);
});
