// Testes de combate, mundo e partida (lógica pura, mapa sintético).
// Uso: node --test web/tests/combat-world-game.test.js
"use strict";

const test = require("node:test");
const assert = require("node:assert/strict");

const S = require("../idle/js/shinobi-system.js");
const CC = require("../idle/js/combat-core.js");
const WC = require("../idle/js/world-core.js");
const MC = require("../idle/js/map-core.js");
const G = require("../idle/js/game-core.js");
const IC = require("../idle/js/inventory-core.js");
const IE = require("../idle/js/idle-engine.js");
const SH = require("../idle/js/shop-core.js");

// Mapa sintético: 60x60, tudo andável (cid 1, flags 0), com um muro em x=40.
function region(opts) {
  const o = opts || {};
  const w = 60, h = 60, x0 = 2000, y0 = 2000;
  const buf = new Uint8Array(16 + w * h * 3);
  const dv = new DataView(buf.buffer);
  dv.setUint32(0, x0, true); dv.setUint32(4, y0, true);
  dv.setUint32(8, w, true); dv.setUint32(12, h, true);
  for (let i = 0; i < w * h; i++) {
    const x = x0 + (i % w);
    const y = y0 + Math.floor(i / w);
    const wall = o.wall && o.wall(x, y);
    const o3 = 16 + i * 3;
    buf[o3] = wall ? 0 : 1;      // cid 0 = vazio = não andável
    buf[o3 + 1] = 0;
    buf[o3 + 2] = wall ? 1 : 0;  // bit0 = bloqueia
  }
  return MC.parseRegion(buf);
}

function rng(seed) {
  let s = seed >>> 0;
  return () => { s = (s * 1664525 + 1013904223) >>> 0; return s / 4294967296; };
}

const TABLE = {
  rules: { itemChancePerEtapa: 0.35, excludeGroups: ["missao", "evento", "loja"], maxRarityRetries: 3, fallback: { group: "consumivel", rarity: "comum" } },
  faixas: [
    { id: "A", etapaMin: 1, etapaMax: 5, grupos: ["consumivel"] },
    { id: "B", etapaMin: 6, etapaMax: 12, grupos: ["consumivel"] },
    { id: "C", etapaMin: 13, etapaMax: 20, grupos: ["consumivel"] },
    { id: "D", etapaMin: 21, etapaMax: 30, grupos: ["consumivel"] },
    { id: "E", etapaMin: 31, etapaMax: null, grupos: ["consumivel"] }
  ],
  rarityWeightsByFaixa: {
    A: { comum: 70, incomum: 25, raro: 5, epico: 0, lendario: 0 },
    B: { comum: 55, incomum: 30, raro: 13, epico: 2, lendario: 0 },
    C: { comum: 40, incomum: 32, raro: 20, epico: 7, lendario: 1 },
    D: { comum: 25, incomum: 30, raro: 28, epico: 14, lendario: 3 },
    E: { comum: 15, incomum: 25, raro: 32, epico: 21, lendario: 7 }
  },
  rankBonus: { perRank: { raro: 1, epico: 0.5, lendario: 0.2 }, maxTotalBonus: 10 },
  pool: [
    { name: "Pilula", itemId: 2001, group: "consumivel", rarity: "comum", etapaMin: 1 },
    { name: "Corda", itemId: 2002, group: "ferramenta", rarity: "incomum", etapaMin: 1 },
    { name: "Cristal", itemId: 2003, group: "material", rarity: "raro", etapaMin: 1 },
    { name: "Missao", itemId: 2004, group: "missao", rarity: "comum", etapaMin: 1 },
    { name: "Sem icone", itemId: null, group: "consumivel", rarity: "comum", etapaMin: 1 }
  ]
};

function character(elements) {
  return S.createCharacter({
    name: "Teste", village: "vila1", hairStyle: "curto", eyeStyle: "normal",
    hairColor: 1, eyeColor: 2, elements: elements || ["fogo", "raio"]
  }, { hairStyles: ["curto"], eyeStyles: ["normal"] });
}

// ---------- combate ----------

test("combate: dano mínimo é 1 e multiplicador funciona", () => {
  assert.equal(CC.damage(0, 1), 1);
  assert.equal(CC.damage(6, 2), 12);
  assert.equal(CC.damage(5, 1.5), 8); // arredonda
});

