# Fiscaliza aí — Produto

## Posicionamento

O Fiscaliza aí ajuda quem mora no Rio a ver o que o 1746 publicou sobre problemas no bairro, acompanhar chamados e encontrar o canal oficial quando precisa pedir um serviço.

Uma informação entra no app quando ajuda alguém a encontrar um chamado, entender seu andamento ou decidir o que fazer. Antes de usar uma base nova, precisamos saber que dúvida ela responde e quais são os limites dos dados.

O território organiza a experiência. Os chamados de zeladoria do 1746 (buracos, iluminação, limpeza, drenagem, árvores, praças e sinalização) dão contexto às necessidades dos moradores. A aplicação é independente, não representa a prefeitura e não encaminha contribuições ao 1746.

## Três pilares

- **Descobrir — o que acontece perto de mim?** Encontrar chamados de zeladoria publicados no mapa, com alternativa em lista. Proximidade só é afirmada quando há localização suficiente.
- **Fiscalizar — o que a prefeitura publicou sobre o atendimento?** Consultar protocolo, situação, datas, prazo e desfecho quando disponíveis; salvar o chamado para voltar a ele. Encerramento administrativo não comprova resolução efetiva.
- **Agir — o que posso fazer depois?** Encontrar o canal oficial de atendimento, ou acompanhar um registro. Abrir um canal externo não significa enviar uma solicitação.

Se a rua está sem iluminação, a pessoa pode buscar chamados próximos, ver o andamento de um registro e salvá-lo para voltar depois. Se a busca vier vazia, ela ainda pode abrir o canal oficial. A base do app cobre apenas parte dos registros do 1746.

## Jornada do cidadão

Você pode abrir o mapa e consultar chamados sem entrar. Nesse caso, os salvos ficam no aparelho. Ao entrar, a lista local é adotada pela conta uma vez, e os salvos passam a aparecer nos outros aparelhos (`/api/v1/saved-calls`). Mudanças feitas sem internet ficam pendentes até o app conseguir sincronizar.

O Perfil permite informar o CEP residencial, e a aparência acompanha o sistema. Avisos no celular exigem conta. O app oferece um único tipo de conta, voltado à consulta dos dados. O servidor cuida das importações por comandos próprios.

1. **Explorar (entrada map-first):** o app abre no mapa do município do Rio de Janeiro. A busca e os filtros mudam a área durante a sessão. Pontos abrem um cartão flutuante com o resumo do chamado. Grupos de até 19 chamados abrem cartões que podem ser percorridos na horizontal. De 20 a 30, o toque abre a lista. Acima de 30, o mapa aproxima até o zoom 17, quando passa a abrir a lista. Se todos estiverem no mesmo ponto, a lista abre direto.
2. **Território:** mapa e lista equivalente (sem Mapbox, como no Expo Go, a lista é a visão principal) só com chamados de zeladoria do 1746. Atendimentos individuais da mesma base (Cadastro Único, IPTU, saúde, ônibus) e subtipos administrativos ou informativos ficam fora; o critério e as evidências estão em [`docs/classificacao-zeladoria.md`](docs/classificacao-zeladoria.md). Mapa, lista, filtros, contagens e resumo por bairro usam o mesmo critério; chamados sem coordenada continuam na lista. O atalho Buscar protocolo (aba Agir), que limpa os filtros e procura o número completo, o detalhe e os Salvos alcançam qualquer chamado; na barra do Explorar, a busca pelo protocolo respeita os filtros ativos. Alternância entre Mapa e Lista pela barra de busca e painel de filtros com rolagem interna.
3. **Detalhe do chamado:** priorizar problema, local, situação publicada, protocolo e datas; depois origem e limitações. Oferecer salvar/retirar dos salvos e acesso ao canal oficial, sem prometer integração de envio ou atualização em tempo real.
4. **Salvos:** facilitar o retorno aos registros que a pessoa escolheu salvar. Distinguir interesses pessoais da consulta geral aos chamados do município.
5. **Meu Perfil e Conta Cidadã:** visual suave com cartões sem sombras pesadas, alinhado ao padrão de navegação do menu lateral. Permite personalização de avatar com sanitização de imagem, métricas de chamados salvos e lugares configurados, além de exclusão permanente da conta (`DELETE /api/auth/profile`, com a senha) em conformidade com a LGPD, revogando sessões e apagando dados do servidor com confirmação segura.

