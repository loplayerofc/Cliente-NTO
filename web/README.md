# Narutibia Web — Base para a versão web

Implementação da **base web** do Narutibia (Wonsr / Shinobi Online), reaproveitando
o servidor OTX 8.60 (`src/` + `serv/`), o mapa real (`nowo.otbm`), o `items.otb`
e as 50 vocações Naruto do projeto original.

> Status: **base funcional**. O cliente roda 100% no navegador com o mapa real de
> Konoha, HUD, chat, inventário, skills, battle list e combate em modo demo.
> O gateway implementa RSA + XTEA + protocolo 8.60 e está pronto para falar com o
> servidor OT — falta apenas o servidor estar acessível no host configurado.
>
> Sprites reais do Tibia ainda não estão integrados (o `Tibia.spr` é ponteiro do
> Git LFS e não está disponível no ambiente). Veja [`SPRITES-PENDENTE.md`](SPRITES-PENDENTE.md).

---

## Estrutura

```
web/
├── serve.py                 servidor estático (modo demo, sem gateway)
├── client/                  cliente web (HTML + CSS + JS, sem build)
│   ├── index.html
│   ├── css/style.css
│   ├── js/
│   │   ├── config.js        configuração (servidor, gateway, mundo)
│   │   ├── vocations.js     50 vocações geradas de serv/data/XML/vocations.xml
│   │   ├── net.js           WebSocket ↔ gateway
│   │   ├── world.js         mundo real (nowo.otbm) + paleta
│   │   ├── map.js           renderização canvas (mundo real + demo)
│   │   ├── game.js          lógica: movimento, combate, XP, level up
│   │   ├── ui.js            telas, HUD, chat, minimapa
│   │   ├── demomap.js       mapa demo (fallback quando o mundo real não carrega)
│   │   └── main.js          bootstrap e fluxo de telas
│   └── data/
│       ├── items.json       19.265 itens do items.otb (clientId, flags)
│       ├── palette.json     cores de terreno por item de chão
│       └── world/           recorte do mapa real (Konoha)
│           ├── meta.json    towns, waypoints, dimensões
│           └── z4..z8.bin   tiles por andar (u16 ground + u8 flags)
├── gateway/                 ponte WebSocket ↔ OT TCP (7171/7172)
│   ├── server.js            HTTP estático + /ws + /api/status + /api/config
│   └── lib/
│       ├── crypto.js        XTEA + RSA 1024 (chaves do OTX)
│       ├── ot.js            NetworkMessage, opcodes, pacotes do cliente
│       ├── connection.js    socket TCP, enquadramento, checksum Adler-32
│       ├── login.js         login 8.60 (personagens, MOTD, premium)
│       └── game.js          pacote de entrada no jogo
└── tools/                   extratores (rodam offline, geram web/client/data)
    ├── parse-otb.js         items.otb → items.json
    ├── parse-dat.js         Tibia.dat → cores de minimapa
    ├── build-palette.js     items.xml + items.json → palette.json
    └── extract_map.py       nowo.otbm → world/*.bin
```

---

## Como rodar

```bash
# 1. instalar a dependência do gateway
cd web/gateway
npm install

# 2. subir o servidor web (serve o cliente + gateway)
npm start          # http://localhost:8080

# 3. abrir no navegador
#    http://localhost:8080
```

O cliente abre em **modo demo** (sem servidor OT): login → personagens → mapa real
de Konoha com movimento, combate, XP e level up.

Para apontar para outro servidor OT:

```bash
OT_HOST=127.0.0.1 OT_LOGIN_PORT=7171 OT_GAME_PORT=7172 npm start
```

### Páginas/API do gateway

| Rota          | Descrição                                              |
| ------------- | ------------------------------------------------------ |
| `/`           | cliente web                                            |
| `/api/status` | status do servidor OT (protocolo nativo `0xFF "info"`)  |
| `/api/config` | configuração exposta ao cliente                        |
| `/health`     | healthcheck                                            |
| `/ws`         | WebSocket do jogo                                      |

---

## O que já está implementado

### Cliente web
- **Login** com conta/senha e lista de personagens (via gateway ou demo).
- **50 vocações** reais extraídas de `serv/data/XML/vocations.xml`, com HP/MP/CAP.
- **Mapa real** de `serv/data/world/nowo.otbm`: recorte de 801×801 tiles
  centrado em **KonohaGakure (2051, 2038, z5)**, andares z4–z8.
- **Renderização em canvas** com cores por terreno (paleta derivada do `items.xml`),
  profundidade entre andares (vê o andar de baixo), obstáculos, água.
- **Movimento** WASD/setas/diagonais, clique para andar, colisão real do mapa.
- **Combate demo**: criaturas em volta, ataque por clique/adjacência, dano,
  morte, respawn, XP e level up pela curva clássica do Tibia.
- **HUD**: HP/MP/XP, cap, soul, stamina, ping, FPS, skills, inventário, battle list.
- **Chat** com abas (Todos/Trade/Ajuda) e respostas de NPCs.
- **Minimapa** colorido com criaturas e jogador.
- **AAC** linkado para criação de conta (Znote em `site Wonsr Close/`).

### Gateway (protocolo OT 8.60)
- **RSA 1024** com as chaves padrão do OTX (`src/configmanager.cpp`), cliente cifra
  com `e = 65537`, servidor decifra com `d`.
- **XTEA** bit-exato igual a `Protocol::XTEA_encrypt/decrypt` (`src/protocol.cpp`),
  incluindo o header interno de tamanho criptografado e o padding de 8 bytes.
