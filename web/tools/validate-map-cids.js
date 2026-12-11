#!/usr/bin/env node
"use strict";
// Cruza os CIDs usados pelo mapa com as definições Ground do DAT 8.60.
const fs=require("node:fs");
const path=require("node:path");
const {parseDat}=require("./parse-dat-860.js");

function parseCidCsv(csv) {
  const lines=csv.replace(/^\uFEFF/,"").split(/\r?\n/).filter(Boolean);
  if(!lines.length) return [];
  const header=lines[0].split(",");
  const cidColumn=header.indexOf("cid");
  if(cidColumn<0) throw new Error("CSV não possui coluna cid");
  return lines.slice(1).map(line=>line.split(",")[cidColumn]).filter(Boolean).map(Number)
    .filter(Number.isInteger);
}
function validateCids(parsed,cids) {
  const items=parsed.categories.items;
  const seen=new Set(), valid=[], invalid=[], notGround=[];
  for(const cid of cids) {
    if(seen.has(cid)) continue;
    seen.add(cid);
    const itemId=cid-100;
    const item=itemId>=0?items[itemId]:null;
    if(!item || item.id!==cid) { invalid.push({clientId:cid,reason:"fora do intervalo do DAT"}); continue; }
    if(!Object.prototype.hasOwnProperty.call(item.flags,0)) {
      notGround.push({clientId:cid,reason:"item existe, mas não possui atributo Ground"}); continue;
    }
    valid.push({
      clientId:cid,spriteIds:item.sprites,width:item.width,height:item.height,
      layers:item.layers,patternX:item.patternX,patternY:item.patternY,
      patternZ:item.patternZ,phases:item.phases,groundSpeed:item.flags[0],
      notWalkable:!!item.flags[12],notPathable:!!item.flags[15],
      fullGround:!!item.flags[30]
    });
  }
  return {format:"map-cid-dat-validation-v1",totalUnique:seen.size,
    validGroundCids:valid.length,invalidCids:invalid.length,nonGroundCids:notGround.length,
    valid,invalid,notGround};
}
function main() {
  const root=path.resolve(__dirname,"../..");
  const datPath=process.argv[2]||path.join(root,"OtClient 1.7/data/things/860/Tibia.dat");
  const csvPath=process.argv[3]||path.join(root,"web/idle/data/tiles-cid-lista.csv");
  const outPath=process.argv[4]||path.join(root,"web/idle/data/map-cid-dat-validation.json");
  const parsed=parseDat(fs.readFileSync(datPath));
  const report=validateCids(parsed,parseCidCsv(fs.readFileSync(csvPath,"utf8")));
  fs.mkdirSync(path.dirname(outPath),{recursive:true});
  fs.writeFileSync(outPath,JSON.stringify(report));
  console.log(JSON.stringify({totalUnique:report.totalUnique,validGroundCids:report.validGroundCids,
    invalidCids:report.invalidCids,nonGroundCids:report.nonGroundCids,output:outPath},null,2));
}
if(require.main===module) main();
module.exports={parseCidCsv,validateCids};
