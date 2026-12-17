"use strict";
// Local diagnostic only. The legacy 8.60 protocol uses raw RSA and XTEA;
// it is not a modern secure authentication transport. Test accounts only.
const textEncoder = new TextEncoder();
const textDecoder = new TextDecoder("utf-8", {fatal:false});
const RSA_BYTES = 128;
function checksum(data) {
  let a=1,b=0;
  for(const x of data){a=(a+x)%65521;b=(b+a)%65521;}
  return ((b<<16)|a)>>>0;
}
function concat(...parts) {
  const data=new Uint8Array(parts.reduce((n,p)=>n+p.length,0));
  let offset=0;
  for(const p of parts){data.set(p,offset);offset+=p.length;}
  return data;
}
function number(value, size) {
  const data=new Uint8Array(size), v=new DataView(data.buffer);
  if(size===1)v.setUint8(0,value);
  else if(size===2)v.setUint16(0,value,true);
  else v.setUint32(0,value,true);
  return data;
}
function string(value) {
  const data=textEncoder.encode(value);
  if(data.length>65535)throw Error("Campo muito longo.");
  return concat(number(data.length,2),data);
}
function parseConstants(source) {
  const match=source.match(/^\s*OTSERV_RSA\s*=\s*("\d+"(?:\s*\.\.\s*"\d+")*)[ \t]*$/m);
  const pic=source.match(/^\s*PIC_SIGNATURE\s*=\s*0x([0-9a-fA-F]{1,8})[ \t]*$/m);
  if(!match||!pic)throw Error("Constantes originais não encontradas.");
  const modulus=BigInt([...match[1].matchAll(/"(\d+)"/g)].map(m=>m[1]).join(""));
  if(modulus.toString(2).length!==1024 || !(modulus&1n))throw Error("Chave pública do cliente incompatível.");
  return {modulus,pic:parseInt(pic[1],16)>>>0};
}
function modPow(base, exponent, modulus) {
  let result=1n;
  while(exponent>0n){if(exponent&1n)result=result*base%modulus;base=base*base%modulus;exponent>>=1n;}
  return result;
}
function rsaBlock(bytes, modulus) {
  if(bytes.length!==RSA_BYTES||bytes[0]!==0)throw Error("Bloco RSA inválido.");
  let value=0n;
  for(const b of bytes)value=(value<<8n)|BigInt(b);
  if(value>=modulus)throw Error("Bloco RSA fora dos limites.");
  value=modPow(value,65537n,modulus);
  const out=new Uint8Array(RSA_BYTES);
  for(let i=out.length-1;i>=0;i--){out[i]=Number(value&255n);value>>=8n;}
  return out;
}
function makeLogin(profile, account, password, random) {
  // Restrict the diagnostic to normal disposable accounts created by seed_test.py.
  if(!/^[A-Za-z0-9]{3,32}$/.test(account)||!/^[!-~]{12,64}$/.test(password))throw Error("Use a conta descartável do roteiro (senha ASCII de 12 a 64 caracteres).");
  const keyBytes=random(new Uint8Array(16));
  const keyView=new DataView(keyBytes.buffer,keyBytes.byteOffset,16);
  const key=Array.from({length:4},(_,i)=>keyView.getUint32(i*4,true));
  const fields=concat(number(0,1),keyBytes,string(account),string(password));
  if(fields.length>RSA_BYTES)throw Error("Conta e senha excedem o tamanho do protocolo.");
  const block=random(new Uint8Array(RSA_BYTES));
  block.set(fields);
  const payload=concat(number(1,1),number(11,2),number(860,2),
    number(profile.dat,4),number(profile.spr,4),number(profile.pic,4),rsaBlock(block,profile.modulus));
  fields.fill(0);block.fill(0);keyBytes.fill(0);
  const body=concat(number(checksum(payload),4),payload);
  return {packet:concat(number(body.length,2),body),key};
}
function decryptXtea(cipher,key) {
  if(!cipher.length||cipher.length%8!==0)throw Error("Tamanho XTEA inválido.");
  const data=Uint8Array.from(cipher), v=new DataView(data.buffer);
  const mix=x=>(((x<<4)^(x>>>5))+x)>>>0;
  for(let i=0;i<data.length;i+=8){
    let a=v.getUint32(i,true), b=v.getUint32(i+4,true), sum=0xC6EF3720;
    for(let round=0;round<32;round++){
      b=(b-(mix(a)^((sum+key[(sum>>>11)&3])>>>0)))>>>0;
      sum=(sum-0x9E3779B9)>>>0;
      a=(a-(mix(b)^((sum+key[sum&3])>>>0)))>>>0;
    }
    v.setUint32(i,a,true);v.setUint32(i+4,b,true);
  }
  return data;
}
function readReply(frame,key) {
  if(frame.length<14)throw Error("Resposta incompleta.");
  const outer=new DataView(frame.buffer,frame.byteOffset,frame.byteLength);
  if(outer.getUint16(0,true)!==frame.length-2||outer.getUint32(2,true)!==checksum(frame.subarray(6)))throw Error("Checksum da resposta inválido.");
  const plain=decryptXtea(frame.subarray(6),key);
  const view=new DataView(plain.buffer,plain.byteOffset,plain.byteLength);
  const end=2+view.getUint16(0,true);let pos=2;
  if(end>plain.length||end<=2)throw Error("Comprimento interno inválido.");
  function need(n){if(pos+n>end)throw Error("Resposta truncada.");}
  function u8(){need(1);return plain[pos++];}
  function u16(){need(2);const v=view.getUint16(pos,true);pos+=2;return v;}
  function str(){const n=u16();need(n);const s=textDecoder.decode(plain.subarray(pos,pos+n));pos+=n;return s;}
  let notice="", characters=null;
  while(pos<end){
    const op=u8();
    if(op===0x0a){const message=str();if(pos!==end)throw Error("Resposta inesperada.");return {kind:"rejected",message};}
    if(op===0x14 && characters===null){notice=str();continue;}
    if(op===0x64 && characters===null){
      const count=u8();characters=[];
      for(let i=0;i<count;i++){
        const name=str(), world=str();
        need(6);pos+=6; // Never use or display the returned IP/port.
        characters.push({name,world});
      }
      u16(); // Premium days (not needed for a connection test).
      if(pos!==end)throw Error("Dados inesperados depois da lista.");
      break;
    }
    throw Error("Opcode de login não reconhecido.");
  }
  return characters===null?{kind:"rejected",message:notice||"O servidor não retornou personagens."}:{kind:"list",characters};
}
async function localProfile(files) {
  const read=(path)=>{
    const matches=Array.from(files).filter(f=>f.webkitRelativePath.endsWith("/"+path));
    if(matches.length!==1)throw Error("Selecione a pasta OtClient 1.7 original.");
    return matches[0];
  };
  const constants=read("modules/gamelib/const.lua"), dat=read("data/things/860/Tibia.dat"), spr=read("data/things/860/Tibia.spr");
  if(constants.size>131072||dat.size!==1400414||spr.size!==177390042)throw Error("Arquivos originais incompletos ou diferentes (SPR LFS não serve).");
  const signature=async f=>new DataView(await f.slice(0,4).arrayBuffer()).getUint32(0,true);
  return {...parseConstants(await constants.text()),dat:await signature(dat),spr:await signature(spr)};
}
if(typeof module!=="undefined")module.exports={checksum,concat,number,string,parseConstants,makeLogin,decryptXtea,readReply};
if(typeof document!=="undefined"){
  const form=document.getElementById("login-form"), status=document.getElementById("status"), list=document.getElementById("characters");
  const submit=document.getElementById("submit"), pass=document.getElementById("password"), account=document.getElementById("account"), files=document.getElementById("files");
  form.addEventListener("submit",async e=>{
    e.preventDefault();
    if(submit.disabled)return;
    status.textContent="Lendo arquivos locais…";status.dataset.result="pending";list.replaceChildren();
    submit.disabled=true;let password=pass.value;pass.value="";let request,ws,timer,finished=false;
    const done=(kind,message,characters=[])=>{
      if(finished)return;
      finished=true;
      clearTimeout(timer);
      status.dataset.result=kind;status.textContent=message;
      for(const c of characters){const li=document.createElement("li");li.textContent=c.name+" — "+c.world;list.append(li);}
      if(request){request.key.fill(0);request.packet.fill(0);}
      if(ws&&ws.readyState<2)ws.close();
      submit.disabled=false;
    };
    try{
      if(location.hostname!=="localhost"||location.protocol!=="http:")throw Error("Diagnóstico disponível somente em localhost.");
      const profile=await localProfile(files.files);
      request=makeLogin(profile,account.value,password,a=>crypto.getRandomValues(a));
      password="";
      const url=new URL("/login",location.href);url.protocol="ws:";
      ws=new WebSocket(url,"binary");ws.binaryType="arraybuffer";
      let bytes=new Uint8Array();
      timer=setTimeout(()=>done("unavailable","Sem resposta do OTX; confira a porta de login."),10000);
      ws.onopen=()=>{status.textContent="Aguardando autenticação do OTX…";ws.send(request.packet);};
      ws.onmessage=event=>{
        try {
          if(!(event.data instanceof ArrayBuffer)||bytes.length+event.data.byteLength>65537)throw Error("Resposta inválida.");
          bytes=concat(bytes,new Uint8Array(event.data));
          if(bytes.length<2)return;
          const expected=2+new DataView(bytes.buffer).getUint16(0,true);
          if(bytes.length<expected)return;
          if(bytes.length!==expected)throw Error("Resposta inesperada.");
          const result=readReply(bytes,request.key);
          if(result.kind==="list")done("list","OTX retornou "+result.characters.length+" personagem(ns). Entrada no mapa ainda não testada.",result.characters);
          else done("rejected","OTX recusou o login: "+result.message);
        }catch(err){done("invalid",err.message);}
      };
      ws.onerror=()=>done("unavailable","Falha de conexão com o gateway.");
      ws.onclose=()=>done("unavailable","OTX encerrou antes de uma resposta válida.");
    }catch(err){password="";done("invalid",err.message);}
  });
}