test("combate: hit() devolve morte quando a vida chega a 0", () => {
  const m = CC.createMonster("mouse", 0, 0);
  assert.equal(CC.hit(m, m.hp - 1), false);
  assert.equal(CC.hit(m, 1), true);
  assert.equal(m.hp, 0);
});

test("combate: monstro desconhecido é recusado", () => {
  assert.throws(() => CC.monsterDef("dragao"));
});

test("combate: atributos sobem com o rank e com a maestria", () => {
  const c = character(["fogo", "raio"]);
  const base = CC.playerStats(c);
  c.rank = "jounin";
  const top = CC.playerStats(c);
  assert.ok(top.hpMax > base.hpMax);
  assert.ok(top.atk > base.atk);
  S.addStep(c.tree);
  S.buyNode(c.tree, "m:fogo:2");
  assert.ok(CC.playerStats(c).passiveMult > base.passiveMult);
});

test("combate: sem fusão passiva, o multiplicador vem só de maestria (+3% por nível) e layout", () => {
  const c = character(["fogo", "raio"]); // dois elementos em Iniciante = 2 níveis somados
  assert.ok(Math.abs(CC.playerStats(c).passiveMult - 1.06) < 1e-9);
});

// ---------- mundo ----------

test("mundo: jogador nasce no spawn, andável", () => {
  const r = region();
  const w = WC.createWorld(r, { x: 2030, y: 2030 });
  assert.deepEqual({ x: w.player.x, y: w.player.y }, { x: 2030, y: 2030 });
});

test("mundo: parede bloqueia o movimento", () => {
  const r = region({ wall: (x) => x === 2011 });
  const w = WC.createWorld(r, { x: 2010, y: 2010 });
  assert.equal(WC.moveBy(w, w.player, 1, 0), false);
  assert.equal(WC.moveBy(w, w.player, 0, 1), true);
});

test("mundo: caminho contorna parede (busca em largura, não linha reta)", () => {
  // Muro vertical em x=2015 de y=2000 até y=2014: o caminho dá a volta por baixo (y=2015).
  const r = region({ wall: (x, y) => x === 2015 && y <= 2014 });
  const w = WC.createWorld(r, { x: 2010, y: 2010 });
  const m = CC_monster(w, 2020, 2010);
  const visitados = [];
  let steps = 0;
  while (CC.dist(w.player, m) > 1 && steps < 200) {
    const st = WC.nextStep(w, w.player, m.x, m.y);
    assert.ok(st, "deve achar caminho");
    WC.moveBy(w, w.player, st.dx, st.dy);
    visitados.push({ x: w.player.x, y: w.player.y });
    steps++;
  }
  assert.ok(CC.dist(w.player, m) <= 1, "chegou perto do alvo");
  // A coluna do muro (x=2015) só é livre para y>=2015: o jogador tem de ter cruzado nela aí.
  assert.ok(visitados.some((p) => p.x === 2015 && p.y >= 2015), "cruzou o muro por baixo");
});


test("mundo: movimento e caminho respeitam parede de objetos sólidos", () => {
  const r = region();

  // Cria uma parede de objetos sólidos em x=2015, até y=2014.
  const count = 15;
  const header = Buffer.alloc(28);
  header.write("NTOB", 0, "ascii");
  header.writeUInt16LE(1, 4);
  header.writeUInt16LE(10, 6);
  header.writeUInt32LE(r.x0, 8);
  header.writeUInt32LE(r.y0, 12);
  header.writeUInt32LE(r.w, 16);
  header.writeUInt32LE(r.h, 20);
  header.writeUInt32LE(count, 24);

  const records = Buffer.alloc(count * 10);

  for (let i = 0; i < count; i++) {
    const y = 2000 + i;
    const offset = i * 10;
    const tileIndex = (y - r.y0) * r.w + (2015 - r.x0);

    records.writeUInt32LE(tileIndex, offset);
    records.writeUInt16LE(500, offset + 4);
    records.writeUInt16LE(1500, offset + 6);
    records.writeUInt16LE(1, offset + 8);
  }

  r.objects = MC.parseObjects(Buffer.concat([header, records]), r);

  assert.equal(MC.isWalkable(r, 2015, 2010), false);

  const w = WC.createWorld(r, { x: 2010, y: 2010 });

  // Testa a tentativa direta de atravessar o objeto.
  w.player.x = 2014;
  w.player.y = 2010;
  assert.equal(WC.moveBy(w, w.player, 1, 0), false);

  // Testa se o caminho automático encontra uma passagem por baixo.
  w.player.x = 2010;
  w.player.y = 2010;

  const m = CC_monster(w, 2020, 2010);
  const visitados = [];
  let steps = 0;

  while (CC.dist(w.player, m) > 1 && steps < 200) {
    const st = WC.nextStep(w, w.player, m.x, m.y);
    assert.ok(st, "deve encontrar um caminho ao redor dos objetos");

    assert.equal(WC.moveBy(w, w.player, st.dx, st.dy), true);
    visitados.push({ x: w.player.x, y: w.player.y });
    steps++;
  }

  assert.ok(CC.dist(w.player, m) <= 1, "deve chegar perto do alvo");
  assert.ok(
    visitados.some((p) => p.x === 2015 && p.y >= 2015),
    "deve contornar a parede de objetos por baixo"
  );
});


