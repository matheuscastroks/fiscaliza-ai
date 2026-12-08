# Evidências da pesquisa Fiscaliza Aí

[Materiais científicos 2.0 e revisão da investigação empírica](v2/README.md).

Esta versão acompanha o manuscrito preparado para a Revista Hambatu Science. A unidade de contagem é o chamado identificado na Central 1746. A janela compreende as partições de **21/09/2025 a 20/09/2026**, inclusive.

Dos **1.449.469 chamados distintos** da fonte, **738.243** foram selecionados pela classificação do estudo, em **48 tipos e 184 pares de tipo e subtipo**. A auditoria encontrou **457.308** coordenadas válidas na fonte, das quais **19.779** estão protegidas. Das **300.714** ocorrências sem coordenadas publicáveis, **297.871** possuem bairro identificado. A base sustenta análises do atendimento registrado e de sua disponibilidade territorial.

| Material | Onde consultar |
| --- | --- |
| Critérios de inclusão, exclusão e exposição | [Classificação](classificacao.md) e [regra compartilhada](../../shared/zeladoria.ts) |
| Metodologia e diferenças entre as extrações | [Relatório metodológico](metodologia.md) |
| Dados da execução e SQL | [Auditoria definitiva](dados/auditoria-definitiva.json) e [consulta agregada](dados/consulta-agregada.sql) |
| Distribuições | [Serviços](dados/por-servico.csv) e [bairros](dados/por-bairro.csv). Bairro vazio indica ausência de identificação |
| Decisões humanas e vínculos | [Decisões usadas na implementação](dados/decisoes-do-autor.csv) e [rastreabilidade do piloto](dados/rastreabilidade-piloto.csv) |
| Testes e validação em aparelho físico | [Verificação](verificacao.md), [resumo automatizado](verificacao/testes-automatizados.json) e [metadados do Android](verificacao/android.json) |
| Figuras | [Disponibilidade por bairro, Figura 4](figuras/coordenadas-por-bairro.svg), [por tipo de serviço](figuras/coordenadas-por-servico.svg) e [comparação das regras](figuras/coordenadas-por-regra.svg). Também disponíveis em PNG |

## Referências do aplicativo

| Tópico | Onde conferir |
| --- | --- |
| **O que o aplicativo oferece** | [Documento de produto](../../PRODUCT.md) |
| **Arquitetura técnica e fluxo de dados** | [arquitetura.md](../arquitetura.md), [decisoes.md](../decisoes.md) |
| **Integração 1746/DATA.RIO e SIURB/IPP** | [fontes-de-dados.md](../fontes-de-dados.md), [rio1746-diagnostico.md](../integracoes/rio1746-diagnostico.md) |
| **Sistema visual, UX e linguagem simples** | [front/DESIGN.md](../../front/DESIGN.md), [ux-justificativa-telas.md](../ux-justificativa-telas.md), [ux-writing.md](../ux-writing.md) |
| **Cobertura espacial do mapa e paginação** | [Arquitetura da API](../arquitetura.md), [classificação de zeladoria](../classificacao-zeladoria.md) |
| **Cobertura e qualidade dos dados** | [Auditoria geral de coordenadas](auditoria-coordenadas-2025-09-21_2026-09-20.json), [auditoria anual de zeladoria](auditoria-zeladoria-2025-09-21_2026-09-20.json), [amostra semanal de zeladoria](auditoria-zeladoria-2026-09-14_2026-09-20.json) |
| **Validação de backend e aparelho** | [Matriz de verificação](verificacao.md), [testes da API](../../back/test), [CI](../../.github/CI.md), [verificações no Android](../evidencia-ux-android.md) |

## Reproduzir as tabelas e figuras com o JSON publicado

Na raiz do repositório, use Python 3.10 ou superior. As tabelas usam apenas a biblioteca padrão. As figuras foram geradas com Matplotlib e a malha de bairros do SIURB/IPP fornecida no pacote.

```powershell
python -m pip install matplotlib
python docs/artigo/exportar-tabelas.py docs/artigo/dados/auditoria-definitiva.json .validation/reproducao/dados
python docs/artigo/gerar-figuras-definitivas.py docs/artigo/dados/auditoria-definitiva.json docs/artigo/dados/limites-siurb.geojson .validation/reproducao/figuras
```

A Figura 4 mostra a proporção de coordenadas **válidas na fonte** sobre o total selecionado em cada bairro. Os indicadores de coordenadas **publicáveis** usam a política de proteção descrita na metodologia. As outras duas figuras são complementares.

## Reexecutar a auditoria no BigQuery

Use Node.js 22.18 ou superior, instale as dependências de `back/` e configure `GOOGLE_APPLICATION_CREDENTIALS` para sua credencial de leitura. Defina `GCP_PROJECT_ID` ou `BIGQUERY_PROJECT_ID` se o projeto de execução for diferente do projeto da credencial. Rode primeiro a estimativa. Para executar, passe em bytes o limite aprovado para a consulta e um caminho de saída fora dos dados publicados.

```powershell
npm ci --prefix back
node back/scripts/comparar-classificacao-1746.mjs
node back/scripts/comparar-classificacao-1746.mjs --run LIMITE_BYTES CAMINHO_DO_JSON
```

O script agrega na fonte e aplica a função compartilhada pela API. Uma reexecução depende do estado da base pública naquele momento. Para reconstruir os resultados do artigo, use o [JSON registrado na execução](dados/auditoria-definitiva.json). Atribuição dos dados à Central 1746/Data.Rio e da malha de bairros ao SIURB/IPP, Prefeitura da Cidade do Rio de Janeiro.

## Antes de publicar

- **Capturas de tela:** nunca publique capturas armazenadas localmente em `.validation/` sem revisar e ocultar eventuais notificações ou dados pessoais do aparelho.
- **Resultados.** Confira na [matriz de verificação](verificacao.md) em que ambiente cada teste rodou. Para afirmar algo sobre produção, registre a versão e as [checagens no ambiente publicado](../../deploy/README.md).
- **Atribuição de dados públicos:** ao exibir mapas ou estatísticas do SIURB/IPP, cite a fonte oficial (*Instituto Pereira Passos / Prefeitura da Cidade do Rio de Janeiro — CC BY 4.0*) e, para demandas urbanas, *Central 1746 / DATA.RIO*.
