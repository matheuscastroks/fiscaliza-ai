# Revisão do artigo: contribuição, objetivos e correções

Esta revisão parte de uma auditoria dos chamados do 1746 no BigQuery, com `data_particao` de 21/09/2025 a 20/09/2026. O script é `back/scripts/audit-coordenadas.mjs`. O [resultado bruto](auditoria-coordenadas-2025-09-21_2026-09-20.json) registra a extração. A consulta processou 531 MB após o dry run. Na análise, “sem ponto” significa latitude ou longitude nula ou igual a zero.

## 1. O que a auditoria de um ano mostrou

| Medida | Resultado |
|---|---|
| Chamados na janela | 1.449.463 |
| Sem ponto | 673.169 (46,4 %) |
| Estabilidade mensal | 45,5 % a 48,5 % em todos os 13 meses; o dia 20/09 (42,6 %) ficou abaixo da faixa |
| Série 2010–2026 | 37,0 % (2021) a 78,4 % (2010 parcial); 2013–2018 ficou perto de 60 % |
| Ponto fora do retângulo do Rio | 38 a 335 registros por ano; desprezível |
| Chamados sem bairro | 284.052 (19,6 %); 100 % deles sem ponto |
| Com bairro | 33,4 % sem ponto |
| Bairros com 1.000 chamados ou mais (n = 146) | mínimo 7,7 % (Cidade Nova); mediana 34,6 %; máximo 57,9 % (Vila Kennedy) |

Por tipo de serviço (12 meses):

| Tipo | Chamados | Sem ponto |
|---|---|---|
| Cadastro Único | 97.250 | 100,0 % |
| IPTU | 15.473 | 98,9 % |
| Ônibus | 55.852 | 86,7 % |
| Pavimentação | 55.680 | 48,7 % |
| Drenagem e Saneamento | 51.178 | 46,0 % |
| Iluminação Pública | 116.670 | 44,6 % |
| Semáforo | 30.681 | 43,9 % |
| Limpeza de logradouros | 113.895 | 38,3 % |
| Manejo Arbóreo | 45.749 | 38,4 % |
| Estacionamento irregular | 202.370 | 28,0 % |
| Remoção Gratuita | 148.041 | 25,8 % |

Por situação: "Fechado com informação" tem 65,2 % sem ponto; "Fechado com solução", 34,3 %.
Por canal (código `id_origem_ocorrencia`): código 1 (53,5 %) e 17 (57,3 %) são os piores; 28 (34,8 %) e 11 (36,8 %) os melhores. Os códigos não têm dicionário no repositório, então não nomeie os canais no texto antes de conferir o dicionário no DATA.RIO.

Duas leituras que seguram o artigo:

1. **Não é um defeito uniforme.** Três tipos de serviço, que não têm lugar físico (Cadastro Único, IPTU, Ônibus), respondem por 23,9 % de todos os registros sem ponto. Tirando os três, a taxa ainda é 40,0 %. Mesmo serviços claramente territoriais (iluminação, pavimentação, drenagem) perdem de 44 % a 49 %. Logo, "sem ponto" mistura dois fenômenos: serviço sem localização por natureza e localização não informada.
2. **A falta tem padrão territorial.** Entre bairros grandes a taxa vai de 7,7 % a 57,9 %. Bairros do Centro e da Zona Sul (Cidade Nova, Copacabana, Flamengo, Catete) ficam entre 7,7 % e 13,5 %; Sepetiba, Santo Cristo, Vila Kennedy, Deodoro e Maré, acima de 54 %. Isso é o que a seção 2.3 prometia. Cuidado: o contraste Zona Sul versus periferia é uma descrição por bairro, não uma conclusão sobre causa. Nenhuma renda ou acesso digital foi cruzado, então diga "padrão territorial" e não "desigualdade socioeconômica".

Limites da própria auditoria que o texto deve declarar: (a) 284.052 chamados sem bairro não podem entrar na análise por bairro; (b) o teste de retângulo (-23,1 a -22,7; -43,8 a -43,1) só mostra plausibilidade, não pertencimento ao município; (c) não foi checado ponto dentro do polígono do bairro informado; (d) 20/09/2026 usou só nulos, esta auditoria usa nulos e zeros, e a diferença deve ser dita ao leitor.

