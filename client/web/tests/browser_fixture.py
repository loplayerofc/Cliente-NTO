"""Synthetic browser fixture; never use as a game or accept credentials."""
import hashlib
import sys
import tempfile
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parents[1]))
from serve_client import ClientHTTPServer, WASM_MAGIC, verify_package

HTML = """<!doctype html><html lang="pt-BR"><meta charset="utf-8">
<title>WONSR runtime fixture</title><output id="status">pending</output>
<script src="/otclient.js"></script></html>"""
JS = """(async () => {
  const status = document.getElementById("status");
  const require = (condition, message) => { if (!condition) throw Error(message); };
  require(crossOriginIsolated, "not isolated");
  const module = await WebAssembly.compileStreaming(fetch("/otclient.wasm"));
  require(module instanceof WebAssembly.Module, "WASM unavailable");
  const memory = new WebAssembly.Memory({initial:1, maximum:1, shared:true});
  require(memory.buffer instanceof SharedArrayBuffer, "memory not shared");
  const worker = new Worker("/otclient.worker.js");
  await new Promise((resolve,reject) => {
    worker.onerror = () => reject(Error("worker failed"));
    worker.onmessage = resolve;
    worker.postMessage(memory.buffer);
  });
  worker.terminate();
  require(Atomics.load(new Int32Array(memory.buffer), 0) === 42, "worker not communicating");
  const pack = await fetch("/otclient.data");
  require(pack.ok && (await pack.arrayBuffer()).byteLength > 0, "pack not served");
  await new Promise((resolve,reject) => {
    let bytes = [];
    const ws = new WebSocket("ws://localhost:8765/game", "binary");
    ws.binaryType = "arraybuffer";
    const timeout = setTimeout(() => { ws.close(); reject(Error("gateway timeout")); }, 5000);
    ws.onopen = () => {
      if (ws.protocol !== "binary") { clearTimeout(timeout); ws.close(); reject(Error("subprotocol")); }
    };
    ws.onerror = () => { clearTimeout(timeout); reject(Error("gateway error")); };
    ws.onmessage = event => {
      bytes.push(...new Uint8Array(event.data));
      if (bytes.length >= 14) {
        clearTimeout(timeout);
        ws.close();
        if (bytes[0] !== 12 || bytes[8] !== 31) reject(Error("fixture challenge mismatch"));
        else resolve();
      }
    };
  });
  status.textContent = "isolated runtime fixture OK";
})().catch(error => { document.getElementById("status").textContent = error.message; throw error; });"""
WORKER = """self.onmessage = event => {
  Atomics.store(new Int32Array(event.data), 0, 42);
  self.postMessage("ok");
};"""


def main():
    with tempfile.TemporaryDirectory() as tmp:
        root = Path(tmp)
        things = root / "things"
        things.mkdir()
        package = root / "output"
        package.mkdir()
        samples = {"Tibia.dat": b"synthetic dat", "Tibia.spr": b"synthetic spr"}
        for name, data in samples.items():
            (things / name).write_bytes(data)
        expected = {k: (len(v), hashlib.sha256(v).hexdigest()) for k, v in samples.items()}
        (package / "otclient.html").write_text(HTML, encoding="utf-8")
        (package / "otclient.js").write_text(JS, encoding="utf-8")
        (package / "otclient.worker.js").write_text(WORKER, encoding="utf-8")
        (package / "otclient.wasm").write_bytes(WASM_MAGIC)
        (package / "otclient.data").write_bytes(b"".join(samples.values()))
        with ClientHTTPServer(("127.0.0.1", 8767), verify_package(package, things, expected)) as server:
            server.serve_forever()


if __name__ == "__main__":
    main()
