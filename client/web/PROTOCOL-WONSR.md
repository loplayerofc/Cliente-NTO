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
