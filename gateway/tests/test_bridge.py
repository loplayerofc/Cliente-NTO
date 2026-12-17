import asyncio
import socket
import unittest
from urllib.request import urlopen
from urllib.error import HTTPError
import sys
from pathlib import Path

from websockets.asyncio.client import connect
from websockets.exceptions import ConnectionClosed, InvalidStatus

sys.path.insert(0, str(Path(__file__).resolve().parents[1]))
from bridge import Gateway, server, MAX_MESSAGE

HOST = socket.gethostbyname("localhost")
ORIGIN = "http://localhost"

class BridgeTests(unittest.IsolatedAsyncioTestCase):
    async def asyncSetUp(self):
        self.connections = []
        self.events = []
        self.closed = asyncio.Event()
        async def login(reader, writer):
            self.events.append("login")
            self.connections.append(writer)
            try:
                while data := await reader.read(4096):
                    writer.write(data); await writer.drain()
            finally:
                writer.close(); await writer.wait_closed()
                self.closed.set()
        async def game(reader, writer):
            self.events.append("game")
            self.connections.append(writer)
            try:
                writer.write(b"\x00\xff"); await writer.drain()
                await asyncio.sleep(.04)
                writer.write(b"\x80\x03"); await writer.drain()
                while data := await reader.read(4096):
                    writer.write(data); await writer.drain()
            finally:
                writer.close(); await writer.wait_closed()
        self.login = await asyncio.start_server(login, HOST, 0)
        self.game = await asyncio.start_server(game, HOST, 0)
        routes = {"/login": (HOST, self.login.sockets[0].getsockname()[1]), "/game": (HOST, self.game.sockets[0].getsockname()[1])}
        self.gateway = Gateway(routes, limit=2)
        self.gateway_server = await server(self.gateway, 0, [ORIGIN], host=HOST)
        self.base = f"ws://localhost:{self.gateway_server.sockets[0].getsockname()[1]}"
    async def asyncTearDown(self):
        self.gateway_server.close(); await self.gateway_server.wait_closed()
        self.login.close(); self.game.close()
        await self.login.wait_closed(); await self.game.wait_closed()
        for c in self.connections:
            c.close(); await c.wait_closed()
    async def test_diagnostic_query_parameters(self):
        http = self.base.replace("ws://", "http://", 1)
        def fetch(path):
            with urlopen(http + path, timeout=2) as response:
                return response.status, response.read(), response.headers.get_all("Content-Type")
        for path, mime in [("/", "text/html"), ("/probe.js", "text/javascript"), ("/login-probe", "text/html"), ("/login-probe.js", "text/javascript")]:
            original = await asyncio.to_thread(fetch, path)
            tracked = await asyncio.to_thread(fetch, path + "?utm_source=chatgpt.com")
            self.assertEqual(original, tracked)
            self.assertEqual(tracked[0], 200)
            self.assertEqual(len(tracked[2]), 1)
            self.assertTrue(tracked[2][0].startswith(mime))
        for path in ["/unknown?utm_source=chatgpt.com", "/game?host=example.invalid",
                     "/login?host=example.invalid"]:
            with self.assertRaises(HTTPError) as cm:
                await asyncio.to_thread(fetch, path)
            self.assertEqual(cm.exception.code, 404)
        self.assertEqual(self.events, [])
    async def test_login_binary_roundtrip(self):
        async with connect(self.base+"/login", origin=ORIGIN) as ws:
            # Multiple WS messages and a payload bigger than the TCP read buffer.
            a=bytes(range(256))*480
            await ws.send(a[:4]); await ws.send(a[4:])
            out=bytearray()
            while len(out)<len(a):
                out.extend(await asyncio.wait_for(ws.recv(),2))
            self.assertEqual(out,a)
        await asyncio.wait_for(self.closed.wait(),2)
        self.assertEqual(self.events,["login"])
    async def test_redemption_binary_subprotocol(self):
        async with connect(self.base+"/login", origin=ORIGIN, subprotocols=["binary"]) as ws:
            self.assertEqual(ws.subprotocol, "binary")
            await ws.send(b"protocol")
            self.assertEqual(await ws.recv(), b"protocol")
        async with connect(self.base+"/login", origin=ORIGIN) as ws:
            self.assertIsNone(ws.subprotocol)

    async def test_game_first_and_fragmented(self):
        async with connect(self.base+"/game", origin=ORIGIN) as ws:
            data=bytearray()
            while len(data)<4:
                data.extend(await asyncio.wait_for(ws.recv(),2))
            self.assertEqual(data,b"\x00\xff\x80\x03")
            await ws.send(b"hello")
            out=bytearray()
            while len(out)<5: out.extend(await asyncio.wait_for(ws.recv(),2))
            self.assertEqual(out,b"hello")
            self.assertEqual(self.events,["game"])
    async def test_rejects_origin_and_arbitrary_route(self):
        for path,origin,code in [("/login","https://not-local.invalid",403),("/login",None,403),("/anything?host=example.invalid",ORIGIN,404),("/game?host=example.invalid",ORIGIN,404),("/login?host=example.invalid",ORIGIN,404)]:
            with self.assertRaises(InvalidStatus) as cm:
                async with connect(self.base+path,origin=origin): pass
            self.assertEqual(cm.exception.response.status_code,code)
        self.assertEqual(self.events,[])
    async def test_no_text_forwarding(self):
        async with connect(self.base+"/login", origin=ORIGIN) as ws:
            await ws.send("not binary")
            with self.assertRaises(ConnectionClosed) as cm: await ws.recv()
            self.assertEqual(cm.exception.rcvd.code,1003)
    async def test_connection_limit(self):
        async with connect(self.base+"/login",origin=ORIGIN), connect(self.base+"/login",origin=ORIGIN):
            async with connect(self.base+"/login",origin=ORIGIN) as ws:
                with self.assertRaises(ConnectionClosed) as cm: await ws.recv()
                self.assertEqual(cm.exception.rcvd.code,1013)
    async def test_unavailable_otx(self):
        self.game.close(); await self.game.wait_closed()
        async with connect(self.base+"/game",origin=ORIGIN) as ws:
            with self.assertRaises(ConnectionClosed) as cm: await ws.recv()
            self.assertEqual(cm.exception.rcvd.code,1013)
    async def test_message_size_limit(self):
        async with connect(self.base+"/login",origin=ORIGIN) as ws:
            await ws.send(b"a"*(MAX_MESSAGE+1))
            with self.assertRaises(ConnectionClosed) as cm: await ws.recv()
            self.assertEqual(cm.exception.rcvd.code,1009)
