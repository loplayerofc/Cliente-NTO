"""Verify the exact DAT/SPR supplied by the user; never copy or download them."""
import argparse
import hashlib
from pathlib import Path

EXPECTED = {
    "Tibia.dat": (1400414, "28ec08b4832a95283a3491f9625c9aefcff2c06a99e5c7fa6ab48053f1ee7b36"),
    "Tibia.spr": (177390042, "973e70e8e7e70090efe03183f39a94ed807d6304ac98b9e02ccc4967a204f319"),
}


def verify(directory, expected=EXPECTED):
    errors = []
    for name, (size, sha) in expected.items():
        path = directory / name
        if not path.is_file():
            errors.append(f"{name}: ausente")
            continue
        if path.stat().st_size != size:
            errors.append(f"{name}: tamanho incorreto (ponteiro LFS ou arquivo diferente)")
            continue
        with path.open("rb") as stream:
            digest = hashlib.file_digest(stream, "sha256").hexdigest()
        if digest != sha:
            errors.append(f"{name}: SHA-256 incorreto")
    return errors


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("things860", type=Path, help="Pasta local com Tibia.dat e Tibia.spr")
    args = parser.parse_args()
    errors = verify(args.things860)
    if errors:
        print("\n".join(errors))
        return 1
    print("DAT e SPR conferem com a base fornecida. Nenhum arquivo foi alterado.")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
