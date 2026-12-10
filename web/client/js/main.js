// ============================================================
// Narutibia Web — Bootstrap / fluxo de telas
// ============================================================
(function () {
  "use strict";

  function $(id) { return document.getElementById(id); }

  var ui = new window.NarutibiaUI();
  var net = window.NarutibiaNet;
  var cfg = window.NARUTIBIA_CONFIG;

  // ---------- Status do servidor ----------
  function refreshStatus() {
    ui.setStatus(false, "Verificando servidor...");
    net.fetchStatus(function (err, data) {
      if (!err && data && data.online) {
        ui.setStatus(true, "Online • " + (data.playersOnline || 0) + " jogadores • " + (data.mapName || cfg.server.mapName));
        $("motd").textContent = data.motd || cfg.server.motd;
      } else {
        ui.setStatus(false, "Servidor offline — modo DEMO disponível");
        $("motd").textContent = cfg.server.motd + " (demo local)";
      }
    });
  }

  // ---------- Login ----------
  $("btn-login").addEventListener("click", function () {
    var account = $("input-account").value.trim();
    var password = $("input-password").value;
    if (!account || !password) {
      $("login-error").textContent = "Informe conta e senha.";
      return;
    }
    $("login-error").textContent = "";
    if (!net.demoMode && net.connected) {
      net.send({ type: "login", account: account, password: password });
    } else {
      // Demo: lista de personagens de exemplo
      showCharacters([
        { id: 1, name: account, vocationId: 1, level: 8, world: cfg.server.name },
        { id: 2, name: account + " Sasuke", vocationId: 10, level: 8, world: cfg.server.name },
        { id: 3, name: account + " Sakura", vocationId: 30, level: 8, world: cfg.server.name }
      ]);
    }
  });

  $("input-password").addEventListener("keydown", function (e) {
    if (e.key === "Enter") $("btn-login").click();
  });

  net.on("loginOk", function (msg) { showCharacters(msg.characters || []); });
  net.on("loginError", function (msg) { $("login-error").textContent = msg.message || "Falha no login."; });
  net.on("demoMode", function () { refreshStatus(); });
  net.on("connected", function () { refreshStatus(); });

  function showCharacters(characters) {
    ui.show("screen-chars");
    ui.renderCharacters(characters, function (ch) {
      enterGame(ch);
    });
  }

  $("btn-back-login").addEventListener("click", function () { ui.show("screen-login"); });

  // ---------- Criação de personagem (demo) ----------
  $("btn-create-char").addEventListener("click", function () {
    $("create-panel").classList.toggle("hidden");
    ui.setVocationPicker(function (voc) {
      var name = $("input-newchar").value.trim() || cfg.demo.playerName;
      enterGame({ id: 99, name: name, vocationId: voc.id, level: 8, world: cfg.server.name });
    });
  });
  $("vocation-search").addEventListener("input", function () {
    ui.renderVocations();
  });

  // ---------- Mundo real ----------
  var worldState = { loading: false, loaded: false, error: null };
  function loadWorld(cb) {
    if (worldState.loaded) return cb();
    var world = window.NarutibiaWorld;
    if (!world || worldState.loading) return;
    worldState.loading = true;
    var el = $("loading-overlay");
    if (el) el.classList.remove("hidden");
    var text = $("loading-text");
    world.load("data/world/", function (err) {
      worldState.loading = false;
      if (el) el.classList.add("hidden");
      if (err) {
        worldState.error = err;
        console.warn("[world] mundo real indisponível, usando mapa demo:", err.message);
        if (text) text.textContent = "";
      } else {
        worldState.loaded = true;
        console.log("[world] mapa real carregado:", world.meta.w, "x", world.meta.h, "tiles:", world.meta.tileCount);
      }
      cb();
    });
  }

  // ---------- Entrar no jogo ----------
  function enterGame(character) {
    loadWorld(function () { enterGameNow(character); });
  }

  function enterGameNow(character) {
    var game = new window.NarutibiaGame();
    game.spawnPlayer(character.name, character.vocationId, character.level || 8);
    ui.show("screen-game");
    ui.bindGame(game);
    if (!net.demoMode && net.connected) {
      net.send({ type: "enterGame", characterId: character.id });
    }
    // eventos do jogo -> HUD
    game.onEvent = function (type) {
      if (type === "chat") ui.refreshHUD();
    };
    // teclado de movimento
    document.onkeydown = function (e) {
      if ($("screen-game").classList.contains("hidden")) return;
      var ae = document.activeElement;
      if (ae && ae.tagName && (ae.tagName === "INPUT" || ae.tagName === "TEXTAREA")) return;
      var map = {
        ArrowUp: "north", KeyW: "north",
        ArrowDown: "south", KeyS: "south",
        ArrowLeft: "west", KeyA: "west",
        ArrowRight: "east", KeyD: "east",
        KeyQ: "northwest", KeyE: "northeast",
        KeyZ: "southwest", KeyC: "southeast"
      };
      var dir = map[e.code];
      if (dir) {
        e.preventDefault();
        if (!net.demoMode && net.connected) net.send({ type: "move", dir: dir });
        game.tryMove(dir);
      }
      if (e.code === "Enter") $("chat-input").focus();
      if (e.code === "Escape") { document.activeElement.blur(); }
    };
  }

  // ---------- Boot ----------
  $("app-version").textContent = cfg.name + " Web v" + cfg.version + " • Protocolo " + cfg.clientVersionString;
  $("server-info").textContent = cfg.server.name + " • " + cfg.server.host + ":" + cfg.server.loginPort + " • Mapa " + cfg.server.mapName;
  $("link-register").href = cfg.aac.registerUrl;
  $("link-register").textContent = "Criar conta na AAC";
  net.connect();
  refreshStatus();
  setInterval(refreshStatus, 30000);
})();
