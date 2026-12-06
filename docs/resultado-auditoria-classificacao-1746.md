# Auditoria da classificação do 1746

Execução em 06/12/2026. A janela foi de **21/09/2025 a 20/09/2026**, inclusiva, por `data_particao`. A regra anterior e a revisada foram aplicadas sobre a mesma extração com **1.449.469 linhas e 1.449.469 IDs distintos**, sem IDs ausentes. O JOIN usa um agregado único por chave de bairro para impedir multiplicação.

| Medida | Regra anterior | Regra revisada |
| --- | ---: | ---: |
| Registros selecionados | 695.794 | 738.243 |
| IDs de chamados distintos | 695.794 | 738.243 |
| Tipos | 42 | 48 |
| Rótulos distintos de subtipo | 171 | 183 |
| Pares tipo/subtipo | 172 | 184 |
| IDs distintos de subtipo | 172 | 184 |
| Coordenadas válidas na fonte | 430.879 | 457.308 |
| Coordenadas publicáveis pela política atual | 430.879 | 437.529 |

Os **12 pares adicionaram 42.449 registros**, com seus IDs de tipo e subtipo confirmados na extração definitiva. As 19.779 coordenadas válidas retidas pela política de exposição da revisão explicam a diferença entre os dois indicadores geográficos. Nenhum dos 12 pares de inclusão apresentou divergência de ID.

| Bairro | Seleção revisada | Coordenadas válidas | Coordenadas publicáveis |
| --- | ---: | ---: | ---: |
| Campo Grande | 51.005 | 26.067 | 24.831 |
| Tijuca | 24.075 | 18.539 | 17.768 |
| Centro | 21.354 | 15.231 | 14.736 |

A [auditoria em JSON](evidencias/auditoria-classificacao-1746-2025-09-21_2026-09-20.json) contém as distribuições completas por tipo, serviço e bairro para os dois recortes, com as contagens de presença e ausência de coordenadas válidas e publicáveis. A soma das distribuições foi conferida com os totais das duas regras. A [matriz de 27 decisões](evidencias/decisoes-autor-1746.csv) registra os IDs do inventário, os 25 votos e as duas exclusões provisórias.

O dry-run estimou **166.570.265 bytes** e a execução processou o mesmo volume. O BigQuery registrou **166.723.584 bytes faturáveis**. O job `24ec66a1-6015-48a9-b074-6a227bd1f514` usou a implementação do commit local `6d15df4c2b62adc33441e9c2c617ab6ff61b6184`. O JSON registra a consulta e os hashes do classificador e do script. A [documentação da regra revisada](classificacao-1746-revisada.md) descreve os vínculos e a reprodução.


## Verificação do código

- API: 111 testes passaram no PostgreSQL descartável, incluindo lista, mapa, filtros, panorama, paginação, busca por protocolo e proteção de coordenadas e justificativa.
- Aplicativo: 23 testes TypeScript, 164 testes Node e 42 testes Jest passaram nas execuções verificadas. Os testes de macrotemas também passaram após o último ajuste de consistência.
- Compilação da API, checagem de tipos do aplicativo e lint do aplicativo e da API concluídos.
- A verificação não incluiu uma nova execução visual em aparelho Android.
