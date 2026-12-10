// Teste de fumaça da versão idle em DOM simulado.
// Uso: (cd web && npm i --no-save jsdom@24) && node web/tests/app-smoke.js
// Não entra nos testes unitários (node --test): depende do jsdom.
const fs = require("fs");
const path = require("path");
const { JSDOM } = require("jsdom");

const ROOT = path.join(__dirname, "..", "idle");
const errors = [];

function readRel(p) {
  return fs.readFileSync(path.join(ROOT, p), "utf8");
}

(async () => {
  let html = readRel("index.html");
  const scripts = [...html.matchAll(/<script src="([^"]+)"><\/script>/g)].map((m) => m[1]);
  html = html.replace(/<script src="[^"]+"><\/script>/g, "");

  const dom = new JSDOM(html, { runScripts: "outside-only", pretendToBeVisual: true, url: "http://localhost/" });
  const w = dom.window;

  w.console.error = (...a) => errors.push("console.error: " + a.join(" "));
  w.onerror = (m) => errors.push("onerror: " + m);
  w.addEventListener("error", (e) => errors.push("error event: " + (e.message || e)));

  // Canvas sem renderização real.
  const ctxStub = new Proxy({}, {
    get: (t, k) => (k in t ? t[k] : (k === "measureText" ? () => ({ width: 10 }) : () => {}))
  });
  w.HTMLCanvasElement.prototype.getContext = function () { return ctxStub; };

  // fetch local: lê os arquivos de web/idle.
  w.fetch = (url) => {
    const p = String(url).replace(/^\.?\//, "");
    const full = path.join(ROOT, p);
    if (!fs.existsSync(full)) return Promise.resolve({ ok: false, status: 404, json: async () => ({}) });
    const body = fs.readFileSync(full, "utf8");
    return Promise.resolve({ ok: true, status: 200, json: async () => JSON.parse(body) });
  };

  // Imagens não carregam de verdade; só evita erro.
  for (const s of scripts) {
    w.eval(readRel(s));
  }
  // O jsdom dispara DOMContentLoaded sozinho (uma vez). Não disparar à mão:
  // senão initNav roda duas vezes e os cliques são contados em dobro.
  await sleep(50);

  const $ = (id) => w.document.getElementById(id);

  // Catálogo e tabela carregados?
  // (o app só mostra erro no log se falhar)
  const logErr = [...$("log").querySelectorAll("li")].map((li) => li.textContent).filter((t) => /indispon|não encontrad/i.test(t));
  if (logErr.length) errors.push("log de erro de dados: " + logErr.join(" | "));

  // Criação
  const form = $("create-form");
  form.elements.namedItem("name").value = "Teste";
  form.dispatchEvent(new w.Event("submit", { cancelable: true, bubbles: true }));
  await sleep(20);
  const createErr = $("create-error").textContent;
  if (createErr) errors.push("erro na criação: " + createErr);
  const mainVisible = !$("screen-main").classList.contains("hidden");
  console.log("tela principal visível após criar:", mainVisible);

  // Avança o tempo: 6 etapas (15 s cada) em um tick.
  const realNow = w.Date.now.bind(w.Date);
  const offset = 6 * 15 * 1000 + 1000;
  const base = realNow();
  w.Date.now = () => base + offset;
  await sleep(700);
  w.Date.now = realNow;

  const gold = Number($("inv-gold").textContent);
  const count = $("inv-count").textContent;
  const slots = $("inv-grid").querySelectorAll(".slot");
  const filled = [...slots].filter((s) => s.querySelector("img:not(.frame)")).length;
  const logs = [...$("game-log").querySelectorAll("li")].map((li) => li.textContent);
  const etapaLogs = logs.filter((t) => /Etapa \d+ concluída/.test(t)).length;
  const goldLogs = logs.filter((t) => /de ouro/.test(t)).length;
  const finds = logs.filter((t) => /Você encontrou/.test(t));

  console.log("etapas no log:", etapaLogs, "| linhas de ouro:", goldLogs);
  console.log("ouro:", gold, "| mochila:", count, "| slots com item:", filled);
  console.log("exemplos de achados:", finds.slice(0, 4));

  // Mochila: abrir o detalhe de um slot preenchido.
  const firstFilled = [...slots].find((s) => s.querySelector("img:not(.frame)"));
  if (firstFilled) {
    firstFilled.dispatchEvent(new w.Event("click", { bubbles: true }));
    console.log("detalhe:", $("inv-detail").textContent);
    const img = firstFilled.querySelector("img:not(.frame)");
    console.log("ícone:", img.getAttribute("src"));
  }

  // Descartar
  if (firstFilled) {
    $("btn-drop").dispatchEvent(new w.Event("click", { bubbles: true }));
    console.log("após descartar, mochila:", $("inv-count").textContent);
  }

  // Tela do mapa abre sem erro?
  $("btn-map").dispatchEvent(new w.Event("click", { bubbles: true }));
  console.log("tela do mapa visível:", !$("screen-map").classList.contains("hidden"));
  // Barra de ação: 10 slots com teclas 1–0; tecla 3 seleciona o terceiro.
  const hot = $("hotbar").querySelectorAll(".slot");
  console.log("slots na barra de ação:", hot.length, "| teclas:", [...hot].map((h) => h.getAttribute("data-key")).join(""));
  if (hot.length !== 10) errors.push("barra de ação deveria ter 10 slots");
  w.document.dispatchEvent(new w.KeyboardEvent("keydown", { key: "3", bubbles: true }));
  if (!$("hotbar").querySelectorAll(".slot")[2].classList.contains("selected")) errors.push("tecla 3 não selecionou o slot");

  $("btn-zoom-in").dispatchEvent(new w.Event("click", { bubbles: true }));
  $("btn-zoom-out").dispatchEvent(new w.Event("click", { bubbles: true }));
  $("btn-inv-toggle").dispatchEvent(new w.Event("click", { bubbles: true }));

  if (!$("hud-inv").classList.contains("closed")) errors.push("botão mochila não fechou o painel");
  $("btn-map-back").dispatchEvent(new w.Event("click", { bubbles: true }));

  console.log("\nerros capturados:", errors.length ? errors : "nenhum");
  process.exit(errors.length ? 1 : 0);
})().catch((e) => {
  console.error("FALHA:", e);
  process.exit(1);
});

function sleep(ms) {
  return new Promise((r) => setTimeout(r, ms));
}
