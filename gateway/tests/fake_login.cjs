"use strict";
// TCP fixture, not the WONSR executable. Dynamically generated keys/accounts only.
const fs=require("node:fs"),path=require("node:path"),net=require("node:net"),crypto=require("node:crypto");
const p=require("../login-probe.js");
const {fixture,response}=require("./login-fixture.cjs");
const {privateKey,profile}=fixture();
const root=process.argv[2];
if(!root)throw Error("Fixture work directory required");
const client=path.join(root,"OtClientFixture"),things=path.join(client,"data/things/860"),modules=path.join(client,"modules/gamelib");
fs.mkdirSync(things,{recursive:true});fs.mkdirSync(modules,{recursive:true});
for(const [name,signature,size] of [["Tibia.dat",profile.dat,1400414],["Tibia.spr",profile.spr,177390042]]){
  const file=path.join(things,name);
  fs.writeFileSync(file,p.number(signature,4));fs.truncateSync(file,size);
}
fs.writeFileSync(path.join(modules,"const.lua"),'OTSERV_RSA = "'+profile.modulus+'"\nPIC_SIGNATURE = 0x'+profile.pic.toString(16)+'\n');
const account="Fixture"+crypto.randomBytes(4).toString("hex"),password=crypto.randomBytes(12).toString("hex"),rejected=crypto.randomBytes(12).toString("hex");
const server=net.createServer(socket=>{
  let bytes=Buffer.alloc(0),finished=false;
  socket.setTimeout(10000,()=>socket.destroy());
  socket.on("error",()=>{});
  socket.on("data",chunk=>{
    if(finished)return;
    bytes=Buffer.concat([bytes,chunk]);
    if(bytes.length<151)return;
    finished=true;
    try{
      if(bytes.length!==151||bytes.readUInt16LE(0)!==149||bytes.readUInt32LE(2)!==p.checksum(bytes.subarray(6))||
          bytes[6]!==1||bytes.readUInt16LE(9)!==860||bytes.readUInt32LE(11)!==profile.dat||
          bytes.readUInt32LE(15)!==profile.spr||bytes.readUInt32LE(19)!==profile.pic)throw Error("invalid fixture login frame");
      const clear=crypto.privateDecrypt({key:privateKey,padding:crypto.constants.RSA_NO_PADDING},bytes.subarray(23));
      if(clear[0]!==0)throw Error("RSA prefix");
      const key=[0,1,2,3].map(i=>clear.readUInt32LE(1+i*4));
      let offset=17;
      const str=()=>{const n=clear.readUInt16LE(offset);offset+=2;if(offset+n>128)throw Error("truncated");const value=clear.toString("ascii",offset,offset+n);offset+=n;return value;};
      const valid=str()===account && str()===password;
      const payload=valid?p.concat(p.number(0x14,1),p.string("Synthetic fixture"),p.number(0x64,1),p.number(1,1),
        p.string("Ninja Fixture"),p.string("Synthetic"),new Uint8Array(6),p.number(0,2)):
        p.concat(p.number(0x0a,1),p.string("Credencial de teste recusada"));
      const frame=response(payload,key);clear.fill(0);key.fill(0);
      socket.write(frame.subarray(0,5));
      setTimeout(()=>socket.end(frame.subarray(5)),20);
    }catch{socket.destroy();}
  });
});
server.listen(17171,"127.0.0.1",()=>fs.writeFileSync(path.join(root,"fixture-meta.json"),JSON.stringify({client,account,password,rejected}),{mode:0o600}));
