# Evidências da pesquisa Fiscaliza Aí

[Materiais científicos do artigo](v2/README.md).

A análise acompanha o manuscrito preparado para a Revista Hambatu Science. A unidade de contagem é o chamado identificado na Central 1746/Data.Rio. A janela compreende as partições de **21/09/2025 a 20/09/2026**, inclusive.

Dos **1.449.491 registros** da fonte, **738.255** foram selecionados pela classificação do estudo, em **48 tipos e 184 pares de tipo e subtipo**. Havia **457.203** registros com coordenadas plausíveis, dos quais **19.775** tiveram as posições retidas pela política de exposição, resultando em **437.428** posições publicáveis. Dos **300.827** registros sem posição publicável, **297.984** tinham bairro identificado.

| Material | Onde consultar |
| --- | --- |
| Critérios de inclusão, exclusão e exposição | [Classificação](classificacao.md) e [regra compartilhada](../../shared/zeladoria.ts) |
| Metodologia e resultados | [Metodologia](metodologia.md), [relatório científico](v2/relatorio.md) e [matriz de evidências](v2/matriz.md) |
| Dados do período e SQL | [Dados agregados](v2/dados/auditoria-reexecutada.json) e [consulta agregada](dados/consulta-agregada.sql) |
| Distribuições | [Serviços e categorias](v2/dados/reextracao-por-categoria-e-servico.csv) e [bairros](v2/dados/reextracao-por-bairro.csv). Bairro vazio indica ausência de identificação |
| Decisões humanas e vínculos | [Decisões usadas na implementação](dados/decisoes-do-autor.csv) e [rastreabilidade do piloto](dados/rastreabilidade-piloto.csv) |
| Consulta no aplicativo | [Cobertura nos quatro bairros](v2/dados/cobertura-observada-na-api.csv) e [evidências de consulta](v2/evidencias/api-dados-reais.json) |
| Figuras | [Cobertura de mapa e lista](v2/figuras/cobertura-mapa-e-lista.svg) e [coordenadas válidas por bairro, Figura 4](v2/figuras/coordenadas-por-bairro.svg). As versões PNG estão no [índice das figuras](v2/README.md) |

## Referências do aplicativo

| Tópico | Onde conferir |
| --- | --- |
| **O que o aplicativo oferece** | [Documento de produto](../../PRODUCT.md) |
| **Arquitetura técnica e fluxo de dados** | [arquitetura.md](../arquitetura.md), [decisoes.md](../decisoes.md) |
| **Integração 1746/DATA.RIO e SIURB/IPP** | [fontes-de-dados.md](../fontes-de-dados.md), [rio1746-diagnostico.md](../integracoes/rio1746-diagnostico.md) |
| **Sistema visual, UX e linguagem simples** | [front/DESIGN.md](../../front/DESIGN.md), [ux-justificativa-telas.md](../ux-justificativa-telas.md), [ux-writing.md](../ux-writing.md) |
| **Cobertura espacial do mapa e paginação** | [Arquitetura da API](../arquitetura.md), [classificação de zeladoria](../classificacao-zeladoria.md) |
| **Cobertura e qualidade dos dados** | [Indicadores territoriais do recorte](v2/dados/reextracao-por-bairro.csv) |
| **Validação de backend e aparelho** | [Verificação técnica com dados sintéticos](verificacao.md), [testes da API](../../back/test), [CI](../../.github/CI.md), [verificações no Android](../evidencia-ux-android.md) |

## Leitura e reprodução dos indicadores

A Figura 4 mostra a proporção de coordenadas **plausíveis na fonte** sobre o total selecionado de cada bairro. O mapa do aplicativo depende de coordenadas **publicáveis**, que também atendem à política de exposição. A lista por bairro permite recuperar registros que mantêm essa referência mesmo sem posição publicável. [Procedimentos de reprodução](v2/reproducao.md)

## Antes de publicar

- **Capturas de tela:** nunca publique capturas armazenadas localmente em `.validation/` sem revisar e ocultar eventuais notificações ou dados pessoais do aparelho.
- **Resultados.** Confira na [matriz de verificação](verificacao.md) em que ambiente cada teste rodou. Para afirmar algo sobre produção, registre a versão e as [checagens no ambiente publicado](../../deploy/README.md).
- **Atribuição de dados públicos:** ao exibir mapas ou estatísticas do SIURB/IPP, cite a fonte oficial (*Instituto Pereira Passos / Prefeitura da Cidade do Rio de Janeiro — CC BY 4.0*) e, para demandas urbanas, *Central 1746 / DATA.RIO*.
