// O XML descreve pontos de origem. As rotas de viagem são uma adaptação idle.
(function (root, factory) {
  if (typeof module === "object" && module.exports) {
    module.exports = factory(require("./map-core"), require("./world-core"), require("./combat-core"), require("./idle-engine"));
  } else root.Wonsr = factory(root.MapCore, root.WorldCore, root.CombatCore, root.IdleEngine);
})(typeof self !== "undefined" ? self : this, function (MC, WC, CC, IE) {
  "use strict";
  var aliases = { "IIIHokage": "hokage", ttsunade: "tsunade", "Iruka Sensei": "iruka", Kkakashi: "kakashi", Anko: "anko" };
  var types = { Mouse: "mouse", Wolf: "wolf", Boxer: "boxer", "Bandit Sword": "bandit", "Ice Wolf": "icewolf", Samurai: "samurai" };

  function attach(g, rows) {
    var w = g.world, points = [], npcs = [], cooldown = {};
    Object.keys(w.floors).forEach(function (id) { w.floors[id].npcs = []; });
    w.npcs = w.floors[w.floorId].npcs;
    rows.forEach(function (row, index) {
      var name = row[1], floor = "z" + row[4], f = w.floors[floor];
      if (!f || !MC.isWalkable(f.region, row[2], row[3])) return;
      var p = { key: index, name: name, floor: floor, x: row[2], y: row[3], delay: row[5] * 1000 };
      p.comp = MC.componentAt(f.region, p.x, p.y);
      if (row[0] === "npc") {
        p.id = aliases[name] || "npc-" + index;
        var known = WC.NPC_LAYOUT.find(function (n) { return n.id === p.id; });
        if (known) p.name = known.name;
        f.npcs.push(p);
        npcs.push(p);
      } else if (row[0] === "monster" && !WC.isSafeZone(f, p.x, p.y)) {
        p.id = types[name] || "wonsr:" + name;
        points.push(p);
      }
    });

    function current(id) { return id === w.floorId ? w : w.floors[id]; }
    function living(p) { return current(p.floor).monsters.find(function (m) { return m.origin === p.key; }); }
    function available(p) { return !(cooldown[p.key] > g.now); }

    function spawn(p) {
      if (p.floor !== w.floorId || !available(p) || living(p) || WC.occupied(w, p.x, p.y)) return;
      if (w.monsters.length >= WC.TUNE.MAX_MONSTERS) return;
      var m = CC.createMonster(p.id, p.x, p.y);
      m.origin = p.key;
      m.respawnMs = p.delay;
      w.monsters.push(m);
    }

    function populate() {
      // Só manter entidades próximas ao jogador. Um abate conserva seu tempo de renascimento.
      for (var i = w.monsters.length - 1; i >= 0; i--) {
        if (CC.dist(w.player, w.monsters[i]) > 20) w.monsters.splice(i, 1);
      }
      points.filter(function (p) {
        return p.floor === w.floorId && p.comp === w.comp && CC.dist(w.player, p) <= 12;
      }).sort(function (a,b) { return CC.dist(w.player,a) - CC.dist(w.player,b); }).forEach(spawn);
    }

    function visit(p) {
      if (!p) return false;
      var f = current(p.floor), m = living(p), target = m || p, monster=points.includes(p);
      // Um ponto livre de cooldown ainda pode estar ocupado por uma entidade
      // de outro spawn. Não selecionar uma viagem que não produziria um alvo.
      if(monster&&!m&&(!available(p)||f.monsters.concat(f.npcs).some(function(e){return e.x===p.x&&e.y===p.y;})))return false;
      for (var dy = -1; dy <= 1; dy++) {
        for (var dx = -1; dx <= 1; dx++) {
          var x = target.x + dx, y = target.y + dy;
          if (!MC.canStep(f.region, target.x, target.y, x, y) || WC.occupied(f, x, y)) continue;
          if (monster && WC.isSafeZone(f, x, y)) continue;
          if (w.floorId !== p.floor && !WC.changeFloor(w, p.floor)) return false;
          w.player = { x: x, y: y };
          w.comp = p.comp;
          if (monster) {
            if (w.monsters.length >= WC.TUNE.MAX_MONSTERS && !living(p)) {
              w.monsters.sort(function (a,b) { return CC.dist(a,w.player) - CC.dist(b,w.player); }).pop();
            }
            spawn(p);
          }
          populate();
          return true;
        }
      }
      return false;
    }

    function route(range) {
      var mission = IE.missionAt(g.run);
      if (g.resource) mission = {type:"kill",monsters:[g.resource.id]};
      if (mission.type === "talk") {
        var npc = npcs.find(function (n) { return n.id === mission.npc; });
        if (npc && (npc.floor !== w.floorId || CC.dist(w.player,npc) > 2)) visit(npc);
        return;
      }
      if ((!g.resource || w.floorId===g.resource.floor) && WC.nearestPath(w,w.player,range,function(m){
        return mission.monsters.includes(m.id);
      })) return;
      if((!g.resource||g.resource.floor===w.floorId)&&!WC.isSafeZone(w,w.player.x,w.player.y)&&w.monsters.some(function(m){
        return CC.dist(w.player,m)<=1&&MC.canStep(w.region,w.player.x,w.player.y,m.x,m.y);
      }))return;
      var candidates = points.filter(function (p) { return mission.monsters.includes(p.id) && available(p) && (!g.resource || p.floor===g.resource.floor); });
      candidates.sort(function (a,b) { return distance(a) - distance(b); });
      candidates.some(visit);
    }

    function distance(p) { return (p.floor === w.floorId ? 0 : 2000) + CC.dist(p,w.player); }

    g.wonsr = {
      points: points, npcs: npcs, cooldown: cooldown, visit: visit,
      hunt: function (id, floor) {
        return points.filter(function (p) { return p.id === id && p.floor === floor && available(p); }).some(visit);
      },
      // Choose an original western spawn for arrival; the saved resource
      // target remains a species/floor, not a new save schema.
      huntWest: function (id) {
        return points.filter(function(p){return p.id===id&&p.floor==="z8"&&p.x>=1550&&p.x<1650;}).some(visit);
      },
      tick: function (range) {
        if (g.recoveryUntil || g.now < g.nextSpawnAt) return;
        g.nextSpawnAt = g.now + 1000;
        if (g.hunt) route(range||10);
        populate();
      }
    };
    return g.wonsr;
  }
  return { attach: attach };
});
