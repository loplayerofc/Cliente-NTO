"use strict";
// ============================================================
//  Narutibia Web Gateway
//  - serve o cliente web (web/client)
//  - WebSocket /ws  <->  servidor OT 8.60 (TCP 7171/7172)
//  - /api/status    -> consulta o status XML nativo do servidor OT
//  - /api/config    -> configuração exposta ao cliente
//
//  Uso:
//    cd web/gateway && npm install && npm start
//    abra http://localhost:8080
// ============================================================
const http = require("http");
const fs = require("fs");
const path = require("path");
const net = require("net");
const crypto = require("crypto");

let WebSocketServer;
try {
  WebSocketServer = require("ws").WebSocketServer;
} catch (e) {
  console.error("[gateway] dependência 'ws' ausente. Rode: npm install");
  process.exit(1);
}

const { OTConnection } = require("./lib/connection");
const { login } = require("./lib/login");
const { buildGameLoginPacket } = require("./lib/game");
const { parseServerPacket, ClientPackets } = require("./lib/ot");
const { makeRsa } = require("./lib/crypto");

// ------------------------------------------------------------
// Configuração
// ------------------------------------------------------------
const CFG = {
  port: Number(process.env.PORT || 8080),
  host: process.env.HOST || "0.0.0.0",
  // Servidor OT alvo (default = serv/config.lua + OtClient 1.7/init.lua)
  otHost: process.env.OT_HOST || "136.248.87.213",
  otLoginPort: Number(process.env.OT_LOGIN_PORT || 7171),
  otGamePort: Number(process.env.OT_GAME_PORT || 7172),
  clientVersion: 860,
  serverName: process.env.SERVER_NAME || "Wonsr",
  mapName: process.env.MAP_NAME || "nowo.otbm",
  maxPlayers: 550,
  motd: process.env.MOTD || "Bem vindo ao Shinobi Online!",
  // Chaves RSA do servidor (padrão OTX/TFS — src/configmanager.cpp)
  rsaPrime1: process.env.RSA_PRIME1,
  rsaPrime2: process.env.RSA_PRIME2,
  statusTimeoutMs: 2500,
};

const CLIENT_DIR = path.resolve(__dirname, "..", "client");

// ------------------------------------------------------------
// HTTP: estáticos + API
// ------------------------------------------------------------
const MIME = {
  ".html": "text/html; charset=utf-8",
  ".js": "text/javascript; charset=utf-8",
  ".css": "text/css; charset=utf-8",
  ".json": "application/json; charset=utf-8",
  ".png": "image/png",
  ".jpg": "image/jpeg",
  ".svg": "image/svg+xml",
  ".ico": "image/x-icon",
  ".map": "application/json",
};

function sendJson(res, code, obj) {
  const body = JSON.stringify(obj);
  res.writeHead(code, {
    "Content-Type": "application/json; charset=utf-8",
    "Cache-Control": "no-store",
    "Access-Control-Allow-Origin": "*",
  });
  res.end(body);
}

function serveStatic(req, res) {
  const urlPath = decodeURIComponent((req.url || "/").split("?")[0]);
  let filePath = path.join(CLIENT_DIR, urlPath === "/" ? "index.html" : urlPath);
  // proteção contra path traversal
  if (!filePath.startsWith(CLIENT_DIR)) {
    res.writeHead(403);
    return res.end("forbidden");
  }
  fs.stat(filePath, (err, st) => {
    if (err || !st.isFile()) {
      res.writeHead(404, { "Content-Type": "text/plain; charset=utf-8" });
      return res.end("404 — não encontrado");
    }
    const ext = path.extname(filePath).toLowerCase();
    res.writeHead(200, {
      "Content-Type": MIME[ext] || "application/octet-stream",
      "Cache-Control": ext === ".html" ? "no-store" : "public, max-age=60",
    });
    fs.createReadStream(filePath).pipe(res);
  });
}

