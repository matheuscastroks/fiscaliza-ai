# Reúso dos registros da Central 1746 para consulta de zeladoria urbana

**Versão dos materiais científicos 2.0 · 8 de dezembro de 2026**

## Objetivo

Investigar como a finalidade dos serviços, a disponibilidade de localização e as restrições de exposição condicionam o reúso dos registros da Central 1746 para consultar e acompanhar demandas de zeladoria urbana no Rio de Janeiro. O Fiscaliza Aí materializa os critérios de seleção e apresentação e permite observar seus efeitos sobre as consultas.

## Metodologia

A investigação documental relacionou os rótulos dos registros anuais às descrições do Guia de Serviços. Tipo e subtipo identificam o serviço na base. A categoria de atendimento é outro campo e pode variar para registros de um mesmo par. As decisões consideraram a finalidade do serviço, dando prioridade a problemas, riscos, manutenção e intervenções de interesse coletivo. Propostas assistidas por inteligência artificial apoiaram a pesquisa documental. As decisões metodológicas ficaram sob responsabilidade do pesquisador.

A auditoria quantitativa contou identificadores distintos da tabela pública de chamados no Data.Rio, pelas partições de 21/09/2025 a 20/09/2026, inclusive. As duas regras foram aplicadas à mesma extração definitiva de 06/12/2026. A associação a bairro usou o código cadastral. O teste geográfico considerou coordenadas numéricas entre −23,15° e −22,70° de latitude e −43,80° e −43,10° de longitude. Esse teste mede plausibilidade em um retângulo, com alcance diferente de uma validação por polígono ou de uma confirmação no local. Coordenadas válidas na fonte são publicáveis quando o subtipo permite sua exposição. [Método, consulta e rastreabilidade](../metodologia.md)

## Resultados

### Comparação entre extrações anuais

A reexecução de 08/12/2026 utilizou a mesma janela, a mesma consulta agregada e a mesma regra de seleção. Foram observados 1.449.491 registros com identificadores distintos, 22 a mais do que na auditoria definitiva. O recorte revisado passou a 738.255 registros, 12 a mais, e a quantidade de posições publicáveis caiu de 437.529 para 437.428. Havia 297.984 registros sem posição publicável com bairro conhecido, 113 a mais. A quantidade sem posição publicável e sem bairro foi de 2.843 nas duas extrações. Sem a versão individual da extração anterior, essas diferenças não podem ser atribuídas a chamados ou correções específicos. [Comparação em CSV](dados/comparacao-extracoes.csv) · [Reexecução agregada](dados/auditoria-reexecutada.json)

### A finalidade do serviço muda o universo consultável

Na auditoria definitiva de 1.449.469 registros, a regra anterior selecionou 695.794 e a revisada, 738.243. O acréscimo de 42.449 registros corresponde a 6,10% sobre a seleção anterior. Os 12 pares incluídos elevaram o recorte de 42 para 48 tipos e de 172 para 184 pares. A reexecução manteve os mesmos 12 pares e mediu um acréscimo de 42.461 registros. Na comparação final entre regras, os pares antes selecionados permaneceram no recorte. Exclusões mantidas e decisões alteradas durante a triagem correspondem a etapas metodológicas distintas.

A fiscalização de ocupação irregular de área pública por estabelecimentos somou 5.032 registros na reexecução. Embora apareça sob Alvará, seu objeto é o uso do espaço público. Solicitações de concessão de alvará permaneceram fora sob o mesmo tipo. Em Arborização, o plantio de árvore em área pública ficou no recorte, enquanto as autorizações de poda ou remoção em área particular (625) ficaram fora. A comparação dentro de um mesmo tipo evidencia a diferença entre uma intervenção de interesse coletivo e um procedimento de autorização particular. A remoção de carcaça de veículo não identificável acrescentou 2.523 registros sob Remoção Gratuita. As três exceções informativas sobre coleta seletiva e cursos d’água somaram 374 registros. O estado administrativo desses chamados documenta o atendimento prestado e, por si só, não confirma a realização de uma obra. [Decisões e exemplos](../classificacao.md) · [Pares adicionados na auditoria definitiva](dados/adicoes-tematicas.csv)

