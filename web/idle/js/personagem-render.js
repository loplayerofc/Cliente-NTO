/*
 * personagem-render.js — desenho das camadas do personagem (navegador).
 * Usado pelo mapa (map-view.js) e pela prévia da criação (create-ui.js).
 * As camadas vêm de PersonagemCore.montarCamadas.
 */
(function (root, factory) {
  root.PersonagemRender = factory();
})(typeof self !== "undefined" ? self : this, function () {
  "use strict";

  var tintCache = {};

  // Imagem em tons de cinza tingida pela cor (multiplicação), com cache.
  function tingido(arquivo, img, hex) {
    var key = arquivo + "|" + hex;
    if (tintCache[key]) return tintCache[key];
    var c = document.createElement("canvas");
    c.width = img.naturalWidth;
    c.height = img.naturalHeight;
    var g = c.getContext("2d");
    g.drawImage(img, 0, 0);
    g.globalCompositeOperation = "multiply";
    g.fillStyle = hex;
    g.fillRect(0, 0, c.width, c.height);
    g.globalCompositeOperation = "destination-in";
    g.drawImage(img, 0, 0);
    tintCache[key] = c;
    return c;
  }

  // Desenha as camadas num quadro de tamanho T a partir de (x, y).
  // Corpo sem arquivo (rank sem sprite) é ignorado; quem chama desenha o provisório.
  function desenhar(ctx, camadas, imgs, x, y, T) {
    var k = T / 64;
    ctx.imageSmoothingEnabled = false;
    camadas.forEach(function (c) {
      if (c.camada === "olhos") {
        ctx.fillStyle = c.cor;
        c.pixels.forEach(function (p) {
          ctx.fillRect(x + p[0] * k, y + p[1] * k, k, k);
        });
        ctx.fillStyle = "#ffffff";
        (c.realce || []).forEach(function (p) {
          ctx.fillRect(x + p[0] * k, y + p[1] * k, k, k);
        });
        return;
      }
      var img = c.arquivo && imgs[c.arquivo];
      if (!img || !img.complete || !img.naturalWidth) return;
      ctx.drawImage(c.tingir ? tingido(c.arquivo, img, c.cor) : img, x, y, T, T);
    });
  }

  function limparCache() {
    tintCache = {};
  }

  return { desenhar: desenhar, tingido: tingido, limparCache: limparCache };
});
