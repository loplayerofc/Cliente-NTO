"use strict";
// The original OTX ProtocolGame::onConnect sends a two-byte outer size,
// Adler-32, then length=6, opcode=0x1f and five challenge bytes.
function adler32(bytes) {
  let a=1, b=0;
  for (const byte of bytes) { a=(a+byte)%65521; b=(b+a)%65521; }
  return ((b<<16)|a)>>>0;
}
function challenge(bytes) {
  if (bytes.length<2) return "pending";
  const v=new DataView(bytes.buffer,bytes.byteOffset,bytes.byteLength);
  if(v.getUint16(0,true)!==12)return "invalid";
  if(bytes.length<14)return "pending";
  return v.getUint16(6,true)===6 && bytes[8]===0x1f &&
    v.getUint32(2,true)===adler32(bytes.subarray(6,14)) ? "valid":"invalid";
}
if(typeof module!=="undefined")module.exports={adler32,challenge};
if(typeof document!=="undefined"){
  const button=document.getElementById("connect"), status=document.getElementById("status");
  button.addEventListener("click",()=>{
    button.disabled=true;status.textContent="Conectando ao gateway…";status.dataset.result="pending";
    const url=new URL("/game",location.href);url.protocol=location.protocol==="https:"?"wss:":"ws:";
    const ws=new WebSocket(url);ws.binaryType="arraybuffer";
    let finished=false, bytes=new Uint8Array(0);
    const finish=(result,message)=>{
      if(finished)return;
      finished=true;clearTimeout(timer);status.dataset.result=result;status.textContent=message;
      button.disabled=false;if(ws.readyState<2)ws.close();
    };
    const timer=setTimeout(()=>finish("timeout","Tempo esgotado. Confira se o OTX está iniciado na porta de jogo."),7000);
    ws.onopen=()=>{ if(!finished)status.textContent="Gateway conectado. Aguardando challenge do OTX…"; };
    ws.onmessage=event=>{
      if(finished)return;
      if(!(event.data instanceof ArrayBuffer))return finish("invalid","Resposta não binária.");
      const data=new Uint8Array(event.data);
      const next=new Uint8Array(Math.min(14,bytes.length+data.length));
      next.set(bytes.subarray(0,next.length));next.set(data.subarray(0,next.length-bytes.length),bytes.length);bytes=next;
      const result=challenge(bytes);
      if(result==="valid")finish("valid","Challenge WONSR válido. Transporte navegador ↔ OTX confirmado; login ainda não testado.");
      if(result==="invalid")finish("invalid","O servidor respondeu, mas o pacote não corresponde ao challenge WONSR esperado.");
    };
    ws.onerror=()=>finish("unavailable","Não foi possível abrir o WebSocket local.");
    ws.onclose=()=>finish("unavailable","OTX não respondeu. Verifique a inicialização e a porta de jogo.");
  });
}
