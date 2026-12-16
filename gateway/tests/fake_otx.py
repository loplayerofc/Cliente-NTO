"""Synthetic game challenge for browser transport tests only; no OTX or login."""
import asyncio
import struct
import zlib


async def challenge(reader, writer):
    payload = struct.pack("<HBHHB", 6, 0x1F, 0x1234, 0, 0x56)
    packet = struct.pack("<HI", 12, zlib.adler32(payload)) + payload
    try:
        writer.write(packet[:5])
        await writer.drain()
        await asyncio.sleep(0.05)
        writer.write(packet[5:])
        await writer.drain()
        await asyncio.wait_for(reader.read(1), 10)
    except (OSError, asyncio.TimeoutError):
        pass
    finally:
        writer.close()
        await writer.wait_closed()


async def main():
    async with await asyncio.start_server(challenge, "localhost", 17172):
        await asyncio.Future()


if __name__ == "__main__":
    asyncio.run(main())
