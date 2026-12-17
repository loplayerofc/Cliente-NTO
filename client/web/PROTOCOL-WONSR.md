# Compatibilidade WONSR ↔ cliente WebAssembly

Fonte: código original entregue no arquivo privado WONSR, principalmente
`src/protocolgame.cpp`, `src/protocollogin.cpp`, `src/protocol.cpp` e implementação
de NetworkMessage. Protocolo 860 **estendido**, não Tibia 860 genérico.

| Campo | WONSR | Requisito do cliente |
|---|---|---|
| Transporte | TCP com comprimento little-endian U16 | Relay WebSocket binário, reconstrução do stream |
| Primeiro challenge game | 14 bytes no fio: comprimento 12, Adler-32, comprimento interno 6, opcode 0x1f, 5 bytes de challenge | Preservar framing e validar checksum |
| Login | RSA, XTEA e checksum | Compatibilidade com configuração local original; não compartilhar chaves privadas |
| Sprites | identificador U32 no cliente fornecido | Habilitar leitura U32 para 860 estendido (não inferir somente pela versão) |
| Efeitos / projéteis | opcode 0x83 / 0x85, IDs U16 (valor interno + 1) | Leitura U16 correspondente |
| Looktype / estado do jogador | U16 no cliente fornecido | Conferir feature flags e parser |

A sonda `gateway/` testa o transporte e o pacote inicial, não os demais campos.
Os arquivos gráficos ficam localmente com o usuário; nenhum foi redistribuído.

OTClient Redemption é o candidato preferencial; o upstream disponibiliza
infraestrutura de build Emscripten e transporte web. A estação atual não possui
Emscripten/browser executável e a tentativa de acessar o upstream via Git falhou
na verificação TLS. Não foi compilado nem comprovado login com esta base.
Não desabilitar validação TLS. Antes de decidir a adoção definitiva:

1. Confirmar sonda contra o OTX real e inicialização com banco de teste.
2. Obter uma revisão upstream verificável, registrar commit e licença; build WASM.
3. Adaptar features para 860 estendido, roteamento login/game e stream binário
   conforme o contrato efetivo do WebConnection; não assumir uma URL upstream.
4. Carregar somente assets locais autorizados, confirmar hashes e formato.
5. Login com conta descartável, lista de personagens, entrada no mapa, movimento,
   escadas, efeitos, combate, loot, reconexão e persistência pelo servidor.

Somente após login real aprovado: fase de interface e bot. Nada publicado.
O idle anterior permanece independente e não importa nem apaga saves.

## 16/12/2026 — transporte real confirmado; prova de compilação

Evidência fornecida pelo usuário em execução local Windows: console do OTX
`Wonsr server Online!`, mapa 4092×4092, salvamento concluído; a sonda exibiu
`Challenge WONSR válido`. O console também revelou erro de sintaxe em
`data/talkactions/scripts/addjin.lua:5` e aviso de entrada da casa 328.
O servidor iniciou apesar dos dois, mas esses sistemas não foram testados.
Não houve autenticação nem verificação de qual banco está configurado.