Os registros reais da reexecução foram distribuídos em 448 tipos e 2.206 pares. Em 1.109 pares, a categoria de atendimento variou para o mesmo tipo e subtipo. Assim, a categoria é útil para descrever como o atendimento foi registrado, enquanto a pertinência à zeladoria exige considerar o objeto do serviço. [Distribuição por serviço e categoria](dados/reextracao-por-categoria-e-servico.csv)

### A referência por bairro recupera informação que o mapa omite

Dos 738.255 registros selecionados na reexecução, 457.203 tinham coordenadas plausíveis (61,93%), 280.941 tinham ao menos um componente ausente e 111 tinham um par presente que não passou no teste geográfico. A política de exposição reteve 19.775 das posições plausíveis, deixando 437.428 publicáveis (59,25%). Entre os 300.827 sem posição publicável, 297.984 tinham bairro identificado (99,05%) e 2.843 não tinham bairro associado. A consulta por bairro pode recuperar os primeiros. Os últimos permanecem fora de uma busca que exige bairro identificado, ainda que possam ser localizados por outros atributos quando o aplicativo os disponibiliza.

| Bairro | Selecionados | Com coordenadas plausíveis | Posições publicáveis | Sem posição publicável, com bairro | Plausíveis sob restrição |
| --- | ---: | ---: | ---: | ---: | ---: |
| Santa Cruz | 19.593 | 8.188 | 7.861 (40,12%) | 11.732 | 327 |
| Campo Grande | 51.005 | 26.067 | 24.831 (48,68%) | 26.174 | 1.236 |
| Tijuca | 24.076 | 18.540 | 17.768 (73,80%) | 6.308 | 772 |
| Copacabana | 19.610 | 16.967 | 16.289 (83,06%) | 3.321 | 678 |

Os quatro bairros foram escolhidos para descrever contrastes de cobertura e testar a consulta. A tabela completa inclui os 166 bairros observados no recorte. A malha inclui ainda Ingleses, sem registros selecionados, para o qual não se calcula proporção. A percentagem usa o total selecionado de cada bairro como denominador. Diferenças entre bairros medem a disponibilidade dos dados para cada representação e não estabelecem desigualdade de acesso aos serviços. [Tabela completa em CSV](dados/reextracao-por-bairro.csv)

### Proteção preserva a contagem temática e reduz a cobertura cartográfica

Os quatro subtipos protegidos totalizaram 31.137 registros no recorte, distribuídos entre resgate de fauna silvestre (12.110), maus-tratos de animais domésticos (7.278), fiscalização sanitária de serviços de alimentos e ensino (6.599) e vistorias de focos de Aedes (5.150). Entre eles, 19.775 tinham posição plausível na fonte. A restrição reduziu a cobertura cartográfica do recorte em 2,68 pontos percentuais, preservando as contagens temáticas e a referência por bairro quando identificada. A regra prevê que o protocolo, a ficha e os salvos preservem a mesma máscara de coordenadas, logradouro e justificativa. Ocultar esses campos diminui a exposição direta e deixa aberta a possibilidade de associação com outras fontes. [Distribuição por subtipo na reexecução](dados/reextracao-resumo.json)

### Correspondência com as consultas na base isolada

A projeção anual importou os 1.449.491 registros recuperados na reexecução. As datas civis de abertura coincidiram com as partições nos 1.449.491 registros. Sem delimitação territorial, o mapa e o catálogo de filtros atingiram o tempo máximo de execução da configuração padrão. Em uma instância de testes com prazo ampliado, a lista municipal retornou um total de 738.255 e o mapa representou 437.428 registros em 180 células. O catálogo retornou os quatro subtipos protegidos. [Verificação complementar da API no município](evidencias/api-cidade-prazo-ampliado.json)

Nos quatro bairros, a paginação percorreu os 114.284 chamados em 117 páginas, sem repetir identificadores. A soma dos registros representados nos grupos cartográficos foi de 66.749, igual à lista com filtro de posição publicável. A consulta por bairro recuperou 47.535 registros adicionais. No Samsung, os quatro totais do filtro territorial coincidiram com os da API. O total anunciado na interface do mapa se refere ao conjunto consultado. A quantidade de registros representados por pontos é menor e a quantidade de marcadores pode diminuir com o agrupamento. [Verificação Android por bairro](evidencias/android-bairros.json)

