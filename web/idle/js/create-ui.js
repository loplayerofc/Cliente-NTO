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
    tab: "cabelo",
    affinities: ["fogo", "raio"]
  };

  function $(id) { return document.getElementById(id); }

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

  function appearance(extra) {
    var e=escolha();
    if(extra)Object.keys(extra).forEach(function(k){e[k]=extra[k];});
    return root.EntityArt.playerAppearance({rank:e.rank,hairStyle:e.cabelo,hairColor:e.corCabelo,
      eyeStyle:e.olhos,eyeColor:e.corOlhos,addons:e.addons},st.catalog);
  }
  function miniatura(size, look) {
    var c=document.createElement("canvas");c.width=c.height=size;c.className="thumb-img";
    root.ShinobiPreview.draw(c.getContext("2d"),look,0,0,size,size,true);
    return c;
  }

  // Cartões de uma fileira (cabelo, olhos ou acessórios).
  function cartao(titulo, valor, ativo, lista, onClick) {
    var b = document.createElement("button");
    b.type = "button";
    b.className = "card" + (ativo ? " on" : "");
    b.dataset.value = valor;
    b.setAttribute("aria-pressed",String(ativo));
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
        appearance({ cabelo: h.id }),
        function () { setValue("hairStyle", h.id); changed(); }));
    });

    st.catalog.olhos.forEach(function (o) {
      eyes.appendChild(cartao(o.nome, o.id, atual.olhos === o.id,
        appearance({ olhos: o.id, addons: [] }),
        function () { setValue("eyeStyle", o.id); changed(); }));
    });

    st.catalog.addons.forEach(function (a) {
      var on = atual.addons.indexOf(a.slot) >= 0;
      acc.appendChild(cartao(a.nome, a.slot, on,
        appearance({ addons: [a.slot] }),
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
        var selected=el.dataset.value===String(value);
        el.classList.toggle("on",selected);
        el.setAttribute("aria-pressed",String(selected));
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

  // The full-screen scene is CSS; the illustration is transparent and responds
  // to just the cosmetic choices. Legacy accessories remain in saved characters.
  function quadro() {
    var c=st.canvas;
    if(!c)return;
    var g=c.getContext("2d");
    g.clearRect(0,0,c.width,c.height);
    root.ShinobiPreview.draw(g,appearance(),0,0,c.width,c.height,false);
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
    changed();
  }

  root.CreateUI = { build: build, escolha: escolha, affinities: function () { return st.affinities.slice(); }, SAVE_KEY: SAVE_KEY };
})(typeof self !== "undefined" ? self : this);
