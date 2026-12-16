# Fase 1 — reconstrução do banco e login desktop WONSR (em andamento)

A Fase 0 confirmou OTX WONSR / 8.60 estendido. A fase atual NÃO foi aceita: ainda não houve login real. A versão legada `web/idle/` e seus saves não participam desta migração.

## Reconstrução

Fonte: arquivo privado `wonsr completo.rar` fornecido para esta tarefa; leitura dos arquivos `src/databasemanager.cpp`, `src/resources.h`, `src/iologindata.cpp`, `src/iomapserialize.cpp`, `src/ioguild.cpp`, `src/ioban.cpp`, demais consultas e scripts Lua em `serv/data/`. O histórico Git 9c5a5156ec8abeac8cadb38cb3bb9d940346506a é uma referência, mas o arquivo entregue tem diferenças e é a fonte prioritária.

- O motor exige um banco não vazio; as migrações não criam a base inteira. O cabeçalho anuncia versão mínima 42, enquanto o gerenciador possui migrações até 44 (serial/antidupe, cast, proteção de casas). O SQL recria a forma final 44 para evitar executar alterações duplicadas; verificá-la contra o executável real é obrigatório.
- Contas, jogadores, atributos, habilidades, jutsus aprendidos, itens/depot com atributos binários e serial, storage por jogador/mundo, auto loot, VIP, guildas, mortes, bans, casas, tiles e metadados do servidor. Inclui tabelas de marketplace/auction e os campos personalizados consultados pelos scripts (graduação, elo, resets, pontos e saldo de leilão).
- Sem restauração de personagens/contas reais: não existe dump no RAR. Tipos, defaults, índices e vínculos reconstruídos não equivalem a um dump original. O site/AAC, sistemas de pagamentos e eventos opcionais não foram validados e ficam fora do teste inicial.
- O OTX instala os triggers MySQL em `checkTriggers()` e registra o tipo de criptografia. O seed **só deve ser importado depois de inicializar o servidor com sucesso e confirmar o trigger oncreate_players**. Usa SHA-1 com salt para compatibilidade com a configuração original; credenciais apenas descartáveis neste ambiente isolado. A segurança legada de login precisa passar por auditoria antes de exposição externa; em particular, há tratamento especial de autenticação em ambas as rotinas de login que não deve ser exposto à internet.
- O seed cria nível 8, XP 4.200, vocação original 1, outfit 266, HP 185/chakra 35/capacidade 435 conforme o cálculo da vocação inicial no código, e coordenada de depot 2051,2038,7 (recorte validado pelo projeto web). O spawn de configuração original está em (1,1,7), portanto não foi usado. Os atributos e posição ainda precisam de validação pelo OTX. Nenhum equipamento foi inventado.

## Como testar no PC Windows (isolado e sem internet pública)

1. Descompacte o RAR original em uma pasta local **fora de Cliente-NTO**, mantendo uma cópia intacta. Não carregue o conteúdo original no Git: há configurações privadas.
2. Instale/inicie MariaDB em uma instância de teste local; crie um banco **novo e vazio** (ex.: `wonsr_test`) e um usuário local exclusivo, com senha escolhida por você e permissões somente nesse banco (incluindo criação de triggers; não conceder acesso a bancos reais). Não importe em um banco existente.
3. Na sessão local do cliente SQL (`mariadb -u seu_usuario -p wonsr_test`), execute `SOURCE caminho/para/Cliente-NTO/server/database/schema.sql;`. Confirme que não houve erros; `SELECT value FROM server_config WHERE config='db_version';` deve retornar 44. O schema não contém DROP, dados de contas nem senhas.
4. Na cópia local de `serv/config.lua`, configure o banco novo, `sqlType = "mysql"`, a conexão para loopback local e a criptografia `sha1`, preservando as demais regras. Mantenha as portas login 7171 e game 7172 somente locais; bloqueie conexões externas no firewall e não execute scripts do site. Não imprima nem compartilhe o conteúdo do config.
5. Inicie `serv/OtxWonsr.exe` na própria pasta `serv`. Observe o console: mapa, XML/Lua, conexão SQL e triggers precisam carregar sem falhas. Não tente a segunda variante do executável por cima do mesmo banco sem cópia. Confirme `SHOW TRIGGERS;` e `SELECT value FROM server_config WHERE config='encryption';` antes do próximo passo.
6. Gere um arquivo privado com uma única conta descartável (o utilitário solicita os dados e senha sem eco; não grava texto da senha):
   ```powershell
   python server/database/seed_test.py "$env:TEMP\wonsr-seed-local.sql"
   ```
   Importe-o na sessão SQL do banco novo, confira sete registros em `player_skills` para o novo personagem, e remova somente o arquivo de seed temporário que você criou quando não for mais necessário. Nunca adicione esse arquivo ao Git.
7. Abra o cliente original `OtClient 1.7/otclient_gl.exe` (ou versão DX) na respectiva pasta. **Revise a configuração local do cliente** para usar somente o endereço de loopback, porta 7171, protocolo 860; desative endpoints/atualizadores remotos e use apenas os arquivos fornecidos. Entre com a conta descartável. Não conecte ao endpoint antigo.
8. No cliente, valide entrar, caminhar, subir/descer uma escada, atacar/usar jutsu, abrir corpo e recolher loot, conversar com NPC e abrir depot. Saia, desligue o OTX normalmente, reinicie e confira posição, HP/chakra, XP, inventário/depot e storage. Registre erros e resultados sem IPs, senhas, hashes ou chaves.

Se o login ou mapa falhar, não declare a fase concluída; envie o trecho do console com dados privados removidos. Não iniciaremos a Fase 2 antes de passar este aceite.

## Verificação executada/preparada

- `python -m unittest discover -s server/tests -v`: 4 testes estruturais/relacionais aprovados no ambiente de desenvolvimento, usando uma tradução deliberada e limitada da DDL para SQLite, incluindo criação da conta sintética, 7 skills (equivalente do trigger OTX), recarga do banco após gravação, items/depot, storage, rejeição de duplicação e vazamento de senha. Não é validação de protocolo, OTX ou MariaDB.
- `bash -n server/tests/mariadb-smoke.sh`: sintaxe validada. Workflow `wonsr-schema.yml` preparado para importar a DDL em MariaDB real isolada, criar fixture, reiniciar e validar constraints. Resultado da CI ainda pendente. Não há Docker, servidor MariaDB ou Wine neste ambiente, nem toolchain completa para compilar OTX nativo. O login desktop **não foi realizado**.
- Nenhuma modificação em `web/idle`, nenhum save aberto, nenhum asset gráfico redistribuído, nenhuma publicação externa.

## Atualização — prioridade solicitada pelo usuário

A [CI MariaDB real](https://github.com/loplayerofc/Cliente-NTO/actions/runs/49831003162)
passou e o usuário mostrou a importação no phpMyAdmin. O OTX original já foi
executado anteriormente pelo usuário; o startup com este banco e login ainda
não estão confirmados. A pedido do usuário, foi autorizada a antecipação da
prova de transporte navegador–OTX (ver [gateway](../gateway/README.md)),
sem considerar a Fase 1 concluída nem iniciar a interface/bot.

### Evidência local 16/12

O usuário mostrou o console Windows com OTX online, mapa 4092×4092, finalização de
save e challenge válido na sonda web. O erro em `addjin.lua:5` e aviso da casa 328
não impediram startup. Não foi confirmado qual banco está configurado; login,
personagem, gameplay e persistência continuam pendentes. A próxima prioridade
autorizada é a prova de compilação WebAssembly, sem declarar esta fase aceita.
