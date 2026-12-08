# Matriz de evidências

O universo da análise reúne **1.449.491 registros** da Central 1746 no Data.Rio, nas partições de **21/09/2025 a 20/09/2026**, inclusive. A referência territorial é do SIURB/IPP.

| Questão | Procedimento | Resultado observado | Inferência sustentada | Limite |
| --- | --- | --- | --- | --- |
| Como a finalidade altera o recorte? | Aplicar os dois critérios de classificação ao mesmo conjunto de registros | O critério inicial selecionou 695.794 registros. O critério baseado na finalidade acrescentou 42.461 registros em 12 pares, totalizando 738.255. Em Alvará, foram incluídas 5.032 fiscalizações de ocupação irregular de área pública | A finalidade distingue serviços de zeladoria dentro de um mesmo tipo administrativo | A classificação segue os critérios da pesquisa e carece de validação independente |
| Que registros a representação cartográfica deixa de mostrar? | Medir a plausibilidade das coordenadas, as restrições de exposição e a identificação do bairro | 437.428 registros tinham posição publicável. Entre os 300.827 sem posição publicável, 297.984 tinham bairro identificado e 2.843 careciam dessa referência | A lista por bairro recupera registros ausentes do mapa, e a cobertura adicional varia por bairro | As proporções medem a disponibilidade dos dados registrados. O acesso aos serviços e o uso pela população exigem evidências próprias |
| Qual o efeito das restrições? | Contabilizar os quatro subtipos protegidos e distinguir posições plausíveis de publicáveis | 31.137 registros pertenciam aos subtipos protegidos. A restrição reteve 19.775 posições plausíveis | A restrição reduz a cobertura cartográfica e preserva a contagem temática | A ocultação reduz a exposição direta. Ainda é possível associar os registros a informações de outras fontes |
| Que cobertura foi observada nas consultas aos quatro bairros? | Consultar mapa e lista em Santa Cruz, Campo Grande, Tijuca e Copacabana | A lista recuperou 114.284 registros. Desse total, 66.749 eram publicáveis no mapa e 47.535 foram recuperados pela lista por bairro. Os totais por bairro coincidiram na API e no aplicativo | A referência por bairro permite consultar parte dos registros sem posição publicável | A avaliação ocorreu em ambiente controlado e abrangeu as consultas selecionadas |
| Como a proteção aparece nas formas de consulta? | Conferir os subtipos protegidos na lista, no mapa, na busca exata, na ficha e nos salvos | Os quatro subtipos permaneceram consultáveis na lista e sem pontos exibidos. Nos casos examinados, a busca, a ficha e os salvos preservaram o bairro quando disponível e ocultaram os campos protegidos | É possível preservar a consulta temática e por bairro com exposição restrita de detalhes | A busca usou identificadores locais. Os campos protegidos foram avaliados com valores de controle |

## Fontes e evidências

| Material | Conteúdo |
| --- | --- |
| [Dados agregados e pares incluídos](dados/auditoria-reexecutada.json) · [critérios e Guia de Serviços](../classificacao.md) | Totais dos dois critérios aplicados aos registros do período e fundamentação das decisões temáticas |
| [Distribuição por bairro](dados/reextracao-por-bairro.csv) · [mapa de coordenadas válidas](figuras/coordenadas-por-bairro.svg) | Coordenadas plausíveis e publicáveis por bairro, com base na Central 1746/Data.Rio e na malha do SIURB/IPP |
| [Totais dos subtipos protegidos](dados/reextracao-resumo.json) · [verificação das consultas](evidencias/api-dados-reais.json) | Contagem por subtipo, posições retidas e comportamento das consultas aos registros protegidos |
| [Cobertura por bairro](dados/cobertura-observada-na-api.csv) · [consulta no aplicativo](evidencias/android-bairros.json) | Totais da lista e da representação cartográfica nos quatro bairros avaliados |
| [Procedimentos de reprodução](reproducao.md) | Consulta SQL, critérios e condições da avaliação controlada |
