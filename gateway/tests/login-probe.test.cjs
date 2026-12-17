"use strict";
const test=require("node:test"), assert=require("node:assert/strict"), crypto=require("node:crypto");
const p=require("../login-probe.js");
const {fixture,response}=require("./login-fixture.cjs");
test("original 860 login frame and RSA encrypted credentials decoded independently",()=>{
  const {privateKey,profile}=fixture();
  const account="Fixture"+crypto.randomBytes(4).toString("hex"),password=crypto.randomBytes(12).toString("hex");
  const {packet,key}=p.makeLogin(profile,account,password,a=>crypto.randomFillSync(a));
  const b=Buffer.from(packet);
  assert.equal(b.length,151);
  assert.equal(b.readUInt16LE(0),149);
  assert.equal(b.readUInt32LE(2),p.checksum(b.subarray(6)));
  assert.equal(b[6],1);assert.equal(b.readUInt16LE(7),11);assert.equal(b.readUInt16LE(9),860);
  assert.deepEqual([b.readUInt32LE(11),b.readUInt32LE(15),b.readUInt32LE(19)],[123,456,789]);
  const clear=crypto.privateDecrypt({key:privateKey,padding:crypto.constants.RSA_NO_PADDING},b.subarray(23));
  assert.equal(clear[0],0);
  assert.deepEqual([0,1,2,3].map(i=>clear.readUInt32LE(1+i*4)),key);
  let offset=17;
  const str=()=>{const n=clear.readUInt16LE(offset);offset+=2;const value=clear.toString("ascii",offset,offset+n);offset+=n;return value;};
  assert.equal(str(),account);assert.equal(str(),password);
  assert.equal(b.includes(Buffer.from(password)),false);
  assert.throws(()=>p.makeLogin(profile,"",password,a=>crypto.randomFillSync(a)));
});
test("XTEA and character list, rejection, unknown/truncated and tampered frames",()=>{
  const key=[1,2,3,4];
  const payload=p.concat(p.number(0x14,1),p.string("MOTD"),p.number(0x64,1),p.number(1,1),
    p.string("Ninja Teste"),p.string("WONSR"),new Uint8Array(6),p.number(0,2));
  const frame=response(payload,key);
  assert.deepEqual(p.readReply(Buffer.from(frame),key),{kind:"list",characters:[{name:"Ninja Teste",world:"WONSR"}]});
  assert.deepEqual(p.readReply(frame,key),{kind:"list",characters:[{name:"Ninja Teste",world:"WONSR"}]});
  assert.deepEqual(p.readReply(response(p.concat(p.number(0x0a,1),p.string("Recusado")),key),key),{kind:"rejected",message:"Recusado"});
  assert.equal(p.readReply(response(p.concat(p.number(0x14,1),p.string("Versao")),key),key).kind,"rejected");
  const tampered=frame.slice();tampered[tampered.length-1]^=1;assert.throws(()=>p.readReply(tampered,key),/Checksum/);
  assert.throws(()=>p.readReply(response(Uint8Array.of(0x64,1,20,0),key),key),/truncada/);
  assert.throws(()=>p.readReply(response(Uint8Array.of(0xff),key),key),/Opcode/);
});
test("constants use local public modulus, not private material",()=>{
  const {profile}=fixture(),n=profile.modulus.toString();
  const source='OTSERV_RSA = "'+n.slice(0,60)+'" ..\n "'+n.slice(60)+'"\nPIC_SIGNATURE = 0x1234\n';
  assert.deepEqual(p.parseConstants(source),{modulus:profile.modulus,pic:0x1234});
  assert.throws(()=>p.parseConstants("invalid"),/Constantes/);
});