Revisão candidata consultada diretamente:
[opentibiabr/otclient c689da87](https://github.com/opentibiabr/otclient/tree/c689da87cece0d582bf45f6691a6b11c134ba5cb),
[licença MIT](https://github.com/opentibiabr/otclient/blob/c689da87cece0d582bf45f6691a6b11c134ba5cb/LICENSE).
A revisão tem `Dockerfile.browser` (Emscripten 6.0.13, vcpkg, WASM com
pthread), `WebConnection` acumula mensagens binárias em stream, e
`ProtocolGame` chama connect com gameWorld=true. Por padrão ela concatena
host/porta sem caminho e usa WSS em Release; o gateway tem rotas distintas.

`prepare_redemption.py` exige checkout descartável limpo no SHA fixado.
Ajusta somente os três arquivos de perfil: endpoint local explícito
`/login` ou `/game` conforme gameWorld, bits de SPR e efeitos/projéteis
para 860, configuração sem servidores externos nem downloader automático.
Looktype/estado U16 já são habilitados no perfil upstream 770/780.
O gateway aceita o subprotocolo `binary`, sem exigir da sonda antiga.
A URL é exclusiva do teste local; não é configuração de produção.

**Build proof:** workflow `wonsr-wasm.yml` usa checkout esparso somente
de código, perfil e dependências de build do cliente (sem jogo/sons/mapas do
upstream), prepara diretórios de recursos vazios, compila com o Dockerfile
upstream e verifica arquivo WASM real (magic + versão + tamanho).
O produto não é cliente utilizável: faltam recursos e módulos de execução.
Não faz upload/deploy, não instala assets externos e não conecta ao OTX.
A compilação não foi executada localmente (Docker, emcc e CMake indisponíveis).
O workflow precisa concluir antes de afirmar que compila.

Testar os arquivos locais originais (leitura apenas, Python 3.12):

```powershell
python client/web/verify_assets.py "C:\caminho\do\cliente\data\things\860"
```

O DAT versionado tem hash correto; o SPR do checkout Git é ponteiro LFS,
não a imagem binária de 177.390.042 bytes fornecida no RAR. O verificador
reconhece tamanho e SHA-256 dos dois originais. Não copie o atlas ao Git.

Próximos critérios: obter build WASM válido; preparar pacote de execução com
recursos autorizados e interface própria, isolamento COOP/COEP para threads,
origem do gateway explicitamente permitida, sem asset downloader. Testar
login descartável local, lista de personagens, RSA/XTEA/checksum, mapa,
movimento e persistência. Atenção: o servidor transmite HP/chakra em
percentual de 0–100 no pacote 0xA0; não exibir esses valores como HP absoluto.
Não presumir que flags e compilação sozinhas garantem compatibilidade.

## Runtime local e retentativa do build (16/12)

- [Prova de compilação inicial](https://github.com/loplayerofc/Cliente-NTO/actions/runs/49846815981):
  checkout da revisão upstream e aplicação do perfil passaram. Docker falhou
  antes de instalar o Emscripten, em `apt-get update` por tamanho divergente
  do índice `noble-updates/main` (espelho Ubuntu em sincronização).
  O preparador agora aplica retry limitado (quatro tentativas, pausa de
  15 s e descarte de índices inválidos); nenhuma verificação de assinatura,
  TLS ou hash foi desligada. Não houve resultado de compilação WASM.
- [Gateway CI anterior](https://github.com/loplayerofc/Cliente-NTO/actions/runs/49846816001)
  aprovado: Chromium real desktop e celular emulado, challenge sintético
  válido, caso backend ausente, 9 testes TCP/WS e 2 testes Node. Não equivale
  a login real por WebAssembly.
- `serve_client.py` prepara o host local do futuro pacote executável.
  Requer `otclient.html/js/wasm/data` e opcional worker; verifica magic/version
  WASM e, para o preload não comprimido previsto pelo CMake, busca ambos os
  arquivos originais verificados por SHA-256 integral dentro de `otclient.data`.
  Não extrai, modifica, baixa nem copia assets. Verifica presença dos dois
  arquivos, **não** garante a origem de todos os demais recursos nem
  compatibilidade de gameplay: a montagem auditada do runtime continua pendente.
  Recusa pacote de compilação sem recursos. Só serve arquivos permitidos,
  sem listagem, no loopback da máquina, com COOP/COEP, MIME WASM e política
  de conexão local. A CI adiciona uma fixture claramente sintética com
  shared memory, Worker/Atomics, carregamento WASM e subprotocolo binário
  do gateway, em desktop e celular emulado. Não há conta real na CI.

### Roteiro futuro, somente após obter o pacote runtime

O build proof da CI **não** serve como pacote. Quando houver um runtime
compilado com os módulos necessários e somente recursos autorizados, primeiro
valide em PowerShell na raiz do repositório:

```powershell
python client/web/serve_client.py "C:\pasta\runtime" "C:\pasta\cliente\data\things\860" --check-only
```

Depois, com o OTX no ambiente de teste local, em terminais separados:

```powershell
python gateway/bridge.py --origin http://localhost:8765 --origin http://localhost:8767
python client/web/serve_client.py "C:\pasta\runtime" "C:\pasta\cliente\data\things\860"
```

O host do cliente ficará em `http://localhost:8767/`, a sonda permanece em
`http://localhost:8765/`. Use exatamente localhost para a origem autorizada.
Sem abrir portas no firewall ou publicar. O comando ainda não pode ser
completado nesta revisão: falta um runtime real. Login com conta descartável
e protocolo estendido continuam pendentes.

### Diagnóstico do segundo build (16/12)

[CI 49847664874](https://github.com/loplayerofc/Cliente-NTO/actions/runs/49847664874)
instalou as dependências do Ubuntu e Emscripten e iniciou CMake/vcpkg. A falha
primária foi a ausência de `/workspace/overlay-ports`, declarada no
`vcpkg-configuration.json` upstream. O checkout reduzido agora inclui tanto
esse diretório de código quanto `browser/overlay-ports`. O preparador verifica
ambos, o baseline fixado e os arquivos de build antes de iniciar Docker, e
imprime o log vcpkg se a configuração falhar sem mascarar o código de saída.
O preflight e os patches passaram no checkout esparso real da revisão pinada.
O build necessita de nova execução; não há binário cliente aprovado.

[CI 49847664829](https://github.com/loplayerofc/Cliente-NTO/actions/runs/49847664829)
confirmou em Chromium desktop/celular emulado o host local cross-origin
isolado, WASM mínimo, Worker/Atomics, memória compartilhada e gateway binário
com fixture, não com login real. O jogo idle anterior passou
[CI 49847664867](https://github.com/loplayerofc/Cliente-NTO/actions/runs/49847664867).
