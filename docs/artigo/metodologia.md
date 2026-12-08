# Metodologia da análise do recorte anual

## Fonte, integridade e unidade de contagem

O recorte anual da Central 1746/Data.Rio compreende todas as partições entre **21/09/2025 e 20/09/2026**, inclusive, no campo `data_particao` da tabela pública `datario.adm_central_atendimento_1746.chamado`. O identificador do chamado é `id_chamado`, com espaços externos removidos e campos vazios tratados como ausentes. O conjunto contém **1.449.491 registros**, todos com identificadores preenchidos e distintos. A consulta confere se as somas por par e por bairro recompõem o total global. [Dados agregados e consulta à fonte](v2/dados/auditoria-reexecutada.json)

O JOIN conserva as linhas da fonte. O cadastro de bairros é agrupado por `id_bairro` antes da associação, com nome atribuído apenas a chaves de ocorrência única no cadastro. As coordenadas válidas são numéricas e estão no intervalo inclusivo de latitude −23,15 a −22,70 e longitude −43,80 a −43,10. O intervalo exclui zero em ambos os eixos e funciona como teste de plausibilidade para a análise.

O cadastro contém 167 chaves distintas de bairro. As figuras usam os limites territoriais do SIURB/IPP. [Consulta de integridade do cadastro](dados/integridade.sql) · [Malha territorial](dados/limites-siurb.geojson)

A pertinência temática e a exposição pública são aplicadas separadamente. Os quatro subtipos protegidos podem contribuir para os totais por serviço e bairro. Suas coordenadas válidas na fonte ficam fora do total publicável. A proporção territorial é calculada sobre o total selecionado do bairro. Não há normalização por população ou área. [Classificação e proteção](classificacao.md)

## Critérios de seleção aplicados ao recorte

| Medida | Critério inicial | Critério que considera a finalidade do serviço |
| --- | ---: | ---: |
| Registros selecionados | 695.794 | 738.255 |
| Tipos | 42 | 48 |
| Pares de tipo e subtipo | 172 | 184 |
| Coordenadas plausíveis | 430.779 | 457.203 |
| Coordenadas publicáveis | 430.779 | 437.428 |

A análise da finalidade dos serviços acrescentou 42.461 registros em 12 pares ao aplicar os dois critérios ao mesmo conjunto. A política de exposição reteve 19.775 posições plausíveis nos subtipos protegidos. Entre os 300.827 registros sem posição publicável, 297.984 tinham bairro identificado e 2.843 careciam dessa referência. [Pares incluídos](v2/dados/adicoes-tematicas.csv) · [Distribuição por bairro](v2/dados/reextracao-por-bairro.csv)

## Avaliação das consultas

A avaliação controlada utilizou o conjunto anual. A lista e o mapa foram comparados em Santa Cruz, Campo Grande, Tijuca e Copacabana com as mesmas condições de consulta. As posições publicáveis foram aproximadas e identificadores locais substituíram os protocolos. Campos fictícios de controle permitiram verificar a ocultação dos detalhes restritos. [Cobertura observada por bairro](v2/dados/cobertura-observada-na-api.csv) · [Procedimentos de reprodução](v2/reproducao.md)

## Decisões humanas

O piloto contém 28 avaliações humanas preenchidas. Destas, 24 tiveram correspondência literal de tipo e subtipo com o inventário anual, e quatro ficaram sem vínculo confirmado. Entre as 24 correspondências, 12 foram encaminhadas para nova decisão. Dez receberam resposta e duas ficaram em branco. As duas exclusões vigentes são provisórias e não contam como novos votos.

Os 15 casos prioritários são de outra aba e foram todos respondidos. O cruzamento pelos IDs anuais encontrou zero sobreposições entre eles e as 24 correspondências literais do piloto. Os 12 encaminhamentos para nova decisão estão integralmente dentro das 24 correspondências literais. A matriz de implementação tem 27 linhas com ID anual: 15 prioritárias e 12 reavaliações, das quais 25 têm resposta humana e duas registram a manutenção provisória da exclusão. As quatro avaliações sem vínculo literal não foram forçadas a corresponder a IDs anuais.

Entre as dez reavaliações respondidas, seis passaram de incluir para excluir e quatro confirmaram a inclusão. As propostas assistidas por IA apoiaram a triagem e a busca documental. A decisão humana foi registrada separadamente. [Rastreabilidade do piloto](dados/rastreabilidade-piloto.csv) · [Decisões usadas no código](dados/decisoes-do-autor.csv)
