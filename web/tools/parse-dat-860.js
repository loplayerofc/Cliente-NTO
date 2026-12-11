#!/usr/bin/env node
"use strict";
// Parser DAT 8.60 estendido: quatro contagens u16, atributos terminados em
// 0xFF, sprite IDs u32. Gera apenas o índice dos itens de chão para o mapa.
const fs = require("node:fs");
const path = require("node:path");
const U16 = new Set([0, 8, 9, 25, 28, 29, 32, 34]);

class Reader {
  constructor(buffer) { this.buffer=buffer; this.offset=0; }
  need(size, label) {
    if (this.offset+size>this.buffer.length)
      throw new Error(`DAT truncado em ${this.offset} ao ler ${label}`);
  }
  u8(label="u8") { this.need(1,label); return this.buffer[this.offset++]; }
  u16(label="u16") {
    this.need(2,label); const value=this.buffer.readUInt16LE(this.offset);
    this.offset+=2; return value;
  }
  u32(label="u32") {
    this.need(4,label); const value=this.buffer.readUInt32LE(this.offset);
    this.offset+=4; return value;
  }
  string(label="string") {
    const length=this.u16(label+" length"); this.need(length,label);
    const value=this.buffer.toString("latin1",this.offset,this.offset+length);
    this.offset+=length; return value;
  }
}

function parseThing(reader, category, id) {
  const flags={};
  let terminated=false;
  for(let n=0;n<255;n++) {
    const attr=reader.u8(`attribute category ${category} id ${id}`);
    if(attr===255) { terminated=true; break; }
    if(U16.has(attr)) flags[attr]=reader.u16(`attribute ${attr} id ${id}`);
    else if(attr===21) flags[attr]={intensity:reader.u16("light intensity"),color:reader.u16("light color")};
    else if(attr===24) flags[attr]={x:reader.u16("displacement x"),y:reader.u16("displacement y")};
    else if(attr===33) flags[attr]={
      category:reader.u16("market category"),tradeAs:reader.u16("market tradeAs"),
      showAs:reader.u16("market showAs"),name:reader.string("market name"),
      restrictVocation:reader.u16("market vocation"),requiredLevel:reader.u16("market level")
    };
    else if(attr>37 && attr<252)
      throw new Error(`Atributo DAT desconhecido ${attr}, categoria ${category}, id ${id}, offset ${reader.offset-1}`);
    else flags[attr]=true;
  }
  if(!terminated) throw new Error(`Atributos sem terminador 0xFF: categoria ${category}, id ${id}`);

  const width=reader.u8("width"), height=reader.u8("height");
  const realSize=(width>1 || height>1) ? reader.u8("realSize") : 32;
  const layers=reader.u8("layers"), patternX=reader.u8("patternX");
  const patternY=reader.u8("patternY"), patternZ=reader.u8("patternZ");
  const phases=reader.u8("animation phases");
  const count=width*height*layers*patternX*patternY*patternZ*phases;
  if(!width || !height || !layers || !patternX || !patternY || !patternZ || !phases || count>4096)
    throw new Error(`Dimensões inválidas na categoria ${category}, id ${id}: ${count} sprites`);
  const sprites=[];
  for(let i=0;i<count;i++) sprites.push(reader.u32("sprite ID u32"));
  return {id,category,width,height,realSize,layers,patternX,patternY,patternZ,phases,flags,sprites};
}

function parseDat(buffer) {
  const reader=new Reader(buffer), signature=reader.u32("signature");
  const counts=[
    reader.u16("item count")+1,reader.u16("creature count")+1,
    reader.u16("effect count")+1,reader.u16("missile count")+1
  ];
  const names=["items","creatures","effects","missiles"];
  const categories={};
  for(let category=0;category<4;category++) {
    const firstId=category===0?100:1, entries=[];
    for(let id=firstId;id<counts[category];id++)
      entries.push(parseThing(reader,category,id));
    categories[names[category]]=entries;
  }
  if(reader.offset!==buffer.length)
    throw new Error(`DAT não consumido integralmente: ${buffer.length-reader.offset} bytes restantes no offset ${reader.offset}`);
  return {format:"tibia-dat-860-extended",signature,counts:Object.fromEntries(names.map((n,i)=>[n,categories[n].length])),categories,bytesRead:reader.offset};
}

function buildGroundIndex(parsed) {
  const items=parsed.categories.items.filter(item=>Object.prototype.hasOwnProperty.call(item.flags,0));
  return {
    format:parsed.format,signature:parsed.signature,sourceVersion:"8.60 extended",
    tileSize:32,groundItemCount:items.length,
    groundItems:items.map(item=>({
      clientId:item.id,spriteIds:item.sprites,width:item.width,height:item.height,
      realSize:item.realSize,layers:item.layers,patternX:item.patternX,
      patternY:item.patternY,patternZ:item.patternZ,phases:item.phases,
      groundSpeed:item.flags[0],notWalkable:!!item.flags[12],
      notPathable:!!item.flags[15],fullGround:!!item.flags[30],
      minimapColor:item.flags[28]===undefined?null:item.flags[28]
    }))
  };
}

function buildObjectIndex(parsed, clientIds) {
  const wanted = new Set((clientIds || []).map(Number));
  const byId = new Map(parsed.categories.items.map(item => [item.id, item]));
  const items = [];
  for (const id of wanted) {
    const item = byId.get(id);
    if (!item) continue;
    items.push({
      clientId: item.id, width: item.width, height: item.height,
      realSize: item.realSize, layers: item.layers,
      patternX: item.patternX, patternY: item.patternY,
      patternZ: item.patternZ, phases: item.phases,
      sprites: item.sprites
    });
  }
  items.sort((a, b) => a.clientId - b.clientId);
  return {
    format: "tibia-dat-860-map-objects",
    signature: parsed.signature,
    sourceVersion: "8.60 extended",
    items,
    missingClientIds: [...wanted].filter(id => !byId.has(id)).sort((a, b) => a - b)
  };
}

function main() {
  const input=process.argv[2]||path.resolve(__dirname,"../../OtClient 1.7/data/things/860/Tibia.dat");
  const output=process.argv[3]||path.resolve(__dirname,"../idle/data/dat-860-index.json");
  const objectsOutput=process.argv[4];
  const idsInput=process.argv[5];
  const parsed=parseDat(fs.readFileSync(input)), index=buildGroundIndex(parsed);
  fs.mkdirSync(path.dirname(output),{recursive:true});
  fs.writeFileSync(output,JSON.stringify(index));
  if (objectsOutput && idsInput) {
    const clientIds=JSON.parse(fs.readFileSync(idsInput,"utf8"));
    const objectIndex=buildObjectIndex(parsed,clientIds);
    fs.writeFileSync(objectsOutput,JSON.stringify(objectIndex));
  }
  console.log(JSON.stringify({
    signature:"0x"+parsed.signature.toString(16).padStart(8,"0"),
    counts:parsed.counts,bytesRead:parsed.bytesRead,
    groundItems:index.groundItemCount,output
  },null,2));
}
if(require.main===module) main();
module.exports={parseDat,buildGroundIndex,buildObjectIndex};
