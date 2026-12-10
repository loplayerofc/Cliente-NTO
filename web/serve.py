#!/usr/bin/env python3
"""
serve.py — servidor estático simples para desenvolvimento do cliente web.

    python3 web/serve.py            # http://localhost:8080
    python3 web/serve.py --port 3000

Não implementa o gateway (WebSocket). Sem o gateway o cliente roda em modo demo.
"""
import argparse
import http.server
import os
import socketserver

ROOT = os.path.dirname(os.path.abspath(__file__))
CLIENT = os.path.join(ROOT, "client")

class Handler(http.server.SimpleHTTPRequestHandler):
    def __init__(self, *a, **kw):
        super().__init__(*a, directory=CLIENT, **kw)

    def end_headers(self):
        self.send_header("Cache-Control", "no-store")
        super().end_headers()

    def log_message(self, fmt, *args):
        pass

def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--port", type=int, default=8080)
    ap.add_argument("--host", default="0.0.0.0")
    args = ap.parse_args()
    socketserver.TCPServer.allow_reuse_address = True
    with socketserver.TCPServer((args.host, args.port), Handler) as httpd:
        print(f"Narutibia Web (modo demo) -> http://localhost:{args.port}")
        print("Para o gateway completo: cd web/gateway && npm install && npm start")
        try:
            httpd.serve_forever()
        except KeyboardInterrupt:
            pass

if __name__ == "__main__":
    main()
