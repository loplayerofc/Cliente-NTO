/* Narutibia Idle — interface (criação, painel principal e árvore shuriken). */
(function () {
  "use strict";

  var S = window.ShinobiSystem;
  var E = window.IdleEngine;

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
  var TOWN_KONOHA = S.TOWN.KONOHA;
  var LOG_MAX = 50;

  var game = { character: null, run: null, last: 0, timer: null };

  function $(id) { return document.getElementById(id); }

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

  function log(text) {
    var li = document.createElement("li");
    li.textContent = text;
    var ul = $("log");
    ul.insertBefore(li, ul.firstChild);
    while (ul.children.length > LOG_MAX) ul.removeChild(ul.lastChild);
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
      game.last = Date.now();
      $("log").innerHTML = "";
      log("Shinobi criado. Você começa na vila de treinamento.");
      renderMain();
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
    if (!$("screen-tree").classList.contains("hidden")) renderTree();
  }

  function handleEvent(ev) {
    if (ev.type === "etapa") {
      log("Etapa " + ev.total + " concluída.");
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
    $("mission-bar").style.width = Math.min(100, (game.run.progress / E.ETAPA_SECONDS) * 100) + "%";
    $("mission-text").textContent = E.missionText(counters.etapas);
    $("location").textContent =
      c.townId === TOWN_TUTORIAL ? "Local: vila de treinamento (tutorial)" : "Local: Konoha";
    $("btn-konoha").classList.toggle("hidden", c.townId !== TOWN_TUTORIAL);
    $("c-etapas").textContent = counters.etapas;
    $("c-sagas").textContent = counters.sagas;
    $("c-ranks").textContent = counters.ranks;
    $("c-points").textContent = S.available(c.tree);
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

  function initNav() {
    $("btn-tree").addEventListener("click", function () {
      renderTree();
      flash("");
      showScreen("screen-tree");
    });
    $("btn-back").addEventListener("click", function () {
      renderMain();
      showScreen("screen-main");
    });
    $("btn-map").addEventListener("click", function () {
      showScreen("screen-map");
      MapView.open($("map-canvas"), game.character, function (t) {
        $("map-info").textContent = t;
      });
    });
    $("btn-map-back").addEventListener("click", function () {
      MapView.close();
      renderMain();
      showScreen("screen-main");
    });
    $("btn-konoha").addEventListener("click", function () {
      game.character.townId = S.townAfterTutorial();
      log("Você chegou a Konoha.");
      renderMain();
    });
  }

  document.addEventListener("DOMContentLoaded", function () {
    initCreate();
    initNav();
    showScreen("screen-create");
  });
})();
