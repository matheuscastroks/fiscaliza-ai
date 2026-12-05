# Por que o repositório tem front, back e shared

Em novembro de 2026, o app saiu da raiz e foi para `front/`. A API saiu de `backend/` e passou para `back/`. Os dois têm instalações npm e lockfiles próprios. O `package.json` da raiz encaminha os comandos, e os tipos e contratos entre o app e a API continuam em `shared/`.

A mudança também ajustou os caminhos usados pelo Metro, pelo TypeScript, pelo Docker e pelo CI. O Metro passou a incluir `shared/` para que o app pudesse continuar usando os contratos mesmo depois de ser movido. O banco, os uploads e as configurações persistentes foram preservados.

A revisão conferiu instalação limpa, testes, tipos, lint, imagem da API e bundle Android. Naquela etapa, a validação em aparelho ficou pendente. Veja a [especificação da reorganização](../especificacoes/2026-11-04-organizacao-front-back.md) e as [evidências da migração](../evidencias/2026-11-04-migracao-front-back.md).
