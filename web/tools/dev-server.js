#!/usr/bin/env node
/* ============================================================
 *  Servidor de desenvolvimento do Narutibia Idle (sem dependências).
 *
 *  - Serve web/idle (sem cache).
 *  - Quando um arquivo muda, avisa as abas abertas (SSE) para recarregar.
 *    O painel de desenvolvimento guarda a partida antes de recarregar.
 *  - Guarda os ajustes de balanceamento em data/tuning.json
 *    (GET e POST em /__dev/tuning). Esse arquivo não dispara recarga.
 *
 *  Uso: node web/tools/dev-server.js [--port 8090] [--host 0.0.0.0]
 *       [--root web/idle] [--tuning web/idle/data/tuning.json]
 * ============================================================ */
"use strict";

const http = require("http");
const fs = require("fs");
const path = require("path");

const MIME = {
  ".html": "text/html; charset=utf-8",
  ".js": "application/javascript; charset=utf-8",
  ".css": "text/css; charset=utf-8",
  ".json": "application/json; charset=utf-8",
  ".png": "image/png",
  ".gif": "image/gif",
  ".jpg": "image/jpeg",
  ".svg": "image/svg+xml",
  ".woff": "font/woff",
  ".woff2": "font/woff2",
  ".ttf": "font/ttf",
  ".bin": "application/octet-stream",
  ".txt": "text/plain; charset=utf-8",
  ".md": "text/plain; charset=utf-8"
};

const MAX_BODY = 64 * 1024;
const DEBOUNCE_MS = 150;

// Caminhos que não disparam recarga (ajustes e recursos grandes).
function ignoredByWatcher(rel) {
  const p = rel.split(path.sep).join("/");
  return p === "data/tuning.json" || p.startsWith("assets/") || p.endsWith(".md");
}

