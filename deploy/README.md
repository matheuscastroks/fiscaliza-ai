# Publicação da API com Cloudflare Tunnel

O GitHub testa o app e a API. A release publica a imagem `ghcr.io/matheuscastroks/fiscaliza-ai-api:SHA`. Para fazer deploy por SSH, configure `VPS_DEPLOY_ENABLED=true`. Com a variável ausente, a imagem fica disponível no registro. Veja também o [guia de CI e merge](../.github/CI.md). O app móvel é distribuído separadamente.

## Modo público no PC (enquanto não há VPS)

Para expor a API pelo túnel usando o próprio computador, rode o Compose com o perfil `public`. O comando padrão sobe o ambiente de desenvolvimento.

```sh
docker compose -f compose.yaml -f compose.public.yaml --profile public up -d
```

Esse perfil liga o `cloudflared`, limita o tamanho dos logs e roda a API com `NODE_ENV=production`. Em produção, a API aceita a origem `https://$PUBLIC_DOMAIN` e usa cookie de sessão `Secure`. Antes de subir, confira `DATABASE_URL`, `WEB_ORIGINS` e `TRUST_PROXY`. O servidor também rejeita a senha de exemplo do banco.

Antes da primeira vez, no `.env.compose` (nunca versionado):

1. Defina `POSTGRES_PASSWORD` próprio (`openssl rand -hex 32`). Em um banco já criado, troque também a senha dentro do Postgres: `docker compose exec postgres psql -U fiscaliza -d fiscaliza -c "ALTER USER fiscaliza PASSWORD 'NOVA_SENHA'"`. Só editar o arquivo não muda a senha de um banco existente.
2. Use `API_BIND=127.0.0.1`. Com `0.0.0.0` a API fica aberta na rede local sem passar pelo túnel.
3. Defina `PUBLIC_DOMAIN` e `CLOUDFLARE_TUNNEL_TOKEN`.

O compose de desenvolvimento não traz mais o domínio público em `WEB_ORIGINS`. Com `--profile public` sobem também o `scheduler` e o `backup` descritos abaixo.

## Imagem, migrações e sinais
O Docker compila a API em um estágio e copia `dist/`, as migrações e os dados para a imagem que será publicada. A imagem base está fixada por digest e a API tem `HEALTHCHECK`. No Compose local, as migrações rodam no serviço `migrate`. Em produção, elas rodam antes do Node no comando da API para que `up --wait` aguarde a inicialização.

## Backup e restauração
O serviço `backup` roda depois das 2h de Brasília. Ele faz um `pg_dump -Fc` do banco e um `tar` dos uploads. No PC, o perfil `public` liga esse serviço e usa `./backups` por padrão. Na VPS, o serviço fica ligado e usa `/opt/fiscaliza-ai/backups`. São guardadas sete cópias diárias e quatro semanais, feitas aos domingos. O arquivo final só aparece depois que a cópia termina.

Guarde outra cópia fora do computador. Se o disco falhar, o backup no mesmo disco também pode ser perdido.

Para restaurar num banco novo e conferir:

```sh
deploy/restore.sh backups/daily/fiscaliza-AAAAMMDD-HHMMSS.dump backups/daily/uploads-AAAAMMDD-HHMMSS.tar.gz
# banco restaurado em "fiscaliza_restore"; confira e apague com
docker compose exec postgres psql -U fiscaliza -d postgres -c 'DROP DATABASE fiscaliza_restore'
```

Para substituir a produção, pare a API, rode com `DB=fiscaliza` (o script pede a palavra SUBSTITUIR) e suba de novo. Restauração testada em 10/11/2026 no ambiente local: backup da base de desenvolvimento restaurado em banco descartável, com as mesmas contagens (30 usuários, 27.814 chamados, 4 anexos, 1 município), e o tar dos uploads listado. Não foi testada na VPS.

## Sincronização agendada
O serviço `scheduler` usa a mesma imagem da API e segue o horário de Brasília.

- Às 8h, o job do 1746 lê os últimos dias fechados. O padrão de `RIO1746_SYNC_DAYS` é 4 porque o DATA.RIO publica por volta das 6h30 e pode atrasar até dois dias. A rotina avisa quem acompanha chamados cuja situação mudou.
- Aos domingos, às 5h, roda o job do SIURB.
- Às 3h30, a rotina remove sessões vencidas.

Ao subir, o serviço segue as regras de execução do dia. Uma trava por fonte evita rodar o mesmo trabalho junto com uma importação manual. Para o BigQuery, configure `GCP_PROJECT_ID` e o arquivo da conta de serviço em `BIGQUERY_CREDENTIALS_FILE`. O caminho padrão é `./secrets/bigquery.json` no PC e `/opt/fiscaliza-ai/secrets/bigquery.json` na VPS. O arquivo precisa existir, mesmo que tenha apenas `{}`. Enquanto faltar uma credencial válida, o job falha e registra o motivo no log.

## Monitoramento
Se for configurar alertas, crie um monitor para a sincronização e outro para o backup no Healthchecks.io. Informe as URLs em `HEALTHCHECK_SYNC_URL` e `HEALTHCHECK_BACKUP_URL`. O agendador envia um ping ao concluir e chama `/fail` se a tarefa falhar. O monitor também alerta se parar de receber pings. Para a API, aponte um monitor externo para `https://<domínio>/api/health`. Esses monitores dependem da conta de quem opera o projeto.

O Compose local já possui `cloudflared`. Nos logs consultados em 05/11/2026, a configuração recebida da Cloudflare aponta `fiscalizaai.matheuscastroks.com.br` para `http://api:3001`, com fallback `http_status:404`. O healthcheck público `/api/health` respondeu 200 OK. O Compose de produção usa os mesmos nomes de serviço e porta para preservar essa rota. A configuração remota do túnel não foi alterada.

