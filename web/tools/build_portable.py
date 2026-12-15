"""Gera um HTML local com os cinco mapas e a arte de personagem do cliente."""
import base64
import gzip
import json
import mimetypes
import re
import sys
from pathlib import Path

root = Path(__file__).resolve().parents[1] / "idle"
target = Path(sys.argv[1] if len(sys.argv) > 1 else "Narutibia-Idle.html")
html = (root / "index.html").read_text(encoding="utf8")
css = (root / "css/style.css").read_text(encoding="utf8").replace("../assets/", "assets/")
html = html.replace('<link rel="stylesheet" href="css/style.css">', "<style>" + css + "</style>")


def encode(data):
    return base64.b64encode(data).decode("ascii")


def embed(match):
    path = root / match[0]
    if not path.is_file():
        return match[0]
    return "data:" + mimetypes.guess_type(str(path))[0] + ";base64," + encode(path.read_bytes())


asset = re.compile(r"assets/[\w./-]+\.(?:png|gif|webp)")
html = asset.sub(embed, html)
data = {}
for name in ["items-catalog", "drop-table", "palette", "personagem/catalogo", "world/spawns", "world/transitions", "world/art-catalog"]:
    path = "data/" + name + ".json"
    raw = asset.sub(embed, (root / path).read_text(encoding="utf8"))
    data[path] = encode(gzip.compress(raw.encode(), mtime=0))
for z in range(4, 9):
    for suffix in [".bin", ".objects.bin"]:
        path = "data/world/z" + str(z) + suffix
        data[path] = encode(gzip.compress((root / path).read_bytes(), mtime=0))

# O pacote portátil inclui o catálogo e a arte procedural original, sem atlas externo.
loader = """<script>
const packedFiles = %s;
const portraits = %s;
async function localData(path) {
  if (!packedFiles[path]) return new Response(null, {status:404});
  const bytes = Uint8Array.from(atob(packedFiles[path]), c => c.charCodeAt(0));
  return new Response(new Blob([bytes]).stream().pipeThrough(new DecompressionStream("gzip")));
}
</script>""" % (json.dumps(data), json.dumps({
    r: asset.sub(embed, "assets/rank-" + r + ".png") for r in ["aluno", "genin", "chunin", "jounin"]
}))


def inline(match):
    js = (root / match[1]).read_text(encoding="utf8")
    if match[1] in ["js/app.js", "js/map-view.js"]:
        js = js.replace("fetch(", "localData(").replace('("assets/rank-" + c.rank + ".png")', 'portraits[c.rank]')
    if match[1] == "js/create-ui.js":
        js = asset.sub(embed, js)
    return "<script>\n" + js.replace("</script>", "<\\/script>") + "\n</script>"


html = re.sub(r'<script src="([^"]+)"></script>', inline, html)
html = html.replace("<body>", "<body>" + loader, 1)
target.write_text(html, encoding="utf8")
