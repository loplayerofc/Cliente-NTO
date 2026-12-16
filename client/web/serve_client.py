"""Serve a verified local WONSR WebAssembly package. No deployment or game simulation."""
import argparse
import hashlib
import mmap
import os
import shutil
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path

from verify_assets import EXPECTED, verify

MIME = {
    "otclient.html": "text/html; charset=utf-8",
    "otclient.js": "text/javascript; charset=utf-8",
    "otclient.wasm": "application/wasm",
    "otclient.data": "application/octet-stream",
    "otclient.worker.js": "text/javascript; charset=utf-8",
}
REQUIRED = frozenset(MIME) - {"otclient.worker.js"}
WASM_MAGIC = b"\x00asm\x01\x00\x00\x00"
HEADERS = {
    "Cross-Origin-Opener-Policy": "same-origin",
    "Cross-Origin-Embedder-Policy": "require-corp",
    "Cross-Origin-Resource-Policy": "same-origin",
    "X-Content-Type-Options": "nosniff",
    "Referrer-Policy": "no-referrer",
    "Cache-Control": "no-store",
    "Content-Security-Policy": (
        "default-src 'none'; script-src 'self' 'unsafe-inline' 'wasm-unsafe-eval'; "
        "style-src 'self' 'unsafe-inline'; img-src 'self' data: blob:; "
        "font-src 'self' data:; media-src 'self' blob:; "
        "connect-src 'self' ws://localhost:8765; worker-src 'self' blob:; "
        "object-src 'none'; base-uri 'none'; frame-ancestors 'none'; form-action 'none'"
    ),
}


def contains_verified_asset(blob, path, size, expected_sha):
    """Emscripten's uncompressed preload pack concatenates its input files."""
    with path.open("rb") as source:
        prefix = source.read(min(64, size))
    if not prefix:
        return False
    start = 0
    for _ in range(32):  # fail closed if the signature is unexpectedly ambiguous
        offset = blob.find(prefix, start)
        if offset < 0 or offset + size > len(blob):
            return False
        digest = hashlib.sha256()
        for chunk_start in range(offset, offset + size, 1024 * 1024):
            digest.update(blob[chunk_start:min(chunk_start + 1024 * 1024, offset + size)])
        if digest.hexdigest() == expected_sha:
            return True
        start = offset + 1
    return False


def verify_package(directory, things860, expected=EXPECTED):
    directory = directory.resolve()
    problems = verify(things860, expected)
    if problems:
        raise ValueError("; ".join(problems))
    files = {}
    for name in MIME:
        path = directory / name
        if path.is_symlink():
            raise ValueError(f"Symlinks are not permitted: {name}")
        if path.is_file() and path.stat().st_size > 0:
            files[name] = path
    missing = REQUIRED - files.keys()
    if missing:
        raise ValueError("Incomplete package (compile proof is not playable): " + ", ".join(sorted(missing)))
    with files["otclient.wasm"].open("rb") as wasm:
        if wasm.read(8) != WASM_MAGIC:
            raise ValueError("Invalid WASM header")
    with files["otclient.data"].open("rb") as pack:
        with mmap.mmap(pack.fileno(), 0, access=mmap.ACCESS_READ) as blob:
            for name, (size, sha) in expected.items():
                if not contains_verified_asset(blob, things860 / name, size, sha):
                    raise ValueError(f"{name} not present intact in the uncompressed runtime pack")
    return files


class ClientHTTPServer(ThreadingHTTPServer):
    daemon_threads = True

    def __init__(self, address, files):
        self.package_files = dict(files)
        super().__init__(address, ClientHandler)


class ClientHandler(BaseHTTPRequestHandler):
    def log_message(self, format, *args):
        # No paths or query parameters written to logs.
        pass

    def do_GET(self):
        self.serve_file(True)

    def do_HEAD(self):
        self.serve_file(False)

    def fail(self, code):
        self.send_response(code)
        for key, value in HEADERS.items():
            self.send_header(key, value)
        self.send_header("Content-Length", "0")
        self.end_headers()

    def serve_file(self, body):
        allowed_hosts = {f"localhost:{self.server.server_port}", f"127.0.0.1:{self.server.server_port}"}
        hosts = self.headers.get_all("Host", [])
        if len(hosts) != 1 or hosts[0] not in allowed_hosts:
            self.fail(403)
            return
        path = self.path.partition("?")[0]
        name = "otclient.html" if path == "/" else path[1:]
        if not path.startswith("/") or name not in self.server.package_files:
            self.fail(404)
            return
        file = self.server.package_files[name]
        if file.is_symlink():
            self.fail(404)
            return
        try:
            with file.open("rb") as stream:
                self.send_response(200)
                for key, value in HEADERS.items():
                    self.send_header(key, value)
                self.send_header("Content-Type", MIME[name])
                # File descriptors keep the size and streamed body consistent.
                self.send_header("Content-Length", str(os.fstat(stream.fileno()).st_size))
                self.end_headers()
                if body:
                    shutil.copyfileobj(stream, self.wfile, length=1024 * 1024)
        except (BrokenPipeError, ConnectionResetError):
            pass
        except FileNotFoundError:
            self.fail(404)


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("package", type=Path, help="Directory containing compiled runtime (not compile proof)")
    parser.add_argument("things860", type=Path, help="Original user DAT/SPR directory")
    parser.add_argument("--check-only", action="store_true")
    args = parser.parse_args()
    try:
        files = verify_package(args.package, args.things860)
    except (OSError, ValueError) as exc:
        parser.exit(1, f"Pacote recusado: {exc}\n")
    print("Pacote WASM contém os DAT/SPR originais. Login e gameplay ainda não verificados.", flush=True)
    if args.check_only:
        return
    # Fixed loopback only. Gateway explicitly authorizes this exact origin.
    with ClientHTTPServer(("127.0.0.1", 8767), files) as server:
        print("Cliente local: http://localhost:8767/", flush=True)
        try:
            server.serve_forever()
        except KeyboardInterrupt:
            pass


if __name__ == "__main__":
    main()
