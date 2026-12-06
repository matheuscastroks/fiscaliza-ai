# Classificação revisada do 1746

O Explorar seleciona problemas, riscos, necessidades de manutenção e pedidos efetivos de intervenção ou melhoria urbana com relação direta com o território e interesse coletivo. O plantio em área pública do Planta+Rio permanece no recorte. Procedimentos meramente administrativos, informações gerais, benefícios individuais e serviços estritamente particulares ficam fora, observadas as exceções de consulta aprovadas pelo autor.

O pedido de informação sobre coleta seletiva, manutenção de rios ou obras de drenagem que entrou por exceção continua apresentado com seu rótulo original. Ele dá acesso ao registro do 1746. O status e as datas se referem ao atendimento do chamado. A exposição do pedido não comprova implantação de coleta, início de obra ou conclusão de intervenção.

## Decisões e rastreabilidade

O catálogo do Explorar aplica `isZeladoriaCall` de `shared/zeladoria.ts` aos pares observados. A regra anterior é preservada em `isBaselineZeladoriaCall` para a comparação científica. A revisão acrescenta somente os doze pares da tabela. A API usa o mesmo catálogo para mapa, lista, filtros, panorama e contagens de descoberta. Busca por protocolo completo, detalhe e salvos preservam o acesso aos demais chamados, com a mesma política de redução dos dados publicados.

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

As exclusões votadas já eram aplicadas pela regra anterior. **Arborização para liberação de habite-se** (A1256) e **Autorização de poda ou remoção de árvore em área particular** (A0194) permanecem provisoriamente excluídos por falta de decisão na aba de revisão do piloto.

Os IDs de tipo e subtipo foram estáveis na fonte anual. Eles sustentam a rastreabilidade das decisões e foram conferidos na auditoria. A tabela de chamados da API guarda rótulos, inclusive em registros históricos. As exceções operam por par normalizado de rótulos para preservar esses dados sem migração ou reimportação. A decisão não usa `codClassificacao` do portal como se fosse um ID do Data.Rio.

## Exposição de ocorrências sensíveis

Para o resgate de fauna silvestre, focos de Aedes, maus-tratos e fiscalização sanitária em serviços de alimentos e ensino, a API publica a referência territorial por bairro, quando disponível, e oculta logradouro, coordenadas e justificativa oficial. Esses chamados podem compor o total temático, mas ficam fora dos pontos e agrupamentos espaciais, dos filtros por coordenada, raio e caixa e das buscas pelo texto ocultado. O protocolo completo continua recuperável com a mesma máscara. A regra de privacidade é aplicada na leitura e independe do cache de pares do Explorar.

Os campos disponíveis não permitem dividir de modo confiável focos em área pública e ocorrências domiciliares, comprovar uma acusação ou inferir impacto coletivo a partir de coordenadas. A auditoria registra separadamente localização válida na fonte e localização publicável com a máscara. Respostas obtidas antes da mudança podem existir em caches offline e não são revogadas pela mudança no servidor.

## Auditoria comparável

O script `back/scripts/comparar-classificacao-1746.mjs` usa a janela de 21/09/2025 a 20/09/2026. Ele aplica as duas regras ao mesmo resultado agregado por serviço e bairro, contabiliza linhas e IDs distintos, preserva as grafias originais e registra bytes processados, job e versão do código. Nenhum protocolo individual é exportado. Se a população tiver IDs ausentes ou repetidos, o cálculo interrompe a soma de IDs por serviço para evitar dupla contagem.

```powershell
node back/scripts/comparar-classificacao-1746.mjs
node back/scripts/comparar-classificacao-1746.mjs --run LIMITE_BYTES SAIDA.json
```

Use credenciais do BigQuery em `GOOGLE_APPLICATION_CREDENTIALS`. O primeiro comando faz apenas dry-run. O segundo exige o limite de bytes aceito e um caminho de saída. A auditoria histórica em `back/scripts/auditoria-zeladoria.mjs` continua consumindo a regra compartilhada.

[Decisões do autor](https://docs.google.com/spreadsheets/d/1tdRw7ubmcY-Q9FYOWGzT10fTYjNhYVXQdqHfc6Ds0JM/edit#gid=2092303943)

[Resultado da auditoria definitiva](resultado-auditoria-classificacao-1746.md)
