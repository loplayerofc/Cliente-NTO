"use strict";
// ============================================================
//  XTEA + RSA (cripto do protocolo OT 8.60)
//  Reproduz fielmente src/protocol.cpp e src/rsa.cpp
// ============================================================
const crypto = require("crypto");

const DELTA = 0x61c88647; // delta usado pelo TFS (equivale a 0x9E3779B9 em soma)

// ---------- XTEA ----------
function xteaEncrypt(buffer, key) {
  // padding até múltiplo de 8
  const pad = buffer.length % 8;
  if (pad !== 0) {
    const padded = Buffer.alloc(buffer.length + (8 - pad));
    buffer.copy(padded);
    buffer = padded;
  }
  const k = key.map((v) => v >>> 0);
  for (let pos = 0; pos < buffer.length; pos += 8) {
    let v0 = buffer.readUInt32LE(pos);
    let v1 = buffer.readUInt32LE(pos + 4);
    let sum = 0;
    for (let i = 0; i < 32; i++) {
      v0 = (v0 + ((((v1 << 4) ^ (v1 >>> 5)) + v1) ^ (sum + k[sum & 3]))) >>> 0;
      sum = (sum - DELTA) >>> 0;
      v1 = (v1 + ((((v0 << 4) ^ (v0 >>> 5)) + v0) ^ (sum + k[(sum >>> 11) & 3]))) >>> 0;
    }
    buffer.writeUInt32LE(v0, pos);
    buffer.writeUInt32LE(v1, pos + 4);
  }
  return buffer;
}

// Decifra um payload XTEA no formato TFS: [u16 innerLength][body][padding]
// (o innerLength também é criptografado — igual a NetworkMessage::writeMessageLength)
function xteaDecrypt(encrypted, key) {
  if (!encrypted || encrypted.length === 0 || encrypted.length % 8 !== 0) return null;
  const k = key.map((v) => v >>> 0);
  const body = Buffer.from(encrypted);
  for (let pos = 0; pos < body.length; pos += 8) {
    let v0 = body.readUInt32LE(pos);
    let v1 = body.readUInt32LE(pos + 4);
    let sum = 0xc6ef3720;
    for (let i = 0; i < 32; i++) {
      v1 = (v1 - ((((v0 << 4) ^ (v0 >>> 5)) + v0) ^ (sum + k[(sum >>> 11) & 3]))) >>> 0;
      sum = (sum + DELTA) >>> 0;
      v0 = (v0 - ((((v1 << 4) ^ (v1 >>> 5)) + v1) ^ (sum + k[sum & 3]))) >>> 0;
    }
    body.writeUInt32LE(v0, pos);
    body.writeUInt32LE(v1, pos + 4);
  }
  const innerLength = body.readUInt16LE(0);
  if (innerLength > body.length - 2) return null;
  return Buffer.from(body.subarray(2, 2 + innerLength));
}

// ---------- RSA ----------
// Chaves padrão do OTX/TFS 8.60 (src/configmanager.cpp)
const RSA_PRIME1 =
  "14299623962416399520070177382898895550795403345466153217470516082934737582776038882967213386204600674145392845853859217990626450972452084065728686565928113";
const RSA_PRIME2 =
  "7630979195970404721891201847792002125535401292779123937207447574596692788513647179235335529307251350570728407373705564708871762033017096809910315212884101";
const RSA_MODULUS =
  "109120132967399429278860960508995541528237502902798129123468757937266291492576446330739696001110603907230888610072655818825358503429057592827629436413108566029093628212635953836686562675849720620786279431090218017681061521755056710823876476444260558147179707119674283982419152118103759076030616683978566631413";

function bigFrom(str) {
  return BigInt(str);
}

// decifra bloco de 128 bytes (RSA sem padding, big-endian, saída em 128 bytes)
function rsaDecryptBlock(block, p, q) {
  const n = bigFrom(p) * bigFrom(q);
  const e = 65537n;
  const phi = (bigFrom(p) - 1n) * (bigFrom(q) - 1n);
  const d = modInverse(e, phi);
  const c = BigInt("0x" + block.toString("hex"));
  let m = modPow(c, d, n);
  let hex = m.toString(16);
  if (hex.length % 2) hex = "0" + hex;
  while (hex.length < 256) hex = "00" + hex;
  return Buffer.from(hex, "hex");
}

function modPow(base, exp, mod) {
  let result = 1n;
  base = base % mod;
  while (exp > 0n) {
    if (exp & 1n) result = (result * base) % mod;
    base = (base * base) % mod;
    exp >>= 1n;
  }
  return result;
}

function egcd(a, b) {
  if (b === 0n) return [a, 1n, 0n];
  const [g, x, y] = egcd(b, a % b);
  return [g, y, x - (a / b) * y];
}

function modInverse(a, m) {
  const [g, x] = egcd(a, m);
  if (g !== 1n) throw new Error("modInverse: não invertível");
  return ((x % m) + m) % m;
}

// cifra bloco de 128 bytes com a chave PÚBLICA (e=65537, n=p*q) — o que o
// cliente 8.60 faz antes de enviar a chave XTEA ao servidor
function rsaEncryptBlock(block, p, q) {
  const n = bigFrom(p) * bigFrom(q);
  const e = 65537n;
  const m = BigInt("0x" + block.toString("hex"));
  const c = modPow(m, e, n);
  return bigTo128(c);
}

function bigTo128(m) {
  let hex = m.toString(16);
  if (hex.length % 2) hex = "0" + hex;
  while (hex.length < 256) hex = "00" + hex;
  return Buffer.from(hex, "hex");
}

function makeRsa(pStr, qStr) {
  const p = pStr || RSA_PRIME1;
  const q = qStr || RSA_PRIME2;
  return {
    // servidor: decifra com d
    decrypt(block) {
      return rsaDecryptBlock(block, p, q);
    },
    // cliente: cifra com e
    encrypt(block) {
      return rsaEncryptBlock(block, p, q);
    },
  };
}

module.exports = {
  xteaEncrypt,
  xteaDecrypt,
  makeRsa,
  rsaEncryptBlock,
  rsaDecryptBlock,
  RSA_MODULUS,
  RSA_PRIME1,
  RSA_PRIME2,
};
