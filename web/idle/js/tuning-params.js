/* ============================================================
 *  Narutibia Idle — parâmetros de balanceamento (lógica pura)
 *
 *  Lista os valores que podem ser ajustados ao vivo (painel de
 *  desenvolvimento e CLI de simulação). Cada item aponta para o
 *  objeto real do módulo, então mudar um valor vale no próximo tick.
 *
 *  Chave do ajuste = nome estável (ex.: "monstro.mouse.hp"). Só as
 *  mudanças em relação ao padrão do código são salvas em
 *  web/idle/data/tuning.json.
 * ============================================================ */
(function (root, factory) {
  if (typeof module === "object" && module.exports) {
    module.exports = factory();
  } else {
    root.TuningParams = factory();
  }
})(typeof self !== "undefined" ? self : this, function () {
  "use strict";

  // ctx: { CC, IE, WC, GC, DC, IC, table }  (módulos e a tabela de saque carregada)
  function build(ctx) {
    var params = [];

    function num(key, group, label, obj, prop, min, max, step) {
      var def = obj[prop];
      params.push({
        key: key,
        group: group,
        label: label,
        min: min,
        max: max,
        step: step,
        def: def,
        get: function () { return obj[prop]; },
        set: function (v) { obj[prop] = v; }
      });
    }

    // ---- Jogador ----
    var P = ctx.CC.PLAYER;
    var J = "Jogador";
    num("jogador.hpBase", J, "Vida base", P, "hpBase", 10, 1000, 5);
    num("jogador.hpPerRank", J, "Vida por rank", P, "hpPerRank", 0, 200, 5);
    num("jogador.atkBase", J, "Ataque base", P, "atkBase", 1, 100, 1);
    num("jogador.atkPerRank", J, "Ataque por rank", P, "atkPerRank", 0, 30, 1);
    num("jogador.attackMs", J, "Intervalo de golpe (ms)", P, "attackMs", 200, 4000, 50);
    num("jogador.activeMult", J, "Fusão ativa: multiplicador", P, "activeMult", 1, 10, 0.1);
    num("jogador.activeCooldownMs", J, "Fusão ativa: recarga (ms)", P, "activeCooldownMs", 1000, 60000, 500);
    num("jogador.passiveBonus", J, "Fusão passiva: bônus", P, "passiveBonus", 0, 1, 0.01);
    num("jogador.masteryBonus", J, "Maestria: bônus por nível", P, "masteryBonus", 0, 0.5, 0.01);
    num("jogador.layoutBonus", J, "Layout: bônus por nó", P, "layoutBonus", 0, 0.5, 0.01);

    // ---- Monstros ----
    Object.keys(ctx.CC.MONSTERS).forEach(function (id) {
      var m = ctx.CC.MONSTERS[id];
      var G = "Monstro: " + m.name;
      num("monstro." + id + ".hp", G, "Vida", m, "hp", 1, 600, 1);
      num("monstro." + id + ".atk", G, "Dano por golpe", m, "atk", 0, 40, 1);
      num("monstro." + id + ".cooldownMs", G, "Intervalo de golpe (ms)", m, "cooldownMs", 200, 5000, 50);
      num("monstro." + id + ".sight", G, "Visão (tiles)", m, "sight", 1, 12, 1);
    });

    // ---- Missões ----
    var M = "Missões";
    num("missao.MISSIONS_PER_SAGA", M, "Missões por saga", ctx.IE.TUNE, "MISSIONS_PER_SAGA", 1, 10, 1);
    num("missao.SAGAS_PER_RANK", M, "Sagas por rank", ctx.IE.TUNE, "SAGAS_PER_RANK", 1, 10, 1);
    num("missao.KILL_BASE", M, "Abates na 1ª saga", ctx.IE.TUNE, "KILL_BASE", 1, 30, 1);
    num("missao.KILL_STEP", M, "Abates a mais por saga", ctx.IE.TUNE, "KILL_STEP", 0, 10, 1);
    num("missao.KILL_MAX", M, "Teto de abates por missão", ctx.IE.TUNE, "KILL_MAX", 1, 60, 1);

    // ---- Mundo ----
    var W = "Mundo";
    num("mundo.MAX_MONSTERS", W, "Monstros vivos ao mesmo tempo", ctx.WC.TUNE, "MAX_MONSTERS", 1, 20, 1);
    num("mundo.SPAWN_MIN", W, "Nascer: distância mínima", ctx.WC.TUNE, "SPAWN_MIN", 2, 20, 1);
    num("mundo.SPAWN_MAX", W, "Nascer: distância máxima", ctx.WC.TUNE, "SPAWN_MAX", 3, 30, 1);
    num("mundo.LEASH", W, "Coleira (tiles do ponto de origem)", ctx.WC.TUNE, "LEASH", 3, 30, 1);

    // ---- Caça e ritmo ----
    var C = "Caça e ritmo";
    var G2 = ctx.GC.TUNE;
    num("caca.PLAYER_STEP_MS", C, "Andar manual (ms por passo)", G2, "PLAYER_STEP_MS", 50, 800, 10);
    num("caca.HUNT_STEP_MS", C, "Andar na caça (ms por passo)", G2, "HUNT_STEP_MS", 50, 1500, 10);
    num("caca.HUNT_RANGE", C, "Alcance para escolher alvo", G2, "HUNT_RANGE", 1, 30, 1);
    num("caca.MONSTER_SPAWN_MS", C, "Intervalo de nascimento (ms)", G2, "MONSTER_SPAWN_MS", 50, 5000, 50);
    num("caca.SPAWN_CHANCE", C, "Chance de nascer a cada intervalo", G2, "SPAWN_CHANCE", 0, 1, 0.05);
    num("caca.WANDER_CHANCE", C, "Chance de monstro vagar", G2, "WANDER_CHANCE", 0, 1, 0.05);
    num("caca.CHASE_STEP_MS", C, "Monstro perseguindo (ms por passo)", G2, "CHASE_STEP_MS", 100, 2000, 50);
    num("caca.WANDER_STEP_MS", C, "Monstro vagando (ms por passo)", G2, "WANDER_STEP_MS", 100, 3000, 50);
    num("caca.TALK_RANGE", C, "Alcance para falar com NPC", G2, "TALK_RANGE", 1, 6, 1);
    num("caca.REGEN_SIGHT", C, "Regeneração: sem monstro até (tiles)", G2, "REGEN_SIGHT", 1, 20, 1);
    num("caca.REGEN_MS", C, "Regeneração: intervalo (ms)", G2, "REGEN_MS", 200, 5000, 100);
    num("caca.REGEN_PCT", C, "Regeneração: % da vida por intervalo", G2, "REGEN_PCT", 0, 0.5, 0.01);

    // ---- Saque e economia ----
    var S = "Saque e economia";
    var D = ctx.DC.TUNE;
    num("saque.GOLD_BASE", S, "Ouro da etapa: base", D, "GOLD_BASE", 0, 50, 1);
    num("saque.GOLD_PER_ETAPA", S, "Ouro da etapa: por etapa", D, "GOLD_PER_ETAPA", 0, 20, 0.5);
    num("saque.GOLD_PER_RANK", S, "Ouro da etapa: bônus por rank", D, "GOLD_PER_RANK", 0, 1, 0.01);
    num("saque.GOLD_ETAPA_CAP", S, "Ouro da etapa: teto de etapa", D, "GOLD_ETAPA_CAP", 1, 200, 1);
    if (ctx.table && ctx.table.rules) {
      num("saque.itemChancePerEtapa", S, "Chance de item por etapa", ctx.table.rules, "itemChancePerEtapa", 0, 1, 0.01);
    }
    num("mochila.MAX_STACK", S, "Empilhamento máximo", ctx.IC.TUNE, "MAX_STACK", 1, 999, 1);
    num("mochila.CAPACITY", S, "Slots da mochila (mochila nova)", ctx.IC.TUNE, "CAPACITY", 1, 60, 1);

    return params;
  }

  function find(params, key) {
    for (var i = 0; i < params.length; i++) {
      if (params[i].key === key) return params[i];
    }
    return null;
  }

  function clamp(p, v) {
    var n = Number(v);
    if (!isFinite(n)) return null;
    return Math.min(p.max, Math.max(p.min, n));
  }

  // Aplica um valor (com limites). Devolve o valor efetivo ou null se inválido.
  function set(params, key, value) {
    var p = find(params, key);
    if (!p) return null;
    var v = clamp(p, value);
    if (v === null) return null;
    p.set(v);
    return v;
  }

  // Aplica vários valores. Devolve { applied, unknown } (chaves desconhecidas são ignoradas).
  function applyOverrides(params, overrides) {
    var applied = 0;
    var unknown = [];
    Object.keys(overrides || {}).forEach(function (key) {
      if (set(params, key, overrides[key]) === null) unknown.push(key);
      else applied += 1;
    });
    return { applied: applied, unknown: unknown };
  }

  // Valores atuais: { chave: valor }.
  function values(params) {
    var out = {};
    params.forEach(function (p) { out[p.key] = p.get(); });
    return out;
  }

  // Só o que difere do padrão do código: é isso que vai para tuning.json.
  function overridesOf(params) {
    var out = {};
    params.forEach(function (p) {
      if (p.get() !== p.def) out[p.key] = p.get();
    });
    return out;
  }

  // Volta todos os valores ao padrão do código.
  function resetAll(params) {
    params.forEach(function (p) { p.set(p.def); });
  }

  // Monta os parâmetros e já aplica overrides. Devolve a lista.
  function buildWith(ctx, overrides) {
    var params = build(ctx);
    applyOverrides(params, overrides);
    return params;
  }

  return {
    build: build,
    buildWith: buildWith,
    set: set,
    applyOverrides: applyOverrides,
    values: values,
    overridesOf: overridesOf,
    resetAll: resetAll,
    find: find
  };
});
