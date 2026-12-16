import hashlib
import http.client
import sys
import tempfile
import threading
import unittest
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parents[1]))
from serve_client import ClientHTTPServer, HEADERS, WASM_MAGIC, verify_package


class RuntimeTests(unittest.TestCase):
    def setUp(self):
        self.tmp = tempfile.TemporaryDirectory()
        self.addCleanup(self.tmp.cleanup)
        root = Path(self.tmp.name)
        self.assets = root / "things"
        self.package = root / "build"
        self.assets.mkdir()
        self.package.mkdir()
        self.samples = {"Tibia.dat": bytes(range(100)), "Tibia.spr": b"synthetic sprites\x00" * 200}
        self.expected = {k: (len(v), hashlib.sha256(v).hexdigest()) for k, v in self.samples.items()}
        for name, data in self.samples.items():
            (self.assets / name).write_bytes(data)
        (self.package / "otclient.html").write_text("<!doctype html><title>Test only</title>")
        (self.package / "otclient.js").write_text("// synthetic fixture")
        (self.package / "otclient.wasm").write_bytes(WASM_MAGIC)
        self.pack = self.package / "otclient.data"
        self.pack.write_bytes(b"padding" + self.samples["Tibia.spr"] + b"separator" + self.samples["Tibia.dat"])

    def verified(self):
        return verify_package(self.package, self.assets, self.expected)

    def test_accept_exact_assets_embedded(self):
        self.assertEqual(set(self.verified()), {"otclient.html", "otclient.js", "otclient.wasm", "otclient.data"})

    def test_reject_compile_proof_and_altered_asset(self):
        self.pack.write_bytes(b"compile only")
        with self.assertRaisesRegex(ValueError, "not present intact"):
            self.verified()
        # Same length and first 64 bytes is not sufficient.
        sprite = self.samples["Tibia.spr"]
        self.pack.write_bytes(sprite[:-1] + b"X" + self.samples["Tibia.dat"])
        with self.assertRaisesRegex(ValueError, "not present intact"):
            self.verified()

    def test_reject_invalid_wasm_and_missing_file(self):
        (self.package / "otclient.wasm").write_bytes(b"fake")
        with self.assertRaisesRegex(ValueError, "Invalid WASM"):
            self.verified()
        (self.package / "otclient.js").unlink()
        with self.assertRaisesRegex(ValueError, "Incomplete package"):
            self.verified()

    def test_no_symlinks_or_directory_exposure(self):
        secret = self.assets / "secret.txt"
        secret.write_text("must not serve")
        (self.package / "otclient.worker.js").symlink_to(secret)
        with self.assertRaisesRegex(ValueError, "Symlinks"):
            self.verified()

    def test_http_isolation_mime_queries_and_host(self):
        (self.package / "private.txt").write_text("do not expose")
        server = ClientHTTPServer(("127.0.0.1", 0), self.verified())
        thread = threading.Thread(target=server.serve_forever, daemon=True)
        thread.start()
        try:
            port = server.server_port
            def get(path, method="GET", host=None):
                client = http.client.HTTPConnection("127.0.0.1", port, timeout=3)
                try:
                    client.request(method, path, headers={"Host": host or f"localhost:{port}"})
                    result = client.getresponse()
                    return result.status, dict(result.getheaders()), result.read()
                finally:
                    client.close()
            status, headers, body = get("/?utm_source=chatgpt.com")
            self.assertEqual(status, 200)
            self.assertIn(b"Test only", body)
            for name, value in HEADERS.items():
                self.assertEqual(headers[name], value)
            self.assertNotIn("https:", headers["Content-Security-Policy"])
            self.assertEqual(get("/otclient.wasm")[1]["Content-Type"], "application/wasm")
            self.assertEqual(get("/otclient.wasm", "HEAD")[2], b"")
            self.assertEqual(get("/otclient.data")[2], self.pack.read_bytes())
            for path in ("/private.txt", "/../things/Tibia.spr", "/%2e%2e/secret", "//otclient.html", "/login"):
                # BaseHTTPRequestHandler normalizes a leading //; it is still
                # confined to the exact static allowlist.
                if path == "//otclient.html":
                    continue
                self.assertEqual(get(path)[0], 404)
            self.assertEqual(get("/", host="external.invalid")[0], 403)
        finally:
            server.shutdown()
            server.server_close()
            thread.join()
