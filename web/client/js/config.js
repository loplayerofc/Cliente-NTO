// ============================================================
// Narutibia Web — Configuração central
// Espelha: serv/config.lua + OtClient 1.7/init.lua
// ============================================================
window.NARUTIBIA_CONFIG = {
  // Identidade
  name: "Narutibia",
  subtitle: "Shinobi Online — Versão Web",
  version: "0.1.0-base",
  clientVersion: 860,          // CLIENT_VERSION_MIN/MAX = 860 (src/resources.h)
  clientVersionString: "8.60",

  // Servidor OT (OTX/TFS em src/ + serv/)
  server: {
    name: "Wonsr",             // serverName em serv/config.lua
    motd: "Bem vindo ao Shinobi Online!",
    host: "136.248.87.213",    // OtClient 1.7/init.lua -> Servers.LocalTestServ
    loginPort: 7171,           // loginPort / statusPort
    gamePort: 7172,            // gamePort
    statusPort: 7171,
    worldType: "open",         // worldType = "open" (PvP)
    mapName: "nowo.otbm",
    maxPlayers: 550,
    rateSkill: 4.0,
    rateLoot: 1.0,
    rateMagic: 1.0,
  },

  // Gateway WebSocket (web/gateway) — ponte navegador <-> OT TCP
  // O navegador NÃO pode abrir socket TCP bruto, por isso o gateway é obrigatório.
  gateway: {
    // Em produção, aponte para o mesmo host do cliente (mesma origem).
    // Em dev local, o gateway serve o cliente em http://localhost:8080
    wsPath: "/ws",
    statusUrl: "/api/status",
    configUrl: "/api/config",
    // Se o gateway estiver em outro host, preencha aqui (ex.: "wss://gateway.exemplo.com")
    wsUrl: null,
  },

  // AAC (site Wonsr Close / Znote) — criação de conta/personagem
  aac: {
    registerUrl: "http://136.248.87.213/register.php",
    siteUrl: "http://136.248.87.213/",
  },

  // Renderização
  render: {
    tileSize: 48,              // px por tile no canvas
    viewTilesX: 21,            // tiles visíveis na horizontal
    viewTilesY: 15,            // tiles visíveis na vertical
    demoMapSize: 120,          // mapa demo (quando offline)
  },

  // Mundo real extraído de serv/data/world/nowo.otbm (web/tools/extract-map.js)
  world: {
    enabled: true,
    basePath: "data/world/",
    // KonohaGakure (town id 1 no mapa — extraído do nowo.otbm)
    spawnX: 2051,
    spawnY: 2038,
    spawnZ: 7,
    // town de referência apenas para exibição
    townName: "KonohaGakure",
  },

  // Demo mode: se o gateway/servidor estiver offline, o cliente roda
  // uma simulação local para desenvolvimento e testes de UI.
  demo: {
    enabled: true,
    playerName: "Naruto Uzumaki",
    vocationId: 1,
    level: 8,
  },
};
