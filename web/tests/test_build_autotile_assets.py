import importlib.util
import struct
import tempfile
import unittest
from pathlib import Path


ROOT = Path(__file__).resolve().parents[1]
SCRIPT = ROOT / "tools" / "build-autotile-assets.py"
SPEC = importlib.util.spec_from_file_location("build_autotile_assets", SCRIPT)
MODULE = importlib.util.module_from_spec(SPEC)
SPEC.loader.exec_module(MODULE)


class ReadGroundClientIdsTests(unittest.TestCase):
    def test_reads_ground_ids_and_ignores_ntob_sidecars(self):
        with tempfile.TemporaryDirectory() as temp:
            world = Path(temp)
            header = struct.pack("<IIII", 100, 200, 2, 2)
            records = b"".join(struct.pack("<HB", cid, 0) for cid in [4515, 101, 0, 4515])
            (world / "z7.bin").write_bytes(header + records)
            (world / "z7.objects.bin").write_bytes(b"NTOB" + b"\x00" * 40)

            self.assertEqual(MODULE.read_ground_client_ids(world), {4515, 101})

    def test_rejects_truncated_map(self):
        with tempfile.TemporaryDirectory() as temp:
            world = Path(temp)
            (world / "z5.bin").write_bytes(struct.pack("<IIII", 0, 0, 2, 2) + b"\x00\x00\x00")

            with self.assertRaisesRegex(ValueError, "Mapa truncado"):
                MODULE.read_ground_client_ids(world)


if __name__ == "__main__":
    unittest.main()
