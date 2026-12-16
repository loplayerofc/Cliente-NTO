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
