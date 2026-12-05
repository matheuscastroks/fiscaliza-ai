# API Fiscaliza aí

A API entrega os dados públicos do 1746/Data.Rio e atende às contas cidadãs. Para atualizar fontes, rode `npm run sync:rio1746` ou `npm run sync:siurb` dentro de `back/`, com as credenciais e os limites do servidor. Importação, painel administrativo e reset de cenário ficam fora do contrato HTTP.

Execute `npm run migrate` antes de iniciar. Migrações aplicadas são registradas com checksum e não devem ser alteradas. A migração 0013 converte antigos papéis de gestão/administração em contas cidadãs, revoga suas sessões e preserva contas e registros. A inicialização não executa seed e não cria contas. Contas existentes são preservadas; novos usuários utilizam o cadastro.

Os contratos HTTP ficam em `shared/contracts.ts`, `shared/public-data.ts`, `shared/official-map.ts` e `shared/registration.ts`. O app usa token e o navegador usa cookie `HttpOnly`. A API confere a origem das escritas, aceita apenas cadastro de cidadãos e valida mudanças de município por CEP.

A API confere a assinatura, o MIME e o tamanho dos arquivos de avatar. Trocar a foto apaga a anterior. Para excluir a conta, a pessoa autenticada envia `password` no corpo de `DELETE /api/auth/profile`. A rota tem limite de requisições. O servidor apaga os registros da conta e os arquivos de avatar, revoga as sessões e retorna HTTP 200 com `{ success: true, data: null }`.

Sem conta, os chamados salvos ficam no aparelho. Para quem entrou e já definiu o município, a API sincroniza até 500 salvos por conta.

- `GET /api/v1/saved-calls` lista os salvos e `PUT /api/v1/saved-calls/:callId` guarda um chamado.
- `POST /api/v1/saved-calls/merge` adota até 200 salvos por lote no login.
- `DELETE /api/v1/saved-calls/:callId` remove um chamado e `DELETE /api/v1/saved-calls` remove todos.

`GET /api/rio1746/map` agrupa os chamados na área visível do mapa em uma só resposta. `GET /api/health/deep` informa há quanto tempo cada fonte sincronizou com sucesso.

Scripts de migração históricos (`0001`–`0020`) são preservados; a migração `0019_remove_participation_legacy.sql` removeu as tabelas vazias de participação legada (`records`, `relations`, `answers`, `demo_engagement`) e `users.sector` após dump de segurança.

Para conferir a API, rode `npm run typecheck` e `npm test` dentro de `back/`. A suíte de integração precisa de PostgreSQL de teste e de dependências nativas compatíveis com o ambiente.
