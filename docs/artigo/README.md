# Evidências da pesquisa Fiscaliza Aí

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
