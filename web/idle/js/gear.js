// Equipamento e economia idle. Valores iniciais de balanceamento, derivados da tabela de saque.
(function(root,factory){
  if(typeof module==="object"&&module.exports) module.exports=factory(require("./inventory-core"));
  else root.Gear=factory(root.InventoryCore);
})(typeof self!=="undefined"?self:this,function(IC){
  "use strict";
  var slots=["arma","armadura","acessorio"];
  // Curva de combate moderada por etapa/raridade; revenda mantém o valor
  // anterior para não desvalorizar inventários existentes.
  var rarity={normal:1,comum:1,incomum:1.3,uncommon:1.3,raro:1.6,rare:1.6,epico:1.9,epic:1.9,lendario:2.2,legendary:2.2};
  var resaleRarity={normal:1,comum:1,incomum:1.3,raro:1.7,rare:1.7,epico:2.2,epic:2.2,lendario:3,legendary:3};
  var advanced={7900:true,2486:true,11198:true};
  var healing={10541:.20,10364:.40,7588:.65,8472:.85,7242:.70,14258:1,2689:.12,12382:.15,6278:.30,9141:1};
  function init(inv){if(!inv.gear||typeof inv.gear!=="object")inv.gear={};return inv.gear;}
  function describe(table,item){
    if(!item||!table)return null;
    var d=table.pool.find(function(p){return p.itemId===item.sid;});
    if(!d)return null;
    var slot=d.group==="ferramenta"?"arma":d.group;
    var stage=Math.max(d.etapaMin||1,advanced[item.sid]?6:1);
    var strength=Math.min(8,(1+.45*Math.floor((stage-1)/5))*(rarity[item.rarity]||1));
    var sale=(1+Math.floor((d.etapaMin||1)/4))*(resaleRarity[item.rarity]||1);
    return {slot:slots.includes(slot)?slot:null,name:d.name,heal:healing[item.sid]||0,
      atk:slot==="arma"?Math.round(strength*2):slot==="acessorio"?Math.round(strength):0,
      hp:slot==="armadura"?Math.round(strength*12):slot==="acessorio"?Math.round(strength*5):0,
      defense:slot==="armadura"?Math.min(40,Math.round(strength*4)):0,
      price:Math.max(1,Math.round(sale*4)),min:d.etapaMin||1};
  }
  function equip(g,index){
    var inv=g.inv, item=inv.slots[index], d=describe(g.table,item);
    if(!d||!d.slot||d.min>Math.max(1,g.character.tree.counters.etapas))return false;
    var gear=init(inv), old=gear[d.slot], next=Object.assign({},item,{count:1});
    // Full backpack: replace single stack in place, or refuse without mutating.
    if(old&&item.count>1&&inv.slots.every(Boolean)&&!inv.slots.some(function(s){return s.sid===old.sid&&s.rarity===old.rarity&&(s===item||s.count<IC.TUNE.MAX_STACK);}))return false;
    IC.removeAt(inv,index,1);
    if(old)IC.addItem(inv,old.sid,1,old.rarity);
    gear[d.slot]=next;return true;
  }
  function unequip(g,slot){
    var gear=init(g.inv),item=gear[slot];
    if(!slots.includes(slot)||!item)return false;
    if(IC.addItem(g.inv,item.sid,1,item.rarity).added!==1)return false;
    delete gear[slot];return true;
  }
  function bonuses(g){
    var total={atk:0,hp:0,defense:0},gear=init(g.inv);
    slots.forEach(function(slot){
      var d=describe(g.table,gear[slot]);if(!d||d.slot!==slot)return;
      total.atk+=d.atk;total.hp+=d.hp;total.defense+=d.defense;
    });return total;
  }
  function sell(g,index){
    var s=g.inv.slots[index],d=describe(g.table,s);if(!d)return 0;
    IC.removeAt(g.inv,index,1);IC.addGold(g.inv,d.price);return d.price;
  }
  function use(g,index){
    var s=g.inv.slots[index],d=describe(g.table,s);
    if(!d||!d.heal||g.hp>=g.hpMax)return false;
    IC.removeAt(g.inv,index,1);g.hp=Math.min(g.hpMax,g.hp+Math.round(g.hpMax*d.heal));return true;
  }
  function buyPotion(g){
    if(g.inv.gold<20)return false;
    if(IC.addItem(g.inv,10541,1,"comum").added!==1)return false;
    g.inv.gold-=20;return true;
  }
  // Loja de suprimentos: catálogo restrito a itens válidos do loot existente.
  var stock=[
    {sid:12295,rarity:"comum",price:30,etapa:1},
    {sid:2485,rarity:"comum",price:45,etapa:1},
    {sid:2480,rarity:"comum",price:35,etapa:1},
    {sid:7900,rarity:"incomum",price:110,etapa:6},
    {sid:2486,rarity:"incomum",price:140,etapa:6},
    {sid:11198,rarity:"incomum",price:120,etapa:6}
  ];
  function atDepot(g){
    var w=g&&g.world,z=w&&w.safeZone,p=w&&w.player;
    return !!(w&&w.floorId==="z7"&&z&&p&&!w.bounds&&Math.max(Math.abs(p.x-z.x),Math.abs(p.y-z.y))<=z.radius);
  }
  function shopOffers(g){
    if(!g)return [];
    var etapa=Math.max(1,g.character.tree.counters.etapas),safe=atDepot(g);
    return stock.map(function(s){
      var d=describe(g.table,s);if(!d||!d.slot)return null;
      var locked=etapa<Math.max(s.etapa,d.min),affordable=g.inv.gold>=s.price;
      var room=g.inv.slots.some(function(slot){
        return !slot||(slot.sid===s.sid&&slot.rarity===s.rarity&&slot.count<IC.TUNE.MAX_STACK);
      });
      return Object.assign({},s,d,{price:s.price,sell:d.price,locked:locked,room:room,ok:safe&&!locked&&affordable&&room});
    }).filter(Boolean);
  }
  function buyGear(g,sid){
    var offer=shopOffers(g).find(function(d){return d.sid===sid;});
    if(!offer||!offer.ok)return false;
    if(IC.addItem(g.inv,offer.sid,1,offer.rarity).added!==1)return false;
    g.inv.gold-=offer.price;return true;
  }
  return {slots:slots,init:init,describe:describe,equip:equip,unequip:unequip,bonuses:bonuses,sell:sell,use:use,buyPotion:buyPotion,shopOffers:shopOffers,buyGear:buyGear,atDepot:atDepot};
});
