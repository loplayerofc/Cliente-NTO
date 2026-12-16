const test=require("node:test"),assert=require("node:assert/strict");
const {fixture}=require("../tools/sim-balance");
const GC=require("../idle/js/game-core");
test("escadas do depot sobem e descem a partir do spawn sem viagem direta",()=>{
 const g=fixture(),w=g.world;
 assert.deepEqual([w.floorId,w.player.x,w.player.y],["z7",2051,2038]);
 for(const [dy,z,x,y] of [[-1,"z7",2051,2037],[-1,"z6",2051,2035],[1,"z7",2051,2037],[1,"z7",2051,2038]]){
  g.now=g.nextMoveAt;
  const events=GC.move(g,0,dy);
  assert.deepEqual([w.floorId,w.player.x,w.player.y],[z,x,y],JSON.stringify(events));
 }
});
