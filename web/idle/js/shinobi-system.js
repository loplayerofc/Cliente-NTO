/* ============================================================
 *  Narutibia Idle — sistemas Shinobi (lógica pura, sem DOM)
 *
 *  Criação do personagem, pontos, árvore shuriken (hub, 4 braços e
 *  anel externo), maestria, fusões, respec e Guarda-Roupa.
 *  Roda no navegador (window.ShinobiSystem) e no Node (module.exports).
 *
 *  Regras fixas: sem vocações; nada de permissão "Everyone"; looktypes
 *  só entre IDs livres; acessórios só do 8.60.
 *  Valores marcados como PLACEHOLDER dependem do documento de design,
 *  que não está no repositório.
 * ============================================================ */
(function (root, factory) {
  if (typeof module === "object" && module.exports) {
    module.exports = factory();
  } else {
    root.ShinobiSystem = factory();
  }
})(typeof self !== "undefined" ? self : this, function () {
  "use strict";

  // ---------- Constantes ----------

  // 5 elementos base. A ordem canônica define a chave das fusões.
  var ELEMENTS = ["fogo", "agua", "vento", "terra", "raio"];
  var ELEMENT_LABEL = { fogo: "Fogo", agua: "Água", vento: "Vento", terra: "Terra", raio: "Raio" };

  // PLACEHOLDER: 4 estágios de maestria (Iniciante → Mestre). 0 = não aprendido.
  var MASTERY_MAX = 4;
  var STAGE_LABEL = ["Não aprendido", "Iniciante", "Intermediário", "Avançado", "Mestre"];

  // Ranks visuais (sem vocação).
  var RANKS = ["aluno", "genin", "chunin", "jounin"];
  var RANK_LABEL = { aluno: "Aluno", genin: "Genin", chunin: "Chunin", jounin: "Jounin" };
  // PROPOSTO: IDs livres em serv/data/XML/outfits.xml. Confirmar no Tibia.dat antes de usar.
  var RANK_LOOKTYPES = { aluno: 21, genin: 22, chunin: 23, jounin: 24 };

  // PLACEHOLDER: 5 vilas (só afiliação). Nomes reais a confirmar.
  var VILLAGES = ["vila1", "vila2", "vila3", "vila4", "vila5"];
  var VILLAGE_LABEL = { vila1: "Vila 1", vila2: "Vila 2", vila3: "Vila 3", vila4: "Vila 4", vila5: "Vila 5" };

  // Towns do mapa (web/idle/data/world/towns.json).
  var TOWN = { TUTORIAL: 12, KONOHA: 1 };

  // Personagem novo nasce no nível 8.
  var CREATE_LEVEL = 8;

  // Pontos: etapa = 1, saga = 2, rank = 2  →  etapas + 2×sagas + 2×ranks.
  var POINTS = { step: 1, saga: 2, rank: 2 };

  // A árvore tem custo total ≈ 1,6× os pontos de referência.
  var TREE_COST_FACTOR = 1.6;
  // PLACEHOLDER: pontos de referência usados para conferir o 1,6×.
  var REFERENCE_POINTS = 30;

  // PLACEHOLDER: Premium Points (PP) ganhos por saga; custo de respec e de addon.
  var PP_PER_SAGA = 1;
  var RESPEC_COST_PP = 10;
  var ADDON_COST_PP = 5;
  // 8.60: no máximo 2 addons por outfit.
  var ADDON_SLOTS = 2;

  // Fusões equipáveis: 2 ativas e 1 passiva ao mesmo tempo.
  var EQUIP_SLOTS = { ativa: 2, passiva: 1 };

  // Nomes das fusões, pela chave canônica (ordem de ELEMENTS). Fontes divergentes no documento de design.
  var FUSION_NAMES = {
    "fogo+raio": "Bakuton",   // fonte a confirmar
    "terra+raio": "Kōton",    // fonte a confirmar
    "vento+raio": "Subaton"   // marcado como implícito no design
  };

  // Layout da árvore: hub no centro, 4 braços de 3 nós e anel de 6 nós.
  var ARMS = ["N", "E", "S", "W"];
  var ARM_DIR = { N: { x: 0, y: -1 }, E: { x: 1, y: 0 }, S: { x: 0, y: 1 }, W: { x: -1, y: 0 } };
  var ARM_LEN = 3;
  var RING_LEN = 6;
  var RING_RADIUS = 4;

  var NAME_RE = /^[A-Za-zÀ-ÿ]+( [A-Za-zÀ-ÿ]+)*$/; // PLACEHOLDER: regra de nome a confirmar

  // ---------- Pontos ----------

  function assertCount(n, label) {
    if (!Number.isInteger(n) || n < 0) {
      throw new Error(label + " deve ser inteiro >= 0");
    }
  }

  function pointsTotal(counters) {
    assertCount(counters.etapas, "etapas");
    assertCount(counters.sagas, "sagas");
    assertCount(counters.ranks, "ranks");
    return (
      counters.etapas * POINTS.step +
      counters.sagas * POINTS.saga +
      counters.ranks * POINTS.rank
    );
  }

  function treeCostCeiling(total) {
    return Math.round(total * TREE_COST_FACTOR);
  }

  // ---------- Fusões ----------

  function fusionId(x, y) {
    var ix = ELEMENTS.indexOf(x);
    var iy = ELEMENTS.indexOf(y);
    if (ix < 0 || iy < 0 || ix === iy) {
      throw new Error("fusão exige dois elementos base distintos");
    }
    return ix < iy ? x + "+" + y : y + "+" + x;
  }

  // Todas as combinações de 2 elementos base: 10 fusões.
  function fusionList() {
    var out = [];
    for (var i = 0; i < ELEMENTS.length; i++) {
      for (var j = i + 1; j < ELEMENTS.length; j++) {
        var id = fusionId(ELEMENTS[i], ELEMENTS[j]);
        out.push({ id: id, a: ELEMENTS[i], b: ELEMENTS[j], name: FUSION_NAMES[id] || null });
      }
    }
    return out;
  }

  // ---------- Árvore (nós) ----------

  function masteryId(element, level) {
    return "m:" + element + ":" + level;
  }

  // Monta os nós da árvore. Custo total = 20 (maestria) + 10 (fusões) + 18 (layout) = 48.
  function buildTree() {
    var nodes = [];

    ELEMENTS.forEach(function (e) {
      for (var L = 1; L <= MASTERY_MAX; L++) {
        nodes.push({
          id: masteryId(e, L),
          kind: "maestria",
          element: e,
          level: L,
          cost: 1,
          req: L > 1 ? [masteryId(e, L - 1)] : [],
          label: ELEMENT_LABEL[e] + ": " + STAGE_LABEL[L]
        });
      }
    });

    fusionList().forEach(function (f, i) {
      nodes.push({
        id: "f:" + f.id,
        kind: "fusao",
        pair: [f.a, f.b],
        cost: 1,
        req: [masteryId(f.a, MASTERY_MAX), masteryId(f.b, MASTERY_MAX)],
        type: i % 2 === 0 ? "ativa" : "passiva", // PLACEHOLDER: tipo por fusão
        label: f.name || ELEMENT_LABEL[f.a] + " + " + ELEMENT_LABEL[f.b]
      });
    });

    nodes.push({ id: "hub", kind: "hub", cost: 0, req: [], pos: { x: 0, y: 0 } });

    ARMS.forEach(function (a) {
      var d = ARM_DIR[a];
      for (var j = 0; j < ARM_LEN; j++) {
        nodes.push({
          id: "a:" + a + ":" + j,
          kind: "braco",
          cost: 1,
          req: j === 0 ? ["hub"] : ["a:" + a + ":" + (j - 1)],
          pos: { x: d.x * (j + 1), y: d.y * (j + 1) }
        });
      }
    });

    for (var i = 0; i < RING_LEN; i++) {
      var ang = -Math.PI / 2 + (2 * Math.PI * i) / RING_LEN;
      nodes.push({
        id: "r:" + i,
        kind: "anel",
        cost: 1,
        req: i === 0 ? ["a:N:" + (ARM_LEN - 1)] : ["r:" + (i - 1)],
        pos: {
          x: Math.round(RING_RADIUS * Math.cos(ang)),
          y: Math.round(RING_RADIUS * Math.sin(ang))
        }
      });
    }
    return nodes;
  }

  var NODES = buildTree();
  var NODE_BY_ID = {};
  NODES.forEach(function (n) { NODE_BY_ID[n.id] = n; });

  function treeTotalCost() {
    return NODES.reduce(function (s, n) { return s + n.cost; }, 0);
  }

  // ---------- Estado da árvore ----------

  // elements: os 2 elementos escolhidos na criação. Começam em Iniciante, de graça.
  function createTree(elements) {
    var list = (elements || []).slice();
    var unlocked = { hub: true };
    list.forEach(function (e) { unlocked[masteryId(e, 1)] = true; });
    return {
      elements: list,
      counters: { etapas: 0, sagas: 0, ranks: 0 },
      unlocked: unlocked,
      spent: 0,
      equipped: { ativa: [], passiva: [] },
      pp: 0,
      respecs: 0
    };
  }

  function available(state) {
    return pointsTotal(state.counters) - state.spent;
  }

  function addStep(state) {
    state.counters.etapas += 1;
    return state;
  }

  // Sagas sempre contam, sem trava de nível. Cada saga também rende PP.
  function addSaga(state) {
    state.counters.sagas += 1;
    state.pp += PP_PER_SAGA;
    return state;
  }

  function addRank(state) {
    state.counters.ranks += 1;
    return state;
  }

  function canBuy(state, id) {
    var n = NODE_BY_ID[id];
    if (!n) return { ok: false, reason: "nó desconhecido" };
    if (state.unlocked[id]) return { ok: false, reason: "já desbloqueado" };
    var missing = n.req.filter(function (r) { return !state.unlocked[r]; });
    if (missing.length) return { ok: false, reason: "falta pré-requisito: " + missing.join(", ") };
    if (available(state) < n.cost) return { ok: false, reason: "pontos insuficientes" };
    return { ok: true, reason: "" };
  }

  function buyNode(state, id) {
    var c = canBuy(state, id);
    if (!c.ok) throw new Error(c.reason);
    state.unlocked[id] = true;
    state.spent += NODE_BY_ID[id].cost;
    return state;
  }

  // Maior nível de maestria desbloqueado de um elemento (0 = não aprendido).
  function masteryLevel(state, element) {
    var lvl = 0;
    for (var L = 1; L <= MASTERY_MAX; L++) {
      if (state.unlocked[masteryId(element, L)]) lvl = L;
    }
    return lvl;
  }

  function equip(state, id) {
    var n = NODE_BY_ID[id];
    if (!n || n.kind !== "fusao") throw new Error("só fusões podem ser equipadas");
    if (!state.unlocked[id]) throw new Error("fusão ainda não desbloqueada");
    var list = state.equipped[n.type];
    if (list.indexOf(id) >= 0) return state;
    if (list.length >= EQUIP_SLOTS[n.type]) {
      throw new Error("slot de fusão " + n.type + " cheio (" + EQUIP_SLOTS[n.type] + ")");
    }
    list.push(id);
    return state;
  }

  function unequip(state, id) {
    ["ativa", "passiva"].forEach(function (t) {
      var i = state.equipped[t].indexOf(id);
      if (i >= 0) state.equipped[t].splice(i, 1);
    });
    return state;
  }

  // Respec: devolve os pontos gastos e volta a árvore ao estado inicial.
  // Custa PP. Os counters (etapas, sagas, ranks) não mudam.
  function respec(state) {
    if (state.pp < RESPEC_COST_PP) {
      throw new Error("Premium Points insuficientes para respec (precisa de " + RESPEC_COST_PP + ")");
    }
    var fresh = createTree(state.elements);
    fresh.counters = state.counters;
    fresh.pp = state.pp - RESPEC_COST_PP;
    fresh.respecs = state.respecs + 1;
    return fresh;
  }

  // ---------- Guarda-Roupa ----------

  function buyAddon(character, slot, custo) {
    var cost = custo === undefined ? ADDON_COST_PP : custo;
    if (!Number.isInteger(slot) || slot < 1 || slot > ADDON_SLOTS) {
      throw new Error("addon inválido: " + slot);
    }
    if (character.addons.indexOf(slot) >= 0) throw new Error("addon já comprado");
    if (character.tree.pp < cost) throw new Error("Premium Points insuficientes");
    character.tree.pp -= cost;
    character.addons.push(slot);
    character.addons.sort();
    return character;
  }

  // ---------- Criação de personagem ----------

  // cfg: { hairStyles: [...], eyeStyles: [...] } — listas vindas do cliente 8.60.
  function createCharacter(input, cfg) {
    var errors = [];
    var name = (input.name || "").trim();

    if (name.length < 3 || name.length > 20) {
      errors.push("nome deve ter de 3 a 20 caracteres");
    } else if (!NAME_RE.test(name)) {
      errors.push("nome aceita apenas letras e espaços simples");
    }
    if (VILLAGES.indexOf(input.village) < 0) {
      errors.push("vila inválida");
    }
    if (cfg.hairStyles.indexOf(input.hairStyle) < 0) {
      errors.push("estilo de cabelo inválido");
    }
    if (cfg.eyeStyles.indexOf(input.eyeStyle) < 0) {
      errors.push("estilo de olhos inválido");
    }
    var maxHair = cfg.hairColors ? cfg.hairColors.length - 1 : 132;
    var v = input.hairColor;
    if (!Number.isInteger(v) || v < 0 || v > maxHair) {
      errors.push("hairColor deve ser inteiro entre 0 e " + maxHair);
    }
    var maxEye = cfg.eyeColors ? cfg.eyeColors.length - 1 : 132;
    var vEye = input.eyeColor;
    if (!Number.isInteger(vEye) || vEye < 0 || vEye > maxEye) {
      errors.push("eyeColor deve ser inteiro entre 0 e " + maxEye);
    }

    // Addons escolhidos na criação: só os gratuitos (custo 0). Pagos são comprados depois.
    var addonsIn = input.addons || [];
    var vistos = {};
    addonsIn.forEach(function (slot) {
      if (!Number.isInteger(slot) || slot < 1 || slot > ADDON_SLOTS) {
        errors.push("addon inválido: " + slot);
      } else if (vistos[slot]) {
        errors.push("addon repetido: " + slot);
      } else if (cfg.addonCosts && cfg.addonCosts[slot] > 0) {
        errors.push("addon " + slot + " é pago: compre depois da criação");
      }
      vistos[slot] = true;
    });

    var els = input.elements || [];
    if (els.length !== 2 || els[0] === els[1] || els.some(function (e) { return ELEMENTS.indexOf(e) < 0; })) {
      errors.push("escolha exatamente 2 elementos diferentes");
    }

    if (errors.length) {
      var err = new Error(errors.join("; "));
      err.details = errors;
      throw err;
    }

    var chosen = ELEMENTS.filter(function (e) { return els.indexOf(e) >= 0; });
    return {
      name: name,
      village: input.village,
      hairStyle: input.hairStyle,
      eyeStyle: input.eyeStyle,
      hairColor: input.hairColor,
      eyeColor: input.eyeColor,
      level: CREATE_LEVEL,
      townId: TOWN.TUTORIAL,
      rank: "aluno", // PLACEHOLDER: rank inicial assumido como Aluno
      addons: addonsIn.slice().sort(),
      tree: createTree(chosen)
    };
  }

  // Depois do tutorial (town 12) o personagem segue para Konoha (town 1).
  function townAfterTutorial() {
    return TOWN.KONOHA;
  }

  // ---------- Rank e visual ----------

  function rankLooktype(rank) {
    if (!Object.prototype.hasOwnProperty.call(RANK_LOOKTYPES, rank)) {
      throw new Error("rank desconhecido: " + rank);
    }
    return RANK_LOOKTYPES[rank];
  }

  // Troca livre, apenas entre ranks já desbloqueados.
  function canSwitchRank(target, unlocked) {
    return RANKS.indexOf(target) >= 0 && unlocked.indexOf(target) >= 0;
  }

  return {
    ELEMENTS: ELEMENTS,
    ELEMENT_LABEL: ELEMENT_LABEL,
    MASTERY_MAX: MASTERY_MAX,
    STAGE_LABEL: STAGE_LABEL,
    RANKS: RANKS,
    RANK_LABEL: RANK_LABEL,
    RANK_LOOKTYPES: RANK_LOOKTYPES,
    VILLAGES: VILLAGES,
    VILLAGE_LABEL: VILLAGE_LABEL,
    TOWN: TOWN,
    CREATE_LEVEL: CREATE_LEVEL,
    POINTS: POINTS,
    TREE_COST_FACTOR: TREE_COST_FACTOR,
    REFERENCE_POINTS: REFERENCE_POINTS,
    PP_PER_SAGA: PP_PER_SAGA,
    RESPEC_COST_PP: RESPEC_COST_PP,
    ADDON_COST_PP: ADDON_COST_PP,
    ADDON_SLOTS: ADDON_SLOTS,
    EQUIP_SLOTS: EQUIP_SLOTS,
    FUSION_NAMES: FUSION_NAMES,
    NODES: NODES,
    NODE_BY_ID: NODE_BY_ID,
    pointsTotal: pointsTotal,
    treeCostCeiling: treeCostCeiling,
    treeTotalCost: treeTotalCost,
    fusionList: fusionList,
    fusionId: fusionId,
    masteryId: masteryId,
    createTree: createTree,
    available: available,
    addStep: addStep,
    addSaga: addSaga,
    addRank: addRank,
    canBuy: canBuy,
    buyNode: buyNode,
    masteryLevel: masteryLevel,
    equip: equip,
    unequip: unequip,
    respec: respec,
    buyAddon: buyAddon,
    createCharacter: createCharacter,
    townAfterTutorial: townAfterTutorial,
    rankLooktype: rankLooktype,
    canSwitchRank: canSwitchRank
  };
});
