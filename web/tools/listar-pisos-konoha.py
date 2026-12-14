
import json

arquivo = "web/idle/data/dat-860-index.json"

with open(arquivo, encoding="utf-8") as f:
    data = json.load(f)

candidatos = [
    item for item in data["groundItems"]
    if not item.get("notWalkable")
    and not item.get("notPathable")
    and item.get("fullGround")
]

print("TOTAL DE CANDIDATOS:", len(candidatos))
print("ID | SPEED | PATTERN | MINIMAP | SPRITES")

for item in candidatos:
    print(
        "{} | {} | {}x{} | {} | {}".format(
            item["clientId"],
            item["groundSpeed"],
            item["patternX"],
            item["patternY"],
            item["minimapColor"],
            item["spriteIds"][:6]
        )
    )
