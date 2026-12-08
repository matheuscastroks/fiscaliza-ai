# Reúso dos registros da Central 1746 para consulta de zeladoria urbana

**Período analisado de 21/09/2025 a 20/09/2026**

## Objetivo

Investigar como a finalidade dos serviços, a disponibilidade de localização e as restrições de exposição condicionam o reúso dos registros da Central 1746 para consultar e acompanhar demandas de zeladoria urbana no Rio de Janeiro. O Fiscaliza Aí materializa os critérios de seleção e apresentação e permite observar seus efeitos sobre as consultas.

## Metodologia

A investigação documental relacionou os rótulos dos registros anuais às descrições do Guia de Serviços. Tipo e subtipo identificam o serviço na base. A categoria de atendimento é outro campo e pode variar para registros de um mesmo par. As decisões consideraram a finalidade do serviço, dando prioridade a problemas, riscos, manutenção e intervenções de interesse coletivo. Propostas assistidas por inteligência artificial apoiaram a pesquisa documental. As decisões metodológicas ficaram sob responsabilidade do pesquisador.

O universo empírico compreende todos os chamados da tabela pública da Central 1746 no Data.Rio cujas partições estão entre 21/09/2025 e 20/09/2026, inclusive. O conjunto contém 1.449.491 registros com identificadores preenchidos e distintos. Cada registro constitui uma unidade de análise. Os dois critérios de seleção foram aplicados ao mesmo conjunto de registros. O bairro foi associado pelo código do cadastro municipal. [Dados agregados e consulta à fonte](dados/agregados-anuais.json) · [Critérios de seleção](classificacao.md)

O critério geográfico considerou plausíveis as coordenadas numéricas entre −23,15° e −22,70° de latitude e −43,80° e −43,10° de longitude, inclusive. O retângulo define a área de plausibilidade usada nas contagens. Uma posição foi considerada publicável quando atendia ao critério geográfico e sua divulgação era permitida para o subtipo do chamado. [Procedimentos de reprodução](reproducao.md)

A avaliação das consultas utilizou, em ambiente controlado, uma base derivada dos registros do período que preservou tipo e subtipo de serviço, situação administrativa e bairro. As coordenadas publicáveis foram arredondadas a três casas decimais, e a busca exata usou identificadores locais. A base excluiu os logradouros e as justificativas originais e a localização individual dos chamados protegidos. Valores fictícios de controle permitiram verificar a ocultação dos campos protegidos. [Consulta SQL da base de avaliação](dados/extracao-funcional.sql)

## Resultados

### A finalidade do serviço muda o universo consultável

O critério baseado no tipo de serviço selecionou 695.794 registros em 42 tipos e 172 pares de tipo e subtipo. Aplicado ao mesmo conjunto, o critério que considera a finalidade do serviço incluiu mais 42.461 registros (6,10%) em 12 pares, totalizando 738.255 registros em 48 tipos e 184 pares. [Resultados por critério e pares incluídos](dados/agregados-anuais.json)

A fiscalização de ocupação irregular de área pública por estabelecimentos somou 5.032 registros. Embora apareça sob Alvará, seu objeto é o uso do espaço público. Solicitações de concessão de alvará permaneceram fora sob o mesmo tipo. Em Arborização, o plantio de árvore em área pública ficou no recorte, enquanto as autorizações de poda ou remoção em área particular (625) ficaram fora. Os casos mostram como a finalidade distingue serviços dentro do mesmo tipo administrativo. A remoção de carcaça de veículo não identificável acrescentou 2.523 registros sob Remoção Gratuita. As três exceções informativas sobre coleta seletiva e cursos d’água somaram 374 registros. O estado administrativo desses chamados informa o andamento do atendimento. [Decisões e exemplos](classificacao.md)

Os registros do período se distribuíram em 448 tipos e 2.206 pares. Em 1.109 pares, a categoria de atendimento variou entre registros do mesmo serviço. A categoria descreve como o atendimento foi registrado, e a pertinência à zeladoria depende do objeto do serviço. [Distribuição por serviço e categoria](dados/distribuicao-por-servico-e-categoria.csv)

