// Afinidades iniciais: uma classe ninja, duas naturezas à escolha.
(function (root, factory) {
  if (typeof module === "object" && module.exports) module.exports = factory();
  else root.Affinity = factory();
})(typeof self !== "undefined" ? self : this, function () {
  "use strict";
  var data = {
    fogo:  { name: "Fogo", mark: "火", color: "#f18556", text: "+12% de ataque", atk: .12 },
    agua:  { name: "Água", mark: "水", color: "#64c6ee", text: "+25% de regeneração", regen: .25 },
    vento: { name: "Vento", mark: "風", color: "#83dfb0", text: "+15% de velocidade de movimento", move: .15 },
    terra: { name: "Terra", mark: "土", color: "#ddba73", text: "+15% de vida máxima", hp: .15 },
    raio:  { name: "Raio", mark: "雷", color: "#bdb1ff", text: "+12% de velocidade de ataque", speed: .12 }
  };
  var ids = Object.keys(data);
  function normalize(list) {
    return Array.isArray(list) ? ids.filter(function (id) { return list.indexOf(id) >= 0; }) : [];
  }
  function valid(list) { return Array.isArray(list) && list.length === 2 && normalize(list).length === 2; }
  function toggle(list, id) {
    var active = normalize(list);
    if (active.includes(id)) return active.filter(function (e) { return e !== id; });
    if (!ids.includes(id) || active.length >= 2) return active;
    return normalize(active.concat(id));
  }
  function bonuses(list) {
    var out = { atk: 1, hp: 1, regen: 1, speed: 1, move: 1 };
    normalize(list).forEach(function (id) {
      Object.keys(out).forEach(function (k) { out[k] += data[id][k] || 0; });
    });
    return out;
  }
  return { data: data, ids: ids, valid: valid, normalize: normalize, toggle: toggle, bonuses: bonuses };
});
