"use strict";
// ============================================================
//  Leitor/escritor do protocolo OT 8.60 (NetworkMessage)
//  Referência: src/networkmessage.{h,cpp} e src/protocolgame.cpp
// ============================================================
class Reader {
  constructor(buf) {
    this.buf = buf;
    this.pos = 0;
  }
  remaining() { return this.buf.length - this.pos; }
  u8() { const v = this.buf.readUInt8(this.pos); this.pos += 1; return v; }
  u16() { const v = this.buf.readUInt16LE(this.pos); this.pos += 2; return v; }
  u32() { const v = this.buf.readUInt32LE(this.pos); this.pos += 4; return v; }
  string() {
    const len = this.u16();
    const s = this.buf.toString("latin1", this.pos, this.pos + len);
    this.pos += len;
    return s;
  }
  bytes(n) {
    const b = this.buf.subarray(this.pos, this.pos + n);
    this.pos += n;
    return b;
  }
  position() {
    const x = this.u16(), y = this.u16(), z = this.u8();
    return { x, y, z };
  }
}

class Writer {
  constructor() {
    this.chunks = [];
  }
  u8(v) { const b = Buffer.alloc(1); b.writeUInt8(v & 0xff); this.chunks.push(b); return this; }
  byte(v) { return this.u8(v); }
  u16(v) { const b = Buffer.alloc(2); b.writeUInt16LE(v & 0xffff); this.chunks.push(b); return this; }
  u32(v) { const b = Buffer.alloc(4); b.writeUInt32LE(v >>> 0); this.chunks.push(b); return this; }
  string(s) {
    const b = Buffer.from(s, "latin1");
    this.u16(b.length);
    this.chunks.push(b);
    return this;
  }
  raw(b) { this.chunks.push(Buffer.from(b)); return this; }
  position(p) { return this.u16(p.x).u16(p.y).u8(p.z); }
  build() { return Buffer.concat(this.chunks); }
  get length() { return this.chunks.reduce((a, c) => a + c.length, 0); }
}

// ------------------------------------------------------------
// ProtocolGame — parse de pacotes do servidor (opcode -> JSON)
// ------------------------------------------------------------
const OUTGOING_NAMES = {
  0x0a: "selfAppear",
  0x14: "loginError",
  0x15: "fyiBox",
  0x1e: "ping",
  0x1f: "challenge",
  0x28: "reLoginWindow",
  0x64: "mapDescription",
  0x65: "walkNorth",
  0x66: "walkEast",
  0x67: "walkSouth",
  0x68: "walkWest",
  0x69: "updateTile",
  0x6a: "tileAdd",
  0x6b: "tileUpdate",
  0x6c: "tileRemove",
  0x6d: "creatureMove",
  0x6e: "openContainer",
  0x6f: "closeContainer",
  0x70: "containerAdd",
  0x71: "containerUpdate",
  0x72: "containerRemove",
  0x78: "inventorySet",
  0x79: "inventoryRemove",
  0x7a: "shopOpen",
  0x7b: "shopGoods",
  0x7c: "shopClose",
  0x82: "worldLight",
  0x83: "magicEffect",
  0x84: "animatedText",
  0x85: "distanceShoot",
  0x86: "creatureSquare",
  0x8d: "creatureLight",
  0x8e: "creatureOutfit",
  0x8f: "changeSpeed",
  0x90: "creatureSkull",
  0x91: "creatureShield",
  0x92: "creatureWalkthrough",
  0xa0: "playerStats",
  0xa1: "playerSkills",
  0xa2: "icons",
  0xa3: "cancelTarget",
  0xaa: "creatureSay",
  0xab: "channelsDialog",
  0xac: "channelOpen",
  0xad: "openPrivateChannel",
  0xae: "ruleViolationsChannel",
  0xb0: "ruleViolationCancel",
  0xb1: "lockRuleViolation",
  0xb2: "createPrivateChannel",
  0xb3: "closePrivateChannel",
  0xb4: "textWindow",
  0xb5: "cancelWalk",
  0xc8: "outfitWindow",
  0xd2: "vipAdd",
  0xd3: "vipLogin",
  0xd4: "vipLogout",
  0xdc: "tutorial",
  0xdd: "addMarker",
  0xe7: "violationWindow",
  0xf0: "quests",
  0xf1: "questInfo",
};

// Tipos de fala (MessageClasses 8.60)
const SPEAK_TYPES = {
  1: "say", 2: "whisper", 3: "yell", 4: "private", 5: "channel",
  6: "privateRed", 7: "privatePlayer", 8: "channelManagement",
  9: "gmonPrivate", 10: "gmonSay", 11: "gmonYell", 12: "gmonChannel",
  13: "monsterSay", 14: "monsterYell", 15: "warning", 16: "game",
  17: "look", 18: "spell", 19: "barkLow", 20: "barkLoud", 21: "report",
};