function CC_monster(w, x, y) {
  const m = CC.createMonster("mouse", x, y);
  w.monsters.push(m);
  return m;
}

test("mundo: nextStep devolve null quando não há caminho", () => {
  const r = region({ wall: (x) => x === 2015 });
  const w = WC.createWorld(r, { x: 2010, y: 2010 });
  const m = CC_monster(w, 2020, 2010);
  assert.equal(WC.nextStep(w, w.player, m.x, m.y), null);
});

test("mundo: spawn de monstro respeita distância mínima e máxima", () => {
  const r = region();
  const w = WC.createWorld(r, { x: 2030, y: 2030 });
  const rnd = rng(7);
  for (let i = 0; i < 20; i++) {
    const m = WC.spawnMonster(w, "wolf", rnd);
    if (!m) continue;
    const d = CC.dist(w.player, m);
    assert.ok(d >= WC.SPAWN_MIN && d <= WC.SPAWN_MAX, "distância " + d);
  }
});

test("mundo: limite de monstros vivos é respeitado", () => {
  const r = region();
  const w = WC.createWorld(r, { x: 2030, y: 2030 });
  const rnd = rng(3);
  for (let i = 0; i < 50; i++) WC.spawnMonster(w, "mouse", rnd);
  assert.ok(w.monsters.length <= WC.TUNE.MAX_MONSTERS);
});

test("mundo: NPCs de Konoha são colocados em tiles andáveis", () => {
  const r = region();
  const w = WC.createWorld(r, { x: 2030, y: 2030 });
  assert.ok(w.npcs.length >= 1);
  w.npcs.forEach((n) => assert.ok(MC.isWalkable(r, n.x, n.y), n.id));
});

// ---------- partida ----------

function game(opts) {
  const r = region(opts && opts.region);
  return G.createGame({
    character: character(),
    region: r,
    spawn: { x: 2030, y: 2030 },
    table: TABLE,
    rng: rng(opts && opts.seed ? opts.seed : 11)
  });
}

test("partida: começa com vida cheia, sem caça e com mochila vazia", () => {
  const g = game();
  assert.equal(g.hp, g.hpMax);
  assert.equal(g.hunt, false);
  assert.equal(g.inv.gold, 0);
  assert.equal(g.kills, 0);
});

test("partida: tick sem tempo não faz nada", () => {
  const g = game();
  assert.deepEqual(G.tick(g, 0), []);
});

test("partida: tick simula combate e devolve eventos", () => {
  const g = game();
  G.setHunt(g, true);
  let total = [];
  for (let i = 0; i < 3000; i++) total = total.concat(G.tick(g, 100));
  const tipos = new Set(total.map((e) => e.type));
  assert.ok(tipos.has("golpe") || tipos.has("dano"), "houve combate");
  assert.ok(g.kills >= 1, "houve abate");
});

