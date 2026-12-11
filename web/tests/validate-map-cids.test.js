#!/usr/bin/env node
"use strict";
const assert=require("node:assert/strict");
const {parseDat}=require("../tools/parse-dat-860.js");
const {parseCidCsv,validateCids}=require("../tools/validate-map-cids.js");
function thing(spriteId,attrs=[]) { const h=Buffer.from([255,1,1,1,1,1,1,1]);const s=Buffer.alloc(4);s.writeUInt32LE(spriteId);return Buffer.concat([Buffer.from(attrs),h,s]); }
const h=Buffer.alloc(12);h.writeUInt32LE(0x12345678);h.writeUInt16LE(101,4);h.writeUInt16LE(1,6);h.writeUInt16LE(1,8);h.writeUInt16LE(1,10);
const dat=Buffer.concat([h,thing(86,[0,110,0]),thing(87),thing(88),thing(89)]);
const parsed=parseDat(dat);
assert.deepEqual(parseCidCsv("cid,nome\n100,ground\n999,missing\n"),[100,999]);
const report=validateCids(parsed,[100,999]);
assert.equal(report.totalUnique,2);
assert.equal(report.validGroundCids,1);
assert.equal(report.invalidCids,1);
assert.equal(report.valid[0].groundSpeed,110);
console.log("validate-map-cids: testes passaram.");
