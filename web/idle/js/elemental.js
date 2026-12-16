/* Jutsus originais: os cinco elementos de uma única classe ninja.
 * Configuração e recargas independentes de DOM, reaproveitadas no idle offline.
 */
(function(root,factory){
  if(typeof module==="object"&&module.exports)module.exports=factory(require("./shinobi-system.js"));
  else root.Elemental=factory(root.ShinobiSystem);
})(typeof self!=="undefined"?self:this,function(S){
  "use strict";
  var GLOBAL_MS=1400, SHIELD_MS=6000;
  var definitions={
    fogo: {name:"Brasa Cortante", short:"Fogo", mark:"火", key:"Z", color:"#ff964f", ms:8000,
      description:"Golpe concentrado em um inimigo adjacente."},
    agua: {name:"Fonte Serena", short:"Água", mark:"水", key:"X", color:"#66cfff", ms:12000,
      description:"Restaura vida perdida, sem superar a vida máxima."},
    vento:{name:"Anel de Vendaval", short:"Vento", mark:"風", key:"C", color:"#91dfad", ms:9000,
      description:"Acerta até três inimigos adjacentes."},
    terra:{name:"Manto de Granito", short:"Terra", mark:"土", key:"V", color:"#e6bd79", ms:14000,
      description:"Absorve dano recebido por até 6 segundos."},
    raio:{name:"Pulso Estático", short:"Raio", mark:"雷", key:"B", color:"#c8b8ff", ms:8000,
      description:"Atinge um inimigo e atrasa seu próximo ataque."}
  };
  var ids=S.ELEMENTS.slice();
  function known(id){return ids.indexOf(id)>=0;}
  function mastery(g,id){return known(id)?S.masteryLevel(g.character.tree,id):0;}
  function create(){return {auto:false,ready:{},globalAt:0,shield:0,shieldUntil:0};}
  function cool(g,id){return known(id)?Math.max(0,(g.elemental.ready[id]||0)-g.now,g.elemental.globalAt-g.now):0;}
  function shield(g){return g.elemental.shieldUntil>g.now?Math.max(0,g.elemental.shield):0;}
  function values(g,id){
    var level=mastery(g,id), extra=Math.max(0,level-1);
    return {
      multiplier:id==="fogo"?1.65+.18*extra:id==="vento"?.85+.12*extra:1.1+.12*extra,
      heal:Math.max(1,Math.round(g.hpMax*(.10+.02*extra))),
      barrier:Math.max(1,Math.round(g.hpMax*(.12+.025*extra))),
      delay:1200+250*extra
    };
  }
  function describe(g,id){
    var d=definitions[id],v=values(g,id),lvl=mastery(g,id);
    if(!d)return "";
    var detail=id==="agua"?"Até "+v.heal+" HP":id==="terra"?"Até "+v.barrier+" de escudo / 6s":
      id==="raio"?Math.max(1,Math.round(g.atk*v.multiplier))+" dano; atraso de "+(v.delay/1000)+"s":
      Math.max(1,Math.round(g.atk*v.multiplier))+" dano"+(id==="vento"?" por alvo":"");
    return d.name+" ("+d.key+") • "+(lvl?"Maestria "+lvl+" • "+detail:"Desbloqueie a maestria na árvore")+
      " • Recarga "+d.ms/1000+"s. "+d.description;
  }
  function spend(g,id){g.elemental.ready[id]=g.now+definitions[id].ms;g.elemental.globalAt=g.now+GLOBAL_MS;}
  function absorb(g,amount){
    var blocked=Math.min(shield(g),amount);
    g.elemental.shield=Math.max(0,shield(g)-blocked);
    return {damage:amount-blocked,blocked:blocked};
  }
  // A versão 1 de saves é mantida; só campos opcionais novos são lidos.
  // Limita valores de importação ao máximo plausível de cada habilidade.
  function restore(raw,now,hpMax){
    var s=create();if(!raw||typeof raw!=="object")return s;
    s.auto=raw.auto===true;
    function deadline(value,limit){return Number.isFinite(value)?Math.max(0,Math.min(value,now+limit)):0;}
    ids.forEach(function(id){var due=deadline(raw.ready&&raw.ready[id],definitions[id].ms);if(due>now)s.ready[id]=due;});
    s.globalAt=deadline(raw.globalAt,GLOBAL_MS);
    s.shieldUntil=deadline(raw.shieldUntil,SHIELD_MS);
    if(s.shieldUntil>now&&Number.isFinite(raw.shield))
      s.shield=Math.max(0,Math.min(Math.floor(raw.shield),Math.ceil(hpMax*.195)));
    return s;
  }
  return {ids:ids,definitions:definitions,GLOBAL_MS:GLOBAL_MS,SHIELD_MS:SHIELD_MS,known:known,
    mastery:mastery,create:create,cool:cool,shield:shield,values:values,describe:describe,spend:spend,absorb:absorb,restore:restore};
});