- **Checksum Adler-32** em claro antes do bloco cifrado (`OutputMessage::addCryptoHeader`).
- **Login** (`protocollogin.cpp`): MOTD, lista de personagens com IP/porta, premium days.
- **Entrada no jogo** (`protocolgame.cpp`): challenge `0x1F`, pacote RSA/XTEA,
  conta/personagem/senha.
- **Comandos**: movimento, fala, ataque, cancelar alvo, logout, ping.
- **Parser** de pacotes do servidor: stats, skills, fala de criatura, luz, erro.
- **Status** real via `0xFF "info"` (`src/status.cpp`) com fallback para demo.

---

## Como regenerar os dados

Todos os extratores são offline e não precisam de dependências.

```bash
# itens (19.265 registros, clientId + flags)
node web/tools/parse-otb.js

# paleta de terrenos (a partir de items.xml + items.json)
node web/tools/build-palette.js

# recorte do mapa real (padrão: Konoha, raio 400, z4–z8)
python3 web/tools/extract_map.py --x 2051 --y 2038 --r 400 --z 4 5 6 7 8

# outra cidade, por exemplo SunaGakure (1302, 2204, z7)
python3 web/tools/extract_map.py --x 1302 --y 2204 --r 300 --z 6 7 8
```

### Cidades disponíveis no mapa (`meta.json`)

| Town              | x    | y    | z |
| ----------------- | ---- | ---- | - |
| KonohaGakure      | 2051 | 2038 | 5 |
| SunaGakure        | 1302 | 2204 | 7 |
| Yu No Kuni        | 2521 | 1799 | 7 |
| KumoGakure        | 2658 | 1608 | 5 |
| GetsuGakure       | 3073 | 650  | 6 |
| AmeGakure         | 1541 | 2060 | 6 |
| pvp               | 2374 | 3115 | 7 |
| KiriGakure        | 2309 | 2366 | 4 |
| Tutorial          | 1613 | 3900 | 5 |
| Castle            | 2885 | 1986 | 4 |
| IwaGakure         | 1070 | 1593 | 5 |
| Itachi Time       | 1051 | 1201 | 6 |
| Kabuto Time       | 1179 | 1197 | 6 |
| TetsuGakure       | 3410 | 893  | 4 |
| Takumi No Sato    | 2043 | 1391 | 6 |

---

## Notas técnicas

### Formato do mapa extraído
Cada `z<z>.bin` é:

```
u32 x0, u32 y0, u32 w, u32 h
w*h registros de 3 bytes:  u16 clientId (little endian) + u8 flags
flags: bit0 = item bloqueante (muro/árvore), bit1 = líquido
```

O parser (`extract_map.py`) segue o `FileLoader` do servidor: varredura plana com
pilha de nós, lendo `OTBM_TILE_AREA → OTBM_TILE/OTBM_HOUSETILE → OTBM_ITEM`.
Atenção: `Item::CreateItem(PropStream)` lê **apenas** o `u16` do id — atributos
extras (count, charges, action id) não são avançados nesse ponto, o que mantém o
cursor em sincronia com o arquivo.

### Sprites
`OtClient 1.7/data/things/860/Tibia.spr` é um ponteiro **Git LFS** (177 MB) e não
vem no clone. Sem ele o cliente usa a paleta por terreno (`palette.json`), que
mantém o mapa legível. Para sprites reais:

```bash
git lfs pull     # requer git-lfs
# depois: usar Tibia.dat/Tibia.spr para gerar spritesheets em web/client/data/sprites/
```

### Servidor OT
Em `136.248.87.213` as portas 7171/7172 aceitam TCP mas não respondem no nível de
aplicação neste ambiente (firewall/proxy). O gateway tem fallback: se o status ou
o login falharem, o cliente entra em **modo demo** automaticamente.

---

## Próximos passos

1. **Sprites reais** — converter `Tibia.dat` + `Tibia.spr` em atlas por item/outfit.
2. **Parser do mapa do protocolo** — interpretar `0x64`/`0x0A` e atualizar tiles em tempo real.
3. **Outfits/criaturas** — renderizar `Tibia.dat` groups/criaturas com animação.
4. **Containers, NPC shop, trade, party** — opcodes `0x6E`–`0x7F`, `0xA3`–`0xAC`.
5. **AAC integrada** — substituir Znote por endpoints do gateway (criar conta/personagem).
6. **Proxy no mesmo domínio** — já previsto: gateway serve cliente + WebSocket em `/ws`.

---

## Referências no repositório

| Arquivo                          | Usado para                                   |
| -------------------------------- | -------------------------------------------- |
| `src/rsa.cpp`, `rsa.h`           | RSA do protocolo                             |
| `src/protocol.cpp`               | XTEA e enquadramento                         |
| `src/protocollogin.cpp`          | formato do login e pacotes 0x14/0x64         |
| `src/protocolgame.cpp`           | opcodes, stats, skills, mapa                 |
| `src/status.cpp`                 | status XML (`0xFF "info"`)                   |
| `src/fileloader.cpp`, `iomap.cpp`| formato OTBM                                 |
| `src/items.cpp`, `itemloader.h`  | formato items.otb                            |
| `src/configmanager.cpp`          | chaves RSA padrão                            |
| `serv/config.lua`                | portas, MOTD, rates, mapa                    |
| `serv/data/XML/vocations.xml`    | 50 vocações                                  |
| `serv/data/items/items.otb`      | itens                                        |
| `serv/data/items/items.xml`      | nomes dos itens (paleta)                     |
| `serv/data/world/nowo.otbm`      | mapa real                                    |
| `OtClient 1.7/init.lua`          | IP/porta do servidor, versão do cliente      |
