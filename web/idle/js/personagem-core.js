/*
 * personagem-core.js — aparência do shinobi no site idle (sem cliente OT).
 *
 * Tudo vem de web/idle/data/personagem/catalogo.json:
 *   - cabelos: lista de estilos (arquivo PNG em tons de cinza, tingido pela cor escolhida)
 *   - coresCabelo: paleta em hex; o personagem guarda o índice
 *   - addons: slots 1 e 2 (PNG colorido, sobreposto); custo 0 = gratuito
 *
 * Para acrescentar um cabelo ou um addon, basta incluir a entrada no catálogo.
 * Este módulo não depende do DOM e roda em Node (testes).
 */
(function (root, factory) {
  if (typeof module === "object" && module.exports) {
    module.exports = factory();
  } else {
    root.PersonagemCore = factory();
  }
})(typeof self !== "undefined" ? self : this, function () {
  "use strict";

  var HEX_RE = /^#[0-9a-fA-F]{6}$/;
  var ID_RE = /^[a-z][a-z0-9-]{1,30}$/;

  function erro(msg) {
    var e = new Error(msg);
    e.details = [msg];
    return e;
  }

  // Valida a estrutura do catálogo. Lança erro com todos os problemas encontrados.
  function validarCatalogo(c) {
    var errs = [];
    if (!c || typeof c !== "object") throw erro("catálogo vazio");
    if (c.tamanho !== 64) errs.push("tamanho deve ser 64");
    if (!Array.isArray(c.cabelos) || c.cabelos.length < 1) errs.push("cabelos: precisa de pelo menos 1 estilo");
    if (!c.corpos || typeof c.corpos !== "object") errs.push("corpos: falta o mapa rank -> arquivo");
    Object.keys(c.corpos || {}).forEach(function (r) {
      if (!ID_RE.test(r)) errs.push("rank inválido em corpos: " + r);
      if (!c.corpos[r]) errs.push("corpo sem arquivo: " + r);
    });
    var ids = {};
    (c.cabelos || []).forEach(function (h) {
      if (!ID_RE.test(h.id || "")) errs.push("cabelo com id inválido: " + h.id);
      if (ids[h.id]) errs.push("cabelo duplicado: " + h.id);
      ids[h.id] = true;
      if (!h.arquivo) errs.push("cabelo sem arquivo: " + h.id);
    });
    if (!Array.isArray(c.coresCabelo) || c.coresCabelo.length < 1) errs.push("coresCabelo vazio");
    (c.coresCabelo || []).forEach(function (cor) {
      if (!HEX_RE.test(cor)) errs.push("cor inválida: " + cor);
    });
    if (!Array.isArray(c.coresOlhos) || c.coresOlhos.length < 1) errs.push("coresOlhos vazio");
    (c.coresOlhos || []).forEach(function (cor) {
      if (!HEX_RE.test(cor)) errs.push("cor de olho inválida: " + cor);
    });
    if (!Array.isArray(c.olhos) || c.olhos.length < 1) errs.push("olhos: precisa de pelo menos 1 estilo");
    var oIds = {};
    (c.olhos || []).forEach(function (o) {
      if (!ID_RE.test(o.id || "")) errs.push("estilo de olhos com id inválido: " + o.id);
      if (oIds[o.id]) errs.push("estilo de olhos duplicado: " + o.id);
      oIds[o.id] = true;
      (o.pixels || []).concat(o.realce || []).forEach(function (px) {
        if (!Array.isArray(px) || px.length !== 2 || px.some(function (v) { return !Number.isInteger(v) || v < 0 || v > 63; })) {
          errs.push("pixel de olho fora do quadro 64x64 em " + o.id);
        }
      });
    });
    if (!Array.isArray(c.addons)) errs.push("addons precisa ser uma lista");
    var slots = {};
    (c.addons || []).forEach(function (a) {
      if (a.slot !== 1 && a.slot !== 2) errs.push("addon com slot inválido: " + a.slot);
      if (slots[a.slot]) errs.push("slot de addon duplicado: " + a.slot);
      slots[a.slot] = true;
      if (!ID_RE.test(a.id || "")) errs.push("addon com id inválido: " + a.id);
      if (!a.arquivo) errs.push("addon sem arquivo: " + a.id);
      if (typeof a.custo !== "number" || a.custo < 0) errs.push("custo inválido no addon " + a.id);
    });
    if (errs.length) {
      var e = erro(errs.join("; "));
      e.details = errs;
      throw e;
    }
    return c;
  }

  // Valida a escolha: { cabelo: id, corCabelo: índice, addons: [slots] }.
  // Devolve { ok, erros, custoPP }.
  function validarEscolha(c, esc) {
    var erros = [];
    var hair = (c.cabelos || []).filter(function (h) { return h.id === esc.cabelo; })[0];
    if (!hair) erros.push("estilo de cabelo inválido");
    if (esc.rank !== undefined && !(c.corpos && c.corpos[esc.rank])) erros.push("rank sem corpo: " + esc.rank);
    if (esc.olhos !== undefined) {
      var eyes = (c.olhos || []).filter(function (o) { return o.id === esc.olhos; })[0];
      if (!eyes) erros.push("estilo de olhos inválido");
      if (!Number.isInteger(esc.corOlhos) || esc.corOlhos < 0 || esc.corOlhos >= c.coresOlhos.length) {
        erros.push("cor de olhos inválida");
      }
    }
    if (!Number.isInteger(esc.corCabelo) || esc.corCabelo < 0 || esc.corCabelo >= c.coresCabelo.length) {
      erros.push("cor de cabelo inválida");
    }
    var addons = esc.addons || [];
    var custo = 0;
    var vistos = {};
    addons.forEach(function (slot) {
      if (vistos[slot]) { erros.push("addon repetido: " + slot); return; }
      vistos[slot] = true;
      var a = c.addons.filter(function (x) { return x.slot === slot; })[0];
      if (!a) { erros.push("addon inexistente no slot " + slot); return; }
      custo += a.custo;
    });
    return { ok: erros.length === 0, erros: erros, custoPP: custo };
  }

  // Lista de camadas na ordem de desenho, só com o que o personagem usa.
  // Cada camada: { camada, arquivo, cor?, tingir? }. A cor é hex, usada só se tingir=true.
  function montarCamadas(c, esc) {
    var r = validarEscolha(c, esc);
    if (!r.ok) throw erro(r.erros.join("; "));
    var hair = c.cabelos.filter(function (h) { return h.id === esc.cabelo; })[0];
    var out = [];
    c.ordemCamadas.forEach(function (nome) {
      if (nome === "corpo") {
        var corpo = { camada: "corpo" };
        if (esc.rank !== undefined) corpo.arquivo = c.corpos[esc.rank];
        out.push(corpo);
      } else if (nome === "olhos") {
        if (esc.olhos !== undefined) {
          var eyes = c.olhos.filter(function (o) { return o.id === esc.olhos; })[0];
          out.push({ camada: "olhos", pixels: eyes.pixels, realce: eyes.realce || [], cor: c.coresOlhos[esc.corOlhos], tingir: false });
        }
      } else if (nome === "cabelo") {
        out.push({ camada: "cabelo", arquivo: hair.arquivo, tingir: !!hair.tingir, cor: c.coresCabelo[esc.corCabelo] });
      } else if (nome.indexOf("addon") === 0) {
        var slot = Number(nome.slice(5));
        if ((esc.addons || []).indexOf(slot) >= 0) {
          var a = c.addons.filter(function (x) { return x.slot === slot; })[0];
          out.push({ camada: nome, arquivo: a.arquivo, tingir: false });
        }
      }
    });
    return out;
  }

  // Lista de todos os arquivos de imagem do catálogo (para pré-carregar).
  function arquivos(c) {
    var lista = c.cabelos.map(function (h) { return h.arquivo; });
    Object.keys(c.corpos || {}).forEach(function (r) { lista.push(c.corpos[r]); });
    c.addons.forEach(function (a) { lista.push(a.arquivo); });
    return lista;
  }

  return {
    validarCatalogo: validarCatalogo,
    validarEscolha: validarEscolha,
    montarCamadas: montarCamadas,
    arquivos: arquivos
  };
});
