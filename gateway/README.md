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
