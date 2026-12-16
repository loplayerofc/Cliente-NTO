/* Narutibia Idle — interface: criação, painel, jogo (mapa de Konoha com HUD), mochila e árvore shuriken.
 * Toda a lógica está em GameCore/ShinobiSystem/IdleEngine; aqui só há DOM e eventos. */
(function () {
  "use strict";

  var S = window.ShinobiSystem;
  var IE = window.IdleEngine;
  var IC = window.InventoryCore;
  var DC = window.DropCore;
  var GC = window.GameCore;
  var MC = window.MapCore;
  var MV = window.MapView;
  var CC = window.CombatCore;
  var WC = window.WorldCore;
  var DevPanel = window.DevPanel;
  var progress = window.IdleProgress;
  var EL = window.Elemental;
  var BC = window.BossCore;
  var playing = false;
  var PC = window.PersonagemCore;

  // Estilos de cabelo, cores e addons vêm de data/personagem/catalogo.json (preenchido em loadData).
  var CFG = {
    hairStyles: [],
    hairColors: [],
    addons: [],
    addonCosts: {},
    eyeStyles: [],
    eyeColors: []
  };

  var LABELS = {
    rank: S.RANK_LABEL,
    village: S.VILLAGE_LABEL,
    element: S.ELEMENT_LABEL,
    stage: S.STAGE_LABEL
  };

  var LOG_MAX = 50;
  var TICK_MS = 200;
  var MAX_DT_MS = 1000;   // evita saltos grandes quando a aba fica em segundo plano
  var KONOHA = S.TOWN.KONOHA;
  var TUTORIAL = S.TOWN.TUTORIAL;
  var WORLD_FLOORS = ["z4", "z5", "z6", "z7", "z8"];   // Konoha (andar 7: andar de caminhada da vila)
  // Depot de Konoha: área segura de 28 tiles; spawns de monstros começam fora dela.
  var KONOHA_SPAWN = { x: 2051, y: 2038, safeRadius: 28, spawnOuter: 34 };

  var app = {
    character: null,   // ShinobiSystem
    g: null,           // GameCore (partida em Konoha)
    inv: null,         // inventário (usado antes da partida e na mochila)
    catalog: null,
    byId: {},
    table: null,
    palette: {},
    region: null,
    regions: {},      // mapa de Konoha (MapCore)
    view: null,        // MapView
    last: 0,
    timer: null,
    raf: 0,
    selected: -1
  };

  function $(id) { return document.getElementById(id); }

  function isVisible(id) {
    return !$(id).classList.contains("hidden");
  }

  function showScreen(id) {
    ["screen-create", "screen-main", "screen-tree", "screen-map"].forEach(function (s) {
      $(s).classList.toggle("hidden", s !== id);
    });
    if (id === "screen-map") startDrawLoop(); else stopDrawLoop();
  }

  // form.name é propriedade nativa do formulário: acessar por namedItem.
  function field(form, name) {
    return form.elements.namedItem(name);
  }

  function fillSelect(sel, values, labels) {
    sel.innerHTML = "";
    values.forEach(function (v) {
      var o = document.createElement("option");
      o.value = v;
      o.textContent = labels ? labels[v] || v : v;
      sel.appendChild(o);
    });
  }

  function pct(x) {
    return Math.max(0, Math.min(100, x * 100)) + "%";
  }

  function itemName(sid) {
    var it = app.byId[sid];
    return it ? it.name : "Item #" + sid;
  }

  function itemIcon(sid) {
    var it = app.byId[sid];
    return it ? it.icon : "";
  }

  function rankIdx(c) {
    return Math.max(0, S.RANKS.indexOf(c.rank));
  }

  // ---------- Registro (painel e chat do jogo) ----------

  function log(text) {
    ["log", "game-log"].forEach(function (id) {
      var ul = $(id);
      var li = document.createElement("li");
      li.textContent = text;
      ul.insertBefore(li, ul.firstChild);
      while (ul.children.length > LOG_MAX) ul.removeChild(ul.lastChild);
    });
  }

  // ---------- Dados (catálogo, saque, paleta e mapa) ----------

  function getJson(url) {
    return fetch(url).then(function (r) {
      if (!r.ok) throw new Error(url + " (" + r.status + ")");
      return r.json();
    });
  }

  // Preenche as opções de criação a partir do catálogo do personagem.
  function fillCreateOptions(catalog) {
    var form = $("create-form");
    var hair = field(form, "hairStyle");
    hair.innerHTML = "";
    catalog.cabelos.forEach(function (h) {
      hair.add(new Option(h.nome, h.id));
    });
    var color = field(form, "hairColor");
    color.innerHTML = "";
    catalog.coresCabelo.forEach(function (hex, i) {
      var opt = new Option("Cor " + (i + 1), String(i));
      opt.style.background = hex;
      color.add(opt);
    });
    var box = $("addon-hidden");
    box.querySelectorAll("label").forEach(function (el) { el.remove(); });
    catalog.addons.forEach(function (a) {
      var lab = document.createElement("label");
      var cb = document.createElement("input");
      cb.type = "checkbox";
      cb.name = "addon" + a.slot;
      lab.appendChild(cb);
      lab.appendChild(document.createTextNode(" " + a.nome + (a.custo === 0 ? " (grátis)" : " (" + a.custo + " PP)")));
      box.appendChild(lab);
    });
    CFG.hairStyles = catalog.cabelos.map(function (h) { return h.id; });
    CFG.hairColors = catalog.coresCabelo.slice();
    CFG.addons = catalog.addons.slice();
    var eyeSel = field(form, "eyeStyle");
    eyeSel.innerHTML = "";
    catalog.olhos.forEach(function (o) { eyeSel.add(new Option(o.nome, o.id)); });
    var eyeCol = field(form, "eyeColor");
    eyeCol.innerHTML = "";
    catalog.coresOlhos.forEach(function (hex, i) {
      var opt = new Option("Cor " + (i + 1), String(i));
      opt.style.background = hex;
      eyeCol.add(opt);
    });
    CFG.eyeStyles = catalog.olhos.map(function (o) { return o.id; });
    CFG.eyeColors = catalog.coresOlhos.slice();
    if (window.CreateUI) window.CreateUI.build(catalog, form, $("create-preview"));
    CFG.addonCosts = {};
    catalog.addons.forEach(function (a) { CFG.addonCosts[a.slot] = a.custo; });
  }


  function loadData() {
    return Promise.all([
      getJson("data/personagem/catalogo.json"),
      getJson("data/items-catalog.json"),
      getJson("data/drop-table.json"),
      getJson("data/palette.json"),
      // Carrega os cinco pisos e seus respectivos objetos.
      Promise.all(WORLD_FLOORS.map(function (floorId) {
        var file = "data/world/" + floorId + ".bin";

        return fetch(file).then(function (r) {
          if (!r.ok) throw new Error(file + " (" + r.status + ")");
          return r.arrayBuffer();
        }).then(function (mapBuffer) {
          return fetch(file.replace(/\.bin$/, ".objects.bin"))
            .then(function (r) {
              return r.ok ? r.arrayBuffer() : null;
            })
            .catch(function () { return null; })
            .then(function (objectsBuffer) {
              return {
                id: floorId,
                map: mapBuffer,
                objects: objectsBuffer
              };
            });
        }).catch(function (err) {
          if (floorId === "z7") throw err;
          log("Andar indisponível: " + floorId);
          return null;
        });
      })),
      getJson("data/world/spawns.json"),
      getJson("data/world/transitions.json"),
      getJson("data/world/art-catalog.json").catch(function () { return null; }),
      getJson("data/world/west-z8.json").then(async function(data){return {data:data,region:await MC.decodeWest(data)};})
    ]).then(function (res) {
      var personagem = res[0];
      PC.validarCatalogo(personagem);
      fillCreateOptions(personagem);
      app.personagemCatalog = personagem;
      app.catalog = res[1];
      app.byId = {};
      res[1].items.forEach(function (it) { app.byId[it.id] = it; });
      app.table = res[2];
      app.palette = res[3];
      app.spawns = res[5];
      app.transitions = res[6];
      app.artCatalog = res[7];
      app.regions = {};

      res[4].forEach(function (floorData) {
        if (!floorData) return;
        try {
          var region = MC.parseRegion(new Uint8Array(floorData.map));
        } catch (err) {
          if (floorData.id === "z7") throw err;
          log("Mapa inválido: " + floorData.id);
          return;
        }

        region.objects = null;

        if (floorData.objects) {
          try {
            region.objects = MC.parseObjects(
              new Uint8Array(floorData.objects),
              region
            );
          } catch (objectError) {
            log("Objetos de " + floorData.id +
              " indisponíveis: " + objectError.message);
          }
        }

        app.regions[floorData.id] = region;
      });

      var west=res[8].data;
      app.regions.z8=MC.mergeWest(app.regions.z8,res[8].region);
      app.spawns=app.spawns.concat(west.spawns); // índices antigos de cooldown não mudam
      app.transitions=Object.assign({},app.transitions,{
        transitions:app.transitions.transitions.concat(west.stairs),
        portals:app.transitions.portals.concat(west.portals)
      });
      if(app.artCatalog){
        app.artCatalog=Object.assign({},app.artCatalog,{
          ground:Object.assign({},west.art.ground,app.artCatalog.ground),
          objects:Object.assign({},west.art.objects,app.artCatalog.objects)
        });
      }
      // Konoha continua começando no andar 7.
      app.region = app.regions.z7;
      app.dataOk = true;
      initView();
      startSession();

    }).catch(function (err) {
      $("create-error").textContent = "Erro ao carregar o jogo: " + err.message;
      log("Dados indisponíveis: " + err.message);
    });
  }

  // ---------- Criação ----------

  function initCreate() {
    var form = $("create-form");
    fillSelect(field(form, "village"), S.VILLAGES, LABELS.village);

    form.addEventListener("submit", async function (e) {
      e.preventDefault();
      if (!app.dataOk || app.switching || $("confirm-create").disabled) return;
      if (!window.Affinity.valid(window.CreateUI.affinities())) {
        $("create-error").textContent = "Escolha duas afinidades elementais diferentes.";
        return;
      }
      var f = e.target;
      var input = {
        name: field(f, "name").value,
        village: field(f, "village").value,
        hairStyle: field(f, "hairStyle").value,
        eyeStyle: field(f, "eyeStyle").value,
        hairColor: Number(field(f, "hairColor").value),
        eyeColor: Number(field(f, "eyeColor").value),
        addons: CFG.addons.filter(function (a) {
          var cb = f.elements.namedItem("addon" + a.slot);
          return cb && cb.checked;
        }).map(function (a) { return a.slot; }),
        elements: window.CreateUI.affinities()
      };
      var character;
      try {
        character = S.createCharacter(input, CFG);
      } catch (err) {
        $("create-error").textContent = (err.details || [err.message]).join(" • ");
        return;
      }
      $("create-error").textContent="";
      app.switching=true;
      try{
        var next=buildGame(character,IC.createInventory());
        if(app.g&&!DevPanel.isDevUrl())await progress.replace(next,app.g);
        activateGame(next);
        $("log").innerHTML="";$("game-log").innerHTML="";
        log("Shinobi criado. Bem-vindo a Konoha.");
        resumeGame();
      }catch(err){$("create-error").textContent=err.message;}
      finally{app.switching=false;autosave();}
    });
  }

  // ---------- Entrar em Konoha / partida ----------

  function enterKonoha() {
    if (!app.dataOk) {
      log("Mapa ainda não carregou. Recarregue a página.");
      return false;
    }
    activateGame(buildGame(app.character,app.inv));
    log("Você chegou a Konoha.");
    return true;
  }
  function buildGame(character,inv){
    character.townId=KONOHA;
    var g=GC.createGame({character:character,region:app.region,spawn:KONOHA_SPAWN,table:app.table,inv:inv,rng:Math.random});
    WC.connectKonoha(g.world,app.regions);
    WC.attachTransitions(g.world,app.transitions);
    window.Wonsr.attach(g,app.spawns);
    return g;
  }
  function activateGame(g){
    app.g=g;app.character=g.character;app.inv=g.inv;app.selected=-1;
    $("create-resume").classList.add("hidden");
    buildDestinations(g.wonsr);
    $("floor").options.length=0;
    var normalWorld=g.adventureWorld||g.world;
    WORLD_FLOORS.forEach(function(id){
      if(normalWorld.floors[id])$("floor").add(new Option("Z"+id.slice(1),id));
    });
    $("floor").value=g.world.floorId;
  }
  function resumeGame(){
    app.last=Date.now();playing=true;
    renderMain();openGame();
    if(!app.timer)app.timer=setInterval(tick,TICK_MS);
  }

  // ---------- Loop ----------

  function tick() {
    if (!app.character || app.switching) return;
    var now = Date.now();
    var dt = Math.min(MAX_DT_MS, now - app.last);
    app.last = now;
    var treeChanged=false;

    if (app.g && app.character.townId === KONOHA) {
      GC.refreshStats(app.g);
      var events = GC.tick(app.g, dt);
      treeChanged=events.some(function(e){return e.type==="etapa"||e.type==="saga"||e.type==="rank";});
      events.forEach(handleEvent);
      if ($("floor").value !== app.g.world.floorId) {
        $("floor").value = app.g.world.floorId;
        log("Viagem automática • " + app.g.world.floorId.toUpperCase());
      }
    }

    renderMain();
    if (isVisible("screen-map")) renderGame();
    if (treeChanged&&isVisible("screen-tree")) renderTree();
  }

  function handleEvent(ev) {
    if (app.view && app.g && isVisible("screen-map") && (ev.type === "golpe" || ev.type === "dano" || ev.type === "jutsu")) {
      app.view.hit(ev, app.g.world.floorId, app.g.world);
    }
    switch (ev.type) {
      case "boss_start":
        $("floor").value=app.g.world.floorId;
        log("Prova iniciada: "+ev.name+". Desvie das marcas!");
        autosave();break;
      case "boss_warning":
        log(ev.name+" • saia da área marcada!");break;
      case "boss_strike":
        log(ev.hit?ev.name+" atingiu você.":"Esquivou de "+ev.name+".");break;
      case "boss_end":
        $("floor").value=app.g.world.floorId;
        log(ev.outcome==="win"?ev.name+" derrotado! +"+ev.gold+" ouro, +"+ev.xp+" XP"+(ev.first?" • "+ev.trophy:"")+".":ev.outcome==="defeat"?"Você caiu na prova.":"Você deixou a prova.");
        renderInventory();autosave();break;
      case "recovery_start":
        $("floor").value=app.g.world.floorId;
        log("Retirada ao depot: recuperando HP. A caça volta automaticamente.");autosave();break;
      case "recovery_end":
        log("Recuperação concluída. Retomando caça.");autosave();break;
      case "level": log("Nível " + ev.level + " alcançado!"); break;
      case "morte_monstro":
        log(ev.name + " derrotado.");
        break;
      case "ouro":
        log("+" + ev.amount + " de ouro.");
        renderInventory();
        break;
      case "drop":
        log("Você encontrou: " + itemName(ev.itemId) +
          (ev.rarity !== "comum" ? " (" + ev.rarity + ")" : "") + ".");
        renderInventory();
        break;
      case "aviso":
        log(ev.text + ".");
        break;
      case "andar":
        $("floor").value = app.g.world.floorId;
        log(ev.kind==="portal" ? "Portal: "+ev.to.toUpperCase()+" ("+ev.x+", "+ev.y+")." : "Passagem: "+ev.from.toUpperCase()+" → "+ev.to.toUpperCase()+".");
        renderGame();
        autosave();
        break;
      case "conversa":
        log("Você fala com " + ev.npc + ".");
        break;
      case "jutsu":
        log(ev.label + (ev.heal ? " • +"+ev.heal+" HP" : ev.shield ? " • "+ev.shield+" escudo" : " • "+ev.targets.length+" alvo(s)") + ".");
        break;
      case "habilidade":
        log("Fusão ativada: " + ev.label + " (próximo golpe em dobro).");
        break;
      case "caca":
        log(ev.on ? "Caça automática ligada." : "Caça automática desligada.");
        break;
      case "morte_jogador":
        log("Você caiu e voltou ao spawn.");
        break;
      case "etapa":
        log("Etapa " + ev.total + " concluída.");
        break;
      case "saga":
        log("Saga concluída: " + ev.name + " (total " + ev.total + ").");
        break;
      case "rank":
        log("Novo rank: " + LABELS.rank[ev.rank] + "!");
        break;
      default:
        break;
    }
  }

  // ---------- Painel principal ----------

  function missionDescription(run) {
    var m = IE.missionAt(run);
    if (m.type === "talk") {
      var npc = app.g && app.g.wonsr ? app.g.wonsr.npcs.find(function (n) { return n.id === m.npc; }) : null;
      return "Fale com " + (npc ? npc.name : m.npc) + " (missão " + m.number + " da saga " + m.saga + ").";
    }
    var names = m.monsters.map(function (id) { return CC.monsterDef(id).name; }).join(" ou ");
    return "Derrote " + m.need + " de: " + names + " (" + m.progress + "/" + m.need + ").";
  }

  function renderMain() {
    var c = app.character;
    var counters = c.tree.counters;
    var run = app.g ? app.g.run : IE.createRun();
    $("char-name").textContent = c.name;
    $("char-info").textContent =
      "Nível " + c.level + " • " + LABELS.rank[c.rank] + " • " + LABELS.village[c.village];
    setPortrait("portrait", c);
    $("mission-bar").style.width = pct(missionProgress(run));
    $("mission-text").textContent = c.townId === KONOHA ? missionDescription(run) : "Treinamento na vila (tutorial).";
    $("location").textContent = c.townId === TUTORIAL
      ? "Local: vila de treinamento (tutorial)"
      : "Local: Konoha";
    $("btn-konoha").classList.toggle("hidden", c.townId !== TUTORIAL);
    $("c-etapas").textContent = counters.etapas;
    $("c-sagas").textContent = counters.sagas;
    $("c-ranks").textContent = counters.ranks;
    $("c-points").textContent = S.available(c.tree);
    $("c-pp").textContent = c.tree.pp;
  }

  function missionProgress(run) {
    var m = IE.missionAt(run);
    return m.need ? m.progress / m.need : 0;
  }

  // ---------- Jogo (HUD em estilo Tibia) ----------

  function updateBossList(){
    $("boss-list").querySelectorAll("button[data-id]").forEach(function(btn){
      var a=BC.availability(app.g,btn.dataset.id);
      btn.disabled=!a.ok;btn.textContent=a.text;
    });
  }
  function openBossList(){
    if(!app.g)return;
    var list=$("boss-list");list.replaceChildren();
    BC.ids.forEach(function(id){
      var d=BC.defs[id],r=BC.record(app.g,id),row=document.createElement("section");
      row.className="boss-card";row.style.setProperty("--boss-color",d.color);
      function line(tag,body){var e=document.createElement(tag);e.textContent=body;row.appendChild(e);}
      line("h3",d.name);line("p","Nível "+d.level+" • "+d.floor.toUpperCase()+" • "+d.special);
      line("p","1ª vitória: "+d.reward+" ouro • "+d.xp+" XP • "+d.trophy);
      line("p",r.wins?"✓ "+d.trophy+" • "+r.wins+" vitória(s) • "+(r.bestMs/1000).toFixed(1)+"s":"Selo ainda não conquistado");
      var btn=document.createElement("button");btn.dataset.id=id;
      btn.addEventListener("click",function(){
        GC.startBoss(app.g,id).forEach(handleEvent);
        if(BC.active(app.g))$("boss-dialog").close();
        renderGame();renderMain();
      });row.appendChild(btn);list.appendChild(row);
    });
    updateBossList();$("boss-dialog").showModal();
  }
  function renderGame() {
    var c = app.character;
    var counters = c.tree.counters;
    var run = app.g ? app.g.run : IE.createRun();
    setPortrait("game-portrait", c);
    $("game-name").textContent = c.name;
    $("game-info").textContent =
      "Nível " + c.level + " • " + LABELS.rank[c.rank] + " • " + LABELS.village[c.village];
    $("game-bar-etapa").style.width = pct(missionProgress(run));
    var mission = IE.missionAt(run);
    $("game-etapa-label").textContent = "Etapa " + mission.progress + "/" + mission.need;
    $("hunt-state").textContent = app.g && app.g.hunt ? "● Caça automática" : "○ Caça pausada";
    $("hunt-status").classList.toggle("active", !!(app.g && app.g.hunt));
    $("hunt-objective").textContent = app.g && app.g.resource
      ? "Caçar " + CC.monsterDef(app.g.resource.id).name + " • " + app.g.resource.floor.toUpperCase()
      : missionDescription(run);
    $("hunt-mode").textContent = app.g && app.g.resource ? "Modo: recursos • voltar à missão" : "Modo: missões";
    $("hunt-mode").disabled = !app.g || !app.g.resource;
    if(app.g&&GC.recovering(app.g)){
      $("hunt-state").textContent="✚ Recuperação no depot";
      $("hunt-objective").textContent=Math.ceil(app.g.hp/app.g.hpMax*100)+"% HP • mínimo "+Math.ceil(Math.max(0,app.g.recoveryUntil-app.g.now)/1000)+"s • volta automática";
    } else if(app.g&&app.g.resource){
      var d=CC.monsterDef(app.g.resource.id), gain=CC.rewards(app.g.resource.id,c.level);
      $("hunt-objective").textContent+=" • Nv "+d.level+" • ganhos "+Math.round(gain.scale*100)+"%";
    }
    $("btn-shop").disabled=!window.Gear.atDepot(app.g);
    if($("shop-dialog").open)updateShop();
    var challenge=app.g&&BC.active(app.g);
    $("destination").disabled=!!challenge;
    $("floor").disabled=!!challenge;
    if(challenge){
      var m=BC.boss(app.g);
      $("hunt-state").textContent=BC.defs[challenge.id].name+" • "+m.hp+"/"+m.hpMax;
      $("hunt-objective").textContent=challenge.warning
        ?"⚠ "+BC.defs[challenge.id].special+" • "+(Math.max(0,challenge.warning.at-app.g.now)/1000).toFixed(1)+"s"
        :"Fase "+BC.phase(m)+" • "+(app.g.hunt?"Auto ativo":"Manual");
      $("hunt-mode").textContent="Desistir da prova";
      $("hunt-mode").disabled=false;
    }
    if($("boss-dialog").open)updateBossList();
    var needXp = 100 + (c.level - 8)*35;
    $("xp-bar").style.width = pct((c.xp||0)/needXp);
    $("xp-label").textContent = "XP " + (c.xp||0) + "/" + needXp;
    var aff = c.tree.elements.map(function (id) { return window.Affinity.data[id]; }).filter(Boolean);
    $("game-affinities").textContent = aff.map(function (a) { return a.mark + " " + a.name; }).join("  ·  ");
    $("game-bar-saga").style.width = pct(run.missionIndex / IE.MISSIONS_PER_SAGA);
    $("game-bar-rank").style.width = c.rank === "jounin"
      ? "100%"
      : pct((counters.sagas % IE.SAGAS_PER_RANK) / IE.SAGAS_PER_RANK);
    $("game-points").textContent = S.available(c.tree);
    $("hud-level").textContent = c.level;
    $("inv-gold").textContent = app.inv.gold;
    $("hp-bar").style.width = app.g ? pct(app.g.hp / app.g.hpMax) : "100%";
    $("hp-text").textContent = app.g ? app.g.hp + " / " + app.g.hpMax + (EL.shield(app.g)>0?" • Escudo "+EL.shield(app.g):"") : "";
    $("btn-hunt").classList.toggle("on", !!(app.g && app.g.hunt));
    $("btn-hunt").setAttribute("aria-pressed", app.g && app.g.hunt ? "true" : "false");
    renderNpcAction();
    renderSkills();
    renderElemental();
  }

  // Botão "Falar" aparece quando um NPC está ao alcance.
  function nearestNpc() {
    if (!app.g) return null;
    var p = app.g.world.player;
    var best = null;
    app.g.world.npcs.forEach(function (n) {
      var d = CC.dist(p, n);
      if (d <= GC.TALK_RANGE && (!best || d < best.d)) best = { npc: n, d: d };
    });
    return best ? best.npc : null;
  }

  function renderNpcAction() {
    var npc = nearestNpc();
    var btn = $("btn-talk");
    btn.classList.toggle("hidden", !npc);
    if (npc) btn.textContent = "Falar com " + npc.name + " (T)";
  }

  // Fusões ativas equipadas: botões F1 e F2, com recarga.
  function renderSkills() {
    var bar = $("skill-bar");
    if (!app.g) { bar.innerHTML = ""; return; }
    var ids = GC.activeSkills(app.g);
    if (bar.dataset.key !== ids.join("|")) {
      bar.dataset.key = ids.join("|");
      bar.innerHTML = "";
      ids.forEach(function (id, i) {
        var b = document.createElement("button");
        b.className = "mode-btn skill";
        b.setAttribute("data-skill", id);
        var label = (S.NODE_BY_ID[id] ? S.NODE_BY_ID[id].label : id).slice(0, 8);
        b.textContent = label;
        b.setAttribute("data-label", label);
        b.title = (S.NODE_BY_ID[id] ? S.NODE_BY_ID[id].label : id) + " (F" + (i + 1) + ") • próximo golpe ×" + CC.PLAYER.activeMult;
        b.addEventListener("click", function () { useSkill(id); });
        bar.appendChild(b);
      });
    }
    Array.prototype.forEach.call(bar.children, function (b) {
      var cd = GC.skillCooldownMs(app.g, b.getAttribute("data-skill"));
      b.disabled = cd > 0 || app.g.buffPending;
      b.textContent = cd > 0 ? Math.ceil(cd / 1000) + "s" : app.g.buffPending ? "Preparada" : b.getAttribute("data-label");
    });
  }

  function renderElemental(){
    var bar=$("elemental-bar"),g=app.g;if(!g)return;
    if(!bar.children.length){
      EL.ids.forEach(function(id){
        var d=EL.definitions[id],b=document.createElement("button");b.type="button";
        b.dataset.element=id;b.style.setProperty("--element",d.color);
        var icon=document.createElement("span");icon.className="element-icon";icon.textContent=d.mark;
        var label=document.createElement("span");label.textContent=d.short;
        var state=document.createElement("span");state.className="element-state";
        b.appendChild(icon);b.appendChild(label);b.appendChild(state);
        b.addEventListener("click",function(){castElement(id);});bar.appendChild(b);
      });
    }
    Array.prototype.forEach.call(bar.children,function(b){
      var id=b.dataset.element,d=EL.definitions[id],locked=!EL.mastery(g,id),cd=EL.cool(g,id);
      b.dataset.locked=String(locked);b.disabled=locked||cd>0;
      b.title=EL.describe(g,id);b.setAttribute("aria-label",b.title);
      b.lastChild.textContent=locked?"Bloqueado":cd>0?Math.ceil(cd/1000)+"s":d.key+" • Pronto";
    });
    var auto=$("elemental-auto");
    auto.setAttribute("aria-pressed",String(g.elemental.auto));auto.lastChild.textContent=g.elemental.auto?"ON":"OFF";
  }
  function castElement(id){
    if(!app.g)return;
    var events=GC.castElement(app.g,id);
    events.forEach(handleEvent);renderGame();renderMain();
    if(events[0]&&events[0].type==="jutsu")autosave();
  }

  function useSkill(id) {
    if (!app.g) return;
    var events=GC.useSkill(app.g,id);
    events.forEach(handleEvent);
    renderGame();if(events[0]&&events[0].type==="habilidade")autosave();
  }

  function talkNearest() {
    if (!app.g) return;
    var npc = nearestNpc();
    if (!npc) { log("Nenhum NPC por perto."); return; }
    GC.talk(app.g, npc.id).forEach(handleEvent);
    renderMain();
  }

  function toggleHunt() {
    if (!app.g) return;
    GC.setHunt(app.g, !app.g.hunt).forEach(handleEvent);
    renderGame();
  }

  function walk(dx, dy) {
    if (!app.g) return;
    GC.move(app.g, dx, dy).forEach(handleEvent);
  }

  // Desenho contínuo do mapa enquanto a tela de jogo está aberta.
  function drawFrame() {
    if (!isVisible("screen-map")) { app.raf = 0; return; }
    if (app.view && app.g) {
      app.view.draw(app.g);
      $("map-info").textContent = "Abates: " + app.g.kills + " • Mortes: " + app.g.deaths;
    }
    app.raf = requestAnimationFrame(drawFrame);
  }

  function startDrawLoop() {
    if (!app.raf) app.raf = requestAnimationFrame(drawFrame);
  }

  function stopDrawLoop() {
    if (app.raf) cancelAnimationFrame(app.raf);
    app.raf = 0;
  }

  // ---------- Mochila ----------

  function slotElement(i, s, keyLabel) {
    var d = document.createElement("div");
    d.className = "slot" + (i === app.selected ? " selected" : "");
    if (keyLabel) d.setAttribute("data-key", keyLabel);
    if (s) {
      var img = document.createElement("img");
      img.src = itemIcon(s.sid);
      img.alt = itemName(s.sid);
      d.appendChild(img);
      var frameKey = DC.FRAME[s.rarity];
      if (frameKey && app.catalog && app.catalog.rarity[frameKey]) {
        var fr = document.createElement("img");
        fr.className = "frame";
        fr.src = app.catalog.rarity[frameKey];
        fr.alt = "";
        d.appendChild(fr);
      }
      if (s.count > 1) {
        var n = document.createElement("span");
        n.className = "count";
        n.textContent = s.count;
        d.appendChild(n);
      }
      d.title = itemName(s.sid) + (s.count > 1 ? " x" + s.count : "");
    }
    d.addEventListener("click", function () {
      app.selected = i;
      renderInventory();
    });
    return d;
  }

  function renderInventory() {
    if (!app.inv) return;
    var grid = $("inv-grid");
    grid.innerHTML = "";
    var used = 0;
    app.inv.slots.forEach(function (s, i) {
      if (s) used += 1;
      grid.appendChild(slotElement(i, s, null));
    });
    $("inv-count").textContent = used + "/" + app.inv.capacity;
    $("inv-gold").textContent = app.inv.gold;
    renderGear();
    renderHotbar();
    renderDetail();
  }

  // Barra de ação: os 10 primeiros slots da mochila, com teclas 1–0.
  function renderHotbar() {
    var bar = $("hotbar");
    if (!bar || !app.inv) return;
    bar.innerHTML = "";
    var keys = ["1", "2", "3", "4", "5", "6", "7", "8", "9", "0"];
    for (var i = 0; i < 10; i++) {
      bar.appendChild(slotElement(i, app.inv.slots[i], keys[i]));
    }
  }

  function updateShop(){
    var offers=window.Gear.shopOffers(app.g);
    $("shop-list").querySelectorAll("button[data-sid]").forEach(function(b){
      var d=offers.find(function(o){return o.sid===Number(b.dataset.sid);});
      if(!d)return;
      b.disabled=!d.ok;
      b.textContent=d.locked?"Etapa "+d.etapa:!d.room?"Mochila cheia":d.price+" ouro";
    });
  }
  function openShop(){
    if(!window.Gear.atDepot(app.g))return;
    if(app.g.hunt){GC.setHunt(app.g,false).forEach(handleEvent);autosave();}
    var list=$("shop-list");list.replaceChildren();
    window.Gear.shopOffers(app.g).forEach(function(d){
      var row=document.createElement("div");row.className="shop-row";
      var info=document.createElement("div"),name=document.createElement("strong"),stats=document.createElement("small");
      name.textContent=d.name;
      stats.textContent=[d.atk?"+"+d.atk+" ATQ":"",d.hp?"+"+d.hp+" HP":"",d.defense?"+"+d.defense+"% defesa":""].filter(Boolean).join(" • ");
      info.append(name,stats);
      var b=document.createElement("button");b.dataset.sid=d.sid;
      b.addEventListener("click",function(){
        if(window.Gear.buyGear(app.g,d.sid))afterGear("Comprou "+d.name+".");
        else log("Compra indisponível. Confira ouro, espaço e etapa.");
        updateShop();
      });
      row.append(info,b);list.appendChild(row);
    });
    updateShop();$("shop-dialog").showModal();
  }
  function renderGear() {
    var wrap = $("gear-slots");wrap.innerHTML="";
    var gear=window.Gear.init(app.inv), names={arma:"Arma",armadura:"Armadura",acessorio:"Acessório"};
    window.Gear.slots.forEach(function(slot){
      var item=gear[slot],b=document.createElement("button");
      b.type="button";b.className="gear-slot";
      b.textContent=names[slot] + (item?" • "+itemName(item.sid):" • vazio");
      b.disabled=!item;
      if(item){b.title="Desequipar"; b.addEventListener("click",function(){
        if(window.Gear.unequip(app.g,slot)) afterGear("Equipamento guardado.");
        else log("Mochila cheia.");
      });}
      wrap.appendChild(b);
    });
    $("btn-potion").disabled=app.inv.gold<20;
    $("btn-shop").disabled=!window.Gear.atDepot(app.g);
  }
  function afterGear(message) {
    GC.refreshStats(app.g);renderInventory();renderGame();autosave();log(message);
  }
  function renderDetail() {
    var s = app.inv.slots[app.selected];
    var detail = $("inv-detail");
    var drop = $("btn-drop"), d = window.Gear.describe(app.table,s);
    $("btn-equip").disabled=!d||!d.slot||d.min>Math.max(1,app.character.tree.counters.etapas);
    $("btn-use").disabled=!d||!d.heal;
    $("btn-sell").disabled=!d;
    if (!s) {
      detail.textContent = "Selecione um item.";
      drop.disabled = true;
      return;
    }
    detail.textContent = itemName(s.sid) + " • " + s.rarity + " • x" + s.count;
    if(d) {
      var equipped = d.slot && window.Gear.describe(app.table,window.Gear.init(app.inv)[d.slot]);
      var change = function(k){return equipped ? " (" + (d[k]-equipped[k]>=0?"+":"") + (d[k]-equipped[k]) + ")" : "";};
      if(d.slot) detail.textContent += " | ATQ +" + d.atk + change("atk") + " • Vida +" + d.hp + change("hp") + " • Defesa " + d.defense + "%" + change("defense");
      if(d.min>Math.max(1,app.character.tree.counters.etapas)) detail.textContent += " | Exige etapa "+d.min;
      if(d.heal) detail.textContent += " | Cura "+Math.round(d.heal*100)+"%";
      detail.textContent += " | Venda: " + d.price + " ouro";
    }
    drop.disabled = false;
  }

  function dropSelected() {
    var s = app.inv.slots[app.selected];
    if (!s) return;
    var name = itemName(s.sid);
    IC.removeAt(app.inv, app.selected);
    log("Item descartado: " + name + ".");
    app.selected = -1;
    renderInventory();
  }

  // ---------- Árvore shuriken ----------

  function flash(msg) {
    $("tree-msg").textContent = msg;
  }

  // Botão de nó: compra se puder; senão mostra o motivo.
  function nodeButton(node, label) {
    var tree = app.character.tree;
    var btn = document.createElement("button");
    var done = !!tree.unlocked[node.id];
    btn.textContent = label;
    btn.dataset.node = node.id;
    btn.disabled = done;
    btn.className = done ? "node done" : "node";
    btn.title = done ? "Desbloqueado" : (S.canBuy(tree, node.id).reason || "Disponível");
    btn.addEventListener("click", function () {
      try {
        S.buyNode(tree, node.id);
        flash("Desbloqueado: " + (node.label || node.id) + ".");
      } catch (err) {
        flash(err.message);
      }
      renderTree();
      renderMain();
      if(app.g){GC.refreshStats(app.g);autosave();}
    });
    return btn;
  }

  function renderTree() {
    var tree = app.character.tree;
    $("t-points").textContent = S.available(tree);
    $("t-pp").textContent = tree.pp;

    // Maestria: uma linha por elemento escolhido ou não.
    var el = $("elements");
    el.innerHTML = "";
    S.ELEMENTS.forEach(function (e) {
      var card = document.createElement("div");
      card.className = "card elem-" + e;
      var title = document.createElement("strong");
      title.textContent = LABELS.element[e];
      var lvl = document.createElement("span");
      lvl.className = "note";
      lvl.textContent = LABELS.stage[S.masteryLevel(tree, e)];
      card.appendChild(title);
      card.appendChild(lvl);
      for (var L = 1; L <= S.MASTERY_MAX; L++) {
        var node = S.NODE_BY_ID[S.masteryId(e, L)];
        card.appendChild(nodeButton(node, "Nível " + L + ": " + LABELS.stage[L]));
      }
      el.appendChild(card);
    });

    // Layout: hub, braços e anel externo, na ordem de desbloqueio.
    var lay = $("layout");
    lay.innerHTML = "";
    S.NODES.filter(function (n) { return n.kind === "hub" || n.kind === "braco" || n.kind === "anel"; })
      .forEach(function (n) {
        var label = n.kind === "hub" ? "Centro" : (n.kind === "braco" ? "Braço " + n.id : "Anel " + n.id);
        lay.appendChild(nodeButton(n, label));
      });

    // Fusões: desbloquear e equipar (2 ativas e 1 passiva).
    var fu = $("fusions");
    fu.innerHTML = "";
    S.NODES.filter(function (n) { return n.kind === "fusao"; }).forEach(function (n) {
      var card = document.createElement("div");
      card.className = "card";
      var title = document.createElement("strong");
      title.textContent = n.label + " (" + (n.type === "ativa" ? "ativa" : "passiva") + ")";
      card.dataset.fusion=n.id;
      card.appendChild(title);
      var detail=document.createElement("span");detail.className="note";
      detail.textContent=n.type==="ativa"?"Próximo golpe ×"+CC.PLAYER.activeMult+" • "+CC.PLAYER.activeCooldownMs/1000+"s de recarga":"+"+Math.round(CC.PLAYER.passiveBonus*100)+"% de ataque (bônus da árvore)";
      card.appendChild(detail);
      card.appendChild(nodeButton(n, tree.unlocked[n.id] ? "Desbloqueada" : "Desbloquear"));
      if (tree.unlocked[n.id]) {
        var equipped = tree.equipped[n.type].indexOf(n.id) >= 0;
        var eq = document.createElement("button");
        eq.textContent = equipped ? "Desequipar" : "Equipar";
        eq.addEventListener("click", function () {
          try {
            if (equipped) S.unequip(tree, n.id); else S.equip(tree, n.id);
            flash((equipped ? "Desequipada: " : "Equipada: ") + n.label + ".");
          } catch (err) {
            flash(err.message);
          }
          renderTree();
          if(app.g){GC.refreshStats(app.g);autosave();}
        });
        card.appendChild(eq);
      }
      fu.appendChild(card);
    });

    $("equipped").textContent =
      "Ativas: " + (tree.equipped.ativa.length ? tree.equipped.ativa.map(nodeLabel).join(", ") : "nenhuma") +
      " • Passiva: " + (tree.equipped.passiva.length ? tree.equipped.passiva.map(nodeLabel).join(", ") : "nenhuma");

    var respec = $("btn-respec");
    respec.disabled = tree.pp < S.RESPEC_COST_PP;
    respec.textContent = "Respec (" + S.RESPEC_COST_PP + " PP)";
  }

  function nodeLabel(id) {
    return S.NODE_BY_ID[id] ? S.NODE_BY_ID[id].label : id;
  }

  function doRespec() {
    try {
      app.character.tree = S.respec(app.character.tree);
      app.selected = -1;
      flash("Árvore refeita. Pontos devolvidos.");
    } catch (err) {
      flash(err.message);
    }
    renderTree();
    renderMain();
    if(app.g){GC.refreshStats(app.g);autosave();}
  }

  // ---------- Navegação ----------

  function openGame() {
    if (!app.g && !enterKonoha()) return;
    if (app.character.townId !== KONOHA) return;
    showScreen("screen-map");
    renderGame();
    renderInventory();
  }

  function buildDestinations(route) {
    var menu = $("destination");
    menu.innerHTML = "";
    menu.add(new Option("Viajar • Caçadas e NPCs", ""));
    function group(title) {
      var el = document.createElement("optgroup");
      el.label = title;
      menu.appendChild(el);
      return el;
    }
    function add(el, label, action, resource) {
      var option = new Option(label, String(menu.options.length));
      option.visit = action;
      option.resource = resource || null;
      el.appendChild(option);
    }
    var main = group("Konoha");
    add(main, "Depot • Z7", function () {
      var w = app.g.world;
      if (w.floorId !== "z7" && !WC.changeFloor(w, "z7")) return false;
      w.player = { x: w.spawn.x, y: w.spawn.y };
      w.comp = MC.componentAt(w.region, w.player.x, w.player.y);
      return true;
    });
    var areas = group("Áreas de caça");
    var seen = new Set();
    route.points.slice().sort(function (a,b) { return a.name.localeCompare(b.name) || a.floor.localeCompare(b.floor); })
      .forEach(function (p) {
        var key = p.name + " • " + p.floor.toUpperCase();
        if (seen.has(key)) return;
        seen.add(key);
        add(areas, key+" • Nv "+CC.monsterDef(p.id).level, function () { return route.hunt(p.id, p.floor); }, {id:p.id,floor:p.floor});
      });
    // Explicit arrival choices for the western extension. Resource hunting
    // still targets the species across Z8, so existing saves need no new field.
    var west = group("Z8 oeste • chegada");
    var westernPoints=route.points.filter(function(p){return p.floor==="z8"&&p.x>=1550&&p.x<1650;});
    Array.from(new Set(westernPoints.map(function(p){return p.id;}))).sort().forEach(function(id){
      var points=westernPoints.filter(function(p){return p.id===id;});
      add(west,points[0].name+" • Oeste • Nv "+CC.monsterDef(id).level,
        function(){return route.huntWest(id);},{id:id,floor:"z8"});
    });
    var story = group("NPCs de missão"), other = group("Outros NPCs");
    route.npcs.slice().sort(function (a,b) { return a.name.localeCompare(b.name); }).forEach(function (p) {
      add(p.id.indexOf("npc-") === 0 ? other : story,
        p.name + " • " + p.floor.toUpperCase() + " (" + p.x + ", " + p.y + ")",
        function () { return route.visit(p); });
    });
  }

  function travel(id) {
    var w = app.g.world;
    if (WC.changeFloor(w, id)) {
      log("Konoha • " + id.toUpperCase());
      autosave();
    }
    $("floor").value = w.floorId;
  }

  function initNav() {
    $("elemental-auto").addEventListener("click",function(){
      if(!app.g)return;
      GC.setElementalAuto(app.g,!app.g.elemental.auto);
      renderElemental();autosave();
      log(app.g.elemental.auto?"Jutsus e fusões automáticos ligados durante a caça.":"Jutsus e fusões automáticos desligados.");
    });
    $("destination").addEventListener("change", function () {
      if(BC.active(app.g)){this.selectedIndex=0;return;}
      var option = this.options[this.selectedIndex];
      if (option && option.visit) {
        if (option.visit()) {
          GC.setHunt(app.g, false);
          app.g.resource=option.resource || null;
          $("floor").value = app.g.world.floorId;
          log("Viagem: " + option.text + ". Caça automática pausada.");
          renderGame();
          autosave();
        } else log("Destino indisponível. Aguarde o renascimento ou escolha outra área.");
      }
      this.selectedIndex = 0;
      this.blur();
    });
    $("floor").addEventListener("change", function () {
      if(BC.active(app.g)){this.value=app.g.world.floorId;return;}
      GC.setHunt(app.g, false);
      travel(this.value);
      this.blur();
    });
    function downloadSave(raw,name){
      var url=URL.createObjectURL(new Blob([raw],{type:"application/json"}));
      var a=document.createElement("a");a.href=url;a.download=name;a.click();
      setTimeout(function(){URL.revokeObjectURL(url);},1000);
    }
    function saveStatus(message){
      $("save-status").textContent=message;$("create-save-status").textContent=message;
      if(app.g)log(message);
    }
    $("export-save").addEventListener("click",function(){
      if(app.g&&!app.switching)downloadSave(progress.snapshot(app.g),"narutibia-save.json");
    });
    ["backup-save","create-backup"].forEach(function(id){
      $(id).addEventListener("click",async function(){
        if(app.switching||!app.sessionReady)return;
        var raw=await progress.latestBackup();
        if(raw)downloadSave(raw,"narutibia-backup.json");
        else saveStatus("Nenhum backup anterior neste navegador.");
      });
    });
    ["import-save","create-import"].forEach(function(id){
      $(id).addEventListener("click",function(){if(app.sessionReady&&!app.switching)$("save-file").click();});
    });
    $("save-file").addEventListener("change",async function(){
      var file=this.files&&this.files[0];this.value="";
      if(!file||app.switching||!app.sessionReady||!app.dataOk)return;
      if(file.size>2000000){saveStatus("Arquivo de save grande demais.");return;}
      app.switching=true;
      try{
        var saved=progress.decode(await file.text());
        if(!saved)throw new Error("save inválido ou versão incompatível");
        var next=buildGame(saved.character,saved.inv);
        progress.restore(next,saved,MC,WC);
        if(!confirm("Importar a partida de "+saved.character.name+"? As cópias anteriores serão preservadas em backup.")){
          saveStatus("Importação cancelada.");return;
        }
        if(!DevPanel.isDevUrl())await progress.replace(next,app.g);
        activateGame(next);
        $("confirm-create").disabled=false;$("create-error").textContent="";$("save-warning").hidden=true;
        resumeGame();
        saveStatus("Save importado. Backup anterior disponível se havia uma partida salva.");
      }catch(err){saveStatus("Não foi possível importar: "+err.message);}
      finally{app.switching=false;app.last=Date.now();}
    });
    [["move-up",0,-1],["move-left",-1,0],["move-down",0,1],["move-right",1,0]].forEach(function(v){
      $(v[0]).addEventListener("click",function(){walk(v[1],v[2]);});
    });
    $("create-resume").addEventListener("click",function(){
      if(app.g&&!app.switching){$("create-resume").classList.add("hidden");resumeGame();}
    });
    $("new-game").addEventListener("click", function () {
      if(app.switching||!confirm("Criar outro shinobi? A partida anterior será preservada em backup ao confirmar a criação."))return;
      autosave();
      playing = false;
      clearInterval(app.timer);
      app.timer = null;
      $("create-resume").classList.remove("hidden");
      showScreen("screen-create");
    });
    $("btn-map").addEventListener("click", openGame);

    $("btn-konoha").addEventListener("click", function () {
      if (enterKonoha()) renderMain();
    });

    $("btn-map-back").addEventListener("click", function () {
      renderMain();
      showScreen("screen-main");
    });

    $("btn-game-tree").addEventListener("click", function () {
      renderTree();
      flash("");
      showScreen("screen-tree");
    });

    $("btn-tree").addEventListener("click", function () {
      renderTree();
      flash("");
      showScreen("screen-tree");
    });

    $("btn-back").addEventListener("click", function () {
      renderMain();
      showScreen(app.g ? "screen-map" : "screen-main");
    });

    $("btn-respec").addEventListener("click", doRespec);
    $("btn-drop").addEventListener("click", dropSelected);
    $("btn-equip").addEventListener("click",function(){if(window.Gear.equip(app.g,app.selected)) afterGear("Equipado.");else log("Não foi possível equipar.");});
    $("btn-use").addEventListener("click",function(){if(window.Gear.use(app.g,app.selected)) afterGear("Item usado.");else log("Vida cheia ou item indisponível.");});
    $("btn-sell").addEventListener("click",function(){var n=window.Gear.sell(app.g,app.selected);if(n)afterGear("Venda: +"+n+" ouro.");});
    $("btn-shop").addEventListener("click",openShop);
    $("shop-close").addEventListener("click",function(){$("shop-dialog").close();});
    $("btn-potion").addEventListener("click",function(){if(window.Gear.buyPotion(app.g))afterGear("Poção comprada.");else log("Ouro insuficiente ou mochila cheia.");});
    $("hunt-mode").addEventListener("click",function(){if(BC.active(app.g)){GC.exitBoss(app.g).forEach(handleEvent);}else app.g.resource=null;renderGame();autosave();});
    $("btn-bosses").addEventListener("click",openBossList);
    $("boss-close").addEventListener("click",function(){$("boss-dialog").close();});
    $("offline-close").addEventListener("click",function(){$("offline-dialog").close();});

    $("btn-hunt").addEventListener("click", toggleHunt);
    $("btn-talk").addEventListener("click", talkNearest);

    function setInventoryOpen(open) {
      $("hud-inv").classList.toggle("closed", !open);
      $("btn-inv-toggle").setAttribute("aria-expanded", String(open));
    }
    var compact = window.matchMedia && window.matchMedia("(max-width: 1100px)");
    if (compact) {
      setInventoryOpen(!compact.matches);
      if (compact.addEventListener) compact.addEventListener("change", function () {
        setInventoryOpen(!compact.matches);
      });
    }
    $("btn-inv-toggle").addEventListener("click", function () {
      setInventoryOpen($("hud-inv").classList.contains("closed"));
    });
    $("btn-inv-close").addEventListener("click", function () {
      setInventoryOpen(false);
      $("btn-inv-toggle").focus();
    });
    $("btn-zoom-in").addEventListener("click", function () { if (app.view) app.view.zoom(1); });
    $("btn-zoom-out").addEventListener("click", function () { if (app.view) app.view.zoom(-1); });

    document.addEventListener("keydown", onKey);
  }

  var MOVES = {
    ArrowUp: [0, -1], w: [0, -1], W: [0, -1],
    ArrowDown: [0, 1], s: [0, 1], S: [0, 1],
    ArrowLeft: [-1, 0], a: [-1, 0], A: [-1, 0],
    ArrowRight: [1, 0], d: [1, 0], D: [1, 0]
  };

  function onKey(e) {
    if (!isVisible("screen-map")||$("boss-dialog").open||$("shop-dialog").open) return;
    if (e.target && /^(INPUT|SELECT)$/.test(e.target.tagName)) return;

    if (MOVES[e.key]) {
      e.preventDefault();
      walk(MOVES[e.key][0], MOVES[e.key][1]);
      return;
    }
    if (e.key === "h" || e.key === "H") { toggleHunt(); return; }
    if (e.key === "t" || e.key === "T") { talkNearest(); return; }
    if (e.key === "+" || e.key === "=") { if (app.view) app.view.zoom(1); return; }
    if (e.key === "-" || e.key === "_") { if (app.view) app.view.zoom(-1); return; }
    var element=EL.ids.find(function(id){return EL.definitions[id].key===e.key.toUpperCase();});
    if(element){e.preventDefault();if(!e.repeat)castElement(element);return;}
    if (e.key === "F1" || e.key === "F2") {
      e.preventDefault();
      var ids = app.g ? GC.activeSkills(app.g) : [];
      var idx = e.key === "F1" ? 0 : 1;
      if (ids[idx]) useSkill(ids[idx]);
      return;
    }

    // Teclas 1–0: selecionam o slot da barra de ação (mochila).
    var n = e.key === "0" ? 9 : (e.key >= "1" && e.key <= "9" ? Number(e.key) - 1 : -1);
    if (n < 0) return;
    app.selected = n;
    renderInventory();
  }

  // Criada depois de carregar a paleta (MapView guarda a referência).
  // ---------- Modo de desenvolvimento (?dev=1): recarga sem perder o personagem ----------

  // Guarda personagem, mochila e tela na sessão do navegador (só usado com ?dev=1).
  function saveSnapshot() {
    if (!app.character) return;
    var screen = ["screen-create", "screen-main", "screen-tree", "screen-map"].filter(isVisible)[0] || "screen-main";
    try {
      sessionStorage.setItem(DevPanel.SNAPSHOT_KEY, JSON.stringify({
        character: app.character,
        inv: app.inv,
        screen: screen,
        inKonoha: !!app.g,
        hunt: !!(app.g && app.g.hunt)
      }));
    } catch (err) {
      log("Não foi possível guardar a partida: " + err.message);
    }
  }

  // Retoma o que foi guardado antes da recarga. A posição volta ao spawn de Konoha.
  function restoreSnapshot() {
    var raw = null;
    try { raw = sessionStorage.getItem(DevPanel.SNAPSHOT_KEY); } catch (err) { return false; }
    if (!raw) return false;
    var snap;
    try { snap = JSON.parse(raw); } catch (err) { DevPanel.clearSnapshot(); return false; }
    if (!snap || !snap.character) return false;
    app.character = snap.character;
    app.inv = snap.inv || IC.createInventory();
    app.selected = -1;
    app.last = Date.now();
    $("log").innerHTML = "";
    $("game-log").innerHTML = "";
    log("Recarregado (desenvolvimento): personagem mantido.");
    if (snap.inKonoha) {
      enterKonoha();
      if (snap.hunt && app.g) GC.setHunt(app.g, true);
    }
    renderMain();
    renderInventory();
    showScreen(snap.screen && snap.screen !== "screen-create" ? snap.screen : "screen-main");
    if (!app.timer) app.timer = setInterval(tick, TICK_MS);
    return true;
  }

  function autosave() {
    if (!playing || !app.g || app.switching || DevPanel.isDevUrl()) return;
    progress.save(app.g, function () {
      $("save-warning").hidden = false;
      $("save-warning").textContent = "Não foi possível salvar. Confira o armazenamento do navegador.";
    });
  }

  async function startSession() {
    if (DevPanel.isDevUrl()) {
      $("confirm-create").disabled = false;
      startDev();
      return;
    }
    try {
      var saved = await progress.load();
      if (saved) {
        app.character = saved.character;
        app.inv = saved.inv;
        app.selected = -1;
        enterKonoha();
        progress.restore(app.g, saved, MC, WC);
        $("floor").value = app.g.world.floorId;
        var duration = window.OfflineIdle.duration(saved.time,Date.now(),app.g.hunt);
        if(duration){
          var dialog=$("offline-dialog");
          $("offline-close").disabled=true;$("offline-text").textContent="Recuperando caça...";
          dialog.showModal();
          dialog.oncancel=function(e){if($("offline-close").disabled)e.preventDefault();};
          var summary=await window.OfflineIdle.recover(app.g,duration,GC.tick,function(p){
            $("offline-text").textContent="Recuperando caça • "+Math.round(p*100)+"%";
          });
          $("offline-text").textContent=Math.floor(summary.elapsed/60000)+" min • "+summary.kills+" abates • "+summary.etapas+" etapas • "+summary.gold+" ouro • "+summary.items+" itens • "+summary.levels+" níveis";
          $("offline-close").disabled=false;
          $("floor").value=app.g.world.floorId;
        }
        app.last = Date.now();
        renderMain();
        openGame();
        log("Partida retomada neste navegador.");
        app.timer = setInterval(tick, TICK_MS);
        playing = true;
        autosave();
      }
      $("confirm-create").disabled=false;
    }catch(err){
      $("create-error").textContent="Erro ao retomar a partida: "+err.message+" Importe um save válido para recuperar sem apagar o original.";
      playing=false;showScreen("screen-create");
    }finally{
      app.sessionReady=true;$("create-import").disabled=false;$("create-backup").disabled=false;
      setInterval(autosave,5000);
      window.addEventListener("pagehide",autosave);
      document.addEventListener("visibilitychange",function(){if(document.hidden)autosave();});
    }
  }

  // Entrada do painel de desenvolvimento (só com ?dev=1).
  function startDev() {
    if (!DevPanel || !DevPanel.isDevUrl()) return;
    restoreSnapshot();
    DevPanel.init({ state: app, saveSnapshot: saveSnapshot });
  }

  // Retrato: a mesma aparência original do mapa.
  function setPortrait(id, c) {
    var url = app.view && app.view.retrato ? app.view.retrato(c, 128) : null;
    if (url) { if ($(id).src !== url) $(id).src = url; }
  }

  function initView() {
    var canvas = $("map-canvas");
    var mini = $("minimap-canvas");
    app.view = MV.create(canvas, mini, app.palette, app.artCatalog);
    app.view.setPersonagem(app.personagemCatalog);
  }

  document.addEventListener("DOMContentLoaded", function () {
    initCreate();
    initNav();
    showScreen("screen-create");
    loadData();
  });

  // Expostos para testes em DOM simulado.
  window.NarutibiaApp = {
    state: app,
    enterKonoha: enterKonoha,
    tick: tick,
    handleEvent: handleEvent,
    saveSnapshot: saveSnapshot,
    restoreSnapshot: restoreSnapshot
  };
})();
