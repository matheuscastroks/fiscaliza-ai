<img src="front/assets/brand/brand-glyph.svg" width="64" height="64" alt="" />

# Fiscaliza aí

Tem uma lâmpada apagada na sua rua? No Fiscaliza aí, você pode ver se há um chamado publicado pelo 1746, conferir o andamento e salvar o registro para acompanhar depois.

O app reúne dados públicos do 1746/DATA.RIO e usa os limites de bairros publicados pelo SIURB/IPP. É um projeto independente. Para abrir um chamado, use os canais oficiais do 1746, que o app ajuda a encontrar.

[Instalar no Android](#instalar-no-android) · [Rodar o projeto](#rodar-o-projeto) · [Entender os dados](#de-onde-vêm-os-dados)

## O que dá para fazer no app

- Explorar chamados de zeladoria no mapa ou em lista. Você pode escolher um bairro ou buscar a até 500 m, 1 km, 2 km ou 5 km de um ponto.
- Ver o protocolo, a situação e as datas que a prefeitura publicou. Um chamado marcado como encerrado pode se referir a um problema que ainda existe na rua.
- Salvar chamados para consultar depois. Sem conta, os salvos ficam no aparelho. Ao entrar, você pode acessá-los em outros aparelhos e configurar avisos.

O app só pede sua localização quando você usa o botão correspondente. Os lugares que você marcar, como Casa e Trabalho, ficam no aparelho. Chamados sem coordenadas continuam disponíveis na consulta por bairro.

## Instalar no Android

O APK 1.0.2 está disponível no Expo EAS. [Baixar para Android (217 MB)](https://expo.dev/artifacts/eas/Cp9eVzAgePKhI6x0IgpBwAt6-qGleJCyFAR6ZXOQWGU.apk)

Se você já usa a 1.0.1 do Expo, pode instalar a atualização por cima.

Se você instalou o APK 1.0.0 pelo GitHub, o Android exige desinstalá-lo antes de instalar a versão assinada com a chave de produção. A desinstalação apaga os dados que você guardou apenas no aparelho.

## Rodar o projeto

Você vai precisar de Node 22.18 ou superior, npm e Docker com Compose. Na raiz do repositório, instale as dependências e crie o arquivo de ambiente.

```powershell
npm run install:all
Copy-Item .env.compose.example .env.compose
```

Ajuste as senhas e as origens permitidas no `.env.compose`. Depois, suba a API e o banco.

```powershell
docker compose --env-file .env.compose up --build
```

A API fica em `http://localhost:43001/api` por padrão. O Compose aplica as migrações e começa com o banco sem chamados de exemplo e sem contas pré-criadas. Para preservar o banco e os anexos ao parar o Compose, mantenha os volumes.

Copie `front/.env.example` para `front/.env`, configure `EXPO_PUBLIC_API_URL` e inicie o app.

```powershell
npm start
```

Se estiver testando em um aparelho físico, informe um endereço de API que ele consiga acessar pela rede local. No celular, `localhost` aponta para o próprio aparelho.

### Comandos úteis

| Comando | Para que serve |
| --- | --- |
| `npm test` | Roda os testes do app |
| `npm test --prefix back` | Roda os testes da API. Use PostgreSQL descartável para os testes de integração |
| `npm run typecheck` | Confere os tipos do app e da API |
| `npm run lint` | Confere o código do app e da API |
| `npm run android` / `npm run ios` | Gera e roda o build nativo com as ferramentas da plataforma |
| `npm run config:prebuild` | Confere a configuração do Expo |
| `npm run export:android --prefix front -- --output-dir ../.validation/android-bundle` | Confere se o bundle Android pode ser gerado |
| `npm run openapi --prefix back` | Gera o contrato OpenAPI da API |

O app Expo fica em `front/`, a API Fastify e as migrações PostgreSQL ficam em `back/`, e os contratos TypeScript usados pelos dois ficam em `shared/`. Os lockfiles ficam em `front/` e `back/`. Rode comandos diretos do Expo dentro de `front/`.

### Rodar ou atualizar só a API

Se já tiver um PostgreSQL em execução, defina `DATABASE_URL` no ambiente e rode os comandos abaixo.

```powershell
npm run migrate --prefix back
npm start --prefix back
```

Se estiver usando Docker, reconstrua só a API depois de alterar o backend.

```powershell
docker compose --env-file .env.compose up -d --build --no-deps api
```

O Metro recarrega o app. A atualização da API no Docker é feita pelo comando acima.

## De onde vêm os dados

A API lê do PostgreSQL. O servidor importa os chamados do BigQuery por partição diária, com estimativa de custo e limite de bytes por execução. Quando um chamado chega com coordenadas inválidas, o registro continua acessível pelo bairro, quando informado.

Para trazer dados do 1746 ao ambiente local, configure o acesso ao BigQuery e use um projeto de faturamento autorizado. O exemplo importa uma partição explícita, com limite de 2.000 registros.

```powershell
gcloud auth application-default login
$env:GCP_PROJECT_ID="seu-projeto-de-faturamento"
npm run sync:rio1746 --prefix back -- 2026-09-20 2000
```

Para consultar a fonte de limites de bairros e fazer uma importação local, aponte `DATABASE_URL` para o banco desejado e aplique as migrações primeiro.

```powershell
npm run probe:siurb --prefix back
npm run sync:siurb --prefix back -- all
```

O primeiro comando consulta metadados e amostras. O segundo importa a camada de limites de bairros do SIURB. Veja detalhes de acesso, cobertura, licenças e critérios nas [fontes de dados](docs/fontes-de-dados.md), na [integração 1746](back/src/integrations/rio1746/README.md), na [integração SIURB](back/src/integrations/siurb/README.md) e na [classificação de zeladoria](docs/classificacao-zeladoria.md).

## Onde encontrar mais detalhes

- [Produto](PRODUCT.md) e [guia visual do app](front/DESIGN.md) para entender as jornadas e a interface.
- [Arquitetura](docs/arquitetura.md) e [decisões](docs/decisoes.md) para consultar os fluxos de dados e os contratos.
- [CI e merge](.github/CI.md) e [publicação da API](deploy/README.md) para acompanhar a validação e a release.
- [Fluxo de contribuição](docs/fluxo-com-agentes.md) e [pendências](docs/backlog/pendencias.md) para trabalhar no projeto.
- [Histórico do projeto](docs/historico/README.md) e [evidências do artigo](docs/artigo/README.md) para consultar relatórios, planos e medições.
