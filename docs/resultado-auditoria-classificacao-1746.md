# Auditoria da classificação do 1746

O critério, a exposição dos registros e as evidências estão nos [materiais científicos](artigo/metodologia.md). A seleção usada pela API e pela auditoria é definida em [shared/zeladoria.ts](../shared/zeladoria.ts).

Execução em 06/12/2026. A janela foi de **21/09/2025 a 20/09/2026**, inclusiva, por `data_particao`. A extração contém **1.449.469 linhas e 1.449.469 IDs distintos**, todos presentes. O JOIN usa um agregado único por chave de bairro para impedir multiplicação.

| Medida | Resultado |
| --- | ---: |
| Registros selecionados | 738.243 |
| IDs de chamados distintos | 738.243 |
| Tipos | 48 |
| Rótulos distintos de subtipo | 183 |
| Pares tipo/subtipo | 184 |
| IDs distintos de subtipo | 184 |
| Coordenadas válidas na fonte | 457.308 |
| Coordenadas publicáveis | 437.529 |

A política de exposição retém 19.779 coordenadas válidas na fonte.

| Bairro | Registros selecionados | Coordenadas válidas | Coordenadas publicáveis |
| --- | ---: | ---: | ---: |
| Campo Grande | 51.005 | 26.067 | 24.831 |
| Tijuca | 24.075 | 18.539 | 17.768 |
| Centro | 21.354 | 15.231 | 14.736 |

A planilha e o JSON da pesquisa trazem as distribuições completas por tipo, serviço e bairro. As somas foram conferidas com os totais globais. [Planilha da investigação](https://docs.google.com/spreadsheets/d/1tdRw7ubmcY-Q9FYOWGzT10fTYjNhYVXQdqHfc6Ds0JM/edit#gid=610614860)

O dry-run estimou **166.570.265 bytes** e a execução processou o mesmo volume. O BigQuery registrou **166.723.584 bytes faturáveis**. O job `24ec66a1-6015-48a9-b074-6a227bd1f514` usou a implementação do commit local `6d15df4c2b62adc33441e9c2c617ab6ff61b6184`. O JSON registra a consulta e os hashes do classificador e do script. [Documentação da classificação](https://drive.google.com/open?id=1C4LtFEVsorJ0p_FFzGdMSXDawzs18ZLM)


## Verificação registrada em 06/12/2026

- API: 111 testes passaram no PostgreSQL descartável, incluindo lista, mapa, filtros, panorama, paginação, busca por protocolo e proteção de coordenadas e justificativa.
- Aplicativo: 23 testes TypeScript, 164 testes Node e 42 testes Jest passaram nas execuções verificadas. Os testes de macrotemas também passaram após o último ajuste de consistência.
- Compilação da API, checagem de tipos do aplicativo e lint do aplicativo e da API concluídos.
