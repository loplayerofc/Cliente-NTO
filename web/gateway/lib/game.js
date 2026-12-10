"use strict";
// ============================================================
//  Entrada no jogo (porta 7172) — src/protocolgame.cpp
//
//  Cliente -> Servidor (primeiro pacote):
//    [u16 OS][u16 version]
//    [128 bytes RSA(payload = [xtea key][0x00]...)]
//    [string personagem][string conta][string senha]
//    [u8 gamemaster=0][u8 0][u8 0]
//
//  Servidor -> Cliente:
//    0x1F challenge (timestamp, random)
//    0x0A self appear (id, ... mapa, inventário, stats)
//    0x64 map description (quando aplicável)
// ============================================================
const { Writer } = require("./ot");

function buildGameLoginPacket({ character, account, password, rsa, xteaKey }) {
  const w = new Writer();
  w.u16(2);   // client OS (aceito pelo servidor)
  w.u16(860); // versão do cliente
  // RSA: [0x00 marcador][16 bytes da chave XTEA][padding] — ver Protocol::RSA_decrypt
  const rsaPayload = Buffer.alloc(128);
  rsaPayload[0] = 0;
  Buffer.from(xteaKey).copy(rsaPayload, 1);
  w.raw(rsa.encrypt(rsaPayload));
  // ProtocolGame::onRecvFirstMessage: gamemaster, name(conta), character, password, skip 6
  w.byte(0); // gamemaster = false
  w.string(account);
  w.string(character);
  w.string(password);
  w.raw(Buffer.alloc(6)); // bytes ignorados por msg.skipBytes(6)
  return w.build();
}

module.exports = { buildGameLoginPacket };