// ------------------------------------------------------------
// Status: consulta XML nativa do OT (0xFF "info") — src/status.cpp
// ------------------------------------------------------------
function queryStatus() {
  return new Promise((resolve) => {
    const socket = net.createConnection({ host: CFG.otHost, port: CFG.otLoginPort });
    const chunks = [];
    let done = false;
    const finish = (data) => {
      if (done) return;
      done = true;
      try { socket.destroy(); } catch (e) {}
      resolve(data);
    };
    const timer = setTimeout(() => finish(null), CFG.statusTimeoutMs);

    socket.on("connect", () => {
      const body = Buffer.concat([Buffer.from([0xff]), Buffer.from("info")]);
      const hdr = Buffer.alloc(2);
      hdr.writeUInt16LE(body.length);
      socket.write(Buffer.concat([hdr, body]));
    });
    socket.on("data", (d) => chunks.push(d));
    socket.on("close", () => {
      clearTimeout(timer);
      const all = Buffer.concat(chunks);
      if (all.length < 3) return finish(null);
      // [u16 length][xml...]
      const xml = all.subarray(2).toString("latin1").split("\0")[0];
      finish(parseStatusXml(xml));
    });
    socket.on("error", () => {
      clearTimeout(timer);
      finish(null);
    });
  });
}

function parseStatusXml(xml) {
  const out = {};
  const attr = (tag, name) => {
    const m = xml.match(new RegExp(`<${tag}[^>]*${name}="([^"]*)"`, "i"));
    return m ? m[1] : null;
  };
  out.servername = attr("serverinfo", "servername");
  out.server = attr("serverinfo", "server");
  out.version = attr("serverinfo", "version");
  out.client = attr("serverinfo", "client");
  out.uptime = Number(attr("serverinfo", "uptime") || 0);
  out.location = attr("serverinfo", "location");
  out.url = attr("serverinfo", "url");
  out.owner = attr("owner", "name");
  out.playersOnline = Number(attr("players", "online") || 0);
  out.playersMax = Number(attr("players", "max") || 0);
  out.playersPeak = Number(attr("players", "peak") || 0);
  out.monsters = Number(attr("monsters", "total") || 0);
  out.mapName = attr("map", "name");
  out.mapAuthor = attr("map", "author");
  out.raw = xml;
  return out;
}

// ------------------------------------------------------------
// WebSocket: sessão de jogo
// ------------------------------------------------------------
const wss = new WebSocketServer({ noServer: true });

function nowMs() { return Date.now(); }

