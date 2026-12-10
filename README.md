# Cliente-NTO — Narutibia

Servidor OTX/TFS 8.60 (Narutibia / Wonsr) + cliente desktop OTClient 1.7 + site Znote,
e agora também uma **versão web** do cliente.

## Estrutura

| Pasta                | Conteúdo                                                     |
| -------------------- | ------------------------------------------------------------ |
| `src/`               | código-fonte C++ do servidor OTX (protocolo 8.60)            |
| `serv/`              | runtime do servidor (`OtxWonsr.exe`, `config.lua`, `data/`)   |
| `serv/data/world/`   | mapa `nowo.otbm` (87 MB) + spawns + houses                    |
| `OtClient 1.7/`      | cliente desktop OTClientV8                                   |
| `site Wonsr Close/`  | site Znote AAC (PHP)                                          |
| `OLD/`               | arquivos legados do cliente                                   |
| **`web/`**           | **cliente web + gateway (nova implementação)**                |

## Versão web

```bash
cd web/gateway
npm install
npm start          # http://localhost:8080
```

O cliente web roda o **mapa real** de Konoha extraído do `nowo.otbm`, com as 50
vocações Naruto, HUD, chat, inventário e combate. Funciona em modo demo sem o
servidor OT, e o gateway já implementa RSA + XTEA + protocolo 8.60 para conexão real.

Detalhes completos em [`web/README.md`](web/README.md).

Para apenas visualizar o cliente sem o gateway:

```bash
python3 web/serve.py     # http://localhost:8080 (modo demo)
```