## Capacidades atuais e limites de participação

Em Explorar, a pessoa tem acesso ao mapa, aos chamados recentes e aos salvos. Em Perfil, “Solicitar serviço” abre o WhatsApp oficial do 1746. O botão “O problema continua”, nos chamados encerrados, leva ao mesmo canal. Como o atendimento por WhatsApp funciona com um menu numerado, a pessoa faz o pedido no próprio canal. O app abre a conversa sem montar mensagem, anexar foto ou acompanhar o envio.

Em Preferências, a pessoa pode configurar avisos e apagar seus salvos após confirmar. Em Meu Perfil, pode trocar o avatar ou encerrar a conta e apagar os dados no servidor. A atualização dos salvos consulta só os IDs da lista e conserva o resumo anterior quando a consulta falha. Escolas, unidades de saúde e praças saíram do app em dezembro de 2026. Veja a [decisão](docs/decisoes.md).

Explorar permite consultar os chamados a 500 m, 1 km, 2 km ou 5 km de um ponto, com 1 km como padrão. A localização do aparelho só é solicitada por ação explícita; bairro manual continua disponível. O mapa volta ao município inteiro ao iniciar, e a localização fica disponível durante a sessão. O raio pode atravessar bairros e inclui somente chamados com ponto publicado; chamados sem ponto permanecem na consulta por bairro.

A ação “Buscar nesta área” aparece no mapa depois de mover ou aproximar a câmera e quando a área visível está vazia. Ela aplica o enquadramento atual ao mapa e à lista, preservando texto e demais filtros. “Ver a cidade toda” volta ao recorte municipal. O raio é identificado como filtro de chamados 1746.

Não existe integração de abertura de solicitações no 1746. O aplicativo não oferece cadastro de ocorrências, propostas, consultas ou ações públicas. Os endpoints legados de participação não são registrados na API. Migrações históricas são preservadas; as tabelas vazias de participação foram removidas pela migração `0019` após dump de segurança.

## Critérios de aceitação de produto

- Uma pessoa consegue abrir o app, encontrar um chamado, entender seu estado e salvá-lo sem interpretar gráficos.
- Quando não encontra um registro, há um próximo passo para o canal oficial; a interface não afirma que nenhum chamado existe.
- Situação, prazo, período dos dados e atualização são apresentados sem inventar informação ausente.
- Cada tela oferece uma tarefa identificável e uma continuação útil, com estados de carregamento, erro e vazio recuperáveis.
- Validar essas jornadas num aparelho Android com build de desenvolvimento (e no Expo Go, sem mapa); build e testes automatizados não substituem a avaliação de uso.

## Fontes e responsabilidades

SIURB/IPP: limites de bairros (camada 18). Central 1746/DATA.RIO: demandas via BigQuery. A evidência de uso e atribuição está em `docs/historico/evidencias/20-siurb-fontes.md` e consolidada em `docs/fontes-de-dados.md`.

O servidor importa e valida os dados. O PostgreSQL guarda os cadastros e a origem de cada registro. A API Fastify entrega esses dados ao app Expo para Android e iOS, e o Mapbox desenha o mapa. O app consulta a API do projeto. A versão web segue sem publicação.

Importações administrativas são limitadas, auditadas e protegidas por trava por fonte. Publicações cadastrais são atômicas; falhas preservam a versão anterior. Builds e abertura de telas não sincronizam dados.

## Limites do significado

O recorte de zeladoria é uma decisão de tratamento dos dados: um chamado fora dele não é menos importante, apenas não tem um lugar na rua a mostrar. Bairro ambíguo continua sem vínculo. Proximidade entre chamados não estabelece causalidade ou responsabilidade. Extração completa de um cadastro não confirma atualização na origem nem cobertura histórica contínua do 1746.

Não completar campos ausentes com nomes, horários, imagens ou indicadores inventados. Nenhuma foto genérica representa um local real.

## Continuidade

IPS, obras, orçamento, transporte em tempo real, meteorologia e explicações por IA de dados públicos dependem de contratos, uso permitido e cobertura verificáveis. Não são capacidades desta entrega. Preservar navegação, identidade visual, acessibilidade e distinção entre leitura pública e participação autenticada.