wss.on("connection", (ws) => {
  const session = {
    account: null,
    password: null,
    character: null,
    game: null,
    xteaKey: crypto.randomBytes(16),
    alive: true,
    lastMoveAt: 0,
  };

  const send = (obj) => {
    if (ws.readyState === 1) ws.send(JSON.stringify(obj));
  };

  const destroyGame = () => {
    if (session.game) {
      try { session.game.close(); } catch (e) {}
      session.game = null;
    }
  };

  // ---------- entrada no jogo (porta 7172) ----------
  function enterGame(character) {
    destroyGame();
    const game = new OTConnection({
      host: CFG.otHost,
      port: CFG.otGamePort,
      rsaP: CFG.rsaPrime1,
      rsaQ: CFG.rsaPrime2,
      onPacket(op, body) {
        const pkt = parseServerPacket(op, body);
        if (pkt.type === "selfAppear") {
          send({ type: "gameState", self: { id: pkt.creatureId }, op: pkt.op, rawHex: pkt.rawHex });
          send({ type: "chat", channel: "all", name: "Sistema", text: "Conectado ao servidor de jogo (protocolo 8.60).", color: "#7CFC00" });
        } else if (pkt.type === "playerStats") {
          send({
            type: "stats",
            hp: pkt.hp, hpMax: pkt.hpMax, mp: pkt.mp, mpMax: pkt.mpMax,
            level: pkt.level, xp: pkt.xp, soul: pkt.soul, stamina: pkt.stamina,
            freeCap: pkt.freeCap,
          });
        } else if (pkt.type === "playerSkills") {
          send({ type: "skills", skills: pkt.skills });
        } else if (pkt.type === "creatureSay") {
          send({ type: "chat", channel: "all", name: pkt.name, level: pkt.level, text: pkt.text, color: "#ffffff" });
        } else if (pkt.type === "mapDescription" || pkt.type === "tileAdd" || pkt.type === "updateTile") {
          send({ type: "map", op: pkt.op, rawHex: pkt.rawHex });
        } else if (pkt.type === "worldLight") {
          send({ type: "worldLight", level: pkt.level, color: pkt.color });
        } else if (pkt.type === "loginError" || pkt.type === "fyiBox") {
          send({ type: "gameError", message: pkt.message });
        } else if (pkt.type === "ping") {
          game.send(ClientPackets.ping());
        }
      },
      onError(err) {
        send({ type: "gameError", message: "Erro na conexão de jogo: " + err.message });
      },
      onClose() {
        send({ type: "gameClosed" });
      },
    });

    session.game = game;
    game.connect()
      .then(() => {
        // o servidor de jogo é "server_sends_first": aguardamos o challenge 0x1F
        // e então enviamos o pacote de login com RSA/XTEA.
        game.sendRaw(Buffer.alloc(0));
        const rsa = makeRsa(CFG.rsaPrime1, CFG.rsaPrime2);
        setTimeout(() => {
          const packet = buildGameLoginPacket({
            character,
            account: session.account,
            password: session.password,
            rsa,
            xteaKey: session.xteaKey,
          });
          game.sendRaw(packet);
        }, 120);
      })
      .catch((err) => {
        send({ type: "gameError", message: "Servidor de jogo indisponível (" + CFG.otHost + ":" + CFG.otGamePort + "): " + err.message });
      });
  }

  // ---------- comandos do cliente ----------
  ws.on("message", async (raw) => {
    let msg;
    try { msg = JSON.parse(raw.toString()); } catch (e) { return; }
    session.alive = true;

    switch (msg.type) {
      case "hello":
        send({
          type: "welcome",
          server: {
            name: CFG.serverName,
            clientVersion: CFG.clientVersion,
            mapName: CFG.mapName,
            maxPlayers: CFG.maxPlayers,
            motd: CFG.motd,
            host: CFG.otHost,
            loginPort: CFG.otLoginPort,
            gamePort: CFG.otGamePort,
          },
        });
        break;

      case "ping":
        send({ type: "pong", t: msg.t, now: nowMs() });
        break;

      case "login": {
        if (!msg.account || !msg.password) {
          return send({ type: "loginError", message: "Informe conta e senha." });
        }
        try {
          const result = await login({
            host: CFG.otHost,
            port: CFG.otLoginPort,
            account: msg.account,
            password: msg.password,
            rsaP: CFG.rsaPrime1,
            rsaQ: CFG.rsaPrime2,
            xteaKey: crypto.randomBytes(16),
          });
          session.account = msg.account;
          session.password = msg.password;
          send({
            type: "loginOk",
            motd: result.motd,
            premiumDays: result.premiumDays,
            characters: result.characters.map((c, i) => ({
              id: i + 1,
              name: c.name,
              world: c.world,
              port: c.port,
              ip: c.ip,
            })),
          });
        } catch (err) {
          send({ type: "loginError", message: err.message || "Falha no login." });
        }
        break;
      }

      case "enterGame": {
        if (!session.account) {
          return send({ type: "gameError", message: "Faça login primeiro." });
        }
        const ch = msg.character;
        if (!ch || !ch.name) {
          return send({ type: "gameError", message: "Personagem inválido." });
        }
        session.character = ch;
        enterGame(ch.name);
        break;
      }

      case "move": {
        if (!session.game) return;
        // limite: 1 passo a cada ~150ms
        const t = nowMs();
        if (t - session.lastMoveAt < 120) return;
        session.lastMoveAt = t;
        const dirs = {
          north: ClientPackets.walkNorth,
          east: ClientPackets.walkEast,
          south: ClientPackets.walkSouth,
          west: ClientPackets.walkWest,
          northeast: ClientPackets.walkNortheast,
          southeast: ClientPackets.walkSoutheast,
          southwest: ClientPackets.walkSouthwest,
          northwest: ClientPackets.walkNorthwest,
        };
        const fn = dirs[msg.dir];
        if (fn) session.game.send(fn());
        break;
      }

      case "say": {
        if (!session.game) return;
        const text = String(msg.text || "").slice(0, 255);
        const types = { all: 1, say: 1, whisper: 2, yell: 3, trade: 4, help: 5 };
        session.game.send(ClientPackets.say(text, types[msg.channel] || 1));
        break;
      }

      case "attack":
        if (session.game && msg.targetId) session.game.send(ClientPackets.attack(msg.targetId));
        break;

      case "cancelAttack":
        if (session.game) session.game.send(ClientPackets.cancelAttack());
        break;

      case "logout":
        if (session.game) session.game.send(ClientPackets.logout());
        destroyGame();
        break;

      default:
        break;
    }
  });

  ws.on("close", destroyGame);
  ws.on("error", destroyGame);
});