O cruzamento com os 965 artigos consultados no Guia de Serviços identificou 664 pares de tipo e subtipo com referência documental utilizável, incluindo 11 correspondências prováveis. Esses pares abrangem **1.190.364 dos 1.449.491 registros do período (82,12%)**. O percentual mede a parcela dos chamados abrangidos pelos vínculos, ponderando cada par por seu volume de registros. [Guia de Serviços da Central 1746](https://www.1746.rio/hc/pt-br) · [Critérios e vínculos documentais](classificacao.md)

### A referência por bairro recupera informação que o mapa omite

Dos 738.255 registros selecionados, 457.203 tinham coordenadas plausíveis (61,93%). Faltava ao menos uma coordenada em 280.941 registros, e outros 111 tinham pares de coordenadas fora dos limites definidos. A política de exposição reteve 19.775 das posições plausíveis, deixando 437.428 publicáveis (59,25%). Entre os 300.827 registros sem posição publicável, 297.984 tinham bairro identificado (99,05%) e podiam ser recuperados pela lista por bairro. Os outros 2.843 também careciam de referência territorial por bairro.

| Bairro | Selecionados | Com coordenadas plausíveis | Posições publicáveis | Sem posição publicável, com bairro | Plausíveis sob restrição |
| --- | ---: | ---: | ---: | ---: | ---: |
| Santa Cruz | 19.593 | 8.188 | 7.861 (40,12%) | 11.732 | 327 |
| Campo Grande | 51.005 | 26.067 | 24.831 (48,68%) | 26.174 | 1.236 |
| Tijuca | 24.076 | 18.540 | 17.768 (73,80%) | 6.308 | 772 |
| Copacabana | 19.610 | 16.967 | 16.289 (83,06%) | 3.321 | 678 |

Os quatro bairros foram escolhidos para descrever contrastes de cobertura e testar a consulta. A tabela completa inclui os 166 bairros observados no recorte. A malha inclui ainda Ingleses, sem registros selecionados, para o qual não se calcula proporção. A percentagem usa o total selecionado de cada bairro como denominador. Diferenças entre bairros medem a disponibilidade dos dados para cada representação e não estabelecem desigualdade de acesso aos serviços. [Tabela completa em CSV](dados/cobertura-por-bairro.csv)

### Proteção preserva a contagem temática e reduz a cobertura cartográfica

Os quatro subtipos protegidos totalizaram 31.137 registros no recorte, distribuídos entre resgate de fauna silvestre (12.110), maus-tratos de animais domésticos (7.278), fiscalização sanitária de serviços de alimentos e ensino (6.599) e vistorias de focos de Aedes (5.150). Entre eles, 19.775 tinham posição plausível na fonte. A restrição reduziu a cobertura cartográfica do recorte em 2,68 pontos percentuais, preservando as contagens temáticas e a referência por bairro quando identificada. A ocultação desses campos reduz a exposição direta, com possibilidade de associação a informações de outras fontes. [Distribuição por subtipo protegido](dados/resumo-dos-registros.json)

### Correspondência com as consultas na base isolada

Na API, a paginação da lista em Santa Cruz, Campo Grande, Tijuca e Copacabana retornou **114.284 registros**. A soma dos registros representados em pontos e agrupamentos do mapa foi de **66.749**, igual ao total da lista com filtro de posição publicável. A lista por bairro recuperou os outros **47.535 registros**. [Cobertura observada na API por bairro](dados/cobertura-observada-na-api.csv)

Na API, as contagens da lista filtrada coincidiram com as da fonte nos quatro subtipos protegidos. Nenhuma posição desses subtipos apareceu no mapa ou nas consultas por raio e caixa. As respostas da lista, da busca exata, da ficha e dos salvos preservaram o bairro nos casos examinados e ocultaram os campos de controle. A busca pelo texto de logradouro protegido em Santa Cruz não retornou resultados. [Verificação HTTP](evidencias/api-dados-reais.json)

No Android, foram conferidos os totais exibidos e a abertura da lista nos quatro bairros. Os totais coincidiram com os da API. Para um chamado de resgate de animais silvestres, foram verificados o acesso por identificador local, a abertura da ficha e o retorno pelo item salvo. A ficha de um reparo de luminária em Santa Cruz exemplifica a apresentação de uma posição publicável arredondada, com identificador local. [Verificação Android por bairro](evidencias/android-bairros.json) · [Verificação do chamado protegido](evidencias/android-protegido.json) · [Ficha com mapa](figuras/ficha-com-mapa.png)

## Discussão e limites

A facilidade de consulta a dados públicos depende do modo como são organizados para uma tarefa. A classificação de origem permite localizar o serviço administrativo, enquanto sua finalidade estabelece a relação com a zeladoria. A posição publicável determina o que aparece no mapa, e o bairro preserva parte relevante da informação territorial quando falta um ponto. A localização em maior detalhe pode aumentar a exposição de ocorrências de interesse coletivo, o que justifica decidir separadamente sobre inclusão e divulgação.

Os registros descrevem solicitações recebidas e o andamento informado pelo 1746. A cobertura depende da qualidade do cadastro, da capacidade de associação a bairro e das condições em que os chamados chegam à Central. A identificação dos problemas urbanos, das intervenções realizadas e das causas das diferenças entre bairros exige dados adicionais. Parte dos pares de tipo e subtipo permaneceu sem vínculo confirmado com as descrições do Guia de Serviços. A classificação depende dos critérios adotados nesta pesquisa e carece de validação independente. A avaliação controlada examinou a recuperação dos registros. Resultados sobre usabilidade, participação cidadã e qualidade dos serviços exigem pesquisa com moradores e evidências próprias.

## Conclusão

O reúso do 1746 para zeladoria urbana requer considerar a finalidade do serviço na seleção, combinar o mapa com a busca por bairro diante da ausência de posições publicáveis e aplicar restrições de exposição sem descartar os registros dos totais temáticos. O estudo quantifica os efeitos dessas decisões para o recorte anual do Rio de Janeiro e descreve as condições em que as consultas podem recuperar seus registros.

## Resumen

Este estudio examinó cómo la finalidad de los servicios, la disponibilidad territorial y la protección de información sensible condicionan la reutilización de registros públicos de la Central 1746 en Río de Janeiro. Se analizaron las particiones del 21 de septiembre de 2025 al 20 de septiembre de 2026 y se utilizó Fiscaliza Aí para aplicar y evaluar los criterios en un entorno controlado. De 1.449.491 registros, la clasificación por finalidad del servicio seleccionó 738.255, 42.461 más que el criterio basado en el tipo de servicio aplicado a los mismos registros. De los seleccionados, 437.428 tenían coordenadas publicables. Entre los 300.827 sin posición publicable, 297.984 tenían un barrio identificado. La política de protección restringió 19.775 coordenadas válidas y mantuvo los registros en los totales temáticos. Los resultados muestran por qué la finalidad del servicio debe orientar la selección y en qué medida la consulta por barrio complementa el mapa. El estudio no incluyó una evaluación con residentes.

## Abstract

This study examined how service purpose, territorial data availability, and the protection of sensitive information shape the reuse of public Central 1746 records in Rio de Janeiro. It analyzed data partitions from September 21, 2025, to September 20, 2026, and used Fiscaliza Aí to apply and assess the criteria in a controlled setting. Of 1,449,491 records, classification by service purpose selected 738,255, 42,461 more than the rule based on service type applied to the same records. Of the selected records, 437,428 had publishable coordinates. Among the 300,827 records without a publishable position, 297,984 had an identified neighborhood. The disclosure policy withheld 19,775 valid coordinates while retaining these records in service totals. The findings show why selection depends on service purpose and quantify the additional coverage provided by neighborhood-based consultation. The study did not involve an evaluation with residents.
