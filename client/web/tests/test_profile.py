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
            p.DOCKERFILE: "FROM ubuntu:24.04\n" + p.DOCKER_UPDATE + "\nRUN apt-get -y full-upgrade",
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