As contagens da lista filtrada coincidiram com as da fonte nos quatro subtipos protegidos. Na API, nenhuma posição desses subtipos apareceu no mapa ou nas consultas por raio e caixa. Os resultados da lista, da busca exata, da ficha e dos salvos preservaram o bairro nos casos examinados e ocultaram os campos de controle. A busca pelo texto de logradouro protegido em Santa Cruz não retornou resultados. Via Android, foi observado o percurso de busca por identificador local, abertura da ficha e retorno por Salvos para o subtipo de resgate de animais silvestres. A ficha de um reparo de luminária em Santa Cruz exemplifica a apresentação quando há posição publicável. O identificador exibido é local e a posição foi aproximada na projeção. [Ficha com mapa](figuras/ficha-com-mapa.png) · [Verificação HTTP](evidencias/api-dados-reais.json) · [Verificação Android do chamado protegido](evidencias/android-protegido.json)

## Discussão e limites

A facilidade de consulta a dados públicos depende do modo como são organizados para uma tarefa. A classificação de origem permite localizar o serviço administrativo, enquanto sua finalidade estabelece a relação com a zeladoria. A posição publicável determina o que aparece no mapa, e o bairro preserva parte relevante da informação territorial quando falta um ponto. A localização em maior detalhe pode aumentar a exposição de ocorrências de interesse coletivo, o que justifica decidir separadamente sobre inclusão e divulgação.

Os registros descrevem solicitações recebidas e o andamento informado pelo 1746. A cobertura depende da qualidade do cadastro, da capacidade de associação a bairro e das condições em que os chamados chegam à Central. Os resultados não dimensionam todos os problemas urbanos, comprovam intervenções ou explicam diferenças de registro entre bairros. O Guia de Serviços foi consultado depois da janela anual e nem todos os vínculos puderam ser estabelecidos. A classificação depende dos critérios adotados nesta pesquisa e carece de validação independente. A investigação com dados reais em ambiente controlado tem como unidade os registros e suas formas de recuperação. Resultados sobre usabilidade, participação cidadã e qualidade dos serviços exigem pesquisa com moradores e evidências próprias.

## Conclusão

O reúso do 1746 para zeladoria urbana requer considerar a finalidade do serviço na seleção, combinar o mapa com a busca por bairro diante da ausência de posições publicáveis e aplicar restrições de exposição sem descartar os registros dos totais temáticos. O estudo quantifica os efeitos dessas decisões para o recorte anual do Rio de Janeiro e descreve as condições em que as consultas podem recuperar seus registros.

## Resumen

Este estudio examinó cómo la finalidad de los servicios, la disponibilidad territorial y la protección de información sensible condicionan la reutilización de registros públicos de la Central 1746 en Río de Janeiro. Se analizaron las particiones del 21 de septiembre de 2025 al 20 de septiembre de 2026 y se utilizó Fiscaliza Aí para aplicar y evaluar los criterios en un entorno controlado. De 1.449.491 registros, la clasificación revisada seleccionó 738.255, 42.461 más que la regla anterior. De los seleccionados, 437.428 tenían coordenadas publicables. Entre los 300.827 sin posición publicable, 297.984 tenían un barrio identificado. La política de protección restringió 19.775 coordenadas válidas y mantuvo los registros en los totales temáticos. Los resultados muestran por qué la finalidad del servicio debe orientar la selección y en qué medida la consulta por barrio complementa el mapa. El estudio no incluyó una evaluación con residentes.

## Abstract

This study examined how service purpose, territorial data availability, and the protection of sensitive information shape the reuse of public Central 1746 records in Rio de Janeiro. It analyzed data partitions from September 21, 2025, to September 20, 2026, and used Fiscaliza Aí to apply and assess the criteria in a controlled setting. Of 1,449,491 records, the revised classification selected 738,255, an increase of 42,461 over the previous rule. Of the selected records, 437,428 had publishable coordinates. Among the 300,827 records without a publishable position, 297,984 had an identified neighborhood. The disclosure policy withheld 19,775 valid coordinates while retaining these records in service totals. The findings show why selection depends on service purpose and quantify the additional coverage provided by neighborhood-based consultation. The study did not involve an evaluation with residents.
