/* ============================================================
 *  Narutibia Idle — motor de progresso por missões (lógica pura)
 *
 *  Cada missão concluída vira uma etapa. Cinco etapas formam uma
 *  saga. A cada três sagas o personagem sobe de rank.
 *  Missões de caça (matar N de um monstro) e de conversa (falar com
 *  um NPC). Não há tempo ocioso: o progresso vem da jogada.
 *
 *  Valores marcados como PLACEHOLDER precisam ser confirmados.
 * ============================================================ */
(function (root, factory) {
  if (typeof module === "object" && module.exports) {
    module.exports = factory(require("./shinobi-system.js"));
  } else {
    root.IdleEngine = factory(root.ShinobiSystem);
  }
})(typeof self !== "undefined" ? self : this, function (S) {
  "use strict";

  // PLACEHOLDER: missões por saga (= etapas por saga) e sagas por rank.
  // Valores ajustáveis em tempo real (painel de desenvolvimento, ver tuning-params.js).
  var TUNE = {
    MISSIONS_PER_SAGA: 5,
    SAGAS_PER_RANK: 3,
    KILL_BASE: 4,
    KILL_STEP: 1,
    KILL_MAX: 15
  };

  // PLACEHOLDER: nomes de sagas.
  var SAGA_NAMES = [
    "Saga da Vila",
    "Saga da Floresta",
    "Saga do Vale",
    "Saga das Montanhas",
    "Saga do Templo"
  ];

  // Caça: cada missão aceita um par de monstros (ids de combat-core.js).
  var KILL_PAIRS = [["mouse", "wolf"], ["boxer", "bandit"], ["icewolf", "samurai"]];
  // Conversa: NPCs de world-core.js.
  var TALK_TARGETS = ["hokage", "tsunade", "iruka", "kakashi", "anko"];

  // PLACEHOLDER: quantidade de caça cresce com a saga, até um teto.

  function createRun() {
    return { sagaIndex: 0, missionIndex: 0, count: 0 };
  }

  // Missão atual, com o progresso já contado.
  function missionAt(run) {
    var s = run.sagaIndex;
    var m = run.missionIndex;
    if (m === TUNE.MISSIONS_PER_SAGA - 1) {
      return {
        type: "talk",
        npc: TALK_TARGETS[s % TALK_TARGETS.length],
        need: 1,
        progress: 0,
        saga: s + 1,
        number: m + 1
      };
    }
    return {
      type: "kill",
      monsters: KILL_PAIRS[(s * 4 + m) % KILL_PAIRS.length],
      need: Math.min(TUNE.KILL_MAX, TUNE.KILL_BASE + s * TUNE.KILL_STEP),
      progress: run.count,
      saga: s + 1,
      number: m + 1
    };
  }

  function nextRank(rank) {
    var idx = S.RANKS.indexOf(rank);
    if (idx < 0 || idx >= S.RANKS.length - 1) return null;
    return S.RANKS[idx + 1];
  }

  function sagaName(sagaIndex) {
    return SAGA_NAMES[sagaIndex % SAGA_NAMES.length];
  }

  // Conclui a missão atual: etapa, e se fechar a saga, saga e possivelmente rank.
  function completeMission(character, run) {
    var events = [];
    S.addStep(character.tree);
    run.count = 0;
    run.missionIndex += 1;
    events.push({ type: "etapa", total: character.tree.counters.etapas });

    if (run.missionIndex >= TUNE.MISSIONS_PER_SAGA) {
      var finished = run.sagaIndex;
      run.missionIndex = 0;
      run.sagaIndex += 1;
      S.addSaga(character.tree);
      var sagas = character.tree.counters.sagas;
      events.push({ type: "saga", name: sagaName(finished), total: sagas });

      if (sagas % TUNE.SAGAS_PER_RANK === 0) {
        var next = nextRank(character.rank);
        if (next) {
          character.rank = next;
          S.addRank(character.tree);
          events.push({ type: "rank", rank: next });
        }
      }
    }
    return events;
  }

  // Um monstro morreu. Conta na missão de caça se for um dos alvos.
  function onKill(character, run, monsterId) {
    var m = missionAt(run);
    if (m.type !== "kill" || m.monsters.indexOf(monsterId) < 0) return [];
    run.count += 1;
    if (run.count >= m.need) return completeMission(character, run);
    return [];
  }

  // Falou com um NPC. Conclui a missão de conversa se for o alvo.
  function onTalk(character, run, npcId) {
    var m = missionAt(run);
    if (m.type !== "talk" || m.npc !== npcId) return [];
    return completeMission(character, run);
  }

  return {
    TUNE: TUNE,
    MISSIONS_PER_SAGA: TUNE.MISSIONS_PER_SAGA,
    SAGAS_PER_RANK: TUNE.SAGAS_PER_RANK,
    SAGA_NAMES: SAGA_NAMES,
    KILL_PAIRS: KILL_PAIRS,
    TALK_TARGETS: TALK_TARGETS,
    createRun: createRun,
    missionAt: missionAt,
    nextRank: nextRank,
    sagaName: sagaName,
    onKill: onKill,
    onTalk: onTalk
  };
});
