"use strict";
// ============================================================
//  OTConnection — cliente TCP do protocolo OT 8.60
//  - handshake RSA + XTEA (idêntico ao OtClient/TFS)
//  - enquadramento de pacotes com checksum Adler-32
//  - reconexão/erros
// ============================================================
const net = require("net");
const { xteaEncrypt, xteaDecrypt, makeRsa } = require("./crypto");

const CHECKSUM_LENGTH = 4;
const HEADER_LENGTH = 2;

function adler32(buf) {
  let a = 1, b = 0;
  for (let i = 0; i < buf.length; i++) {
    a = (a + buf[i]) % 65521;
    b = (b + a) % 65521;
  }
  return ((b << 16) | a) >>> 0;
}

class OTConnection {
  /**
   * @param {object} opts { host, port, rsaP, rsaQ, onPacket(opcode,body), onError(err), onClose() }
   */
  constructor(opts) {
    this.opts = opts;
    this.socket = null;
    this.recvBuffer = Buffer.alloc(0);
    this.xteaKey = null;
    this.connected = false;
    this.rsa = makeRsa(opts.rsaP, opts.rsaQ);
    this.checksumEnabled = false;
    this.closed = false;
  }

  connect() {
    return new Promise((resolve, reject) => {
      this.socket = net.createConnection({ host: this.opts.host, port: this.opts.port }, () => {
        this.connected = true;
        resolve();
      });
      this.socket.setNoDelay(true);
      this.socket.on("data", (d) => this._onData(d));
      this.socket.on("error", (e) => {
        if (!this.closed && this.opts.onError) this.opts.onError(e);
        if (!this.connected) reject(e);
      });
      this.socket.on("close", () => {
        this.closed = true;
        this.connected = false;
        if (this.opts.onClose) this.opts.onClose();
      });
      this.socket.setTimeout(15000, () => {
        if (!this.connected) reject(new Error("timeout de conexão"));
      });
    });
  }

  /** Pacote CRU (sem criptografia) — usado no primeiro pacote de login */
  sendRaw(buf) {
    this.socket.write(buf);
  }

  /**
   * Pacote criptografado (XTEA), idêntico a OutputMessage::addCryptoHeader:
   *   [u16 tamanho = 6 + len(encriptado)]
   *   [u32 adler32(encriptado)]   <- o checksum NÃO é criptografado
   *   [payload criptografado (8 bytes padding)]
   *
   * No sentido cliente->servidor (src/connection.cpp), o checksum é enviado
   * em claro antes do bloco criptografado.
   */
  send(buf) {
    if (!this.checksumEnabled || !this.xteaKey) {
      const header = Buffer.alloc(2);
      header.writeUInt16LE(buf.length);
      this.socket.write(Buffer.concat([header, buf]));
      return;
    }
    // corpo = payload + padding até múltiplo de 8 (o header interno de 2 bytes
    // com o tamanho vai DENTRO do bloco criptografado)
    let body = Buffer.alloc(2 + buf.length);
    body.writeUInt16LE(buf.length, 0); // o servidor sobrescreve com setLength
    buf.copy(body, 2);
    const pad = body.length % 8;
    if (pad !== 0) {
      const p = Buffer.alloc(body.length + (8 - pad));
      body.copy(p);
      body = p;
    }
    const encrypted = xteaEncrypt(Buffer.from(body), this.xteaKey);
    const checksum = adler32(encrypted);
    const checksumBuf = Buffer.alloc(4);
    checksumBuf.writeUInt32LE(checksum);
    const header = Buffer.alloc(2);
    header.writeUInt16LE(encrypted.length + 4);
    this.socket.write(Buffer.concat([header, checksumBuf, encrypted]));
  }

  _onData(data) {
    this.recvBuffer = Buffer.concat([this.recvBuffer, data]);
    while (this.recvBuffer.length >= 2) {
      const size = this.recvBuffer.readUInt16LE(0);
      // cabeçalho inválido = fluxo corrompido (a conexão precisa ser refeita)
      if (size < 1) {
        this.recvBuffer = this.recvBuffer.subarray(2);
        continue;
      }
      if (this.recvBuffer.length < size + 2) return; // espera mais dados
      const body = this.recvBuffer.subarray(2, 2 + size);
      this.recvBuffer = this.recvBuffer.subarray(2 + size);
      this._handlePacket(Buffer.from(body));
    }
  }

  _handlePacket(body) {
    // pacote pós-XTEA (servidor -> cliente): [checksum 4][payload encriptado]
    if (this.xteaKey) {
      if (body.length < 5) return;
      const payload = body.subarray(4); // descarta o checksum em claro
      const decrypted = xteaDecrypt(payload, this.xteaKey);
      if (!decrypted || decrypted.length === 0) return;
      const opcode = decrypted[0];
      if (this.opts.onPacket) this.opts.onPacket(opcode, decrypted.subarray(1));
      return;
    }
    const opcode = body[0];
    if (this.opts.onPacket) this.opts.onPacket(opcode, body.subarray(1));
  }

  close() {
    this.closed = true;
    if (this.socket) this.socket.destroy();
  }
}

module.exports = { OTConnection, adler32 };