## 2. Contribuição (texto proposto para a Introdução e a Conclusão)

> Este artigo contribui em três frentes. Primeiro, caracteriza empiricamente uma limitação das bases abertas do 1746 que afeta qualquer aplicação baseada em mapa: em 1,45 milhão de chamados de um ano, 46,4 % não têm coordenadas, a taxa é estável ao longo dos meses, mas varia de 7,7 % a 57,9 % entre bairros e de 25,8 % a 100 % entre tipos de serviço. Segundo, descreve e justifica um desenho de aplicação (mapa mais lista territorial, avisos sobre encerramento administrativo e omissão do número de porta) que responde a essas limitações em vez de escondê-las. Terceiro, entrega o processo de forma reproduzível: o código é público, a auditoria roda em um script versionado a um custo de cerca de 0,5 GB de processamento, e as medições de desempenho são separadas das de cobertura.
>
> A contribuição não é demonstrar que o Fiscaliza Aí aumenta a participação cidadã. É documentar e analisar uma solução concreta para um problema de acesso e interpretação de dados públicos.

## 3. Objetivos e pergunta (substituem os atuais)

Troque "avaliar" por verbos que o texto sustenta, ou faça o teste com usuários (item 5).

- **Pergunta:** como organizar dados abertos de demandas urbanas em um aplicativo de consulta e acompanhamento, de modo que as limitações das fontes fiquem visíveis ao cidadão e o aplicativo não seja tomado pelo serviço oficial?
- **O1** Descrever a sincronização controlada de dados públicos por backend próprio e o que ela cobre.
- **O2** Medir a ausência de coordenadas na base do 1746 (um ano, por tipo, canal e bairro) e justificar o desenho de mapa mais lista a partir dessa medição.
- **O3** Documentar o acompanhamento de chamados e o acesso aos canais oficiais, com os avisos de interpretação.
- Retire "sem confundir o app com o serviço oficial" da pergunta ou diga que ela é tratada por desenho (avisos e links para canais oficiais), não por avaliação.

## 4. Edições nos resultados

**Seção 3.3 e 4.5:** substitua o parágrafo da "consulta semanal não arquivada" por esta auditoria. Mantenha 20/09/2026 como exemplo, mas a base do argumento passa a ser o ano. O resultado agora está arquivado no repositório.

**Texto novo para 4.5 (cobertura espacial):**

> Na janela de 21/09/2025 a 20/09/2026 (n = 1.449.463), 673.169 chamados (46,4 %) não tinham coordenadas. A taxa mensal oscilou entre 45,5 % e 48,5 %, de modo que a partição de 20/09/2026 (42,6 %) é um dia abaixo da faixa e não deve ser lida como padrão. Três tipos sem natureza territorial (Cadastro Único, IPTU, Ônibus) concentram 23,9 % dos registros sem ponto; excluídos, a taxa é 40,0 %. Entre serviços territoriais, pavimentação (48,7 %), drenagem (46,0 %) e iluminação (44,6 %) tiveram as maiores perdas, e estacionamento irregular (28,0 %) e remoção gratuita (25,8 %) as menores. Por bairro (n = 146 com 1.000 chamados ou mais), a taxa foi de 7,7 % em Cidade Nova a 57,9 % em Vila Kennedy, com mediana de 34,6 %; 284.052 chamados (19,6 %) não têm bairro e todos estão sem ponto.

**Tabela 2, linha 2:** troque a evidência por "46,4 % sem ponto em 1,45 milhão de chamados; variação por tipo e bairro (Seção 4.5)".

**Seção 4.7.2:** o parágrafo que dizia "não pode ser generalizado para toda a série histórica" fica mais forte: agora há série anual 2010–2026, e a faixa é 37,0 % a 60,8 % de 2011 em diante. Escreva isso, e mantenha a cautela sobre causas.

**Seção 4.7.3 e a limitação central (cobertura):** o sincronizador roda às 8h, relê os 4 últimos dias por padrão (até 7) e revisita os chamados salvos ou seguidos (`back/src/scheduler.ts`, `revisitTracked: true`). A base local de 27.811 registros veio de uma importação inicial de amostra recente. Escreva sem rodeio: um protocolo antigo que ninguém salvou pode não existir no app, e o app não busca um protocolo na fonte sob demanda (confirme isto no código antes de afirmar; não verifiquei a rota de busca de protocolo). A Introdução e a Conclusão devem citar essa limitação, não só a 4.7.3.

