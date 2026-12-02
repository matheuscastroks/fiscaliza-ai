# Classificação de zeladoria do Explorar

O Explorar (mapa, lista, filtros, contagens e resumo por bairro) mostra só chamados do 1746 sobre problemas na rua: vias e calçadas, iluminação, limpeza e coleta, drenagem e encostas, árvores, praças e parques, e sinalização. A base aberta do 1746 mistura esses chamados com atendimentos individuais (Cadastro Único, IPTU, saúde, ônibus) que não têm lugar a mostrar no mapa. Esta página registra o critério, os casos ambíguos e as evidências. O código do critério fica em [`shared/zeladoria.ts`](../shared/zeladoria.ts) e é aplicado pela API; o script de auditoria usa as mesmas funções.

## Regra

Um chamado entra no Explorar quando:

1. o **tipo** está na lista `ZELADORIA_SERVICE_TYPES`, comparado sem diferença de espaços e caixa; e
2. o **subtipo** não começa por um dos prefixos de `EXCLUDED_SUBTYPE_RULES`, comparado sem acento e sem caixa.

Os grupos da tabela abaixo são também as categorias do filtro do Explorar (`shared/service-themes.ts`); Drenagem e encostas aparece como "Drenagem e Esgoto". A lista diz o que entra. Um tipo novo publicado pela Prefeitura fica fora até ser avaliado e incluído aqui. A regra de subtipo vale só dentro dos tipos incluídos.

Ficam fora do recorte, mas continuam acessíveis:

- **Protocolo exato:** a busca pelo número completo encontra o chamado, de qualquer tipo, para que ele possa ser salvo. Uma busca parcial não abre essa exceção.
- **Detalhe** (`/calls/:id`) e **Salvos:** mostram qualquer chamado já salvo ou aberto por link.
- **Banco:** nada é apagado; o recorte é aplicado na consulta.

Chamados sem coordenada válida continuam na lista e nas contagens. O mapa informa quantos ficaram sem ponto.

## Tipos incluídos

| Grupo | Tipos |
| --- | --- |
| Vias e calçadas | Pavimentação; Conservação de vias; Vias públicas; Calçadas; Tapa-buraco; Recapeamento asfáltico; Quebra-molas (OT); Ocupação irregular nas calçadas; Ciclovias; Estacionamento irregular; Veículo; Mobiliário Urbano |
| Iluminação | Iluminação Pública; Manutenção de iluminação pública |
| Limpeza e coleta | Limpeza de logradouros; Coleta domiciliar; Coleta Seletiva; Instalação e manutenção de contêineres, caçambas e papeleiras; Papeleira; Fiscalização de caçamba de empresa particular; Limpeza de praias; Limpeza de margens de rios; Diversos - Comlurb |
| Drenagem e encostas | Drenagem e Saneamento; Sistema de drenagem; Enchentes e saneamento; Manutenção de rios e canais; Geotecnia; Encostas |
| Árvores, praças e parques | Manejo Arbóreo; Arborização; Árvores - Plantio; Limpeza e manutenção de praças e parques; Parques urbanos, jardins e praças da Fundação Parques e Jardins; Parques e jardins; Parques; Jardins - FPJ; Equipamentos de praças; Monumentos e Chafarizes |
| Sinalização | Semáforo; Sinalização Semafórica; Sinalização Gráfica |

## Subtipos excluídos dentro dos tipos incluídos

| Prefixo do subtipo | Motivo | Exemplo real |
| --- | --- | --- |
| Informação / Informações | Pedido de informação, sem problema a atender no local | Informações sobre a COSIP; Informações sobre concurso da Comlurb; Informações sobre instalação de quebra-molas |
| Certidão / Declaração | Documento administrativo | Certidão de existência de Iluminação Pública; Declaração de possibilidade de esgotamento pluvial |
| Homologação | Processo com fornecedores | Homologação de materiais e equipamentos de iluminação pública |
| Cadastramento / Credenciamento | Cadastro de profissional ou empresa | Cadastramento de profissional na Rio-Águas |
| Autorização / Solicitação de autorização | Licença pedida pelo interessado | Autorização de início de obra de drenagem urbana; Autorização de poda em área particular; fechamento de via |
| Projeto de / Obras de drenagem - aprovação / Planta de demarcação | Projeto ou documento submetido à aprovação | Projeto de greide e galeria de águas pluviais |
| Arborização para liberação de habite-se | Exigência de licenciamento de imóvel | — |
| Adoção de áreas públicas / Programa Adote | Programa administrativo | Adoção de áreas públicas administradas pela FPJ |
| Acidentes com veículos ou equipamentos | Reclamação de dano causado pelo órgão | Acidentes com veículos ou equipamentos da COMLURB |
| Fiscalização do atendimento prestado | Reclamação sobre o atendimento da concessionária | Fiscalização do atendimento prestado pela Zona Oeste Mais Saneamento |

## Casos ambíguos e decisões

**Tipos que ficaram fora** porque costumam apontar para uma casa ou uma pessoa, e não para a rua:

