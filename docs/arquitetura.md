# Arquitetura Técnica — Fiscaliza aí

O app consulta a API do Fiscaliza aí, que lê os dados já importados no PostgreSQL. Veja o que o app entrega e até onde os dados permitem ir no [documento de produto](../PRODUCT.md). As razões das escolhas técnicas estão nas [decisões de engenharia](decisoes.md).

## 1. Visão Geral dos Componentes

- **`front/` (Aplicativo Móvel):** Expo SDK 58 (React Native 0.88, React 19.3, Nova Arquitetura) com Expo Router. Mapa nativo em Mapbox (`@rnmapbox/maps`, fallback para lista no Expo Go), estado remoto via TanStack Query (com cache persistido) e estado local/preferências via Zustand com isolamento por conta e município.
- **`back/` (API e Agendador):** Fastify 5 (TypeScript estrito), Drizzle ORM sobre PostgreSQL 17, validação de entrada por JSON Schema, logs estruturados (`pino`), integração com Sentry e agendador em Node (`scheduler-cli`) para sincronização periódica e limpeza de anexos.
- **`shared/` (Contratos Públicos):** tipos e helpers compartilhados entre app e API (`contracts.ts`, `public-data.ts`, `official-map.ts`, `registration.ts`).
- **`deploy/` (Operação):** Docker Compose (API, agendador, PostgreSQL 17, backup diário e túnel `cloudflared`), scripts de deploy, backup (`pg_dump -Fc` + uploads) e restauração.

## 2. Fluxo de Dados

```mermaid
flowchart LR
  BQ["BigQuery DATA.RIO (1746)"] --> Sched["Agendador / CLI (back/)"]
  SIURB["ArcGIS REST SIURB/IPP (limites de bairro)"] --> Sched
  Sched --> PG[(PostgreSQL 17)]
  PG --> API["API Fastify (back/)"]
  API --> CF["Cloudflare Tunnel (HTTPS)"]
  CF --> App["App Expo (Android/iOS)"]
  API --> ExpoPush["Expo Push Service"]
```

O servidor consulta BigQuery e ArcGIS durante a sincronização. Quando alguém abre o app, a API consulta o que já está no PostgreSQL.

## 3. Grupos de Endpoints HTTP

- **Saúde e monitoramento:** `GET /health`, `GET /api/health`, `GET /api/health/deep` (público, sem cache; informa `lastSuccessAt` e `ageSeconds` por fonte de sincronização).
- **Autenticação e conta cidadã (LGPD):** `POST /api/auth/register`, `POST /api/auth/login`, `GET /api/auth/me`, `PUT /api/auth/avatar`, `DELETE /api/auth/profile` (exige senha no corpo; remove conta, sessões em cascata e arquivos de avatar), `POST /api/auth/logout`, `POST /api/auth/logout-all`, `GET /api/auth/cep/:cep` e `PUT /api/auth/municipality`.
- **Chamados oficiais (1746):** lista, mapa, filtros e panoramas aplicam o recorte de zeladoria (`back/src/explorable-calls.ts`, critério em `shared/zeladoria.ts`, ver [classificacao-zeladoria.md](classificacao-zeladoria.md)); o detalhe e a busca pelo protocolo exato não. `GET /api/rio1746/calls` (paginação por cursor ou página e filtros unificados), `GET /api/rio1746/map` (agregação espacial em grade por viewport, sem paginação), `GET /api/rio1746/calls/:id`, `GET /api/rio1746/filters`, `GET /api/rio1746/sync-status`. Ao abrir um grupo com Perto de mim ativo, a lista aplica os quatro limites do grupo dentro do raio, antes da contagem e da paginação.
- **Cadastros territoriais (SIURB/IPP):** `GET /api/data-sources`, `GET /api/territorial-boundaries`, `GET /api/territorial-boundaries/:id`, `GET /api/neighborhoods/:id/overview` (chamados de zeladoria do bairro no período). As rotas de equipamentos públicos (`/api/public-facilities`) foram removidas em 12/2026.
- **Chamados salvos sincronizados:** `GET /api/v1/saved-calls`, `PUT /api/v1/saved-calls/:callId`, `POST /api/v1/saved-calls/merge` (adoção em lote de até 200 itens), `DELETE /api/v1/saved-calls/:callId`, `DELETE /api/v1/saved-calls` (limite de 500 por conta; sem conta, salvos ficam apenas no aparelho).
- **Avisos push:** `POST /api/v1/notifications/push-token`, `DELETE /api/v1/notifications/push-token`, `POST /api/v1/notifications/follow`, `DELETE /api/v1/notifications/follow`.
- **Anexos (avatares):** `POST /api/attachments` e `GET /api/attachments/:id` (validam assinatura, MIME e tamanho; servidos com `Cache-Control: private, no-store`).

## 4. Garantias de Segurança, Privacidade e Resiliência

- **Contas exclusivamente cidadãs:** não existem papéis administrativos na API; importações ocorrem apenas por CLI/agendador no servidor.
- **Validação territorial no servidor:** pontos e alterações de município são validados contra o polígono oficial (IBGE `3304557`) e CEP no backend.
- **Privacidade:** `numero_logradouro` dos chamados do 1746 é omitido na API pública; sessões opacas são armazenadas por hash; bloqueio de login por IP e por conta.
- **Controle de execução:** sincronizações possuem trava por fonte no PostgreSQL, orçamento de bytes no BigQuery (`500 MB` padrão) e publicação cadastral atômica.
