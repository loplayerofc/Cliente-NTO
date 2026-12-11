#!/usr/bin/env node
"use strict";
const assert=require("node:assert/strict");
const {parseDat,buildGroundIndex,buildObjectIndex}=require("../tools/parse-dat-860.js");

function thing(spriteId, attrs=[]) {
  const header=Buffer.from([255,1,1,1,1,1,1,1]);
  const sprite=Buffer.alloc(4); sprite.writeUInt32LE(spriteId);
  return Buffer.concat([Buffer.from(attrs),header,sprite]);
}
function fixture() {
  const header=Buffer.alloc(12);
  header.writeUInt32LE(0x4c2c7993,0);
  header.writeUInt16LE(100,4); // 1 item at clientId 100 (count stores max slot)
  header.writeUInt16LE(1,6);
  header.writeUInt16LE(1,8);
  header.writeUInt16LE(1,10);
  return Buffer.concat([
    header,
    thing(86,[0,110,0]), // Ground attribute + speed 110
    thing(88),thing(89),thing(90)
  ]);
}
const data=fixture();
const parsed=parseDat(data);
assert.equal(parsed.signature,0x4c2c7993);
assert.deepEqual(parsed.counts,{items:1,creatures:1,effects:1,missiles:1});
assert.equal(parsed.bytesRead,data.length);
const index=buildGroundIndex(parsed);
assert.equal(index.groundItemCount,1);
assert.equal(index.groundItems[0].clientId,100);
assert.equal(index.groundItems[0].groundSpeed,110);
assert.deepEqual(index.groundItems[0].spriteIds,[86]);
const objects=buildObjectIndex(parsed,[100,101]);
assert.equal(objects.items.length,1);
assert.equal(objects.items[0].clientId,100);
assert.deepEqual(objects.items[0].sprites,[86]);
assert.deepEqual(objects.missingClientIds,[101]);
assert.throws(()=>parseDat(data.subarray(0,data.length-1)),/truncado/);
console.log("parse-dat-860: testes passaram.");
