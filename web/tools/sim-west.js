// Exercise real historical spawn origins in the expanded world, not just Z8.
"use strict";
const {session,profiles,pairs}=require("./sim-balance");
const assert=require("node:assert/strict");
const species=["Dark Snake","Mutation Creature","Vampire Mutated"];
const sessions=[];
for(const profile of profiles)for(const pair of pairs)for(const seed of [19,43])for(const name of species){
 const row=session({profile,pair,seed,minutes:8,target:["wonsr:"+name,"z8"],startWest:true});
 assert.equal(row.etapas,0);
 assert.ok(row.westPct>0&&row.westKills>0,"historical western spawns must be exercised");
 assert.ok(row.matched>0&&row.gold>0&&row.deaths===0,"route should provide recoverable, productive combat");
 assert.ok(row.maxGapSec<=65,"route should not stall");
 sessions.push(row);
}
// Compare repeatable, matching seeds/affinities across rank profiles.
for(const name of species)for(const pair of pairs)for(const seed of [19,43]){
 const comparable=sessions.filter(r=>r.target==="wonsr:"+name+"/z8"&&r.pair===pair.join("+")&&r.seed===seed);
 assert.ok(comparable[3].matched>comparable[0].matched*2,"higher rank should hunt faster");
}
console.log(JSON.stringify({sessions},null,2));