## Preparar o servidor uma vez

Use Linux x86_64 com Docker Engine, Compose v2 com `up --wait`, Bash, curl, tar e flock. As imagens são compiladas no GitHub. O túnel faz conexões de saída: esta configuração não publica portas de API, banco ou proxy, nem usa Caddy em produção. HTTPS é fornecido pela Cloudflare.

1. Confira no painel Cloudflare que o hostname é `fiscalizaai.matheuscastroks.com.br` e o serviço do túnel é `http://api:3001`.
2. Prepare um usuário de deploy com chave SSH exclusiva, permissão para executar Docker e escrever em `/opt/fiscaliza-ai`. Libere o acesso SSH. O grupo Docker equivale à administração do host.
3. Crie `/opt/fiscaliza-ai/releases` e copie `deploy/.env.production.example` para `/opt/fiscaliza-ai/.env.production`. Proteja o arquivo com `chmod 600` e configure `PUBLIC_DOMAIN`, `CLOUDFLARE_TUNNEL_TOKEN` e `POSTGRES_PASSWORD`. O token fica nesse arquivo da VPS, não no Git. Use senha hexadecimal (`openssl rand -hex 32`), pois ela entra na URL do banco. Não altere a senha de um banco inicializado apenas editando o arquivo.
4. Autorize o pull no GHCR. Se a imagem for privada, faça `docker login ghcr.io -u SEU_USUARIO` na VPS com token `read:packages`; alternativamente, torne o pacote público e confira o pull anônimo. O workflow publica com `GITHUB_TOKEN`, mas não instala credenciais de registry no servidor.

Se estiver movendo a aplicação do Docker local para uma VPS, migre e confira banco e uploads antes da troca. As chaves de volume locais (`fiscaliza_postgres`, `fiscaliza_uploads`) diferem das de produção (`postgres`, `uploads`). Com o projeto `fiscaliza-ai`, os volumes Docker de produção se chamam `fiscaliza-ai_postgres` e `fiscaliza-ai_uploads`; não há migração automática dos dados locais. Encerre o conector antigo quando concluir a migração para evitar enviar tráfego para duas instalações com bases diferentes. Esta alteração não reinicia os containers locais nem transfere dados.

## Configurar o GitHub

Crie o environment `production`. Em **Settings → Secrets and variables → Actions**, adicione os secrets no environment ou repositório:

| Secret | Valor |
|---|---|
| `VPS_HOST` | IP ou hostname SSH da VPS |
| `VPS_USER` | Usuário de deploy |
| `VPS_PORT` | Porta SSH; opcional, padrão 22 |
| `VPS_SSH_KEY` | Chave privada dedicada, sem passphrase |
| `VPS_KNOWN_HOSTS` | Linha known_hosts com fingerprint conferida pelo console do provedor |

Para porta diferente de 22, known_hosts deve identificar `[host]:porta`. Nenhum workflow desabilita a verificação da chave do servidor. O token do túnel não precisa estar no GitHub: permanece na VPS.

Defina a variável **do repositório** `VPS_DEPLOY_ENABLED=true` somente depois de preparar servidor, ambiente, túnel, registry e SSH. Aprovações configuradas no environment `production` continuam valendo.

Use o merge automático, que solicita **Release API**, ou execute esse workflow manualmente selecionando `main`. A release valida novamente o app e a API com banco descartável antes de publicar. Ela não atualiza automaticamente o Docker da sua máquina de desenvolvimento.

## Operação e recuperação

No app, use `EXPO_PUBLIC_API_URL=https://fiscalizaai.matheuscastroks.com.br/api`. O túnel encaminha as requisições diretamente à API. Banco e uploads têm volumes persistentes. Containers antigos fora da configuração, como o cidadão web, são removidos por `--remove-orphans`; volumes não são apagados.

Uma execução de deploy por vez prepara o PostgreSQL sem recriar um contêiner existente. Antes de subir a API e aplicar as migrações, o script exige um backup com `BACKUP_ONCE=1`. Se o backup falhar, a execução para ali.

Depois de subir os serviços, o script aguarda os healthchecks e testa `/api/health` no domínio público. Só depois grava `/opt/fiscaliza-ai/current-release`. Se o túnel bloquear essa rota ou alguma etapa falhar, confira os logs e quais serviços chegaram a ser atualizados. A recuperação do banco é manual.

Mantenha backups externos de banco e uploads e teste a restauração. Não use `docker compose down -v` para atualizar. Para voltar a uma release já publicada e compatível com as migrações atuais:

```sh
bash /opt/fiscaliza-ai/releases/SHA_ANTERIOR/deploy/deploy.sh ghcr.io/matheuscastroks/fiscaliza-ai SHA_ANTERIOR
```

Use SHA completo de 40 caracteres. Migrações aplicadas permanecem. Releases e imagens antigas não são apagadas automaticamente.

## Validação

Confira `bash -n deploy/deploy.sh`, `npm run test:automation`, actionlint nos três workflows e `docker compose -f compose.production.yaml config --quiet` com variáveis fictícias, incluindo o token do túnel. Não rode esse Compose de validação contra a base pessoal. Merge no GitHub e deploy SSH em VPS não foram executados nesta entrega.

Referências: [túnel gerenciado remotamente](https://developers.cloudflare.com/cloudflare-one/networks/connectors/cloudflare-tunnel/get-started/create-remote-tunnel-api/), [Compose em produção](https://docs.docker.com/compose/how-tos/production/) e [secrets do Actions](https://docs.github.com/en/actions/how-tos/write-workflows/choose-what-workflows-do/use-secrets).
