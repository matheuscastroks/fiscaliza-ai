# Validação da API

Para testar a API local no Postman, importe `fiscaliza.collection.json` e aponte `baseUrl` para o servidor. A coleção cobre autenticação, perfil e consultas públicas do 1746/Data.Rio. As antigas funções de participação ficam fora da coleção.

Não há contas pré-criadas. Cadastre uma conta e configure email/password na coleção para os fluxos de login e perfil. Contas, tokens e senhas de validação devem ser configurados localmente, sem incluir credenciais reais no repositório. Fixtures de cadastro são exclusivas dos testes.
