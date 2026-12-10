// ============================================================
// Narutibia Web — Camada de rede
// WebSocket (JSON) <-> Gateway (web/gateway) <-> OT TCP 7171/7172
//
// Protocolo JSON (cliente -> gateway):
//   { type: "hello",  clientVersion: 860 }
//   { type: "login",  account, password }
//   { type: "enterGame", characterId }
//   { type: "move",   dir: "north|south|east|west|northeast|..." }
//   { type: "say",    text, channel: "all|trade|help" }
//   { type: "attack", targetId }
//   { type: "ping" }
//
// Protocolo JSON (gateway -> cliente):
//   { type: "welcome", server: {...}, motd }
//   { type: "loginOk", characters: [...] }
//   { type: "loginError", message }
//   { type: "gameState", player, tiles, creatures }
//   { type: "chat", channel, name, text, color }
//   { type: "error", message }
//
// Enquanto o gateway não implementa o parser completo do protocolo
// OT 8.60 (XTEA + pacotes binários), o cliente opera em DEMO MODE
// com simulação local — ver js/game.js.
// ============================================================
(function () {
  "use strict";

  function gatewayWsUrl() {
    var cfg = window.NARUTIBIA_CONFIG;
    if (cfg.gateway.wsUrl) return cfg.gateway.wsUrl;
    var proto = location.protocol === "https:" ? "wss:" : "ws:";
    return proto + "//" + location.host + cfg.gateway.wsPath;
  }

  function Net() {
    this.ws = null;
    this.connected = false;
    this.demoMode = true;
    this.handlers = {};
    this.pingMs = 0;
    this._pingTimer = null;
  }

  Net.prototype.on = function (type, fn) {
    (this.handlers[type] = this.handlers[type] || []).push(fn);
  };

  Net.prototype.emit = function (msg) {
    var list = this.handlers[msg.type] || [];
    for (var i = 0; i < list.length; i++) {
      try { list[i](msg); } catch (e) { console.error("[net]", e); }
    }
  };

  Net.prototype.connect = function () {
    var self = this;
    var url = gatewayWsUrl();
    console.log("[net] conectando em", url);
    var ws;
    try { ws = new WebSocket(url); }
    catch (e) { self._enterDemo("WebSocket indisponível"); return; }

    var opened = false;
    var timeout = setTimeout(function () {
      if (!opened) {
        try { ws.close(); } catch (e) {}
        self._enterDemo("Gateway offline (timeout)");
      }
    }, 2500);

    ws.onopen = function () {
      opened = true;
      clearTimeout(timeout);
      self.ws = ws;
      self.connected = true;
      self.demoMode = false;
      self.send({ type: "hello", clientVersion: window.NARUTIBIA_CONFIG.clientVersion });
      self._startPing();
      self.emit({ type: "connected" });
    };

    ws.onmessage = function (ev) {
      var msg;
      try { msg = JSON.parse(ev.data); } catch (e) { return; }
      self.emit(msg);
    };

    ws.onerror = function () { /* onclose cobre */ };

    ws.onclose = function () {
      clearTimeout(timeout);
      self.connected = false;
      self.ws = null;
      self._stopPing();
      if (opened) self._enterDemo("Conexão com gateway encerrada");
      self.emit({ type: "disconnected" });
    };
  };

  Net.prototype._enterDemo = function (reason) {
    if (!this.demoMode) {
      console.log("[net] DEMO MODE:", reason);
      this.demoMode = true;
      this.emit({ type: "demoMode", reason: reason });
    }
  };

  Net.prototype.send = function (msg) {
    if (this.ws && this.connected && this.ws.readyState === 1) {
      this.ws.send(JSON.stringify(msg));
      return true;
    }
    return false; // demo mode: game.js simula localmente
  };

  Net.prototype._startPing = function () {
    var self = this;
    this._stopPing();
    this._pingTimer = setInterval(function () {
      var t0 = performance.now();
      if (self.ws && self.ws.readyState === 1) {
        self.ws.send(JSON.stringify({ type: "ping", t: t0 }));
      }
      self.pingMs = Math.max(1, Math.round(performance.now() - t0));
    }, 3000);
  };

  Net.prototype._stopPing = function () {
    if (this._pingTimer) { clearInterval(this._pingTimer); this._pingTimer = null; }
  };

  // Status HTTP do servidor OT (via gateway /api/status)
  Net.prototype.fetchStatus = function (cb) {
    var self = this;
    fetch(window.NARUTIBIA_CONFIG.gateway.statusUrl, { cache: "no-store" })
      .then(function (r) { return r.json(); })
      .then(function (data) { cb(null, data); })
      .catch(function (err) { cb(err, null); });
  };

  window.NarutibiaNet = new Net();
})();
