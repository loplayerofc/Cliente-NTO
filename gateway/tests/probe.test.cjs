const test=require("node:test"),assert=require("node:assert/strict");
const {adler32,challenge}=require("../probe.js");
function packet(){
  const b=Buffer.alloc(14);b.writeUInt16LE(12,0);b.writeUInt16LE(6,6);b[8]=31;
  b.writeUInt32LE(0x1234,9);b[13]=0xf0;
  b.writeUInt32LE(adler32(b.subarray(6)),2);return b;
}
test("challenge validates full frame, even after partial TCP reads",()=>{
 const b=packet();for(let i=0;i<14;i++)assert.equal(challenge(b.subarray(0,i)),"pending");
 assert.equal(challenge(b),"valid");assert.equal(challenge(Buffer.concat([b,Buffer.alloc(20)])),"valid");
});
test("rejects incorrect length, opcode and checksum",()=>{
 for(const i of [0,2,6,8,13]){const b=packet();b[i]^=1;assert.equal(challenge(b),"invalid");}
});
