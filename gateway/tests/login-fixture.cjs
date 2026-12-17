"use strict";
const crypto=require("node:crypto");
const p=require("../login-probe.js");
function fixture() {
  const {publicKey,privateKey}=crypto.generateKeyPairSync("rsa",{modulusLength:1024,publicExponent:65537});
  const modulus=BigInt("0x"+Buffer.from(publicKey.export({format:"jwk"}).n,"base64url").toString("hex"));
  return {publicKey,privateKey,profile:{modulus,dat:123,spr:456,pic:789}};
}
function encrypt(data,key){
  const out=Buffer.from(data);
  for(let pos=0;pos<out.length;pos+=8){
    let v0=out.readUInt32LE(pos),v1=out.readUInt32LE(pos+4),sum=0;
    for(let i=0;i<32;i++){
      v0=(v0+((((v1<<4)^(v1>>>5))+v1)^(sum+key[sum&3])))>>>0;
      sum=(sum+0x9E3779B9)>>>0;
      v1=(v1+((((v0<<4)^(v0>>>5))+v0)^(sum+key[(sum>>>11)&3])))>>>0;
    }
    out.writeUInt32LE(v0,pos);out.writeUInt32LE(v1,pos+4);
  }
  return out;
}
function response(payload,key){
  const clear=Buffer.alloc(Math.ceil((2+payload.length)/8)*8);
  clear.writeUInt16LE(payload.length);Buffer.from(payload).copy(clear,2);
  const cipher=encrypt(clear,key);
  return p.concat(p.number(cipher.length+4,2),p.number(p.checksum(cipher),4),cipher);
}
module.exports={fixture,encrypt,response};