function parseServerPacket(opcode, body) {
  const r = new Reader(body);
  const pkt = { op: opcode, type: OUTGOING_NAMES[opcode] || "unknown_" + opcode.toString(16) };
  try {
    switch (opcode) {
      case 0x14:
        pkt.message = r.string();
        break;
      case 0x15:
        pkt.message = r.string();
        break;
      case 0x1e:
        break;
      case 0x1f:
        pkt.timestamp = r.u32();
        pkt.random = r.u8();
        break;
      case 0x0a: // self appear: id, client version, canReportBugs, map, inventário, stats...
        pkt.creatureId = r.u32();
        pkt.clientVersion = r.u16();
        // o restante (mapa, inventário, stats) é interpretado pelo parser de
        // mapa do cliente web; por ora expomos o hex para debug
        pkt.rawHex = body.toString("hex");
        break;
      case 0x64:
        pkt.rawHex = body.toString("hex");
        break;
      case 0xa0: { // player stats
        pkt.hp = r.u16(); pkt.hpMax = r.u16();
        pkt.freeCap = r.u32() / 100;
        pkt.xp = r.u32();
        pkt.level = r.u16();
        pkt.levelPercent = r.u8();
        pkt.mp = r.u16(); pkt.mpMax = r.u16();
        pkt.magicLevel = r.u8(); pkt.magicPercent = r.u8();
        pkt.soul = r.u8();
        pkt.stamina = r.u16();
        break;
      }
      case 0xa1: {
        pkt.skills = {};
        const names = ["fist", "club", "sword", "axe", "distance", "shielding", "fishing"];
        for (let i = 0; i < 7; i++) {
          pkt.skills[names[i]] = { level: r.u8(), percent: r.u8() };
        }
        break;
      }
      case 0x82:
        pkt.level = r.u8();
        pkt.color = r.u8();
        break;
      case 0xaa: { // creatureSay
        pkt.statementId = r.u32();
        pkt.name = r.string();
        pkt.level = r.u16();
        pkt.speakType = r.u8();
        pkt.speakTypeName = SPEAK_TYPES[pkt.speakType] || "say";
        pkt.pos = r.position();
        pkt.text = r.string();
        break;
      }
      case 0xb5:
        pkt.pos = r.position();
        break;
      default:
        pkt.rawHex = body.toString("hex");
    }
  } catch (e) {
    pkt.parseError = e.message;
  }
  return pkt;
}

// ------------------------------------------------------------
// Pacotes cliente -> servidor (ProtocolGame 8.60)
// ------------------------------------------------------------
const ClientPackets = {
  walkNorth: () => Buffer.from([0x65, 0x01]),
  walkEast: () => Buffer.from([0x66, 0x01]),
  walkSouth: () => Buffer.from([0x67, 0x01]),
  walkWest: () => Buffer.from([0x68, 0x01]),
  walkNortheast: () => Buffer.from([0x6a, 0x01]),
  walkSoutheast: () => Buffer.from([0x6b, 0x01]),
  walkSouthwest: () => Buffer.from([0x6c, 0x01]),
  walkNorthwest: () => Buffer.from([0x6d, 0x01]),
  stopAutoWalk: () => Buffer.from([0x69, 0x00]),
  say(text, type = 1) {
    const w = new Writer();
    w.u8(0x96).u8(type).string(text);
    return w.build();
  },
  turn(dir) {
    const map = { north: 0x6f, east: 0x70, south: 0x71, west: 0x72 };
    return Buffer.from([map[dir] || 0x71, 0x01]);
  },
  ping: () => Buffer.from([0x1e]),
  logout: () => Buffer.from([0x14]),
  attack(id) {
    const w = new Writer();
    w.u8(0x84); // battle window / attack
    w.u32(id);
    return w.build();
  },
  cancelAttack: () => Buffer.from([0xa1, 0x01]),
  lookAt(pos, stackpos = 0) {
    const w = new Writer();
    w.u8(0x8c).position(pos).u8(stackpos);
    return w.build();
  },
  lookInBattleList(id) {
    const w = new Writer();
    w.u8(0x8d).u32(id);
    return w.build();
  },
  fightModes(fight = 1, chase = 0, secure = 0) {
    return Buffer.from([0xa0, fight, chase, secure]);
  },
  getChannels: () => Buffer.from([0x97]),
  openChannel(id) {
    const w = new Writer();
    w.u8(0x98).u16(id);
    return w.build();
  },
  requestQuestList: () => Buffer.from([0xf0]),
};

module.exports = { Reader, Writer, parseServerPacket, ClientPackets, OUTGOING_NAMES, SPEAK_TYPES };
