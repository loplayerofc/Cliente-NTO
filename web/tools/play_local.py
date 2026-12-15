"""Servidor local do cliente. Uso: python web/tools/play_local.py"""
import http.server
import webbrowser
from functools import partial
from pathlib import Path

root = Path(__file__).resolve().parents[1] / "idle"
handler = partial(http.server.SimpleHTTPRequestHandler, directory=str(root))
with http.server.ThreadingHTTPServer(("127.0.0.1", 8090), handler) as server:
    url = "http://localhost:8090/"
    print("Narutibia Idle em", url, "• Ctrl+C para encerrar", flush=True)
    webbrowser.open(url)
    try:
        server.serve_forever()
    except KeyboardInterrupt:
        pass
