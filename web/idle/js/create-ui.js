/*
 * create-ui.js — guarda-roupa da criação do shinobi (sem roupas: o corpo segue o rank).
 *
 * Abas: Cabelo, Olhos e Acessórios. Cada aba tem uma fileira de cartões com setas
 * e o painel de cores. A prévia atualiza a cada escolha.
 * A aparência fica salva no localStorage (chave própria, separada do progresso),
 * e "Restaurar" volta ao padrão e apaga o que estava salvo.
 *
 * Os controles reais continuam no formulário (selects e checkboxes escondidos),
 * então o app lê os mesmos campos de antes.
 */
(function (root) {
  "use strict";

  var SAVE_KEY = "narutibia.aparencia.v1";
  var TABS = {
    cabelo: { titulo: "Cabelo", desc: "Escolha o estilo e a cor do cabelo. A prévia mostra o resultado." },
    olhos: { titulo: "Olhos", desc: "Escolha o formato e a cor dos olhos." },
    acessorios: { titulo: "Acessórios", desc: "Toque para usar. Os dois acessórios são grátis." }
  };

  var st = {
    catalog: null,
    form: null,
    canvas: null,
    imgs: {},
    tab: "cabelo",
    affinities: ["fogo", "raio"],
    background: null,
    running: false
  };

  function $(id) { return document.getElementById(id); }
  function PC() { return root.PersonagemCore; }
  function PR() { return root.PersonagemRender; }

  function ctrl(name) { return st.form.elements.namedItem(name); }

  function setValue(name, value) {
    var el = ctrl(name);
    if (!el) return;
    el.value = String(value);
  }

  function escolha(rank) {
    var addons = [];
    st.catalog.addons.forEach(function (a) {
      var cb = ctrl("addon" + a.slot);
      if (cb && cb.checked) addons.push(a.slot);
    });
    return {
      cabelo: ctrl("hairStyle").value,
      corCabelo: Number(ctrl("hairColor").value),
      olhos: ctrl("eyeStyle").value,
      corOlhos: Number(ctrl("eyeColor").value),
      addons: addons,
      rank: rank || "aluno"
    };
  }

  function camadas(extra) {
    var e = escolha();
    if (extra) Object.keys(extra).forEach(function (k) { e[k] = extra[k]; });
    try {
      return PC().montarCamadas(st.catalog, e);
    } catch (err) {
      return [];
    }
  }

  function miniatura(size, lista) {
    var c = document.createElement("canvas");
    c.width = c.height = size;
    c.className = "thumb-img";
    var g = c.getContext("2d");
    if (lista.length && PR()) PR().desenhar(g, lista, st.imgs, 0, 0, size);
    return c;
  }

  // Cartões de uma fileira (cabelo, olhos ou acessórios).
  function cartao(titulo, valor, ativo, lista, onClick) {
    var b = document.createElement("button");
    b.type = "button";
    b.className = "card" + (ativo ? " on" : "");
    b.dataset.value = valor;
    b.appendChild(miniatura(72, lista));
    var s = document.createElement("span");
    s.textContent = titulo;
    b.appendChild(s);
    b.addEventListener("click", onClick);
    return b;
  }

  function renderFileiras() {
    var hair = $("cards-hair");
    var eyes = $("cards-eyes");
    var acc = $("cards-acessorios");
    hair.innerHTML = eyes.innerHTML = acc.innerHTML = "";
    var atual = escolha();

    st.catalog.cabelos.forEach(function (h) {
      hair.appendChild(cartao(h.nome, h.id, atual.cabelo === h.id,
        camadas({ cabelo: h.id, olhos: undefined }).filter(function (c) { return c.camada !== "olhos"; }),
        function () { setValue("hairStyle", h.id); changed(); }));
    });

    st.catalog.olhos.forEach(function (o) {
      eyes.appendChild(cartao(o.nome, o.id, atual.olhos === o.id,
        camadas({ olhos: o.id }).filter(function (c) { return c.camada !== "cabelo" && c.camada.indexOf("addon") !== 0; }),
        function () { setValue("eyeStyle", o.id); changed(); }));
    });

    st.catalog.addons.forEach(function (a) {
      var on = atual.addons.indexOf(a.slot) >= 0;
      acc.appendChild(cartao(a.nome, a.slot, on,
        camadas({ addons: [a.slot] }),
        function () {
          var cb = ctrl("addon" + a.slot);
          if (cb) cb.checked = !cb.checked;
          changed();
        }));
    });
  }

  function renderSwatches() {
    var h = $("sw-hair");
    var e = $("sw-eyes");
    h.innerHTML = e.innerHTML = "";
    st.catalog.coresCabelo.forEach(function (hex, i) {
      var b = document.createElement("button");
      b.type = "button";
      b.className = "swatch";
      b.dataset.value = String(i);
      b.style.background = hex;
      b.title = "Cor " + (i + 1);
      b.addEventListener("click", function () { setValue("hairColor", i); changed(); });
      h.appendChild(b);
    });
    st.catalog.coresOlhos.forEach(function (hex, i) {
      var b = document.createElement("button");
      b.type = "button";
      b.className = "swatch";
      b.dataset.value = String(i);
      b.style.background = hex;
      b.title = "Cor " + (i + 1);
      b.addEventListener("click", function () { setValue("eyeColor", i); changed(); });
      e.appendChild(b);
    });
  }

  function marcarSwatches() {
    function marca(boxId, value) {
      Array.prototype.forEach.call($(boxId).children, function (el) {
        el.classList.toggle("on", el.dataset.value === String(value));
      });
    }
    marca("sw-hair", ctrl("hairColor").value);
    marca("sw-eyes", ctrl("eyeColor").value);
  }

  function mostrarAba(tab) {
    st.tab = tab;
    Array.prototype.forEach.call(document.querySelectorAll(".tab"), function (b) {
      b.classList.toggle("on", b.dataset.tab === tab);
    });
    Array.prototype.forEach.call(document.querySelectorAll("[data-pane]"), function (el) {
      el.classList.toggle("hidden", el.dataset.pane !== tab);
    });
    $("create-desc").textContent = TABS[tab].desc;
  }

  function renderAffinities() {
    var A = root.Affinity, list = st.affinities, grid = $("affinity-grid");
    grid.innerHTML = "";
    A.ids.forEach(function (id) {
      var a = A.data[id], selected = list.includes(id);
      var b = document.createElement("button");
      b.type = "button"; b.className = "affinity-card" + (selected ? " chosen" : "");
      b.style.setProperty("--element", a.color);
      b.setAttribute("aria-pressed", String(selected));
      b.setAttribute("aria-label", a.name + " — " + a.text);
      var mark = document.createElement("span"); mark.className = "element-mark"; mark.textContent = a.mark;
      var name = document.createElement("strong"); name.textContent = a.name;
      var desc = document.createElement("small"); desc.textContent = a.text;
      b.appendChild(mark); b.appendChild(name); b.appendChild(desc);
      b.addEventListener("click", function () {
        if (!selected && list.length === 2) {
          $("affinity-info").textContent = "Remova uma afinidade selecionada para escolher outra.";
          return;
        }
        st.affinities = A.toggle(st.affinities, id);
        changed();
        var next = grid.children[A.ids.indexOf(id)];
        if (next && next.focus) next.focus();
      });
      grid.appendChild(b);
    });
    $("affinity-count").textContent = list.length + " / 2";
    $("affinity-info").textContent = list.length === 2
      ? "Afinidades iniciais: " + list.map(function (id) { return A.data[id].name; }).join(" + ") + ". Outras maestrias ficam disponíveis na árvore."
      : "Selecione duas naturezas elementais.";
    $("preview-affinities").textContent = list.map(function (id) { return A.data[id].mark + " " + A.data[id].name; }).join("  ·  ");
    var stats = root.CombatCore.playerStats({rank: "aluno", tree: root.ShinobiSystem.createTree(list)});
    $("preview-hp").textContent = stats.hpMax;
    $("preview-atk").textContent = (stats.atk * stats.passiveMult).toFixed(1);
  }

  function nomePrevia() {
    var nome = (ctrl("name").value || "").trim();
    $("create-name-preview").textContent = nome || "Shinobi";
    $("create-info").textContent = "Ninja aprendiz • Nível 8";
  }

  // Cenário pixelado de Konoha atrás do personagem (montanhas, telhados e portão).
  function poligono(g, pontos, cor) {
    g.fillStyle = cor;
    g.beginPath();
    g.moveTo(pontos[0][0], pontos[0][1]);
    for (var i = 1; i < pontos.length; i++) g.lineTo(pontos[i][0], pontos[i][1]);
    g.closePath();
    g.fill();
  }

  function palcoKonoha(g, W, H) {
    g.imageSmoothingEnabled = false;
    g.fillStyle = "#26364b";
    g.fillRect(0, 0, W, H);
    g.fillStyle = "#d8c58e";
    g.fillRect(W * .73, H * .12, 13, 13);
    g.fillStyle = "#26364b";
    g.fillRect(W * .77, H * .105, 4, 4);
    [[22,28],[54,18],[91,38],[145,22],[202,48],[230,25]].forEach(function(p) {
      g.fillStyle = "#d9d0b6";
      g.fillRect(p[0] * W / 256, p[1] * H / 256, 2, 2);
    });

    poligono(g, [[0,H*.60],[W*.16,H*.37],[W*.28,H*.55],[W*.43,H*.31],[W*.60,H*.57],[W*.78,H*.34],[W,H*.58],[W,H*.78],[0,H*.78]], "#35465a");
    poligono(g, [[0,H*.70],[W*.20,H*.53],[W*.34,H*.68],[W*.55,H*.48],[W*.72,H*.67],[W*.88,H*.50],[W,H*.64],[W,H*.84],[0,H*.84]], "#202f40");

    // Monumento rochoso ao fundo, inspirado no relevo da vila.
    poligono(g, [[W*.57,H*.56],[W*.63,H*.43],[W*.67,H*.46],[W*.72,H*.38],[W*.77,H*.48],[W*.83,H*.44],[W*.88,H*.58]], "#566071");
    poligono(g, [[W*.63,H*.50],[W*.67,H*.46],[W*.70,H*.50],[W*.74,H*.43],[W*.78,H*.51],[W*.82,H*.48],[W*.85,H*.58]], "#737783");

    // Telhados e fachadas em camadas para sugerir a rua principal.
    for (var b = 0; b < 7; b++) {
      var x = b * W / 7 - 4;
      var bw = W / 7 + 8;
      var base = H * (.77 + (b % 2) * .035);
      g.fillStyle = b % 2 ? "#6b4140" : "#775047";
      g.fillRect(x + 5, base - 27, bw - 10, 34);
      poligono(g, [[x,base-26],[x+bw/2,base-45],[x+bw,base-26]], b % 2 ? "#a75d49" : "#8d4b43");
      g.fillStyle = "#d0a66d";
      g.fillRect(x + bw*.24, base - 16, 5, 8);
      g.fillRect(x + bw*.65, base - 16, 5, 8);
    }

    // Portão vermelho lateral e árvores em silhueta.
    g.fillStyle = "#6f2634";
    g.fillRect(W*.08,H*.53,5,H*.24);
    g.fillRect(W*.28,H*.53,5,H*.24);
    g.fillRect(W*.05,H*.52,W*.26,5);
    g.fillRect(W*.035,H*.49,W*.29,4);
    [[W*.02,H*.70],[W*.91,H*.70]].forEach(function(p) {
      g.fillStyle = "#493c35"; g.fillRect(p[0]+9,p[1],5,22);
      g.fillStyle = "#294c3b"; g.fillRect(p[0],p[1]-18,24,20);
      g.fillStyle = "#37634a"; g.fillRect(p[0]+4,p[1]-24,16,10);
    });
    g.fillStyle = "#293329";
    g.fillRect(0,H*.88,W,H*.12);
    g.fillStyle = "#4c493d";
    g.fillRect(0,H*.88,W,3);
    g.fillStyle = "rgba(231,184,107,.22)";
    g.fillRect(W*.15,H*.92,W*.70,2);
    g.fillStyle = "rgba(0,0,0,.24)";
    g.fillRect(0,0,W,4);
  }

  // Desenho da prévia: cenário de Konoha e personagem com leve respiração.
  function quadro(t) {
    var c = st.canvas;
    if (!c) return;
    var g = c.getContext("2d");
    var W = c.width, H = c.height;
    if (st.background && st.background.complete && st.background.naturalWidth) g.drawImage(st.background, 0, 0, W, H);
    else palcoKonoha(g, W, H);
    var glow = g.createRadialGradient(W/2,H*.68, 0, W/2,H*.68,W*.42);
    glow.addColorStop(0, "rgba(255,204,130,.19)");
    glow.addColorStop(1, "rgba(255,204,130,0)");
    g.fillStyle = glow; g.fillRect(0,0,W,H);
    var active = st.affinities;
    for (var i = 0; i < 18; i++) {
      if (!active.length) break;
      var a = root.Affinity.data[active[i % active.length]];
      var angle = t / 1800 + i * Math.PI * 2 / 18;
      var rad = W * (.25 + (i % 4) * .025);
      var x = W/2 + Math.cos(angle)*rad;
      var y = H*.60 + Math.sin(angle)*rad*.52 - (i%3)*H*.10;
      g.globalAlpha = .35 + .3*Math.sin(angle*2)**2;
      g.fillStyle = a.color; g.fillRect(Math.round(x/3)*3, Math.round(y/3)*3, 3, 3);
    }
    g.globalAlpha = 1;
    if (typeof g.ellipse === "function") {
      g.fillStyle = "rgba(0,0,0,0.28)";
      g.beginPath();
      g.ellipse(W / 2, H * 0.93, W * 0.30, H * 0.045, 0, 0, Math.PI * 2);
      g.fill();
    }
    var lista = camadas();
    var pronto = lista.some(function (k) { return k.camada === "corpo" && k.arquivo && st.imgs[k.arquivo]; });
    if (pronto && PR()) {
      var bob = Math.round(Math.sin(t / 600) * 2);
      g.save();
      g.translate(0, bob);
      PR().desenhar(g, lista, st.imgs, W*.13, H*.04, W*.74);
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
    if (!$("screen-create").classList.contains("hidden")) quadro(t);
    requestAnimationFrame(loop);
  }

  // Salva a aparência (nome e vila incluídos) no navegador.
  function salvar() {
    var dados = {
      name: ctrl("name").value,
      village: ctrl("village").value,
      hairStyle: ctrl("hairStyle").value,
      hairColor: ctrl("hairColor").value,
      eyeStyle: ctrl("eyeStyle").value,
      eyeColor: ctrl("eyeColor").value,
      addons: escolha().addons,
      affinities: st.affinities
    };
    try { localStorage.setItem(SAVE_KEY, JSON.stringify(dados)); } catch (err) { /* sem armazenamento: segue sem salvar */ }
  }

  // Carrega a aparência salva, validando contra o catálogo atual.
  function carregar() {
    var raw = null;
    try { raw = localStorage.getItem(SAVE_KEY); } catch (err) { return false; }
    if (!raw) return false;
    var d;
    try { d = JSON.parse(raw); } catch (err) { return false; }
    if (!d || typeof d !== "object") return false;
    var cat = st.catalog;
    if (typeof d.name === "string") ctrl("name").value = d.name;
    if (root.Affinity.valid(d.affinities)) st.affinities = root.Affinity.normalize(d.affinities);
    if (cat.cabelos.some(function (h) { return h.id === d.hairStyle; })) setValue("hairStyle", d.hairStyle);
    if (cat.olhos.some(function (o) { return o.id === d.eyeStyle; })) setValue("eyeStyle", d.eyeStyle);
    var hc = Number(d.hairColor), ec = Number(d.eyeColor);
    if (Number.isInteger(hc) && hc >= 0 && hc < cat.coresCabelo.length) setValue("hairColor", hc);
    if (Number.isInteger(ec) && ec >= 0 && ec < cat.coresOlhos.length) setValue("eyeColor", ec);
    (Array.isArray(d.addons) ? d.addons : []).forEach(function (slot) {
      var cb = ctrl("addon" + slot);
      if (cb) cb.checked = true;
    });
    return true;
  }

  // Restaurar: padrão de fábrica e apaga o que estava salvo.
  function restaurar() {
    ctrl("name").value = "";
    ctrl("village").selectedIndex = 0;
    st.affinities = ["fogo", "raio"];
    setValue("hairStyle", st.catalog.cabelos[0].id);
    setValue("hairColor", 0);
    setValue("eyeStyle", st.catalog.olhos[0].id);
    setValue("eyeColor", 0);
    st.catalog.addons.forEach(function (a) {
      var cb = ctrl("addon" + a.slot);
      if (cb) cb.checked = false;
    });
    try { localStorage.removeItem(SAVE_KEY); } catch (err) { /* ignora */ }
    // Redesenha sem salvar: o que vale agora é o padrão, e nada fica guardado.
    renderFileiras();
    marcarSwatches();
    nomePrevia();
    renderAffinities();
    quadro(performance.now());
  }

  // Qualquer mudança: redesenha fileiras, cores, nome e salva.
  function changed() {
    renderFileiras();
    marcarSwatches();
    nomePrevia();
    renderAffinities();
    salvar();
    quadro(performance.now());
  }

  // Liga a tela aos dados (chamado depois de fillCreateOptions).
  function build(catalog, form, canvas) {
    st.catalog = catalog;
    st.form = form;
    st.canvas = canvas;
    st.background = new Image();
    st.background.src = "assets/personagem/dojo-background.webp";
    carregar();
    renderSwatches();
    renderFileiras();
    marcarSwatches();
    nomePrevia();
    mostrarAba(st.tab);

    Array.prototype.forEach.call(document.querySelectorAll(".tab"), function (b) {
      b.addEventListener("click", function () { mostrarAba(b.dataset.tab); });
    });
    Array.prototype.forEach.call(document.querySelectorAll(".arrow"), function (b) {
      b.addEventListener("click", function () {
        var alvo = $(b.dataset.target);
        if (alvo) alvo.scrollBy({ left: Number(b.dataset.dir) * 160, behavior: "smooth" });
      });
    });
    $("btn-restaurar").addEventListener("click", restaurar);
    form.addEventListener("change", function (e) {
      // O change do nome acontece durante a perda do foco. Se recriarmos
      // os botões aqui, o primeiro clique/toque em uma afinidade se perde.
      if (e.target === ctrl("name") || e.target === ctrl("village")) {
        nomePrevia();
        salvar();
        quadro(performance.now());
      } else changed();
    });
    form.addEventListener("input", function () { nomePrevia(); salvar(); quadro(performance.now()); });
    if (!st.running) {
      st.running = true;
      requestAnimationFrame(loop);
    }
    changed();
  }

  // Imagens prontas: redesenha miniaturas e prévia.
  function setImagens(imgs) {
    st.imgs = imgs || {};
    renderFileiras();
    quadro(performance.now());
  }

  root.CreateUI = { build: build, setImagens: setImagens, escolha: escolha, affinities: function () { return st.affinities.slice(); }, SAVE_KEY: SAVE_KEY };
})(typeof self !== "undefined" ? self : this);