test("partida: abate não rende ouro; a etapa concluída rende ouro e rola saque", () => {
  const g = game({ seed: 99 });
  G.setHunt(g, true);
  let ouroDeAbate = 0;
  for (let i = 0; i < 6000 && g.run.missionIndex === 0 && g.character.tree.counters.etapas === 0; i++) {
    G.tick(g, 100).forEach((e) => { if (e.type === "ouro") ouroDeAbate += 1; });
  }
  assert.equal(g.character.tree.counters.etapas, 1, "uma etapa deveria ter sido concluída");
  assert.ok(g.inv.gold > 0, "a etapa deveria render ouro");
  assert.equal(ouroDeAbate, 1, "exatamente um pagamento de ouro (o da etapa)");
});

test("partida: a rolagem de saque acontece na etapa, não no abate", () => {
  const g = game({ seed: 5 });
  g.rng = () => 0; // rng 0: a rolagem de 35% sempre cai e o saque sai
  const m = IE.missionAt(g.run);
  g.run.count = m.need - 1; // falta um abate para concluir a etapa
  const p = g.world.player;
  const mon = CC.createMonster(m.monsters[0], p.x + 1, p.y);
  mon.hp = 1;
  g.world.monsters = [mon];
  const ev = G.tick(g, 1000);
  assert.equal(g.kills, 1);
  assert.ok(ev.some((e) => e.type === "etapa"), "o último abate concluiu a etapa");
  assert.ok(ev.some((e) => e.type === "ouro"), "a etapa rende ouro");
  assert.ok(ev.some((e) => e.type === "drop" || e.type === "aviso"), "a etapa rolou saque");
  // Abate sem etapa concluída não gera saque nem ouro.
  const g2 = game({ seed: 5 });
  g2.rng = () => 0;
  const m2 = IE.missionAt(g2.run);
  const mon2 = CC.createMonster(m2.monsters[0], g2.world.player.x + 1, g2.world.player.y);
  mon2.hp = 1;
  g2.world.monsters = [mon2];
  const ev2 = G.tick(g2, 1000);
  assert.ok(!ev2.some((e) => e.type === "ouro" || e.type === "drop"), "abate sem etapa não rende nada");
});

test("partida: falar com NPC longe é recusado; perto, conta a missão", () => {
  const g = game();
  const npc = g.world.npcs[0];
  // Leva o jogador para longe do NPC.
  g.world.player = { x: npc.x + 10, y: npc.y + 10 };
  assert.equal(G.talk(g, npc.id)[0].type, "aviso");
  // Leva para perto e fala: a missão atual só conta se for de conversa.
  g.world.player = { x: npc.x + 1, y: npc.y };
  g.run.missionIndex = 4; // missão de conversa
  const ev = G.talk(g, npc.id);
  assert.equal(ev[0].type, "conversa");
  assert.ok(ev.some((e) => e.type === "etapa" && e.source === "missao"));
});

test("partida: habilidade só com fusão ativa equipada, e entra em recarga", () => {
  const g = game();
  assert.equal(G.useSkill(g, "fogo+raio")[0].type, "aviso");
  const c = g.character;
  // Fusão desbloqueada e equipada pela API oficial (id do nó, com "f:").
  const ativa = S.NODES.find((n) => n.kind === "fusao" && n.type === "ativa").id;
  c.tree.unlocked[ativa] = true;
  S.equip(c.tree, ativa);
  assert.equal(G.useSkill(g, ativa)[0].type, "habilidade");
  assert.equal(G.useSkill(g, ativa)[0].type, "aviso");
  assert.ok(G.skillCooldownMs(g, ativa) > 0);
});

test("partida: morte do jogador volta ao spawn com vida cheia, sem perder nada", () => {
  const g = game();
  const gold = g.inv.gold;
  g.hp = 0;
  const ev = G.tick(g, 100);
  assert.ok(ev.some((e) => e.type === "morte_jogador"));
  assert.equal(g.deaths, 1);
  assert.equal(g.hp, g.hpMax);
  assert.equal(g.inv.gold, gold);
});

test("partida: regeneração fora de combate recupera vida", () => {
  const g = game();
  g.world.monsters = [];
  g.hp = 10;
  G.tick(g, 1000);
  G.tick(g, 1000);
  assert.ok(g.hp > 10);
});

// ---------- loja ----------

