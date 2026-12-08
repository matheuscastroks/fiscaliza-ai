# Decisões de arquitetura e engenharia — Fiscaliza aí

Estas são as decisões que orientam o código e a operação hoje. Veja o que o app precisa entregar no [documento de produto](../PRODUCT.md) e como as peças se encaixam na [arquitetura](arquitetura.md).

## 1. Escolhas tecnológicas

| Camada | Tecnologia | Por quê |
| --- | --- | --- |
| App | **Expo SDK 58** (React Native 0.88, React 19.3, Nova Arquitetura) com **Expo Router** | Uma base para Android e iOS, rotas por arquivo, builds pelo EAS. Não há versão web publicada. |
| Mapa | **Mapbox** (`@rnmapbox/maps`) | Exibe pontos e grupos já calculados pela API para a área visível. O mapa exige um build nativo. No Expo Go, o app abre a lista. |
| API | **Fastify 5** | Valida as entradas por JSON Schema antes de executar a rota. |
| Dados | **PostgreSQL 17 + Drizzle ORM** | A API consulta uma base já importada, que pode estar defasada em relação à fonte até a próxima sincronização. O banco também garante a unicidade de salvos e seguidores. As migrações ficam em `back/migrations`. |
| Estado no app | **TanStack Query e Zustand** | TanStack Query guarda e atualiza as respostas da API. Zustand guarda a sessão e as preferências, com persistência separada por conta e município onde se aplica. |
| Importação | **BigQuery** (1746, Data.Rio) e **SIURB/IPP** (limites de bairro) | O agendador consulta as fontes fora do fluxo de navegação. As consultas ao BigQuery têm limite de bytes, e cada fonte tem uma trava contra importações simultâneas. |
| Avisos | **Expo Push** | O servidor avisa quem segue um chamado quando a situação publicada muda, com caixa de saída para reenviar o que falhou. |

## 2. Limites assumidos

- **Fotos em disco.** O avatar fica em um volume do container e é servido com `Cache-Control: private, no-store`. Réplicas da API precisariam ter acesso às mesmas fotos.
- **Uma instância da API.** A fila de escritas por usuário e o cache de respostas ficam na memória do processo. Réplicas exigiriam coordenar as escritas e o cache entre processos.
- **Base do 1746 parcial.** A sincronização diária relê os dias recentes e os chamados abertos que alguém salvou ou acompanha. A ausência de um chamado na base não prova que ele não exista no 1746.
- **Explorar só com zeladoria.** A base do 1746 mistura problemas na rua com atendimentos individuais (Cadastro Único, IPTU, saúde, ônibus) que não têm lugar a mostrar. Mapa, lista, filtros e panoramas usam uma lista do que entra, com exclusão de subtipos administrativos, definida em `shared/zeladoria.ts` e aplicada no servidor; tipos novos ficam fora até serem avaliados. Protocolo exato, detalhe e Salvos alcançam qualquer chamado. Critério, casos ambíguos e evidências: [`classificacao-zeladoria.md`](classificacao-zeladoria.md).
- **Atualização por consulta, não em tempo real.** O app renova dados no foco da tela, ao voltar para o app e ao reconectar. Não há WebSocket nem SSE.

## 3. Padrões

### Organização
```
fiscaliza-ai/
├── front/      # App Expo (app/ rotas, features/, components/, theme/, stores/, services/, tests/)
├── back/       # API Fastify, migrações, integrações, agendador e testes
├── shared/     # Contratos usados pelo app e pela API
├── deploy/     # Scripts de deploy, backup e restauração
└── docs/       # Arquitetura, fontes, decisões, UX, backlog e artigo
```
Instalações npm independentes em `front/` e `back/`, sem workspaces.

### Contratos
Tipos de resposta e de payload ficam em `shared/` (`contracts.ts`, `public-data.ts`, `registration.ts`) e são importados pelos dois lados. O servidor valida toda entrada com JSON Schema; o tipo compartilhado não substitui a validação.

### Código
TypeScript estrito nos dois projetos; `expo lint` no app. Commits em Conventional Commits (`feat`, `fix`, `refactor`, `docs`), em português.

### Testes
- **App:** `node --test` para regras puras e stores; Jest com React Native Testing Library para componentes.
- **API:** `node --test` contra Fastify real e PostgreSQL de teste (banco terminado em `_test`); no CI, sem banco a suíte falha em vez de pular.
- **CI** (`.github/workflows/validate.yml`): tipos, lint, testes, auditoria de dependências, export Android, build da imagem Docker e validação do pacote de deploy.

## 4. Infraestrutura

- **Hoje:** API, agendador, Postgres, backup e `cloudflared` em Docker Compose no PC (`compose.yaml` + `compose.public.yaml`), API em `127.0.0.1:43001`. O `compose.production.yaml` e o `release.yml` preparam a VPS.
- **Território.** O servidor verifica se o ponto fica dentro do município ou do bairro usando o GeoJSON oficial em memória.
- **Outros municípios:** o município vem da sessão (código IBGE) e as chaves locais do app levam conta e município; a importação do 1746 é específica do Rio.
- **Observabilidade:** logs JSON (pino) com id de requisição vindo do `cf-ray` e pings de monitor no agendador e no backup (Healthchecks.io, quando configurado).
