# Classificação do 1746

O critério, a exposição dos registros e as evidências estão nos [materiais científicos](artigo/classificacao.md). A seleção usada pela API e pela auditoria é definida em [shared/zeladoria.ts](../shared/zeladoria.ts).

O Explorar seleciona problemas, riscos, necessidades de manutenção e pedidos efetivos de intervenção ou melhoria urbana com relação direta com o território e interesse coletivo. O plantio em área pública do Planta+Rio faz parte do recorte. Procedimentos meramente administrativos, informações gerais, benefícios individuais e serviços estritamente particulares ficam fora, observadas as exceções de consulta aprovadas pelo autor.

Os pedidos de informação sobre coleta seletiva, manutenção de rios e obras de drenagem previstos como exceção aparecem com o rótulo do 1746. O status e as datas descrevem o atendimento do chamado. A confirmação de implantação, início de obra ou conclusão de intervenção depende de evidência específica.

## Decisões e rastreabilidade

O catálogo do Explorar aplica `isZeladoriaCall` de `shared/zeladoria.ts` aos pares observados. A tabela registra os serviços examinados na avaliação do recorte e a evidência documental de seus vínculos. A API usa o mesmo catálogo para mapa, lista, filtros, panorama e contagens de descoberta. Busca por protocolo completo, detalhe e salvos dão acesso aos demais chamados com a mesma política de exposição.

| ID anual | ID de tipo / subtipo Data.Rio | Serviço | Fundamentação do vínculo |
| --- | --- | --- | --- |
| A0018 | 251 / 1131 | Resgate de animais silvestres | O artigo indicado pelo autor confirma a finalidade. A seção atual difere do tipo anual. [Guia](https://www.1746.rio/hc/pt-br/articles/9893467480603) |
| A0035 | 1616 / 999 | Vistoria em foco de Aedes Aegypti | Serviço com finalidade convergente. A seção atual é Dengue e o vínculo documental é provável. [Guia](https://www.1746.rio/hc/pt-br/articles/10221081525787) |
| A0038 | 240 / 5841 | Fiscalização da ocupação irregular de área pública por estabelecimentos | Título e finalidade convergem. O Guia organiza o serviço sob Ocupação de área pública, e a fonte anual usa Alvará. [Guia](https://www.1746.rio/hc/pt-br/articles/14208565911963) |
| A0095 | 502 / 5812 | Remoção de animais de grande porte soltos ou gravemente feridos em via pública | Título, finalidade e assunto convergem entre duas páginas do Guia. [Guia](https://www.1746.rio/hc/pt-br/articles/14558422236827) |
| A0120 | 251 / 1124 | Fiscalização de corte ou sacrifício de árvore | Correspondência textual de título e seção. [Guia](https://www.1746.rio/hc/pt-br/articles/10821210051099) |
| A0077 | 281 / 2990 | Remoção de carcaça de veículo não identificável | Os dois artigos candidatos descrevem a mesma retirada da via. O vínculo com o tipo anual Remoção Gratuita é provável. [Guia](https://www.1746.rio/hc/pt-br/articles/10735745469979) |
| A0024 | 502 / 2100 | Vistoria de maus-tratos de animais domésticos | Correspondência textual de título e seção. Exposição de localização e justificativa reduzida. [Guia](https://www.1746.rio/hc/pt-br/articles/10242348321307) |
| A0025 | 1591 / 5807 | Fiscalização sanitária em serviços de alimentos e ensino | Correspondência textual de título e seção. Exposição de localização e justificativa reduzida. [Guia](https://www.1746.rio/hc/pt-br/articles/15042296187547) |
| A0838 | 946 / 5900 | Informações sobre Implantação de coleta seletiva | Exceção aprovada pelo par anual. Sem página correspondente confirmada no catálogo atual. |
| A0418 | 9 / 2900 | Fiscalização do atendimento prestado pela Zona Oeste Mais Saneamento | Título e assunto convergem em páginas equivalentes. [Guia](https://www.1746.rio/hc/pt-br/articles/10271854446107) |
| A0564 | 9 / 6442 | Informações sobre limpeza e manutenção de rios, canais e galerias pluviais | Exceção aprovada pelo par anual. Sem página correspondente confirmada no catálogo atual. |
| A0385 | 9 / 5884 | Informações sobre obras de reparo, canalização ou limpeza de rio, canal ou valão | Exceção aprovada pelo par anual. Sem página correspondente confirmada no catálogo atual. |

**Arborização para liberação de habite-se** (A1256) e **Autorização de poda ou remoção de árvore em área particular** (A0194) ficam provisoriamente fora do recorte enquanto aguardam decisão do autor.

Os IDs de tipo e subtipo do Data.Rio sustentam a rastreabilidade das decisões. A tabela de chamados da API guarda rótulos, e as exceções operam sobre o par normalizado de tipo e subtipo. O campo `codClassificacao` identifica serviços no portal, enquanto os IDs da tabela acima pertencem ao Data.Rio.

## Exposição de ocorrências sensíveis

Para o resgate de fauna silvestre, focos de Aedes, maus-tratos e fiscalização sanitária em serviços de alimentos e ensino, a API publica a referência territorial por bairro, quando disponível, e oculta logradouro, coordenadas e justificativa oficial. Esses chamados podem compor o total temático, mas ficam fora dos pontos e agrupamentos espaciais, dos filtros por coordenada, raio e caixa e das buscas pelo texto ocultado. O protocolo completo continua recuperável com a mesma máscara. A regra de privacidade é aplicada na leitura e independe do cache de pares do Explorar.

Os campos disponíveis não permitem dividir de modo confiável focos em área pública e ocorrências domiciliares, comprovar uma acusação ou inferir impacto coletivo a partir de coordenadas. A auditoria registra localização válida na fonte e localização publicável. A proteção vale para respostas da API. Cópias já armazenadas offline estão sujeitas ao ciclo de atualização do cache.

[Decisões do autor](https://docs.google.com/spreadsheets/d/1tdRw7ubmcY-Q9FYOWGzT10fTYjNhYVXQdqHfc6Ds0JM/edit#gid=2092303943)

[Resultados da classificação no recorte anual do artigo](resultado-auditoria-classificacao-1746.md)
