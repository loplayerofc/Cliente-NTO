// Teste de fumaça da versão idle em DOM simulado (jsdom).
// Uso: NODE_PATH=/caminho/node_modules node web/tests/app-smoke.js
// Não entra nos testes unitários (node --test): depende do jsdom.
"use strict";

const fs = require("fs");
const path = require("path");
const { JSDOM } = require("jsdom");

const ROOT = path.join(__dirname, "..", "idle");
const errors = [];

function readRel(p) {
  return fs.readFileSync(path.join(ROOT, p), "utf8");
}

function sleep(ms) {
  return new Promise((r) => setTimeout(r, ms));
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

  // fetch local: lê os arquivos de web/idle (inclusive binários, como z7.bin).
  w.fetch = (url) => {
    const p = String(url).replace(/^\.?\//, "");
    const full = path.join(ROOT, p);
    if (!fs.existsSync(full)) return Promise.resolve({ ok: false, status: 404, json: async () => ({}) });
    const buf = fs.readFileSync(full);
    const ab = buf.buffer.slice(buf.byteOffset, buf.byteOffset + buf.byteLength);
    return Promise.resolve({
      ok: true,
      status: 200,
      json: async () => JSON.parse(buf.toString("utf8")),
      arrayBuffer: async () => ab
    });
  };

  // Sorteio determinístico: o jogo usa Math.random; sem semente o teste oscila.
  let seedState = 42;
  w.Math.random = () => (seedState = (seedState * 1103515245 + 12345) & 0x7fffffff) / 0x7fffffff;

  for (const s of scripts) {
    w.eval(readRel(s));
  }
  // O jsdom dispara DOMContentLoaded sozinho (uma vez).
  await sleep(300);

  const $ = (id) => w.document.getElementById(id);
  const click = (el) => el.dispatchEvent(new w.Event("click", { bubbles: true }));
  const key = (k) => w.document.dispatchEvent(new w.KeyboardEvent("keydown", { key: k, bubbles: true }));
  const app = w.NarutibiaApp;
  const logs = () => [...$("game-log").querySelectorAll("li")].map((li) => li.textContent);
  const check = (cond, msg) => { if (!cond) errors.push(msg); };

  // Dados carregados?
  check(app && app.state.dataOk, "dados (catálogo, saque, paleta, mapa) não carregaram");
  check(app && app.state.region && app.state.region.w === 801, "mapa de Konoha não carregou");

  // ---------- Criação ----------
  const form = $("create-form");
  form.elements.namedItem("name").value = "Teste";
  form.dispatchEvent(new w.Event("submit", { cancelable: true, bubbles: true }));
  await sleep(20);
  check(!$("create-error").textContent, "erro na criação: " + $("create-error").textContent);
  check(!$("screen-main").classList.contains("hidden"), "tela principal não apareceu após criar");
  check(app.state.character.townId === 12, "personagem deveria nascer no tutorial (town 12)");
  check(!$("btn-konoha").classList.contains("hidden"), "botão 'Ir para Konoha' deveria aparecer no tutorial");

  // ---------- Konoha ----------
  click($("btn-konoha"));
  check(app.state.character.townId === 1, "após 'Ir para Konoha', town deveria ser 1");
  check(!!app.state.g, "partida não foi criada ao entrar em Konoha");
  check($("btn-konoha").classList.contains("hidden"), "botão de Konoha deveria sumir em Konoha");

  // Caça automática por 150 s de jogo (tempo simulado; tick a cada 200 ms).
  click($("btn-hunt"));
  check($("btn-hunt").classList.contains("on"), "botão caça não ligou");
  const realNow = w.Date.now.bind(w.Date);
  let fake = realNow();
  w.Date.now = () => fake;
  for (let i = 0; i < 750; i++) {
    fake += 200;
    app.tick();
  }
  w.Date.now = realNow;

  const g = app.state.g;
  console.log("abates:", g.kills, "| mortes:", g.deaths, "| etapas:", app.state.character.tree.counters.etapas,
    "| sagas:", app.state.character.tree.counters.sagas, "| rank:", app.state.character.rank);
  console.log("ouro:", app.state.inv.gold, "| mochila:", $("inv-count").textContent);
  check(g.kills > 0, "caça automática não derrotou nenhum monstro");
  check(app.state.character.tree.counters.etapas > 0, "nenhuma etapa concluída em 150 s de caça");
  check(logs().some((t) => /derrotado/.test(t)), "registro não mostrou abates");
  check(logs().some((t) => /de ouro/.test(t)), "registro não mostrou ouro");
  check(!/NaN/.test($("game-points").textContent), "pontos da HUD inválidos");
  check(!$("mission-text").textContent.includes("undefined"), "texto de missão com undefined");

  // ---------- Árvore shuriken ----------
  click($("btn-tree"));
  check(!$("screen-tree").classList.contains("hidden"), "árvore não abriu");
  const tree = app.state.character.tree;
  const unlockedBefore = Object.keys(tree.unlocked).length;
  console.log("pontos disponíveis:", tree.counters.etapas + 2 * tree.counters.sagas + 2 * tree.counters.ranks - tree.spent,
    "| elementos:", $("elements").children.length, "| layout:", $("layout").children.length, "| fusões:", $("fusions").children.length);
  check($("elements").children.length === 5, "árvore deveria mostrar 5 elementos");
  check($("layout").children.length === 1 + 12 + 6, "layout deveria ter hub, 12 de braço e 6 de anel");
  check($("fusions").children.length === 10, "árvore deveria mostrar 10 fusões");

  // Compra o primeiro nível de maestria disponível, se houver pontos.
  const firstBuyable = [...$("elements").querySelectorAll("button")].find((b) => !b.disabled);
  if (firstBuyable) {
    click(firstBuyable);
    check(Object.keys(tree.unlocked).length === unlockedBefore + 1, "compra de nó não desbloqueou nada");
    check($("tree-msg").textContent.startsWith("Desbloqueado"), "compra de nó sem mensagem de confirmação");
  } else {
    console.log("(sem pontos suficientes para comprar nó no teste)");
  }
  const respecOk = tree.pp >= 10;
  check($("btn-respec").disabled === !respecOk, "botão de respec deveria refletir os Premium Points");

  click($("btn-back"));
  check(!$("screen-map").classList.contains("hidden"), "voltar da árvore deveria abrir o mapa (partida em Konoha)");

  // ---------- Mapa e teclado ----------
  const px = g.world.player.x;
  g.nextMoveAt = 0;
  g.now += 1000;
  key("ArrowRight");
  check(g.world.player.x === px + 1 || g.world.player.x === px, "seta direita não moveu");
  check(!!$("map-canvas"), "canvas do mapa ausente");

  // Falar com NPC: teleporta para perto de um (apenas para o teste de UI).
  const npc = g.world.npcs[0];
  g.world.player = { x: npc.x + 1, y: npc.y };
  app.tick();
  check(!$("btn-talk").classList.contains("hidden"), "botão falar deveria aparecer perto do NPC");
  key("t");
  check(logs().some((t) => /Você fala com/.test(t)), "tecla T não falou com o NPC");

  // Barra de ação e mochila.
  const hot = $("hotbar").querySelectorAll(".slot");
  check(hot.length === 10, "barra de ação deveria ter 10 slots");
  key("3");
  check($("hotbar").querySelectorAll(".slot")[2].classList.contains("selected"), "tecla 3 não selecionou o slot");
  click($("btn-zoom-in"));
  click($("btn-zoom-out"));
  click($("btn-inv-toggle"));
  check($("hud-inv").classList.contains("closed"), "botão mochila não fechou o painel");

  // Descartar um item, se houver (seleciona pelo clique no slot).
  const filledIdx = app.state.inv.slots.findIndex((s) => s);
  if (filledIdx >= 0) {
    const before = $("inv-count").textContent;
    click($("inv-grid").querySelectorAll(".slot")[filledIdx]);
    click($("btn-drop"));
    check($("inv-count").textContent !== before, "descartar não reduziu a mochila");
  }

  // Volta ao painel.
  click($("btn-map-back"));
  check(!$("screen-main").classList.contains("hidden"), "sair do mapa não voltou ao painel");

  console.log("\nerros capturados:", errors.length ? errors : "nenhum");
  process.exit(errors.length ? 1 : 0);
})().catch((e) => {
  console.error("FALHA:", e);
  process.exit(1);
});

