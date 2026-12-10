"use strict";
// ============================================================
//  Login protocol 8.60 (porta 7171) — src/protocollogin.cpp
//
//  Cliente -> Servidor:
//    [u16 length][0x01 protocol][u16 OS][u16 version]
//    [u32 datSig][u32 sprSig][u32 picSig]
//    [128 bytes RSA(xtea key + 0x00)]
//    [string conta][string senha]
//
//  Servidor -> Cliente:
//    0x14 motd\0 (string)  | 0x14 erro (string)
//    0x64 charCount
//      por personagem: name, world, u32 ip, u16 port
//    u16 premiumDays
// ============================================================
const { Reader, Writer } = require("./ot");

const OS_CLIENT = 2; // CLIENTOS_WINDOWS (aceito por qualquer engine OTX/TFS)

function buildLoginPacket({ account, password, rsa, xteaKey }) {
  const w = new Writer();
  w.u8(0x01); // protocolo de login
  w.u16(OS_CLIENT);
  w.u16(860);
  // assinaturas dat/spr/pic zeradas (servidor não valida com CLIENT_VERSION_DATA desligado)
  w.u32(0).u32(0).u32(0);
  // payload RSA: [xtea key (16 bytes)][0x00][preenchimento até 128]
  // Layout (src/protocollogin.cpp): RSA_decrypt consome 1 byte marcador (== 0)
  // e os 16 bytes seguintes são a chave XTEA [key[0..3] u32 LE]
  const rsaPayload = Buffer.alloc(128);
  rsaPayload[0] = 0;
  Buffer.from(xteaKey).copy(rsaPayload, 1);
  // O servidor decifra com d (src/rsa.cpp: m = c^d mod n), então o cliente
  // cifra com a chave pública e = 65537: c = m^e mod n.
  const encrypted = rsa.encrypt(rsaPayload);
  w.raw(encrypted);
  w.string(account.slice(0, 29));
  w.string(password.slice(0, 29));
  const body = w.build();
  const out = Buffer.alloc(body.length + 2);
  out.writeUInt16LE(body.length, 0);
  body.copy(out, 2);
  return out;
}

/**
 * Envia o pacote de login e resolve com a lista de personagens.
 * @returns {Promise<{motd, characters, premiumDays}>}
 */
function login(opts) {
  const { OTConnection } = require("./connection");
  return new Promise((resolve, reject) => {
    let phase = "motd";
    let motd = "";
    let characters = [];
    let premiumDays = 0;
    let current = null;

    const conn = new OTConnection({
      host: opts.host,
      port: opts.port,
      rsaP: opts.rsaP,
      rsaQ: opts.rsaQ,
      onPacket(opcode, body) {
        try {
          if (opcode === 0x14) {
            const r = new Reader(body);
            const text = r.string();
            if (phase === "motd") {
              motd = text.split("\0")[0];
              phase = "chars";
            } else {
              conn.close();
              reject(new Error(text));
            }
            return;
          }
          if (opcode === 0x64) {
            const r = new Reader(body);
            const count = r.u8();
            characters = [];
            for (let i = 0; i < count; i++) {
              const name = r.string();
              const world = r.string();
              const ip = r.u32();
              const port = r.u16();
              characters.push({
                name, world, port,
                ip: `${ip & 0xff}.${(ip >>> 8) & 0xff}.${(ip >>> 16) & 0xff}.${(ip >>> 24) & 0xff}`,
              });
            }
            phase = "premium";
            return;
          }
          if (phase === "premium") {
            const r = new Reader(body);
            premiumDays = r.u16();
            conn.close();
            resolve({ motd, characters, premiumDays });
          }
        } catch (e) {
          conn.close();
          reject(e);
        }
      },
      onError(err) {
        if (phase !== "done") reject(err);
      },
      onClose() {
        if (phase === "premium") return; // resolve já disparado
        reject(new Error("conexão de login encerrada pelo servidor"));
      },
    });

    conn
      .connect()
      .then(() => {
        const xteaKey = Buffer.from(opts.xteaKey);
        const { makeRsa } = require("./crypto");
        const packet = buildLoginPacket({
          account: opts.account,
          password: opts.password,
          rsa: makeRsa(opts.rsaP, opts.rsaQ),
          xteaKey,
        });
        conn.sendRaw(packet);
      })
      .catch(reject);
  });
}

module.exports = { login, buildLoginPacket };
