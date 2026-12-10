/* Narutibia Idle — interface (criação, painel, jogo com HUD, mochila e árvore shuriken). */
(function () {
  "use strict";

  var S = window.ShinobiSystem;
  var E = window.IdleEngine;
  var INV = window.InventoryCore;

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
    byId: {},            // sid -> item do catalogo
    lootPool: []         // sids que podem cair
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
    return fetch("data/items-catalog.json")
      .then(function (r) {
        if (!r.ok) throw new Error("catálogo não encontrado (" + r.status + ")");
        return r.json();
      })
      .then(function (cat) {
        game.catalog = cat;
        game.byId = {};
        game.lootPool = [];
        cat.items.forEach(function (it) {
          game.byId[it.id] = it;
          game.lootPool.push(it.id);
        });
      })
      .catch(function (err) {
        log("Itens indisponíveis: " + err.message);
      });
  }

  // ---------- Criação ----------

  function initCreate() {
    fillSelect($("create-form").village, S.VILLAGES, LABELS.village);
    fillSelect($("create-form").hairStyle, CFG.hairStyles);
    fillSelect($("create-form").eyeStyle, CFG.eyeStyles);

    $("create-form").addEventListener("submit", function (e) {
      e.preventDefault();
      var f = e.target;
      var input = {
        name: f.name.value,
        village: f.village.value,
        hairStyle: f.hairStyle.value,
        eyeStyle: f.eyeStyle.value,
        hairColor: Number(f.hairColor.value),
        eyeColor: Number(f.eyeColor.value)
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
      var rankIdx = S.RANKS.indexOf(game.character.rank);
      INV.addGold(game.inv, 1 + rankIdx * 2); // PLACEHOLDER: ouro por etapa
      var loot = INV.rollLoot(Math.random, game.lootPool);
      if (loot) {
        var res = INV.addItem(game.inv, loot.sid, loot.count, loot.rarity);
        var name = itemName(loot.sid) + (loot.rarity !== "normal" ? " (" + loot.rarity + ")" : "");
        if (res.added === 0) log("Mochila cheia: " + name + " ficou no chão.");
        else log("Você encontrou: " + name + ".");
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
    $("inv-gold").textContent = game.inv.gold;
  }

  // ---------- Mochila ----------

  function renderInventory() {
    if (!game.inv) return;
    var grid = $("inv-grid");
    grid.innerHTML = "";
    var used = 0;

    game.inv.slots.forEach(function (s, i) {
      var d = document.createElement("div");
      d.className = "slot" + (i === game.selected ? " selected" : "");
      if (s) {
        used += 1;
        var img = document.createElement("img");
        img.src = itemIcon(s.sid);
        img.alt = itemName(s.sid);
        d.appendChild(img);
        if (s.rarity !== "normal" && game.catalog && game.catalog.rarity[s.rarity]) {
          var fr = document.createElement("img");
          fr.className = "frame";
          fr.src = game.catalog.rarity[s.rarity];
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
      grid.appendChild(d);
    });

    $("inv-count").textContent = used + "/" + game.inv.capacity;
    $("inv-gold").textContent = game.inv.gold;
    renderDetail();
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
  }

  document.addEventListener("DOMContentLoaded", function () {
    initCreate();
    initNav();
    loadCatalog();
    showScreen("screen-create");
  });
})();
