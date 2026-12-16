"use strict";
const test=require("node:test"),assert=require("node:assert/strict");
const EA=require("../idle/js/entity-art");
const catalog=require("../idle/data/personagem/catalogo.json");
const spawns=require("../idle/data/world/spawns.json");
const defaultChar={rank:"aluno",hairStyle:"curto",hairColor:0,eyeStyle:"normal",eyeColor:0,addons:[]};
function raster(look,direction="south",action="idle",frame=0){
 const calls=[],ctx={fillStyle:"",fillRect(x,y,w,h){calls.push([x,y,w,h,this.fillStyle]);}};
 EA.draw(ctx,look,{direction,action,frame},0,0,48);
 return calls;
}
test("cada sprite dos spawns e do ninja cabe no quadro em direções e ações",()=>{
 const looks=[...["boss:granito","boss:brasa","boss:tempestade"].map(id=>EA.creatureAppearance(id,false)),...new Map(spawns.map(r=>[r[0]+r[1],EA.creatureAppearance(r[1],r[0]==="npc")])).values(),
  ...Object.keys(catalog.corpos).flatMap(rank=>catalog.cabelos.map(h=>EA.playerAppearance({...defaultChar,rank,hairStyle:h.id,addons:[1,2]},catalog)))];
 for(const look of looks)for(const dir of EA.directions)for(const action of ["idle","walk","attack"])for(const frame of [0,1,2]){
  for(const [x,y,w,h] of raster(look,dir,action,frame))assert.ok([x,y,w,h].every(Number.isInteger)&&w>0&&h>0&&x>=0&&y>=0&&x+w<=48&&y+h<=48,JSON.stringify({look,dir,action,frame,x,y,w,h}));
 }
});
test("criatura por espécie e NPC com identidade visual própria e determinismo",()=>{
 const examples=["mouse","wolf","icewolf","wonsr:Bear","wonsr:Tiger","wonsr:Snake","wonsr:Insect","wonsr:Fish","wonsr:Frost Dragon","wonsr:Zombie Cidada","boxer","samurai"];
 const frames=examples.map(id=>JSON.stringify(raster(EA.creatureAppearance(id,false))));
 assert.equal(new Set(frames).size,examples.length);
 assert.deepEqual(EA.creatureAppearance("wonsr:Ice Wolf",false),EA.creatureAppearance("wonsr:Ice Wolf",false));
 assert.notDeepEqual(raster(EA.creatureAppearance("[Konoha]Cadastro",true)),raster(EA.creatureAppearance("Cidada Maila",true)));
});
test("aparência preserva as opções do catálogo da criação e do save",()=>{
 const base=EA.playerAppearance(defaultChar,catalog), original=raster(base);
 for(const patch of [{hairStyle:"longo"},{hairStyle:"espetado"},{hairColor:3},{eyeStyle:"afiado"},{eyeColor:3},{addons:[1]},{addons:[2]},{rank:"genin"}]){
  assert.notDeepEqual(raster(EA.playerAppearance({...defaultChar,...patch},catalog)),original);
 }
 assert.equal(EA.playerAppearance({rank:"aluno"},catalog).hair,catalog.coresCabelo[0]);
});
test("quatro direções, caminhada e golpe produzem quadros distintos",()=>{
 const look=EA.playerAppearance(defaultChar,catalog);
 assert.equal(new Set(EA.directions.map(d=>JSON.stringify(raster(look,d)))).size,4);
 for(const dir of EA.directions) {
  assert.notDeepEqual(raster(look,dir,"walk",0),raster(look,dir,"walk",1));
  assert.notDeepEqual(raster(look,dir,"attack",1),raster(look,dir,"idle",0));
 }
});
test("animações reagem aos passos/golpes e não alteram estado ou atravessam pisos",()=>{
 const m=EA.createMotion(),p={x:1,y:1};m.reset("z7");
 assert.equal(m.pose(p,0).action,"idle");
 p.x++;assert.deepEqual(m.pose(p,10),{direction:"east",action:"walk",frame:1});
 m.attack(p,2,0,20);assert.deepEqual(m.pose(p,120),{direction:"north",action:"attack",frame:1});
 assert.deepEqual(p,{x:2,y:1});assert.equal(m.pose(p,321).action,"idle");
 p.x+=20;assert.equal(m.pose(p,330).action,"idle");
 m.reset("z8");assert.equal(m.pose(p,340).direction,"south");
});
test("NPCs históricos por função e novas famílias têm aparência própria",()=>{
 const roles=[["Iruka Sensei","teacher"],["Shizune missao","healer"],["Cidada Maila","villager"],["anbu scout","guard"],["[Konoha]Cadastro","clerk"]];
 for(const [name,role] of roles)assert.equal(EA.creatureAppearance(name,true).role,role);
 assert.equal(new Set(roles.map(([name])=>JSON.stringify(raster(EA.creatureAppearance(name,true))))).size,roles.length);
 for(const [id,kind] of [["wonsr:Bat","winged"],["wonsr:Karasu","winged"],["wonsr:Salamander","amphibian"],["wonsr:Gerotora","amphibian"]]){
  const look=EA.creatureAppearance(id,false);assert.equal(look.kind,kind);
  assert.notDeepEqual(raster(look,"south","walk",0),raster(look,"south","walk",1));
  for(const d of EA.directions) for(const action of ["idle","walk","attack"]) for(const frame of [0,1,2]){
   for(const [x,y,w,h] of raster(look,d,action,frame))assert.ok(x>=0&&y>=0&&w>0&&h>0&&x+w<=48&&y+h<=48);
  }
 }
});
