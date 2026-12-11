#!/usr/bin/env node
"use strict";
const assert=require("node:assert/strict");
const {parseDat,buildGroundIndex}=require("../tools/parse-dat-860.js");

function thing(spriteId, attrs=[]) {
  const a=Buffer.from(attrs);
  const head=Buffer.from([255,1,1,1,1,1,1,1]);
  const sprite=Buffer.alloc(4); sprite.writeUInt32LE(spriteId);
  return Buffer.concat([a,head,sprite]);
}
function fixture() {
  const header=Buffer.alloc(12);
  header.writeUInt32LE(0x4c2c7993,0);
  header.writeUInt16LE(1,4); // 2 item slots: ids 100,101
  header.writeUInt16LE(1,6); // one creature
  header.writeUInt16LE(1,8); // one effect
  header.writeUInt16LE(1,10); // one missile
  const ground=Buffer.from([0,110,0,255]); // ground speed 110
  return Buffer.concat([
    header,thing(86,Array.from(ground)),thing(87),
    thing(88),thing(89),thing(90)
  ]);
}
const parsed=parseDat(fixture());
assert.equal(parsed.signature,0x4c2c7993);
assert.deepEqual(parsed.counts,{items:2,creatures:1,effects:1,missiles:1});
assert.equal(parsed.bytesRead,fixture().length);
const index=buildGroundIndex(parsed);
assert.equal(index.groundItemCount,1);
assert.equal(index.groundItems[0].clientId,100);
assert.equal(index.groundItems[0].groundSpeed,110);
assert.deepEqual(index.groundItems[0].spriteIds,[86]);
assert.throws(()=>parseDat(fixture().subarray(0,fixture().length-1)),/truncado/);
console.log("parse-dat-860: 4 testes/asserções principais passaram.");