// ------------------------------------------------------------
// HTTP server + upgrade
// ------------------------------------------------------------
const server = http.createServer((req, res) => {
  const url = (req.url || "/").split("?")[0];

  if (url === "/api/status") {
    return queryStatus().then((st) => {
      if (!st) {
        return sendJson(res, 200, {
          online: false,
          host: CFG.otHost,
          port: CFG.otLoginPort,
          serverName: CFG.serverName,
          motd: CFG.motd,
          mapName: CFG.mapName,
          playersOnline: 0,
          playersMax: CFG.maxPlayers,
          clientVersion: CFG.clientVersion,
          note: "Servidor OT sem resposta. O cliente continua disponível em modo DEMO.",
        });
      }
      return sendJson(res, 200, {
        online: true,
        host: CFG.otHost,
        port: CFG.otLoginPort,
        serverName: st.servername || CFG.serverName,
        motd: CFG.motd,
        mapName: st.mapName || CFG.mapName,
        playersOnline: st.playersOnline,
        playersMax: st.playersMax || CFG.maxPlayers,
        playersPeak: st.playersPeak,
        clientVersion: st.client || String(CFG.clientVersion),
        uptime: st.uptime,
        location: st.location,
        url: st.url,
        raw: st.raw,
      });
    });
  }

  if (url === "/api/config") {
    return sendJson(res, 200, {
      serverName: CFG.serverName,
      clientVersion: CFG.clientVersion,
      mapName: CFG.mapName,
      maxPlayers: CFG.maxPlayers,
      motd: CFG.motd,
      host: CFG.otHost,
      loginPort: CFG.otLoginPort,
      gamePort: CFG.otGamePort,
    });
  }

  if (url === "/health") {
    return sendJson(res, 200, { ok: true, ts: nowMs() });
  }

  serveStatic(req, res);
});

server.on("upgrade", (req, socket, head) => {
  const url = (req.url || "/").split("?")[0];
  if (url !== "/ws") {
    socket.destroy();
    return;
  }
  wss.handleUpgrade(req, socket, head, (ws) => wss.emit("connection", ws, req));
});

server.listen(CFG.port, CFG.host, () => {
  console.log("==============================================");
  console.log("  Narutibia Web Gateway");
  console.log("  Cliente:  http://localhost:" + CFG.port);
  console.log("  OT alvo:  " + CFG.otHost + ":" + CFG.otLoginPort + " (login) / " + CFG.otGamePort + " (game)");
  console.log("  API:      /api/status  /api/config  /health");
  console.log("==============================================");
  queryStatus().then((st) => {
    if (st) console.log("[gateway] servidor OT ONLINE — " + st.playersOnline + " jogador(es)");
    else console.log("[gateway] servidor OT sem resposta — cliente em modo DEMO");
  });
});
