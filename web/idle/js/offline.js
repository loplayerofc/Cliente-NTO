// Reutiliza o mesmo motor de combate para recuperar progresso da caça.
(function(root,factory){
  if(typeof module==="object"&&module.exports)module.exports=factory();
  else root.OfflineIdle=factory();
})(typeof self!=="undefined"?self:this,function(){
  "use strict";
  var MAX_MS=2*60*60*1000, STEP=200;
  function duration(savedAt,now,hunt){
    if(!hunt||!Number.isFinite(savedAt)||!Number.isFinite(now))return 0;
    var elapsed=now-savedAt;
    return elapsed<15000?0:Math.min(MAX_MS,elapsed);
  }
  async function recover(g,elapsed,tick,onProgress){
    var total=Math.max(0,Math.min(MAX_MS,Number(elapsed)||0));
    var start={gold:g.inv.gold,kills:g.kills,deaths:g.deaths,etapas:g.character.tree.counters.etapas,level:g.character.level};
    var done=0,items=0;
    if(!g.hunt||(g.boss&&g.boss.active))total=0;
    while(done<total){
      var wall=Date.now();
      do{
        var step=Math.min(STEP,total-done);
        tick(g,step).forEach(function(e){if(e.type==="drop")items++;});
        done+=step;
      }while(done<total&&Date.now()-wall<24);
      if(onProgress)onProgress(done/total);
      if(done<total)await new Promise(function(resolve){setTimeout(resolve,0);});
    }
    return {elapsed:done,gold:g.inv.gold-start.gold,kills:g.kills-start.kills,deaths:g.deaths-start.deaths,
      etapas:g.character.tree.counters.etapas-start.etapas,levels:g.character.level-start.level,items:items};
  }
  return {MAX_MS:MAX_MS,duration:duration,recover:recover};
});