## 5. Escolha para o objetivo de "avaliar"

Duas saídas honestas:

- **Descrever e justificar** (menor esforço): mantenha o artigo como relato técnico, com os verbos do item 3. Basta para a revista, que não pede dados de usuário.
- **Teste mínimo** (muda a categoria): 5 a 8 pessoas, tarefas como "ache um chamado sem ponto" e "diga se o chamado encerrado foi resolvido", mais o SUS. Aí vale uma seção de método e ética (consentimento, aprovação conforme a revista pede "quando corresponda").

Não vi nada no repositório que indique um teste com usuários já feito; confirme.

## 6. Inconsistências e correções

| Problema | Correção |
|---|---|
| "diagnóstico de setembro" (intro) versus "outubro" (3.2, 3.3) | A tabela mostra partição de 20/09 e diagnóstico de 20/10. Padronize: "diagnóstico de outubro de 2026, sobre a partição de 20/09/2026". |
| Tabela 1 "coordenadas verificadas" versus 4.5 "só preenchimento" | Troque por "coordenadas verificadas quanto ao preenchimento e ao retângulo do município". A auditoria nova tem o retângulo; o polígono do bairro ainda não. |
| Fase 1 "custos estimados" versus 4.1 "custo não quantificado" | Troque por "volume processado estimado" (dry-run em bytes). Diga que não se converteu em dinheiro. |
| 3.5 cita R1–R4 que a Tabela 2 não usa | Adicione uma coluna "Req." na Tabela 2 e use R/O/linha em um só esquema. Sugestão: R1 sincronização, R2 mapa e lista, R3 privacidade e nulos, R4 canal oficial; O1 a O3 só nos objetivos. |
| Mediana de 36,55 ms prova desacoplamento | Corte da linha 1. Use só o 7,93 MB por partição (e agora 531 MB para a auditoria anual de 13 meses) como evidência de custo de acesso direto. A latência local não prova isso. |
| 4.7.1 "os dados confirmam a necessidade" | "são compatíveis com a necessidade de intermediar". |
| Registros desde 2010 versus Central de 2011 | Frase: "A tabela inclui 75.760 registros de 2010, anteriores ao decreto de março de 2011, de origem não documentada na fonte; a Central foi instituída em 22/03/2011." Os 75.760 vêm da auditoria anual. |

## 7. O que ainda falta fora do texto

- **Posicionamento:** nada no repositório compara com o app oficial do 1746, Colab ou FixMyStreet. Faça uma tabela curta (consulta de protocolo, mapa, salvos, canal) após conferir cada app. Justifique Salvos com a lacuna que o app oficial deixa; só afirme se verificar.
- **LAI e LGPD:** acrescente na 2.3 e na 3.6. Os dados são públicos, a API omite o número da porta, e a LGPD trata dado pessoal mesmo público para finalidade diferente. Peça a um jurídico ou ao orientador para revisar a frase.
- **Repositório:** é público (verificado com `gh`), mas **não tem licença** (`licenseInfo: null`). Para falar em code exchange (Sieber e Johnson), adicione LICENSE. Prefira citar o commit/tag em vez de `docs/superpowers/plans/...`, que é um caminho interno de agente.
- **Benchmarks:** repita cada medida N vezes (por exemplo 30) e reporte mediana e dispersão, ou reduza a seção a "ordem de grandeza". Não compare ILIKE de dias diferentes. Os testes (205 e 102) viram "o conjunto de testes executa sem falhas na versão X" com a data do commit, não prova de qualidade.
- **Revista:** exige título de 15 a 20 palavras em espanhol (o atual tem 19, ok), resumo até 250 palavras (confira a contagem), 5 a 7 palavras-chave (você tem 7), mínimo de 15 referências acadêmicas (você tem 19), e APA 7. Os termos de ética, IA e taxas ficam em páginas separadas da revista que eu não li. O corpo está em português, e você disse que a revista aceitou a mistura de idiomas. Confirme por escrito antes do envio.
