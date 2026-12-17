import hashlib
import sys
import tempfile
import unittest
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parents[1]))
import prepare_redemption as p
from verify_assets import verify


class ProfileTests(unittest.TestCase):
    def sources(self):
        return {
            p.FEATURES: "before\n" + p.OLD_FEATURES + "\nafter",
            p.WEB_CONNECTION: "before\n" + p.OLD_URL + "\nafter",
            p.DOCKERFILE: "FROM ubuntu:24.04\n" + p.DOCKER_UPDATE + "\nRUN apt-get -y full-upgrade\n" + p.DOCKER_CONFIGURE_END,
            p.INIT: '-- updater\nServices = {clientAssets = {enabled=true}}\nServers_init = {}\ng_app.setName("OTClient - Redemption");\n',
        }

    def test_local_routes_and_features(self):
        out = p.transform(self.sources())
        self.assertIn('gameWorld\n        ? "ws://localhost:8765/game" : "ws://localhost:8765/login"', out[p.WEB_CONNECTION])
        self.assertNotIn("std::to_string(port)", out[p.WEB_CONNECTION])
        self.assertNotIn("wss://", out[p.WEB_CONNECTION])
        self.assertIn("if version == 860 then", out[p.FEATURES])
        for flag in ("GameSpritesU32", "GameMagicEffectU16", "GameDistanceEffectU16"):
            self.assertEqual(out[p.FEATURES].count(flag), 1)
        self.assertIn("enabled = false", out[p.INIT])
        self.assertIn("httpLogin = false", out[p.INIT])
        self.assertNotIn("enabled=true", out[p.INIT])

    def test_docker_retries_without_bypassing_integrity(self):
        patched = p.transform(self.sources())[p.DOCKERFILE]
        self.assertIn("Acquire::Retries=3", patched)
        self.assertIn("for attempt in 1 2 3 4", patched)
        self.assertIn("done; exit 1", patched)
        self.assertNotIn("AllowInsecure", patched)
        self.assertNotIn("allow-unauthenticated", patched)
        self.assertIn("vcpkg-manifest-install.log", patched)
        self.assertIn('exit "$status"', patched)

    def test_refuses_changed_or_duplicate_anchor(self):
        for path in (p.WEB_CONNECTION, p.FEATURES, p.INIT, p.DOCKERFILE):
            sources = self.sources()
            sources[path] = "unexpected upstream revision"
            with self.assertRaises(ValueError):
                p.transform(sources)
        sources = self.sources()
        sources[p.FEATURES] += p.OLD_FEATURES
        with self.assertRaises(ValueError):
            p.transform(sources)

    def test_reject_missing_overlay_preflight(self):
        with tempfile.TemporaryDirectory() as tmp:
            root = Path(tmp)
            (root / "vcpkg-configuration.json").write_text('{"overlay-ports":["overlay-ports"]}')
            (root / "vcpkg.json").write_text('{"builtin-baseline":"9eec002df1cd109f8f104cd966a763daf9751489"}')
            with self.assertRaisesRegex(ValueError, "Missing or empty vcpkg overlay: overlay-ports"):
                p.check_build_inputs(root)
            for name in ("overlay-ports", "browser/overlay-ports"):
                port = root / name / "test-port"
                port.mkdir(parents=True)
                if name == "browser/overlay-ports":
                    with self.assertRaisesRegex(ValueError, "Missing or empty vcpkg overlay: browser/overlay-ports"):
                        p.check_build_inputs(root)
                (port / "portfile.cmake").write_text("# synthetic port")
            with self.assertRaisesRegex(ValueError, "Missing build input"):
                p.check_build_inputs(root)
            for name in ("CMakeLists.txt", "src/CMakeLists.txt", "browser/shell.html",
                         "browser/triplets/wasm32-emscripten-pthread.cmake"):
                f = root / name
                f.parent.mkdir(parents=True, exist_ok=True)
                f.write_text("fixture")
            p.check_build_inputs(root)

    def test_assets_exact_and_read_only(self):
        data = b"fake data for test only"
        sample = {"test.dat": (len(data), hashlib.sha256(data).hexdigest())}
        with tempfile.TemporaryDirectory() as tmp:
            root = Path(tmp)
            self.assertTrue(verify(root, sample))
            file = root / "test.dat"
            file.write_bytes(data)
            self.assertEqual(verify(root, sample), [])
            self.assertEqual(file.read_bytes(), data)
            file.write_bytes(b"x" * len(data))
            self.assertTrue(verify(root, sample))
            file.write_bytes(b"short")
            self.assertTrue(verify(root, sample))
