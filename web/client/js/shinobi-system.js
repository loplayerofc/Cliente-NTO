/* ============================================================
 *  Narutibia — sistemas Shinobi (lógica pura, sem DOM)
 *
 *  Regras de negócio da criação de personagem, do rank, dos
 *  pontos e da árvore shuriken. Roda no navegador (window.ShinobiSystem)
 *  e no Node (module.exports), para ser testado sem o cliente.
 *
 *  Itens marcados com PLACEHOLDER dependem do documento de design
 *  e precisam ser confirmados antes de ir para produção.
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

  // 5 elementos base (ordem canônica: define a chave das fusões)
  var ELEMENTS = ["fogo", "agua", "vento", "terra", "raio"];

  // PLACEHOLDER: 4 estágios de maestria (Iniciante → Mestre). Nomes e número a confirmar.
  var MASTERY_STAGES = ["iniciante", "intermediario", "avancado", "mestre"];
  var MASTERY_MAX = MASTERY_STAGES.length - 1;

  // Ranks visuais (sem vocação)
  var RANKS = ["aluno", "genin", "chunin", "jounin"];

  // PLACEHOLDER: 5 vilas (só afiliação). Nomes reais a confirmar.
  var VILLAGES = ["vila1", "vila2", "vila3", "vila4", "vila5"];

  // Towns do mapa (meta.json / extract_map.py)
  var TOWN = { TUTORIAL: 12, KONOHA: 1 };

  // Personagem novo nasce no nível 8
  var CREATE_LEVEL = 8;

  // Pontos: etapa = 1, saga = +2, rank = +2  →  etapas + 2×sagas + 2×ranks
  var POINTS = { step: 1, saga: 2, rank: 2 };

  // A árvore custa cerca de 1,6× o total de pontos.
  var TREE_COST_FACTOR = 1.6;

  // PLACEHOLDER: custo de cada avanço de maestria e de cada fusão, em pontos.
  var MASTERY_STEP_COST = 1;
  var FUSION_COST = 1;

  // Looktypes propostos para os ranks: IDs livres em serv/data/XML/outfits.xml.
  // Só são válidos depois de confirmar no Tibia.dat (ver web/SHINOBI-SISTEMAS.md).
  var RANK_LOOKTYPES = { aluno: 21, genin: 22, chunin: 23, jounin: 24 };

  // Nomes das fusões. Fontes divergentes marcadas no documento de design.
  var FUSION_NAMES = {
    "fogo+raio": "Bakuton",   // fonte a confirmar
    "raio+terra": "Kōton",    // fonte a confirmar
    "raio+vento": "Subaton"   // marcado como implícito no design
  };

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

  // Todas as combinações de 2 elementos base: 10 fusões.
  function fusionList() {
    var out = [];
    for (var i = 0; i < ELEMENTS.length; i++) {
      for (var j = i + 1; j < ELEMENTS.length; j++) {
        var a = ELEMENTS[i];
        var b = ELEMENTS[j];
        var id = a + "+" + b;
        out.push({ id: id, a: a, b: b, name: FUSION_NAMES[id] || null });
      }
    }
    return out;
  }

  function fusionId(x, y) {
    var ix = ELEMENTS.indexOf(x);
    var iy = ELEMENTS.indexOf(y);
    if (ix < 0 || iy < 0 || ix === iy) {
      throw new Error("fusão exige dois elementos base distintos");
    }
    return ix < iy ? x + "+" + y : y + "+" + x;
  }

  // ---------- Estado da árvore ----------

  function createTreeState() {
    var mastery = {};
    ELEMENTS.forEach(function (e) { mastery[e] = 0; });
    return {
      counters: { etapas: 0, sagas: 0, ranks: 0 },
      mastery: mastery,
      fusions: {},
      spent: 0
    };
  }

  function available(state) {
    return pointsTotal(state.counters) - state.spent;
  }

  function addStep(state) {
    state.counters.etapas += 1;
    return state;
  }

  // Sagas sempre contam, independente do nível do personagem.
  function addSaga(state) {
    state.counters.sagas += 1;
    return state;
  }

  function addRank(state) {
    state.counters.ranks += 1;
    return state;
  }

  function upgradeMastery(state, element) {
    if (ELEMENTS.indexOf(element) < 0) {
      throw new Error("elemento desconhecido: " + element);
    }
    var current = state.mastery[element];
    if (current >= MASTERY_MAX) {
      throw new Error(element + " já está no máximo");
    }
    if (available(state) < MASTERY_STEP_COST) {
      throw new Error("pontos insuficientes");
    }
    state.mastery[element] = current + 1;
    state.spent += MASTERY_STEP_COST;
    return state;
  }

  // Fusão exige os dois elementos base em Mestre.
  function canUnlockFusion(state, x, y) {
    var id = fusionId(x, y);
    if (state.fusions[id]) return false;
    return state.mastery[x] === MASTERY_MAX && state.mastery[y] === MASTERY_MAX;
  }

  function unlockFusion(state, x, y) {
    if (!canUnlockFusion(state, x, y)) {
      throw new Error("fusão indisponível: exige " + x + " e " + y + " em Mestre");
    }
    if (available(state) < FUSION_COST) {
      throw new Error("pontos insuficientes");
    }
    state.fusions[fusionId(x, y)] = true;
    state.spent += FUSION_COST;
    return state;
  }

  // Respec: devolve todos os pontos gastos e limpa maestria e fusões.
  // O custo é pago em outra moeda (wallet), por isso é um parâmetro explícito.
  function respec(state, wallet, price) {
    if (!Number.isFinite(price) || price < 0) {
      throw new Error("preço de respec inválido");
    }
    if (wallet < price) {
      throw new Error("saldo insuficiente para respec");
    }
    var fresh = createTreeState();
    fresh.counters = state.counters;
    return { state: fresh, wallet: wallet - price };
  }

  // ---------- Criação de personagem ----------

  var NAME_RE = /^[A-Za-zÀ-ÿ]+( [A-Za-zÀ-ÿ]+)*$/; // PLACEHOLDER: regra de nome a confirmar

  // cfg: { hairStyles: [...], eyeStyles: [...] } — listas vindas do cliente 8.60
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
    ["hairColor", "eyeColor"].forEach(function (k) {
      var v = input[k];
      if (!Number.isInteger(v) || v < 0 || v > 132) {
        errors.push(k + " deve ser inteiro entre 0 e 132");
      }
    });

    if (errors.length) {
      var err = new Error(errors.join("; "));
      err.details = errors;
      throw err;
    }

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
      tree: createTreeState()
    };
  }

  // Após o tutorial o personagem vai para Konoha.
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
    MASTERY_STAGES: MASTERY_STAGES,
    MASTERY_MAX: MASTERY_MAX,
    RANKS: RANKS,
    VILLAGES: VILLAGES,
    TOWN: TOWN,
    CREATE_LEVEL: CREATE_LEVEL,
    POINTS: POINTS,
    TREE_COST_FACTOR: TREE_COST_FACTOR,
    MASTERY_STEP_COST: MASTERY_STEP_COST,
    FUSION_COST: FUSION_COST,
    RANK_LOOKTYPES: RANK_LOOKTYPES,
    pointsTotal: pointsTotal,
    treeCostCeiling: treeCostCeiling,
    fusionList: fusionList,
    fusionId: fusionId,
    createTreeState: createTreeState,
    available: available,
    addStep: addStep,
    addSaga: addSaga,
    addRank: addRank,
    upgradeMastery: upgradeMastery,
    canUnlockFusion: canUnlockFusion,
    unlockFusion: unlockFusion,
    respec: respec,
    createCharacter: createCharacter,
    townAfterTutorial: townAfterTutorial,
    rankLooktype: rankLooktype,
    canSwitchRank: canSwitchRank
  };
});