function createServer(opts) {
  const root = path.resolve(opts.root);
  const tuningFile = path.resolve(opts.tuning);
  const clients = new Set();

  function broadcast(event, data) {
    const msg = "event: " + event + "\ndata: " + (data || "") + "\n\n";
    clients.forEach((res) => res.write(msg));
  }

  function readTuning() {
    if (!fs.existsSync(tuningFile)) return {};
    const obj = JSON.parse(fs.readFileSync(tuningFile, "utf8"));
    return obj && typeof obj === "object" ? obj : {};
  }

  // Grava de forma atômica (arquivo temporário e renomeação).
  function writeTuning(values) {
    const clean = {};
    Object.keys(values).forEach((k) => {
      if (typeof values[k] === "number" && isFinite(values[k])) clean[k] = values[k];
    });
    fs.mkdirSync(path.dirname(tuningFile), { recursive: true });
    const tmp = tuningFile + ".tmp";
    fs.writeFileSync(tmp, JSON.stringify(clean, null, 2) + "\n");
    fs.renameSync(tmp, tuningFile);
    return Object.keys(clean).length;
  }

  function serveStatic(req, res, urlPath) {
    let rel = decodeURIComponent(urlPath);
    if (rel.endsWith("/")) rel += "index.html";
    const full = path.resolve(root, "." + path.sep + rel);
    if (full !== root && !full.startsWith(root + path.sep)) {
      res.writeHead(403);
      return res.end("proibido");
    }
    fs.stat(full, (err, st) => {
      if (err || !st.isFile()) {
        res.writeHead(404, { "Content-Type": "text/plain; charset=utf-8" });
        return res.end("não encontrado");
      }
      const type = MIME[path.extname(full).toLowerCase()] || "application/octet-stream";
      res.writeHead(200, {
        "Content-Type": type,
        "Content-Length": st.size,
        "Cache-Control": "no-store"
      });
      if (req.method === "HEAD") return res.end();
      fs.createReadStream(full).pipe(res);
    });
  }

  function handle(req, res) {
    const url = new URL(req.url, "http://localhost");
    const p = url.pathname;

    if (p === "/__dev/events" && req.method === "GET") {
      res.writeHead(200, {
        "Content-Type": "text/event-stream",
        "Cache-Control": "no-store",
        Connection: "keep-alive"
      });
      res.write("retry: 1000\n\n");
      clients.add(res);
      const ping = setInterval(() => res.write(": ping\n\n"), 25000);
      req.on("close", () => {
        clearInterval(ping);
        clients.delete(res);
      });
      return;
    }

    if (p === "/__dev/tuning") {
      if (req.method === "GET") {
        try {
          const body = JSON.stringify(readTuning());
          res.writeHead(200, { "Content-Type": "application/json; charset=utf-8", "Cache-Control": "no-store" });
          return res.end(body);
        } catch (err) {
          res.writeHead(500, { "Content-Type": "application/json; charset=utf-8" });
          return res.end(JSON.stringify({ ok: false, error: "tuning.json inválido: " + err.message }));
        }
      }
      if (req.method === "POST") {
        let size = 0;
        const chunks = [];
        req.on("data", (c) => {
          size += c.length;
          if (size > MAX_BODY) {
            res.writeHead(413, { "Content-Type": "application/json; charset=utf-8" });
            res.end(JSON.stringify({ ok: false, error: "corpo grande demais" }));
            req.destroy();
          } else {
            chunks.push(c);
          }
        });
        req.on("end", () => {
          if (size > MAX_BODY) return;
          let values;
          try {
            values = JSON.parse(Buffer.concat(chunks).toString("utf8") || "{}");
          } catch (err) {
            res.writeHead(400, { "Content-Type": "application/json; charset=utf-8" });
            return res.end(JSON.stringify({ ok: false, error: "JSON inválido" }));
          }
          if (!values || typeof values !== "object" || Array.isArray(values)) {
            res.writeHead(400, { "Content-Type": "application/json; charset=utf-8" });
            return res.end(JSON.stringify({ ok: false, error: "esperado um objeto" }));
          }
          const count = writeTuning(values);
          res.writeHead(200, { "Content-Type": "application/json; charset=utf-8" });
          res.end(JSON.stringify({ ok: true, count: count }));
        });
        return;
      }
      res.writeHead(405);
      return res.end();
    }

    if (req.method !== "GET" && req.method !== "HEAD") {
      res.writeHead(405);
      return res.end();
    }
    return serveStatic(req, res, p);
  }

  const server = http.createServer(handle);

  // Vigia a pasta e avisa as abas (com debounce, porque um salvamento gera vários eventos).
  let timer = null;
  let watcher = null;
  try {
    watcher = fs.watch(root, { recursive: true }, (evt, filename) => {
      if (!filename || ignoredByWatcher(String(filename))) return;
      clearTimeout(timer);
      timer = setTimeout(() => broadcast("reload", String(filename)), DEBOUNCE_MS);
    });
  } catch (err) {
    console.warn("[dev] não foi possível vigiar " + root + ": " + err.message);
  }

  function close(cb) {
    if (watcher) watcher.close();
    clearTimeout(timer);
    clients.forEach((res) => res.end());
    clients.clear();
    server.close(cb);
  }

  return { server, close, broadcast, clients, readTuning, writeTuning };
}

module.exports = { createServer };

// Execução direta pelo terminal.
if (require.main === module) {
  const args = process.argv.slice(2);
  const arg = (name, def) => {
    const i = args.indexOf("--" + name);
    return i >= 0 && args[i + 1] ? args[i + 1] : def;
  };
  const repo = path.resolve(__dirname, "..", "..");
  const port = Number(arg("port", "8090"));
  const host = arg("host", "0.0.0.0");
  const root = arg("root", path.join(repo, "web", "idle"));
  const tuning = arg("tuning", path.join(root, "data", "tuning.json"));
  const app = createServer({ root, tuning });
  app.server.listen(port, host, () => {
    console.log("[dev] Narutibia Idle em http://" + host + ":" + port + "/?dev=1");
    console.log("[dev] pasta: " + path.resolve(root));
    console.log("[dev] ajustes: " + path.resolve(tuning));
  });
}
