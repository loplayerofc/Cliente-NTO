/* Narutibia Idle — interface (criação, painel, jogo com HUD, mochila e árvore shuriken). */
(function () {
  "use strict";

  var S = window.ShinobiSystem;
  var E = window.IdleEngine;
  var INV = window.InventoryCore;
  var DROP = window.DropCore;

  // PLACEHOLDER: estilos e cores disponíveis na criação
  var CFG = {
    hairStyles: ["curto", "longo", "espetado"],
    eyeStyles: ["normal", "afiado"]
  };

  var LABELS = {
    village: { vila1: "Vila 1", vila2: "Vila 2", vila3: "Vila 3", vila4: "Vila 4", vila5: "Vila 5" },
    rank: { aluno: "Aluno", genin: "Genin", chunin: "Chunin", jounin: "Jounin" },
    element: { fogo: "Fogo", agua: "Água", vento: "Vento", terra: "Terra", raio: "Raio" },
    stage: { iniciante: "Iniciante", intermediario: "Intermediário", avancado: "Avançado", mestre: "Mestre" }
  };

  var TOWN_TUTORIAL = S.TOWN.TUTORIAL;
  var LOG_MAX = 50;

  var game = {
    character: null,
    run: null,
    inv: null,
    last: 0,
    timer: null,
    selected: -1,
    catalog: null,       // items-catalog.json
    byId: {},            // itemId -> item do catalogo
    table: null          // drop-table.json (tabela de saque)
  };

  function $(id) { return document.getElementById(id); }

  function isVisible(id) {
    return !$(id).classList.contains("hidden");
  }

  function showScreen(id) {
    ["screen-create", "screen-main", "screen-tree", "screen-map"].forEach(function (s) {
      $(s).classList.toggle("hidden", s !== id);
    });
  }

  // form.name é propriedade nativa do formulário: acessar por namedItem.
  function field(form, name) {
    return form.elements.namedItem(name);
  }

  function fillSelect(sel, values, labels) {
    sel.innerHTML = "";
    values.forEach(function (v) {
      var o = document.createElement("option");
      o.value = v;
      o.textContent = labels ? labels[v] || v : v;
      sel.appendChild(o);
    });
  }

  function pct(x) {
    return Math.max(0, Math.min(100, x * 100)) + "%";
  }

  function itemName(sid) {
    var it = game.byId[sid];
    return it ? it.name : "Item #" + sid;
  }

  function itemIcon(sid) {
    var it = game.byId[sid];
    return it ? it.icon : "";
  }

  // ---------- Log (painel e console do jogo) ----------

  function log(text) {
    ["log", "game-log"].forEach(function (id) {
      var ul = $(id);
      var li = document.createElement("li");
      li.textContent = text;
      ul.insertBefore(li, ul.firstChild);
      while (ul.children.length > LOG_MAX) ul.removeChild(ul.lastChild);
    });
  }

  // ---------- Catálogo de itens ----------

  function loadCatalog() {
    var cat = fetch("data/items-catalog.json")
      .then(function (r) {
        if (!r.ok) throw new Error("catálogo não encontrado (" + r.status + ")");
        return r.json();
      })
      .then(function (cat) {
        game.catalog = cat;
        game.byId = {};
        cat.items.forEach(function (it) {
          game.byId[it.id] = it;
        });
      });
    var table = fetch("data/drop-table.json")
      .then(function (r) {
        if (!r.ok) throw new Error("tabela de saque não encontrada (" + r.status + ")");
        return r.json();
      })
      .then(function (t) { game.table = t; });
    return Promise.all([cat, table]).catch(function (err) {
      log("Dados indisponíveis: " + err.message);
    });
  }

  // ---------- Criação ----------

  function initCreate() {
    var form = $("create-form");
    fillSelect(field(form, "village"), S.VILLAGES, LABELS.village);
    fillSelect(field(form, "hairStyle"), CFG.hairStyles);
    fillSelect(field(form, "eyeStyle"), CFG.eyeStyles);

    $("create-form").addEventListener("submit", function (e) {
      e.preventDefault();
      var f = e.target;
      var input = {
        name: field(f, "name").value,
        village: field(f, "village").value,
        hairStyle: field(f, "hairStyle").value,
        eyeStyle: field(f, "eyeStyle").value,
        hairColor: Number(field(f, "hairColor").value),
        eyeColor: Number(field(f, "eyeColor").value)
      };
      try {
        game.character = S.createCharacter(input, CFG);
      } catch (err) {
        $("create-error").textContent = (err.details || [err.message]).join(" • ");
        return;
      }
      $("create-error").textContent = "";
      game.run = E.createRun();
      game.inv = INV.createInventory();
      game.selected = -1;
      game.last = Date.now();
      $("log").innerHTML = "";
      $("game-log").innerHTML = "";
      log("Shinobi criado. Você começa na vila de treinamento.");
      renderMain();
      renderGame();
      renderInventory();
      showScreen("screen-main");
      if (!game.timer) game.timer = setInterval(tick, 500);
    });
  }

  // ---------- Loop idle ----------

  function tick() {
    if (!game.character) return;
    var now = Date.now();
    var dt = (now - game.last) / 1000;
    game.last = now;

    var events = E.tick(game.character, game.run, dt);
    events.forEach(handleEvent);

    renderMain();
    if (isVisible("screen-tree")) renderTree();
    if (isVisible("screen-map")) renderGame();
  }

  function handleEvent(ev) {
    if (ev.type === "etapa") {
      log("Etapa " + ev.total + " concluída.");
      var rankIdx = Math.max(0, S.RANKS.indexOf(game.character.rank));
      var gold = DROP.ouroDaEtapa(ev.total, rankIdx);
      INV.addGold(game.inv, gold);
      log("+" + gold + " de ouro.");
      if (game.table && Math.random() < game.table.rules.itemChancePerEtapa) {
        var loot = DROP.sortearSaque(game.table, ev.total, rankIdx, Math.random);
        if (loot) {
          var res = INV.addItem(game.inv, loot.itemId, loot.count, loot.rarity);
          var name = itemName(loot.itemId) + (loot.rarity !== "comum" ? " (" + loot.rarity + ")" : "");
          if (res.added === 0) log("Mochila cheia: " + name + " ficou no chão.");
          else log("Você encontrou: " + name + ".");
        }
      }
      renderInventory();
    } else if (ev.type === "saga") {
      log("Saga concluída: " + ev.name + " (total " + ev.total + ").");
    } else if (ev.type === "rank") {
      log("Novo rank: " + LABELS.rank[ev.rank] + "!");
    }
  }

  // ---------- Painel principal ----------

  function renderMain() {
    var c = game.character;
    var counters = c.tree.counters;
    $("char-name").textContent = c.name;
    $("char-info").textContent =
      "Nível " + c.level + " • " + LABELS.rank[c.rank] + " • " + LABELS.village[c.village];
    $("portrait").src = "assets/rank-" + c.rank + ".png";
    $("mission-bar").style.width = pct(game.run.progress / E.ETAPA_SECONDS);
    $("mission-text").textContent = E.missionText(counters.etapas);
    $("location").textContent =
      c.townId === TOWN_TUTORIAL ? "Local: vila de treinamento (tutorial)" : "Local: Konoha";
    $("btn-konoha").classList.toggle("hidden", c.townId !== TOWN_TUTORIAL);
    $("c-etapas").textContent = counters.etapas;
    $("c-sagas").textContent = counters.sagas;
    $("c-ranks").textContent = counters.ranks;
    $("c-points").textContent = S.available(c.tree);
  }

  // ---------- Jogo (HUD em estilo Tibia) ----------

  function renderGame() {
    var c = game.character;
    var counters = c.tree.counters;
    $("game-portrait").src = "assets/rank-" + c.rank + ".png";
    $("game-name").textContent = c.name;
    $("game-info").textContent =
      "Nível " + c.level + " • " + LABELS.rank[c.rank] + " • " + LABELS.village[c.village];
    $("game-bar-etapa").style.width = pct(game.run.progress / E.ETAPA_SECONDS);
    $("game-bar-saga").style.width = pct(game.run.stepInSaga / E.ETAPAS_PER_SAGA);
    $("game-bar-rank").style.width = c.rank === "jounin"
      ? "100%"
      : pct((counters.sagas % E.SAGAS_PER_RANK) / E.SAGAS_PER_RANK);
    $("game-points").textContent = S.available(c.tree);
    $("hud-level").textContent = c.level;
    $("inv-gold").textContent = game.inv.gold;
  }

  // ---------- Mochila ----------

  // Um slot da mochila (também usado pela barra de atalhos).
  function slotElement(i, s, keyLabel) {
    var d = document.createElement("div");
    d.className = "slot" + (i === game.selected ? " selected" : "");
    if (keyLabel) d.setAttribute("data-key", keyLabel);
    if (s) {
      var img = document.createElement("img");
      img.src = itemIcon(s.sid);
      img.alt = itemName(s.sid);
      d.appendChild(img);
      var frameKey = DROP.FRAME[s.rarity];
      if (frameKey && game.catalog && game.catalog.rarity[frameKey]) {
        var fr = document.createElement("img");
        fr.className = "frame";
        fr.src = game.catalog.rarity[frameKey];
        fr.alt = "";
        d.appendChild(fr);
      }
      if (s.count > 1) {
        var n = document.createElement("span");
        n.className = "count";
        n.textContent = s.count;
        d.appendChild(n);
      }
      d.title = itemName(s.sid) + (s.count > 1 ? " x" + s.count : "");
    }
    d.addEventListener("click", function () {
      game.selected = i;
      renderInventory();
    });
    return d;
  }

  function renderInventory() {
    if (!game.inv) return;
    var grid = $("inv-grid");
    grid.innerHTML = "";
    var used = 0;

    game.inv.slots.forEach(function (s, i) {
      if (s) used += 1;
      grid.appendChild(slotElement(i, s, null));
    });

    $("inv-count").textContent = used + "/" + game.inv.capacity;
    $("inv-gold").textContent = game.inv.gold;
    renderHotbar();
    renderDetail();
  }

  // Barra de ação: os 10 primeiros slots da mochila, com teclas 1–0.
  function renderHotbar() {
    var bar = $("hotbar");
    if (!bar || !game.inv) return;
    bar.innerHTML = "";
    var keys = ["1", "2", "3", "4", "5", "6", "7", "8", "9", "0"];
    for (var i = 0; i < 10; i++) {
      bar.appendChild(slotElement(i, game.inv.slots[i], keys[i]));
    }
  }

  function renderDetail() {
    var s = game.inv.slots[game.selected];
    var detail = $("inv-detail");
    var drop = $("btn-drop");
    if (!s) {
      detail.textContent = "Selecione um item.";
      drop.disabled = true;
      return;
    }
    detail.textContent = itemName(s.sid) + " • " + s.rarity + " • x" + s.count;
    drop.disabled = false;
  }

  function dropSelected() {
    var s = game.inv.slots[game.selected];
    if (!s) return;
    var name = itemName(s.sid);
    INV.removeAt(game.inv, game.selected);
    log("Item descartado: " + name + ".");
    game.selected = -1;
    renderInventory();
  }

  // ---------- Árvore shuriken ----------

  function flash(msg) {
    $("tree-msg").textContent = msg;
  }

  function renderTree() {
    var tree = game.character.tree;
    var points = S.available(tree);
    $("t-points").textContent = points;

    var el = $("elements");
    el.innerHTML = "";
    S.ELEMENTS.forEach(function (e) {
      var m = tree.mastery[e];
      var card = document.createElement("div");
      card.className = "card elem-" + e;
      var title = document.createElement("strong");
      title.textContent = LABELS.element[e];
      var stage = document.createElement("span");
      stage.textContent = LABELS.stage[S.MASTERY_STAGES[m]];
      var btn = document.createElement("button");
      btn.textContent = "Evoluir";
      btn.disabled = m >= S.MASTERY_MAX || points < S.MASTERY_STEP_COST;
      btn.addEventListener("click", function () {
        try {
          S.upgradeMastery(tree, e);
          flash(LABELS.element[e] + " evoluído.");
        } catch (err) {
          flash(err.message);
        }
        renderTree();
        renderMain();
      });
      card.appendChild(title);
      card.appendChild(stage);
      card.appendChild(btn);
      el.appendChild(card);
    });

    var fu = $("fusions");
    fu.innerHTML = "";
    S.fusionList().forEach(function (f) {
      var done = !!tree.fusions[f.id];
      var card = document.createElement("div");
      card.className = "card";
      var title = document.createElement("strong");
      title.textContent = f.name || LABELS.element[f.a] + " + " + LABELS.element[f.b];
      var req = document.createElement("span");
      req.textContent = done
        ? "Desbloqueada"
        : "Exige " + LABELS.element[f.a] + " e " + LABELS.element[f.b] + " em Mestre";
      var btn = document.createElement("button");
      btn.textContent = done ? "Ativa" : "Desbloquear";
      btn.disabled = done || !S.canUnlockFusion(tree, f.a, f.b) || points < S.FUSION_COST;
      btn.addEventListener("click", function () {
        try {
          S.unlockFusion(tree, f.a, f.b);
          flash("Fusão desbloqueada: " + title.textContent + ".");
        } catch (err) {
          flash(err.message);
        }
        renderTree();
        renderMain();
      });
      card.appendChild(title);
      card.appendChild(req);
      card.appendChild(btn);
      fu.appendChild(card);
    });
  }

  // ---------- Navegação ----------

  function openGame() {
    showScreen("screen-map");
    renderGame();
    renderInventory();
    MapView.open($("map-canvas"), game.character, function (t) {
      $("map-info").textContent = t;
    }, $("minimap-canvas"));
  }

  function initNav() {
    $("btn-map").addEventListener("click", openGame);

    $("btn-map-back").addEventListener("click", function () {
      MapView.close();
      renderMain();
      showScreen("screen-main");
    });

    $("btn-game-tree").addEventListener("click", function () {
      MapView.close();
      renderTree();
      flash("");
      showScreen("screen-tree");
    });

    $("btn-tree").addEventListener("click", function () {
      renderTree();
      flash("");
      showScreen("screen-tree");
    });

    $("btn-back").addEventListener("click", function () {
      renderMain();
      showScreen("screen-main");
    });

    $("btn-konoha").addEventListener("click", function () {
      game.character.townId = S.townAfterTutorial();
      log("Você chegou a Konoha.");
      renderMain();
    });

    $("btn-drop").addEventListener("click", dropSelected);

    $("btn-inv-toggle").addEventListener("click", function () {
      $("hud-inv").classList.toggle("closed");
    });
    $("btn-zoom-in").addEventListener("click", function () { MapView.zoom(1); });
    $("btn-zoom-out").addEventListener("click", function () { MapView.zoom(-1); });

    // Teclas 1–0: selecionam o slot da barra de ação (mochila).
    document.addEventListener("keydown", function (e) {
      if (!isVisible("screen-map")) return;
      var n = e.key === "0" ? 9 : (e.key >= "1" && e.key <= "9" ? Number(e.key) - 1 : -1);
      if (n < 0) return;
      game.selected = n;
      renderInventory();
    });
  }

  document.addEventListener("DOMContentLoaded", function () {
    initCreate();
    initNav();
    loadCatalog();
    showScreen("screen-create");
  });
})();
