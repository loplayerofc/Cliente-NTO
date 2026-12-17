"""Local-only binary WebSocket <-> TCP adapter for WONSR login and game."""
import argparse
import asyncio
import logging
from http import HTTPStatus
from pathlib import Path

from websockets.asyncio.server import serve
from websockets.exceptions import ConnectionClosed

ROOT = Path(__file__).resolve().parent
ROUTES = {"/login": 7171, "/game": 7172}
CHUNK = 65536
MAX_MESSAGE = 262144
LOG = logging.getLogger("wonsr.gateway")


async def ws_to_tcp(ws, writer):
    async for data in ws:
        if not isinstance(data, bytes):
            await ws.close(1003, "Binary messages only")
            return
        if data:
            writer.write(data)
            await writer.drain()


async def tcp_to_ws(reader, ws):
    while data := await reader.read(CHUNK):
        await ws.send(data)


class Gateway:
    def __init__(self, targets=None, limit=32):
        # Routes are configured by the operator, never by a remote user.
        self.targets = targets if targets is not None else {
            route: ("localhost", port) for route, port in ROUTES.items()
        }
        if set(self.targets) != set(ROUTES) or limit < 1:
            raise ValueError("Fixed login/game routes and positive limit required")
        self.limit = limit
        self.active = 0

    async def http_request(self, connection, request):
        path = request.path
        if path in ROUTES:
            if request.headers.get("Upgrade", "").lower() != "websocket":
                return connection.respond(HTTPStatus.UPGRADE_REQUIRED, "Use binary WebSocket\n")
            return None
        # Ignore query parameters only for the static diagnostic resources.
        # Relay routes remain literal and cannot receive a destination parameter.
        path = path.partition("?")[0] if path.partition("?")[0] in ("/", "/probe.js", "/login-probe", "/login-probe.js") else path
        if path == "/":
            response = connection.respond(HTTPStatus.OK, (ROOT / "probe.html").read_text(encoding="utf-8"))
            del response.headers["Content-Type"]
            response.headers["Content-Type"] = "text/html; charset=utf-8"
        elif path == "/probe.js":
            response = connection.respond(HTTPStatus.OK, (ROOT / "probe.js").read_text(encoding="utf-8"))
            del response.headers["Content-Type"]
            response.headers["Content-Type"] = "text/javascript; charset=utf-8"
        elif path in ("/login-probe", "/login-probe.js"):
            filename = "login-probe.html" if path == "/login-probe" else "login-probe.js"
            mime = "text/html" if path == "/login-probe" else "text/javascript"
            response = connection.respond(HTTPStatus.OK, (ROOT / filename).read_text(encoding="utf-8"))
            del response.headers["Content-Type"]
            response.headers["Content-Type"] = mime + "; charset=utf-8"
        else:
            return connection.respond(HTTPStatus.NOT_FOUND, "Unknown route\n")
        response.headers["Cache-Control"] = "no-store"
        response.headers["X-Content-Type-Options"] = "nosniff"
        response.headers["Content-Security-Policy"] = (
            "default-src 'none'; script-src 'self'; style-src 'unsafe-inline'; "
            "connect-src 'self' ws://localhost:*; frame-ancestors 'none'; base-uri 'none'; form-action 'none'"
        )
        return response

    async def handle(self, ws):
        route = ws.request.path
        if route not in self.targets:
            await ws.close(1008, "Unknown route")
            return
        if self.active >= self.limit:
            await ws.close(1013, "Connection limit")
            return
        self.active += 1
        writer = None
        tasks = []
        try:
            try:
                reader, writer = await asyncio.wait_for(
                    asyncio.open_connection(*self.targets[route], limit=CHUNK), timeout=5
                )
            except (OSError, asyncio.TimeoutError):
                await ws.close(1013, "OTX unavailable")
                return
            tasks = [
                asyncio.create_task(ws_to_tcp(ws, writer)),
                asyncio.create_task(tcp_to_ws(reader, ws)),
            ]
            done, pending = await asyncio.wait(tasks, return_when=asyncio.FIRST_COMPLETED)
            # Preserve original bytes and ordering. No packet parsing, encryption
            # termination, credentials or character state on the bridge.
            for t in pending:
                t.cancel()
            errors = await asyncio.gather(*tasks, return_exceptions=True)
            for error in errors:
                if isinstance(error, (OSError, ConnectionClosed, asyncio.CancelledError)):
                    continue
                if isinstance(error, BaseException):
                    LOG.error("Relay failure: %s", type(error).__name__)
            await ws.close(1000, "TCP session ended")
        finally:
            for t in tasks:
                if not t.done():
                    t.cancel()
            if tasks:
                await asyncio.gather(*tasks, return_exceptions=True)
            if writer is not None:
                writer.close()
                try:
                    await asyncio.wait_for(writer.wait_closed(), timeout=2)
                except (OSError, asyncio.TimeoutError):
                    pass
            self.active -= 1


def server(gateway, port, origins, host="localhost"):
    return serve(
        gateway.handle, host, port,
        origins=origins,
        subprotocols=["binary"],
        # The original probe requests no subprotocol; Redemption requests binary.
        select_subprotocol=lambda connection, offered: "binary" if "binary" in offered else None,
        process_request=gateway.http_request,
        compression=None,
        max_size=MAX_MESSAGE,
        max_queue=8,
        write_limit=CHUNK,
        open_timeout=5,
        close_timeout=3,
        ping_interval=20,
        ping_timeout=20,
    )


async def run(args):
    gateway = Gateway(
        {"/login": ("localhost", args.login_port), "/game": ("localhost", args.game_port)},
        args.max_connections,
    )
    origins = args.origin or [f"http://localhost:{args.port}"]
    async with server(gateway, args.port, origins):
        print(f"Diagnóstico local: http://localhost:{args.port}/", flush=True)
        await asyncio.Future()


def main():
    p = argparse.ArgumentParser(description=__doc__)
    p.add_argument("--port", type=int, default=8765)
    p.add_argument("--login-port", type=int, default=7171)
    p.add_argument("--game-port", type=int, default=7172)
    p.add_argument("--origin", action="append", help="Origem HTTP exata autorizada. Padrão: página local do gateway.")
    p.add_argument("--max-connections", type=int, default=32)
    args = p.parse_args()
    if not all(1 <= port <= 65535 for port in (args.port, args.login_port, args.game_port)):
        p.error("Invalid port")
    if args.port in (args.login_port, args.game_port) or args.login_port == args.game_port:
        p.error("Use distinct listener and upstream ports")
    if not 1 <= args.max_connections <= 128:
        p.error("Invalid connection limit")
    try:
        asyncio.run(run(args))
    except KeyboardInterrupt:
        pass


if __name__ == "__main__":
    main()
