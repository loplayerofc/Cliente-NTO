# Gateway local WONSR — etapa de transporte (não é o cliente de jogo)

Mantém o OTX responsável por mapa, combate, saves e login. Faz somente relay
binário WebSocket ↔ TCP, sem converter para JSON, interpretar autenticação,
guardar credenciais ou recriar regras. Não inclui o cliente WebAssembly.

## Testar no Windows

Com o OTX da base WONSR iniciado em ambiente local isolado (banco de teste), abra
outro PowerShell na raiz de Cliente-NTO:

```powershell
git pull --ff-only origin main
python -m pip install -r gateway/requirements.txt
python gateway/bridge.py
```

Acesse http://localhost:8765/ e clique em **Testar conexão com o servidor**.
Por padrão, o gateway liga apenas em localhost e encaminha `/login` para porta
7171 e `/game` para 7172. Se as portas locais forem diferentes, use
`--login-port` e `--game-port`. Não abra essas portas para a internet.

O resultado válido verifica que o navegador recebeu a estrutura e checksum do
challenge inicial do OTX 8.60. Não autentica uma conta nem valida o banco, mapa
ou cliente WASM. Se não responder, confira o console do OTX, a porta game e os
erros da inicialização, sem compartilhar segredos. Não é preciso testar todas
as funções do cliente desktop novamente para executar esta sonda.

## Testes

```sh
python -m unittest discover -s gateway/tests -v
node --test gateway/tests/probe.test.cjs
```

O workflow WONSR local gateway roda estes testes e Chromium desktop e celular
emulado com um servidor TCP **sintético** (não é o executável original).
Verifica também o caso de backend indisponível.

Apenas rotas fixas e origens HTTP autorizadas; mensagens binárias, limite de
conexões e tamanho, sem log de pacotes. A versão atual é exclusivamente local;
HTTPS/WSS, segurança do login original, política de conexão e deploy exigem
etapas separadas. O adapter exato de transporte WASM ainda precisa ser definido.

## Diagnóstico de autenticação (conta descartável, não é gameplay)

O teste de conexão inicial usa a porta de jogo. Para validar também a porta
de login, mantenha o OTX original online, com o banco de teste configurado
e uma conta descartável normal com personagem (ver [Fase 1](../server/FASE-1.md)).
Reinicie o gateway após atualizar o Git:

```powershell
git pull --ff-only origin main
python gateway/bridge.py
```

Digite manualmente no navegador `http://localhost:8765/login-probe`.
Selecione a pasta original descompactada `OtClient 1.7` (não a pasta
reduzida no Git), preencha a conta descartável e clique em Testar login.
O teste lê localmente somente `modules/gamelib/const.lua` e o cabeçalho
dos arquivos `data/things/860/Tibia.dat` e `Tibia.spr`. Não faz upload dos
arquivos. Usa a chave pública já presente no cliente, não chave privada,
e não grava conta/senha, chave ou respostas em Git, logs ou storage do
navegador. A senha é apagada do campo ao enviar. Não reutilize uma senha real.

O pacote de autenticação é enviado pela rota binária `/login` ao OTX real;
o servidor é a única autoridade que aceita ou recusa a conta. Se retornar
uma lista de personagens, a autenticação de login por navegador está
demonstrada, mas não a entrada no mapa. Erro de chave/assinatura, porta,
banco ou outra incompatibilidade ainda precisa ser diagnosticado.
Não abra esta sonda para a internet; RSA/XTEA legado não é segurança moderna.
A sonda não altera personagens, não faz login de jogo e não substitui o
cliente Redemption. O OTX pode executar a rotina normal de atualização de
premium no login; use exclusivamente a conta descartável do banco de teste.

CI: fixture TCP sintética com chave RSA gerada em memória e conta/senha
aleatórias temporárias; testa aceitação/recusa e lista fragmentada em
desktop e celular emulado. Nenhuma conta do usuário ou asset real na CI.
