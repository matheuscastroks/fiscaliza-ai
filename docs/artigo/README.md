# Dados da pesquisa Fiscaliza Aí sobre a Central 1746

O conjunto reúne **1.449.491 chamados** da Central 1746/Data.Rio nas partições de **21/09/2025 a 20/09/2026**, inclusive. A classificação pela finalidade do serviço selecionou **738.255 chamados** em **48 tipos e 184 pares de tipo e subtipo**. Desses, **437.428** tinham coordenadas publicáveis. Entre os **300.827** sem posição publicável, **297.984** tinham bairro identificado.

Os vínculos com o Guia de Serviços cobrem **1.190.364 chamados (82,12%)** do conjunto anual. A matriz de evidências descreve separadamente a paginação e as contagens verificadas na API e as consultas conferidas no Android.

| Material | Onde consultar |
| --- | --- |
| Análise do recorte | [Relatório científico](relatorio.md), [metodologia](metodologia.md) e [matriz de evidências](matriz.md) |
| Dados e consultas SQL | [Agregados anuais](dados/agregados-anuais.json), [consulta agregada](dados/consulta-agregada.sql), [consulta de integridade](dados/integridade.sql) e [consulta para avaliação funcional](dados/extracao-funcional.sql) |
| Distribuições | [Serviços e categorias](dados/distribuicao-por-servico-e-categoria.csv), [bairros](dados/cobertura-por-bairro.csv) e [subtipos protegidos](dados/subtipos-protegidos.csv). Bairro vazio indica ausência de identificação |
| Critérios e vínculos documentais | [Classificação](classificacao.md), [decisões do autor](dados/decisoes-do-autor.csv), [rastreabilidade das decisões](dados/rastreabilidade-piloto.csv) e [regra do aplicativo](../../shared/zeladoria.ts) |
| Avaliação controlada | [Cobertura na API por bairro](dados/cobertura-observada-na-api.csv), [evidências das consultas à API](evidencias/api-dados-reais.json), [evidências no Android](evidencias/android-bairros.json) e [procedimentos de reprodução](reproducao.md) |

## Figuras

| Figura | Arquivos |
| --- | --- |
| Arquitetura e critérios | [SVG](figuras/arquitetura-e-criterios.svg) · [PNG](figuras/arquitetura-e-criterios.png) |
| Ficha de um chamado com mapa | [PNG](figuras/ficha-com-mapa.png) |
| Cobertura do mapa e da lista | [SVG](figuras/cobertura-mapa-e-lista.svg) · [PNG](figuras/cobertura-mapa-e-lista.png) |
| Disponibilidade de coordenadas válidas por bairro (Figura 4) | [SVG](figuras/coordenadas-por-bairro.svg) · [PNG](figuras/coordenadas-por-bairro.png) |

A Figura 4 mostra a proporção de coordenadas plausíveis na fonte entre os chamados selecionados de cada bairro. O mapa do aplicativo usa posições publicáveis, que também atendem à política de exposição. A lista recupera chamados com bairro identificado mesmo sem posição publicável.

Os chamados são da Central 1746/Data.Rio, as descrições dos serviços são do Guia de Serviços da Central 1746, a malha territorial é do SIURB/IPP e as capturas do aplicativo usam o mapa-base Mapbox. [Fontes dos dados](../fontes-de-dados.md) · [Guia de Serviços](https://www.1746.rio/hc/pt-br) · [Malha territorial](dados/limites-siurb.geojson)
