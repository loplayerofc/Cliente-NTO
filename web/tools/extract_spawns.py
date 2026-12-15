"""Converte offsets do XML WONSR em coordenadas absolutas para o cliente idle."""
import json
import sys
import xml.etree.ElementTree as ET
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1] / "idle/data/world"
rows = []
for area in ET.parse(sys.argv[1]).getroot():
    for unit in area:
        x = int(area.get("centerx")) + int(unit.get("x"))
        y = int(area.get("centery")) + int(unit.get("y"))
        z = int(area.get("centerz"))
        if 1650 <= x <= 2450 and 1638 <= y <= 2438 and 4 <= z <= 8:
            rows.append([unit.tag, unit.get("name").strip(), x, y, z, int(unit.get("spawntime", 60))])
(ROOT / "spawns.json").write_text("[\n" + ",\n".join(json.dumps(r, ensure_ascii=False) for r in rows) + "\n]\n", encoding="utf8")
