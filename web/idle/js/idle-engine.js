/* ============================================================
 *  Narutibia Idle — motor de progresso (lógica pura)
 *
 *  Missões geram etapas; a cada N etapas vira uma saga; a cada
 *  M sagas sobe um rank. Os contadores ficam em character.tree,
 *  pelas funções de web/idle/js/shinobi-system.js.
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

  // PLACEHOLDER: segundos por etapa, etapas por saga e sagas por rank
  var ETAPA_SECONDS = 15;
  var ETAPAS_PER_SAGA = 5;
  var SAGAS_PER_RANK = 3;

  // PLACEHOLDER: nomes e textos de missão
  var SAGA_NAMES = [
    "Saga da Vila",
    "Saga da Floresta",
    "Saga do Vale",
    "Saga das Montanhas",
    "Saga do Templo"
  ];

  var MISSION_TEXTS = [
    "Treinando controle de chakra",
    "Patrulhando os portões da vila",
    "Entregando um recado ao Hokage",
    "Caçando um bando de bandidos",
    "Meditando junto ao rio",
    "Praticando arremesso de shuriken"
  ];

  function createRun() {
    return { progress: 0, stepInSaga: 0 };
  }

  function nextRank(rank) {
    var idx = S.RANKS.indexOf(rank);
    if (idx < 0 || idx >= S.RANKS.length - 1) return null;
    return S.RANKS[idx + 1];
  }

  function missionText(etapas) {
    return MISSION_TEXTS[etapas % MISSION_TEXTS.length];
  }

  // Avança o tempo em `seconds` e devolve os eventos ocorridos.
  function tick(character, run, seconds) {
    var events = [];
    if (!(seconds > 0)) return events;

    run.progress += seconds;
    while (run.progress >= ETAPA_SECONDS) {
      run.progress -= ETAPA_SECONDS;
      S.addStep(character.tree);
      run.stepInSaga += 1;
      events.push({ type: "etapa", total: character.tree.counters.etapas });

      if (run.stepInSaga >= ETAPAS_PER_SAGA) {
        run.stepInSaga = 0;
        S.addSaga(character.tree);
        var sagas = character.tree.counters.sagas;
        events.push({
          type: "saga",
          name: SAGA_NAMES[(sagas - 1) % SAGA_NAMES.length],
          total: sagas
        });

        if (sagas % SAGAS_PER_RANK === 0) {
          var next = nextRank(character.rank);
          if (next) {
            character.rank = next;
            S.addRank(character.tree);
            events.push({ type: "rank", rank: next });
          }
        }
      }
    }
    return events;
  }

  return {
    ETAPA_SECONDS: ETAPA_SECONDS,
    ETAPAS_PER_SAGA: ETAPAS_PER_SAGA,
    SAGAS_PER_RANK: SAGAS_PER_RANK,
    SAGA_NAMES: SAGA_NAMES,
    MISSION_TEXTS: MISSION_TEXTS,
    createRun: createRun,
    nextRank: nextRank,
    missionText: missionText,
    tick: tick
  };
});
