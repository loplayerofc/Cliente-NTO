/*
 * create-ui.js — tela de criação do shinobi: cartões, cores e prévia ao vivo.
 *
 * Os controles reais continuam no formulário (selects escondidos), então o app
 * lê os mesmos campos de antes. Cada clique num cartão ou cor atualiza o select
 * e redesenha a prévia.
 */
(function (root) {
  "use strict";

  var PC = function () { return root.PersonagemCore; };
  var PR = function () { return root.PersonagemRender; };

  var st = {
    catalog: null,
    form: null,
    canvas: null,
    imgs: {},
    frame: 0,
    running: false
  };

  function $(id) { return document.getElementById(id); }

  function setSelect(name, value) {
    var sel = st.form.elements.namedItem(name);
    if (!sel) return;
    sel.value = String(value);
    sel.dispatchEvent(new Event("change", { bubbles: true }));
  }

  function getSelect(name) {
    var sel = st.form.elements.namedItem(name);
    return sel ? sel.value : "";
  }

  // Escolha atual, no formato aceito por PersonagemCore.montarCamadas.
  function escolha(rank) {
    var addons = [];
    st.catalog.addons.forEach(function (a) {
      var cb = st.form.elements.namedItem("addon" + a.slot);
      if (cb && cb.checked) addons.push(a.slot);
    });
    return {
      cabelo: getSelect("hairStyle"),
      corCabelo: Number(getSelect("hairColor")),
      olhos: getSelect("eyeStyle"),
      corOlhos: Number(getSelect("eyeColor")),
      addons: addons,
      rank: rank || "aluno"
    };
  }

  function camadasAtuais(extra) {
    var e = escolha();
    if (extra) Object.keys(extra).forEach(function (k) { e[k] = extra[k]; });
    try {
      return PC().montarCamadas(st.catalog, e);
    } catch (err) {
      return [];
    }
  }

  function minicanvas(size, camadas) {
    var c = document.createElement("canvas");
    c.width = c.height = size;
    var g = c.getContext("2d");
    g.imageSmoothingEnabled = false;
    if (camadas.length) PR().desenhar(g, camadas, st.imgs, 0, 0, size);
    return c;
  }

  // Cartões de cabelo e de olhos: miniatura do corpo com aquele estilo.
  function renderCards() {
    var hairBox = $("cards-hair");
    var eyeBox = $("cards-eyes");
    hairBox.innerHTML = "";
    eyeBox.innerHTML = "";
    st.catalog.cabelos.forEach(function (h) {
      var b = document.createElement("button");
      b.type = "button";
      b.className = "card";
      b.dataset.value = h.id;
      var mini = minicanvas(64, camadasAtuais({ cabelo: h.id, olhos: undefined }).filter(function (c) {
        return c.camada !== "olhos";
      }));
      mini.className = "card-thumb";
      b.appendChild(mini);
      var lab = document.createElement("span");
      lab.textContent = h.nome;
      b.appendChild(lab);
      b.addEventListener("click", function () { setSelect("hairStyle", h.id); });
      hairBox.appendChild(b);
    });
    st.catalog.olhos.forEach(function (o) {
      var b = document.createElement("button");
      b.type = "button";
      b.className = "card";
      b.dataset.value = o.id;
      var mini = minicanvas(64, camadasAtuais({ olhos: o.id }).filter(function (c) {
        return c.camada !== "cabelo" && c.camada.indexOf("addon") !== 0;
      }));
      mini.className = "card-thumb";
      b.appendChild(mini);
      var lab = document.createElement("span");
      lab.textContent = o.nome;
      b.appendChild(lab);
      b.addEventListener("click", function () { setSelect("eyeStyle", o.id); });
      eyeBox.appendChild(b);
    });
  }

  function renderSwatches() {
    var hairBox = $("sw-hair");
    var eyeBox = $("sw-eyes");
    hairBox.innerHTML = "";
    eyeBox.innerHTML = "";
    st.catalog.coresCabelo.forEach(function (hex, i) {
      var b = document.createElement("button");
      b.type = "button";
      b.className = "swatch";
      b.dataset.value = String(i);
      b.style.background = hex;
      b.title = "Cor " + (i + 1);
      b.addEventListener("click", function () { setSelect("hairColor", i); });
      hairBox.appendChild(b);
    });
    st.catalog.coresOlhos.forEach(function (hex, i) {
      var b = document.createElement("button");
      b.type = "button";
      b.className = "swatch";
      b.dataset.value = String(i);
      b.style.background = hex;
      b.title = "Cor " + (i + 1);
      b.addEventListener("click", function () { setSelect("eyeColor", i); });
      eyeBox.appendChild(b);
    });
  }

  // Marca o que está escolhido.
  function marcarSelecionados() {
    function marca(boxId, value) {
      Array.prototype.forEach.call($(boxId).children, function (el) {
        el.classList.toggle("on", el.dataset.value === String(value));
      });
    }
    marca("cards-hair", getSelect("hairStyle"));
    marca("cards-eyes", getSelect("eyeStyle"));
    marca("sw-hair", getSelect("hairColor"));
    marca("sw-eyes", getSelect("eyeColor"));
    var village = st.form.elements.namedItem("village");
    var nome = (st.form.elements.namedItem("name").value || "").trim();
    $("create-name-preview").textContent = nome || "Shinobi";
    $("create-info").textContent = "Aluno • " + (village && village.selectedIndex >= 0 ? village.options[village.selectedIndex].text : "");
  }

  // Desenho da prévia: fundo noturno, personagem com leve respiração.
  function quadro(t) {
    var c = st.canvas;
    var g = c.getContext("2d");
    var W = c.width, H = c.height;
    var grad = typeof g.createLinearGradient === "function" ? g.createLinearGradient(0, 0, 0, H) : null;
    if (grad && typeof grad.addColorStop === "function") {
      grad.addColorStop(0, "#1b2238");
      grad.addColorStop(1, "#0d0f18");
      g.fillStyle = grad;
    } else {
      g.fillStyle = "#14172a"; // sem gradiente disponível (ex.: simulações)
    }
    g.fillRect(0, 0, W, H);
    if (typeof g.ellipse === "function") {
      g.fillStyle = "rgba(246,213,92,0.08)";
      g.beginPath();
      g.ellipse(W / 2, H * 0.9, W * 0.32, H * 0.06, 0, 0, Math.PI * 2);
      g.fill();
    }

    var camadas = camadasAtuais();
    if (camadas.length && camadas.some(function (k) { return k.camada === "corpo" && k.arquivo && st.imgs[k.arquivo]; })) {
      var bob = Math.round(Math.sin(t / 420) * 2) * (W / 64);
      g.save();
      g.translate(0, bob);
      PR().desenhar(g, camadas, st.imgs, 0, 0, W);
      g.restore();
    } else {
      g.fillStyle = "#9aa0a6";
      g.font = "14px Verdana, sans-serif";
      g.textAlign = "center";
      g.fillText("carregando...", W / 2, H / 2);
    }
  }

  function loop(t) {
    if (!st.running) return;
    quadro(t);
    st.frame = requestAnimationFrame(loop);
  }

  function atualizar() {
    marcarSelecionados();
    renderCards();
    renderSwatches();
    marcarSelecionados();
  }

  // Liga a tela aos dados do catálogo (chamado depois de fillCreateOptions).
  function build(catalog, form, canvas) {
    st.catalog = catalog;
    st.form = form;
    st.canvas = canvas;
    if (!st.running) {
      st.running = true;
      st.frame = requestAnimationFrame(loop);
    }
    form.addEventListener("change", function () { atualizar(); quadro(performance.now()); });
    form.addEventListener("input", function () { marcarSelecionados(); quadro(performance.now()); });
    atualizar();
  }

  // Imagens prontas: redesenha miniaturas e prévia.
  function setImagens(imgs) {
    st.imgs = imgs || {};
    atualizar();
  }

  root.CreateUI = { build: build, setImagens: setImagens, escolha: escolha };
})(typeof self !== "undefined" ? self : this);