test("loja: lista só consumível, ferramenta e material, sem itens sem ícone", () => {
  const list = SH.shopList(TABLE);
  const names = list.map((e) => e.name);
  assert.ok(names.includes("Pilula"));
  assert.ok(names.includes("Corda"));
  assert.ok(names.includes("Cristal"));
  assert.ok(!names.includes("Missao"), "grupo missao excluído");
  assert.ok(!names.includes("Sem icone"), "sem itemId fora");
});

test("loja: compra cobra ouro e põe o item na mochila", () => {
  const inv = IC.createInventory(5);
  inv.gold = 100;
  const entry = SH.shopList(TABLE).find((e) => e.name === "Pilula");
  SH.buy(inv, entry, 2);
  assert.equal(inv.gold, 100 - entry.price * 2);
  assert.equal(inv.slots.find((s) => s && s.sid === 2001).count, 2);
});

test("loja: sem ouro ou sem espaço, nada é cobrado", () => {
  const inv = IC.createInventory(1);
  inv.gold = 5;
  const entry = SH.shopList(TABLE).find((e) => e.name === "Pilula");
  assert.throws(() => SH.buy(inv, entry, 1), /ouro insuficiente/);
  inv.gold = 1000;
  IC.addItem(inv, 9999, 1, "comum");
  assert.throws(() => SH.buy(inv, entry, 1), /sem espaço/);
  assert.equal(inv.gold, 1000);
});

test("loja: preço vem da raridade e raridade desconhecida é recusada", () => {
  assert.equal(SH.priceOf("comum"), SH.PRICE_BY_RARITY.comum);
  assert.throws(() => SH.priceOf("mitico"));
});

test("partida: com a caça ligada, a missão de conversa leva ao NPC e conversa sozinha", () => {
  const g = game({ seed: 21 });
  g.world.monsters = [];
  g.run.missionIndex = E_TALK_INDEX;
  G.setHunt(g, true);
  const m = IE.missionAt(g.run);
  assert.equal(m.type, "talk");
  let talked = [];
  for (let i = 0; i < 4000 && g.character.tree.counters.etapas === 0; i++) {
    talked = talked.concat(G.tick(g, 100));
  }
  assert.ok(talked.some((e) => e.type === "conversa"), "conversou com o NPC");
  assert.equal(g.character.tree.counters.etapas, 1, "a conversa concluiu a etapa");
});

const E_TALK_INDEX = IE.MISSIONS_PER_SAGA - 1;

// ---------- sistema de andares ----------

test("andares: registra e troca de piso preservando a posição anterior", () => {
  const r5 = region();
  const r6 = region();
  const w = WC.createWorld(r5, { x: 2010, y: 2010 });

  const posicaoInicial = { ...w.player };

  assert.equal(
    WC.registerFloor(w, "z6", r6, { x: 2020, y: 2020 }),
    true
  );

  assert.equal(WC.changeFloor(w, "z6"), true);
  assert.equal(w.floorId, "z6");
  assert.equal(w.region, r6);
  assert.deepEqual(w.player, { x: 2020, y: 2020 });
  assert.equal(w.npcs.length, 0);

  assert.equal(WC.changeFloor(w, "default"), true);
  assert.equal(w.region, r5);
  assert.deepEqual(w.player, posicaoInicial);
  assert.ok(w.npcs.length > 0);
});

test("andares: monstros permanecem no piso em que estavam", () => {
  const w = WC.createWorld(region(), { x: 2010, y: 2010 });
  const monstro = { id: "teste", x: 2015, y: 2015, home: { x: 2015, y: 2015 } };

  w.monsters.push(monstro);

  WC.registerFloor(w, "z6", region(), { x: 2020, y: 2020 });
  assert.equal(WC.changeFloor(w, "z6"), true);
  assert.equal(w.monsters.length, 0);

  assert.equal(WC.changeFloor(w, "default"), true);
  assert.equal(w.monsters.length, 1);
  assert.equal(w.monsters[0], monstro);
});

test("andares: recusa piso inexistente e registro duplicado", () => {
  const w = WC.createWorld(region(), { x: 2010, y: 2010 });

  assert.equal(WC.changeFloor(w, "z99"), false);
  assert.equal(
    WC.registerFloor(w, "z6", region(), { x: 2020, y: 2020 }),
    true
  );
  assert.equal(
    WC.registerFloor(w, "z6", region(), { x: 2020, y: 2020 }),
    false
  );
  assert.equal(w.floorId, "default");
});

