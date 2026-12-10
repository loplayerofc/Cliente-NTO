/* ============================================================
 *  Narutibia Idle — painel de desenvolvimento (só com ?dev=1)
 *
 *  Abas:
 *   - Ajustes: valores de balanceamento que mudam na partida na hora,
 *     com prévia automática (simulação de 10 min) e salvamento em
 *     data/tuning.json pelo servidor de desenvolvimento.
 *   - Simulação: 10, 20 ou 60 minutos, 1 ou 3 sementes, com verificação
 *     de invariantes (bugs de estado aparecem como violações).
 *   - Partida: números ao vivo da partida em Konoha.
 *   - Erros: erros de script e de promessas, capturados na página.
 *
 *  Recarga automática: o servidor avisa quando um arquivo muda; o painel
 *  guarda a partida (app.saveSnapshot) e recarrega a página.
 * ============================================================ */
(function (root) {
  "use strict";

  var SNAPSHOT_KEY = "narutibia-dev-snapshot";
  var PREVIEW_DELAY_MS = 400;
  var METRICS_MS = 500;

  var state = {
    app: null,
    params: [],
    savedJson: "{}",
    server: false,
    tab: "ajustes",
    previewTimer: null,
    metricsTimer: null,
    errors: [],
    open: false,
    el: {}
  };

  function isDevUrl() {
    return /[?&]dev=1(&|$)/.test(location.search);
  }

  function h(tag, attrs, children) {
    var n = document.createElement(tag);
    Object.keys(attrs || {}).forEach(function (k) {
      if (attrs[k] === null || attrs[k] === undefined || attrs[k] === false) return;
      if (k === "text") n.textContent = attrs[k];
      else if (k === "on") Object.keys(attrs.on).forEach(function (ev) { n.addEventListener(ev, attrs.on[ev]); });
      else if (k === "cls") n.className = attrs[k];
      else n.setAttribute(k, attrs[k]);
    });
    (children || []).forEach(function (c) { if (c) n.appendChild(c); });
    return n;
  }

  function fmt(x, digits) {
    if (x === null || x === undefined || !isFinite(x)) return "—";
    return Number(x).toFixed(digits === undefined ? 1 : digits);
  }

  // ---------- Estilo (injetado, só no modo dev) ----------

  function injectStyle() {
    var css = [
      "#dev-toggle{position:fixed;right:8px;bottom:8px;z-index:50;background:#2b2734;color:#f6d55c;border:1px solid #b08d57;border-radius:4px;padding:4px 10px;font:12px monospace;cursor:pointer}",
      "#dev-panel{position:fixed;right:8px;top:8px;bottom:8px;width:420px;z-index:60;background:#17141c;color:#f0e6c8;border:2px solid #b08d57;border-radius:6px;font:12px/1.35 monospace;display:flex;flex-direction:column;box-shadow:0 0 18px #000}",
      "#dev-panel.closed{display:none}",
      "#dev-panel header{display:flex;gap:6px;align-items:center;padding:6px 8px;border-bottom:1px solid #332f3d}",
      "#dev-panel header .grow{flex:1;font-weight:bold;color:#f6d55c}",
      "#dev-panel .dot{width:9px;height:9px;border-radius:50%;background:#666;display:inline-block}",
      "#dev-panel .dot.on{background:#7bd389}",
      "#dev-panel .dot.off{background:#e04a4a}",
      "#dev-panel nav{display:flex;gap:4px;padding:6px 8px;border-bottom:1px solid #332f3d}",
      "#dev-panel nav button.active{background:#b08d57;color:#17141c}",
      "#dev-panel button{font:inherit;background:#2b2734;color:#f0e6c8;border:1px solid #5a5268;border-radius:3px;padding:3px 7px;cursor:pointer}",
      "#dev-panel button:disabled{opacity:.5;cursor:default}",
      "#dev-panel .body{flex:1;overflow-y:auto;padding:8px}",
      "#dev-panel .grp{margin:10px 0 4px;color:#b08d57;font-weight:bold}",
      "#dev-panel .row{display:grid;grid-template-columns:1fr 110px 62px 26px;gap:4px;align-items:center;margin:2px 0}",
      "#dev-panel .row.changed .lbl{color:#f6d55c}",
      "#dev-panel .row input[type=range]{width:100%}",
      "#dev-panel .row input[type=number]{width:100%;background:#120f16;color:#f0e6c8;border:1px solid #5a5268;font:inherit;padding:1px 3px}",
      "#dev-panel .lbl small{color:#8a8398}",
      "#dev-panel table{border-collapse:collapse;width:100%;margin:4px 0}",
      "#dev-panel td,#dev-panel th{border-bottom:1px solid #2b2734;padding:2px 4px;text-align:right}",
      "#dev-panel td:first-child,#dev-panel th:first-child{text-align:left}",
      "#dev-panel .bad{color:#ff7b7b}",
      "#dev-panel .ok{color:#7bd389}",
      "#dev-panel .note{color:#9a94a8}",
      "#dev-panel .bar{display:flex;gap:6px;flex-wrap:wrap;align-items:center;margin:4px 0}",
      "#dev-panel select{font:inherit;background:#120f16;color:#f0e6c8;border:1px solid #5a5268}",
      "#dev-panel pre{white-space:pre-wrap;word-break:break-word;margin:4px 0;color:#c9c2d6}"
    ].join("\n");
    document.head.appendChild(h("style", { id: "dev-style", text: css }));
  }

  // ---------- Painel ----------

  function buildPanel() {
    var toggle = h("button", { id: "dev-toggle", text: "DEV", title: "Painel de desenvolvimento (F10)", on: { click: togglePanel } });
    document.body.appendChild(toggle);

    var status = h("span", { cls: "dot", title: "servidor de desenvolvimento" });
    var panel = h("div", { id: "dev-panel", cls: "closed" }, [
      h("header", {}, [
        h("span", { cls: "grow", text: "Painel de desenvolvimento" }),
        status,
        h("span", { id: "dev-status-text", cls: "note", text: "" }),
        h("button", { text: "×", title: "Fechar (F10)", on: { click: togglePanel } })
      ]),
      h("nav", {}, ["ajustes", "simulacao", "partida", "erros"].map(function (t) {
        var label = { ajustes: "Ajustes", simulacao: "Simulação", partida: "Partida", erros: "Erros" }[t];
        return h("button", { "data-tab": t, text: label, on: { click: function () { setTab(t); } } });
      })),
      h("div", { cls: "body", id: "dev-body" })
    ]);
    document.body.appendChild(panel);
    state.el = { panel: panel, status: status, body: panel.querySelector("#dev-body"), statusText: panel.querySelector("#dev-status-text") };
    setTab("ajustes");
  }

  function togglePanel() {
    state.open = !state.open;
    state.el.panel.classList.toggle("closed", !state.open);
    if (state.open) renderTab();
  }

  function setTab(t) {
    state.tab = t;
    Array.prototype.forEach.call(state.el.panel.querySelectorAll("nav button"), function (b) {
      b.classList.toggle("active", b.getAttribute("data-tab") === t);
    });
    renderTab();
  }

  function renderTab() {
    clearInterval(state.metricsTimer);
    state.metricsTimer = null;
    var body = state.el.body;
    body.innerHTML = "";
    if (state.tab === "ajustes") renderAjustes(body);
    else if (state.tab === "simulacao") renderSimulacao(body);
    else if (state.tab === "partida") renderPartida(body);
    else renderErros(body);
  }

  // ---------- Aba: Ajustes ----------

  function dirtyCount() {
    return Object.keys(root.TuningParams.overridesOf(state.params)).length;
  }

  function renderAjustes(body) {
    var TP = root.TuningParams;
    var dirty = dirtyCount();
    var savedCount = Object.keys(JSON.parse(state.savedJson)).length;

    body.appendChild(h("div", { cls: "bar" }, [
      h("button", { text: "Salvar no arquivo", title: "Grava só o que difere do padrão em data/tuning.json", on: { click: saveTuning } }),
      h("button", { text: "Restaurar padrão", on: { click: function () {
        TP.resetAll(state.params);
        renderTab();
        schedulePreview();
      } } }),
      h("span", { id: "dev-counts", cls: "note", text: countsText(dirty, savedCount) })
    ]));
    body.appendChild(h("div", { id: "dev-msg", cls: "note", text: "Mudanças valem na hora. Monstros já nascidos mantêm os valores antigos; mochila vale para mochila nova. Salve para manter." }));

    body.appendChild(h("div", { id: "dev-preview" }, [h("div", { cls: "note", text: "Prévia: calculando…" })]));

    var lastGroup = null;
    state.params.forEach(function (p) {
      if (p.group !== lastGroup) {
        body.appendChild(h("div", { cls: "grp", text: p.group }));
        lastGroup = p.group;
      }
      body.appendChild(paramRow(p));
    });
    schedulePreview(0);
  }

  function paramRow(p) {
    var TP = root.TuningParams;
    var changed = p.get() !== p.def;
    var range = h("input", { type: "range", min: p.min, max: p.max, step: p.step, value: p.get() });
    var num = h("input", { type: "number", min: p.min, max: p.max, step: p.step, value: p.get() });
    var reset = h("button", { text: "↺", title: "Padrão: " + p.def, on: { click: function () {
      TP.set(state.params, p.key, p.def);
      range.value = p.def;
      num.value = p.def;
      row.classList.remove("changed");
      updateCounts();
      schedulePreview();
    } } });
    function apply(v) {
      var eff = TP.set(state.params, p.key, v);
      if (eff === null) return;
      range.value = eff;
      num.value = eff;
      row.classList.toggle("changed", eff !== p.def);
      updateCounts();
      schedulePreview();
    }
    range.addEventListener("input", function () { apply(range.value); });
    num.addEventListener("change", function () { apply(num.value); });
    var row = h("div", { cls: "row" + (changed ? " changed" : "") }, [
      h("div", { cls: "lbl" }, [document.createTextNode(p.label + " "), h("small", { text: "(" + p.key + ")" })]),
      range,
      num,
      reset
    ]);
    return row;
  }

  function countsText(dirty, savedCount) {
    return "alterados: " + dirty + " • salvos: " + savedCount;
  }

  // Atualiza só o contador (sem redesenhar a aba, para não perder o foco do campo).
  function updateCounts() {
    var el = document.getElementById("dev-counts");
    if (el) el.textContent = countsText(dirtyCount(), Object.keys(JSON.parse(state.savedJson)).length);
  }

  function saveTuning() {
    var TP = root.TuningParams;
    var body = JSON.stringify(TP.overridesOf(state.params));
    fetch("__dev/tuning", { method: "POST", headers: { "Content-Type": "application/json" }, body: body })
      .then(function (r) { return r.json(); })
      .then(function (j) {
        if (!j.ok) throw new Error(j.error || "erro");
        state.savedJson = body;
        renderTab();
        setMsg("Salvo em data/tuning.json (" + j.count + " ajustes).", true);
      })
      .catch(function (err) {
        setMsg("Não salvou: " + err.message + ". O servidor de desenvolvimento está rodando?", false);
      });
  }

  function setMsg(text, ok) {
    var m = document.getElementById("dev-msg");
    if (!m) return;
    m.textContent = text;
    m.className = ok ? "ok" : "bad";
  }

  function schedulePreview(delay) {
    clearTimeout(state.previewTimer);
    state.previewTimer = setTimeout(runPreview, delay === undefined ? PREVIEW_DELAY_MS : delay);
  }

  function runPreview() {
    var box = document.getElementById("dev-preview");
    if (!box || state.tab !== "ajustes") return;
    var r = runNow({ minutes: 10, seeds: [1], fresh: true });
    box.innerHTML = "";
    box.appendChild(resultTable(r, "Prévia: 10 min, personagem novo, semente 1"));
  }

  // ---------- Simulação ----------

  function ctxForSim() {
    var app = state.app.state;
    return { region: app.region, table: app.table };
  }

  // opts: {minutes, seeds, fresh}. Roda na hora (síncrono) e devolve o resultado agregado.
  function runNow(opts) {
    var sim = root.SimCore;
    var ctx = ctxForSim();
    var character = opts.fresh ? null : state.app.state.character;
    var res = sim.runSeeds({ region: ctx.region, table: ctx.table, minutes: opts.minutes, character: character || undefined }, opts.seeds);
    res.opts = opts;
    return res;
  }

  function resultTable(res, title) {
    var a = res.avg;
    var t = h("table", {}, [
      h("tr", {}, [h("th", { text: title || "Resultado" }), h("th", { text: "média" })]),
      row("abates", a.kills, 0),
      row("mortes", a.deaths, 0),
      row("etapas", a.etapas, 1),
      row("sagas", a.sagas, 1),
      row("ouro", a.gold, 0),
      row("itens do saque", a.dropCount, 1),
      row("1ª etapa (s)", a.firstEtapaSec, 0),
      row("maior tempo sem abate (s)", a.maxNoKillSec, 1)
    ]);
    var box = h("div", {}, [t]);
    var v = res.violations;
    box.appendChild(h("div", { cls: v ? "bad" : "ok", text: v ? "VIOLAÇÕES de invariantes: " + v : "invariantes: ok" }));
    res.runs.forEach(function (r) {
      if (!r.violationSamples.length) return;
      r.violationSamples.forEach(function (s) {
        box.appendChild(h("div", { cls: "bad", text: "semente " + r.seed + " • " + s.sec + " s: " + s.msg }));
      });
    });
    return box;
  }

  function row(label, value, digits) {
    return h("tr", {}, [h("td", { text: label }), h("td", { text: fmt(value, digits) })]);
  }

  function renderSimulacao(body) {
    if (!state.app || !state.app.state.region) {
      body.appendChild(h("div", { cls: "note", text: "Mapa ainda não carregou." }));
      return;
    }
    var minutes = h("select", {}, [10, 20, 60].map(function (m) {
      return h("option", { value: m, text: m + " min", selected: m === 20 ? "selected" : null });
    }));
    var seeds = h("select", {}, [
      h("option", { value: "1", text: "1 semente" }),
      h("option", { value: "3", text: "3 sementes" })
    ]);
    var src = h("select", {}, [
      h("option", { value: "fresh", text: "personagem novo" }),
      h("option", { value: "current", text: "personagem atual" })
    ]);
    var out = h("div", { id: "dev-sim-out" }, [h("div", { cls: "note", text: "Escolha e rode. A simulação roda no navegador, sem gravar nada." })]);
    var btn = h("button", { text: "Rodar", on: { click: function () {
      btn.disabled = true;
      out.innerHTML = "";
      out.appendChild(h("div", { cls: "note", text: "rodando…" }));
      setTimeout(function () {
        var seedList = seeds.value === "3" ? [1, 2, 3] : [1];
        var res = runNow({ minutes: Number(minutes.value), seeds: seedList, fresh: src.value === "fresh" });
        out.innerHTML = "";
        out.appendChild(resultTable(res, "Média de " + seedList.length + " semente(s), " + minutes.value + " min"));
        out.appendChild(h("div", { cls: "note", text: "fonte: " + (src.value === "fresh" ? "personagem novo" : "personagem atual") }));
        btn.disabled = false;
      }, 20);
    } } });
    body.appendChild(h("div", { cls: "bar" }, [minutes, seeds, src, btn]));
    body.appendChild(out);
  }

  // ---------- Aba: Partida ----------

  function renderPartida(body) {
    var box = h("div", { id: "dev-live" });
    body.appendChild(box);
    var draw = function () {
      var app = state.app && state.app.state;
      if (!app || !app.character) { box.textContent = "Sem personagem."; return; }
      var g = app.g;
      var c = app.character;
      if (!g) {
        box.innerHTML = "";
        box.appendChild(h("div", { cls: "note", text: "Ainda não entrou em Konoha (tutorial)." }));
        return;
      }
      var min = g.now / 60000;
      var comp = root.MapCore && g.world.region ? root.MapCore.componentSize(g.world.region, g.world.comp) : 0;
      var rows = [
        ["tempo de jogo (min)", fmt(min, 1)],
        ["abates", g.kills + " (" + fmt(min ? g.kills / min : 0, 1) + "/min)"],
        ["mortes", g.deaths + " (" + fmt(min ? g.deaths / min : 0, 2) + "/min)"],
        ["etapas", c.tree.counters.etapas + " (" + fmt(min ? c.tree.counters.etapas / min : 0, 2) + "/min)"],
        ["sagas / ranks", c.tree.counters.sagas + " / " + c.tree.counters.ranks + " (" + c.rank + ")"],
        ["ouro", app.inv.gold],
        ["vida", g.hp + " / " + g.hpMax],
        ["ataque", fmt(g.atk, 1)],
        ["monstros vivos", g.world.monsters.length + " / " + root.WorldCore.TUNE.MAX_MONSTERS],
        ["posição", g.world.player.x + ", " + g.world.player.y],
        ["área do jogador (tiles)", comp],
        ["caça", g.hunt ? "ligada" : "desligada"],
        ["missão", describeMission(app)]
      ];
      var t = h("table", {}, rows.map(function (r) { return h("tr", {}, [h("td", { text: r[0] }), h("td", { text: String(r[1]) })]); }));
      box.innerHTML = "";
      box.appendChild(t);
    };
    draw();
    state.metricsTimer = setInterval(draw, METRICS_MS);
  }

  function describeMission(app) {
    var IE = root.IdleEngine;
    var m = IE.missionAt(app.g.run);
    if (m.type === "talk") return "conversa com " + m.npc;
    return "abater " + m.need + " (" + m.monsters.join(" ou ") + ") — " + m.progress + "/" + m.need;
  }

  // ---------- Aba: Erros ----------

  function renderErros(body) {
    body.appendChild(h("div", { cls: "bar" }, [
      h("button", { text: "Limpar", on: { click: function () { state.errors = []; renderTab(); } } }),
      h("span", { cls: "note", text: state.errors.length + " registro(s)" })
    ]));
    if (!state.errors.length) {
      body.appendChild(h("div", { cls: "ok", text: "Nenhum erro capturado nesta página." }));
      return;
    }
    state.errors.slice().reverse().forEach(function (e) {
      body.appendChild(h("pre", { cls: "bad", text: e.t + " " + e.msg }));
    });
  }

  function recordError(msg) {
    state.errors.push({ t: new Date().toLocaleTimeString(), msg: String(msg).slice(0, 600) });
    if (state.errors.length > 100) state.errors.shift();
    if (state.open && state.tab === "erros") renderTab();
  }

  function captureErrors() {
    root.addEventListener("error", function (e) {
      recordError((e.error && e.error.stack) || e.message || "erro de script");
    });
    root.addEventListener("unhandledrejection", function (e) {
      recordError("promessa rejeitada: " + ((e.reason && (e.reason.stack || e.reason.message)) || e.reason));
    });
    var original = console.error;
    console.error = function () {
      recordError(Array.prototype.slice.call(arguments).map(String).join(" "));
      return original.apply(console, arguments);
    };
  }

  // ---------- Servidor: estado e recarga ----------

  function connectLive() {
    if (!root.EventSource) return;
    var es = new EventSource("__dev/events");
    es.addEventListener("open", function () { setServer(true); });
    es.addEventListener("error", function () { setServer(false); });
    es.addEventListener("reload", function (ev) {
      recordStatus("recarregando (" + ev.data + ")…");
      if (state.app && state.app.saveSnapshot) state.app.saveSnapshot();
      setTimeout(function () { location.reload(); }, 60);
    });
  }

  function recordStatus(text) {
    if (state.el.statusText) state.el.statusText.textContent = text;
  }

  function setServer(on) {
    state.server = on;
    if (state.el.status) {
      state.el.status.className = "dot " + (on ? "on" : "off");
      state.el.status.title = on ? "ao vivo: recarrega ao salvar arquivos" : "sem servidor de desenvolvimento";
    }
    recordStatus(on ? "ao vivo" : "sem servidor");
  }

  function loadSavedTuning() {
    return fetch("__dev/tuning", { cache: "no-store" })
      .then(function (r) {
        if (!r.ok) throw new Error("status " + r.status);
        return r.json();
      })
      .then(function (obj) {
        state.savedJson = JSON.stringify(obj);
        state.server = true;
        return obj;
      })
      .catch(function () {
        state.savedJson = "{}";
        return {};
      });
  }

  function clearSnapshot() {
    try { sessionStorage.removeItem(SNAPSHOT_KEY); } catch (e) { /* sem armazenamento */ }
  }

  // ---------- Entrada ----------

  // Chamado pelo app depois de carregar os dados. Devolve Promise<boolean>.
  function init(app) {
    if (!isDevUrl()) return Promise.resolve(false);
    if (!root.TuningParams || !root.SimCore) {
      console.error("painel: módulos de simulação ausentes");
      return Promise.resolve(false);
    }
    state.app = app;
    injectStyle();
    captureErrors();

    var st = app.state;
    var ctx = {
      CC: root.CombatCore, IE: root.IdleEngine, WC: root.WorldCore,
      GC: root.GameCore, DC: root.DropCore, IC: root.InventoryCore, table: st.table
    };

    return loadSavedTuning().then(function (saved) {
      state.params = root.TuningParams.buildWith(ctx, saved);
      buildPanel();
      connectLive();
      document.addEventListener("keydown", function (e) {
        if (e.key === "F10") { e.preventDefault(); togglePanel(); }
      });
      setServer(state.server);
      return true;
    });
  }

  root.DevPanel = {
    init: init,
    isDevUrl: isDevUrl,
    SNAPSHOT_KEY: SNAPSHOT_KEY,
    clearSnapshot: clearSnapshot
  };
})(typeof window !== "undefined" ? window : this);
