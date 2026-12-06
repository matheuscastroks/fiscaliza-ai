# Metodologia da auditoria

## Fonte, integridade e unidade de contagem

O recorte anual usa `data_particao` entre 21/09/2025 e 20/09/2026, inclusive, na tabela pública `datario.adm_central_atendimento_1746.chamado`. O identificador do chamado é `id_chamado`, com espaços externos removidos e campos vazios tratados como ausentes. A execução definitiva encontrou **1.449.469 linhas, 1.449.469 identificadores distintos e zero ausentes**. O script verifica essas condições e confere se as somas por par e por bairro recompõem o total global.

O JOIN conserva as linhas da fonte. O cadastro de bairros é agrupado por `id_bairro` antes da associação, com nome atribuído apenas a chaves de ocorrência única no cadastro. As coordenadas válidas são numéricas e estão no intervalo inclusivo de latitude −23,15 a −22,70 e longitude −43,80 a −43,10. O intervalo exclui zero em ambos os eixos e funciona como teste de plausibilidade para a análise.

Uma consulta de integridade independente em 06/12/2026 encontrou 167 chaves distintas em 167 linhas no cadastro de bairros, sem chaves vazias ou duplicadas. O total observado após o JOIN foi de 1.449.469 linhas, sem linhas acrescentadas. Essa verificação se refere à extração observada nessa data. [Consulta de integridade](dados/integridade.sql) · [Resultado](dados/integridade-resultado.json)

A pertinência temática e a exposição pública são aplicadas separadamente. Os quatro subtipos protegidos podem contribuir para os totais por serviço e bairro. Suas coordenadas válidas na fonte ficam fora do total publicável. A proporção territorial é calculada sobre o total selecionado do bairro. Não há normalização por população ou área. [Classificação e proteção](classificacao.md)

## Resultado na mesma extração

| Medida | Regra anterior aplicada à extração definitiva | Classificação do estudo |
| --- | ---: | ---: |
| Registros selecionados | 695.794 | 738.243 |
| Tipos | 42 | 48 |
| Pares de tipo e subtipo | 172 | 184 |
| Coordenadas válidas | 430.879 | 457.308 |
| Coordenadas publicáveis | 430.879 | 437.529 |

A classificação selecionou 42.449 registros adicionais em 12 pares. A regra de exposição reteve 19.779 coordenadas válidas nos subtipos sensíveis. Dos 300.714 registros sem coordenadas publicáveis, 297.871 possuíam bairro identificado e 2.843 ficaram sem bairro.

O dry-run estimou 166.570.265 bytes, volume efetivamente processado. Foram faturáveis 166.723.584 bytes. A execução está vinculada ao commit `6d15df4c2b62adc33441e9c2c617ab6ff61b6184`, e o JSON registra os hashes da regra e do script. [Resultado agregado e metadados](dados/auditoria-definitiva.json)

## Diferenças observadas entre extrações

O arquivo de referência extraído em 05/12/2026 contém 1.449.473 linhas na janela e contabiliza 430.779 coordenadas válidas entre 695.794 registros selecionados. A execução definitiva de 06/12/2026 contém 1.449.469 linhas e contabiliza 430.879 coordenadas válidas quando reaplica o recorte anterior, ainda com 695.794 selecionados. A diferença é de **quatro linhas a menos na fonte** e **100 coordenadas válidas a mais sob a mesma regra temática**.

Nos dois arquivos, a janela, o campo de partição e os limites numéricos coincidem. O relatório de referência conta linhas e não traz a lista de IDs nem uma contagem global de IDs distintos. O arquivo definitivo valida a unicidade, agrega a chave de bairro antes do JOIN e conserva os dados em nível agregado. Com essas evidências, não é possível identificar quais chamados diferiram ou atribuir a diferença a alterações da fonte, duplicidades, coordenadas ou modo de associação. A comparação científica das duas regras usa a execução definitiva. [Extração de referência](auditoria-zeladoria-2025-09-21_2026-09-20.json) · [Extração definitiva](dados/auditoria-definitiva.json)

## Decisões humanas

O piloto contém 28 avaliações humanas preenchidas. Destas, 24 tiveram correspondência literal de tipo e subtipo com o inventário anual, e quatro ficaram sem vínculo confirmado. Entre as 24 correspondências, 12 foram encaminhadas para nova decisão. Dez receberam resposta e duas ficaram em branco. As duas exclusões vigentes são provisórias e não contam como novos votos.

Os 15 casos prioritários são de outra aba e foram todos respondidos. O cruzamento pelos IDs anuais encontrou zero sobreposições entre eles e as 24 correspondências literais do piloto. Os 12 encaminhamentos para nova decisão estão integralmente dentro das 24 correspondências literais. A matriz de implementação tem 27 linhas com ID anual: 15 prioritárias e 12 reavaliações, das quais 25 têm resposta humana e duas registram a manutenção provisória da exclusão. As quatro avaliações sem vínculo literal não foram forçadas a corresponder a IDs anuais.

Entre as dez reavaliações respondidas, seis passaram de incluir para excluir e quatro confirmaram a inclusão. As propostas assistidas por IA apoiaram a triagem e a busca documental. A decisão humana foi registrada separadamente. [Rastreabilidade do piloto](dados/rastreabilidade-piloto.csv) · [Decisões usadas no código](dados/decisoes-do-autor.csv)