- Perturbação do sossego: o problema é o barulho de um imóvel ou evento.
- Proteção de animais, Controle de roedores e caramujos: muitas vezes o pedido é para um animal ou uma casa.
- Estrutura de Imóvel e Fiscalização de obras: o objeto é um imóvel particular.
- Comércio ambulante: fiscalização de pessoas, não da via.
- Remoção Gratuita: retirada de entulho e móveis agendada na porta de casa. É serviço de limpeza, mas o pedido é do morador para o próprio endereço.

**Subtipos que ficaram dentro**, embora discutíveis:

- "Autorização de poda ou remoção de árvore em área pública" saiu pela regra de autorização, apesar de tratar de árvore na rua. A regra prefere o critério simples (é uma licença pedida pelo interessado) a uma exceção.
- "Requerimento para instalação de sinal de trânsito", "Solicitação de plantio de árvore" e "Iluminação Pública - Implantação" ficam: pedem algo para um ponto da rua.
- "Notificação ao proprietário para limpeza de resíduos em terreno baldio" fica: o terreno sujo é visível da rua e afeta a vizinhança.
- "Fiscalização dos serviços em rede de esgoto" fica (obra na via); "Fiscalização do atendimento prestado" sai (reclamação de atendimento).
- "Remoção de animais mortos em via pública" fica: o local é a via.
- "Veículo" fica por causa de "Remoção de veículo abandonado em via pública"; os subtipos de liberação e leilão de veículos rebocados saem pela regra de informação.
- "Estacionamento irregular" fica: é o tipo mais frequente da zeladoria e tem local na via, embora o atendimento seja de fiscalização de trânsito.

Para mudar o critério, altere `shared/zeladoria.ts`, este documento e os testes (`back/test/zeladoria.test.ts`) no mesmo commit, e rode de novo a auditoria abaixo.

## Evidências na base aberta

Script: [`back/scripts/auditoria-zeladoria.mjs`](../back/scripts/auditoria-zeladoria.mjs). O BigQuery agrega por tipo e subtipo; a classificação roda em Node com as mesmas funções do app e da API. Coordenada válida segue o importador (`back/src/integrations/rio1746/mapper.ts`): latitude e longitude numéricas, diferentes de zero, latitude entre −23,15 e −22,7 e longitude entre −43,8 e −43,1. O período é por `data_particao`.

Requer Node 22.18 ou mais novo (ou `node --experimental-strip-types` em versões anteriores).

```powershell
node back/scripts/auditoria-zeladoria.mjs 2026-09-20 2026-09-20          # estimativa (dry-run)
node back/scripts/auditoria-zeladoria.mjs 2026-09-14 2026-09-20 --run    # executa e grava o JSON
```

Extração de 02/12/2026 (UTC), sobre o commit `e123326`, sem alterações pendentes no critério (`codigo.alteracoesNaoComitadas: false` no JSON). Uma extração anterior no mesmo dia, antes do commit do critério, deu os mesmos números. Cada execução processa cerca de 450 MB; quase tudo é a contagem de tipos de todo o histórico.

| Medida | Partição 20/09/2026 | 14 a 20/09/2026 |
| --- | ---: | ---: |
| Tipos distintos na fonte (todo o histórico) | 1.016 | 1.016 |
| Tipos com chamados no período | 98 | 245 |
| Tipos incluídos com chamados no período | 22 | 31 |
| Chamados no período (antes do filtro) | 1.834 | 28.782 |
| Chamados de zeladoria (depois do filtro) | 940 (51,3 %) | 12.723 (44,2 %) |
| Fora por tipo | 874 | 15.804 |
| Fora por subtipo administrativo | 20 | 255 |
| Zeladoria com coordenada válida | 588 (62,6 %) | 7.707 (60,6 %) |
| Zeladoria sem coordenada válida | 352 (37,4 %) | 5.016 (39,4 %) |
| Todos os chamados sem coordenada válida | 774 (42,2 %) | 13.982 (48,6 %) |

Resultados completos, com SQL, critérios, subtipos excluídos encontrados e distribuição por tipo:

- [`docs/artigo/auditoria-zeladoria-2026-09-20_2026-09-20.json`](artigo/auditoria-zeladoria-2026-09-20_2026-09-20.json)
- [`docs/artigo/auditoria-zeladoria-2026-09-14_2026-09-20.json`](artigo/auditoria-zeladoria-2026-09-14_2026-09-20.json)

Limites destas medidas:

- A fonte continua acrescentando e atualizando registros em partições antigas. A mesma partição de 20/09/2026 tinha 870 registros no diagnóstico de 20/10/2026 e 1.834 nesta extração; compare só números da mesma data de extração.
- "Tipos distintos" conta grafias distintas da coluna `tipo` em todo o histórico, incluindo nomes antigos e variações; não é o número de serviços ativos.
- Coordenada válida mede preenchimento e plausibilidade no retângulo do município, não se o ponto cai no bairro informado.
- Os percentuais da semana não generalizam para outros períodos sem nova extração.
