# Fiscaliza aí — Produto

## Posicionamento

Fiscaliza aí ajuda moradores do Rio a descobrir o que está acontecendo no seu bairro, acompanhar a atuação da prefeitura e saber como agir para melhorar sua região.

**Regra de produto:** o Fiscaliza aí utiliza dados públicos para tornar a fiscalização e a participação cidadã mais acessíveis. Cada funcionalidade deve ajudar o morador a descobrir, fiscalizar ou agir. A disponibilidade de um dataset, sozinha, não justifica uma funcionalidade.

O território organiza a experiência. Os chamados de zeladoria do 1746 (buracos, iluminação, limpeza, drenagem, árvores, praças e sinalização) dão contexto às necessidades dos moradores. A aplicação é independente, não representa a prefeitura e não encaminha contribuições ao 1746.

## Três pilares

- **Descobrir — o que acontece perto de mim?** Encontrar chamados de zeladoria publicados no mapa, com alternativa em lista. Proximidade só é afirmada quando há localização suficiente.
- **Fiscalizar — o que a prefeitura publicou sobre o atendimento?** Consultar protocolo, situação, datas, prazo e desfecho quando disponíveis; salvar o chamado para voltar a ele. Encerramento administrativo não comprova resolução efetiva.
- **Agir — o que posso fazer depois?** Encontrar o canal oficial de atendimento, ou acompanhar um registro. Abrir um canal externo não significa enviar uma solicitação.

Exemplo orientador: diante de uma rua sem iluminação, o morador procura relatos próximos, consulta o andamento de um chamado existente e o salva. Se não encontrar um registro, consegue acessar o atendimento oficial. Ausência na base sincronizada não prova ausência de chamado no 1746.

## Jornada do cidadão

O fluxo cidadão funciona sem conta. Sem conta, salvos e bairro preferido ficam só no aparelho. Com conta, os chamados salvos ficam na conta (`/api/v1/saved-calls`) e voltam em qualquer aparelho em que a pessoa entrar; a lista feita antes do login é adotada pela conta uma vez. Mudanças sem internet ficam pendentes no aparelho e chegam à conta depois. Bairro preferido e lugares continuam por aparelho. A aparência acompanha o sistema. Avisos no celular exigem conta. Contas possuem apenas o perfil cidadão; importações são operadas pelos comandos do servidor. As jornadas legadas de escrita foram removidas do aplicativo.

1. **Explorar (entrada map-first):** o app abre no mapa do recorte atual, com um painel persistente na base. O mesmo painel apresenta os resultados, a lista e a prévia de um marcador. Não há Home separada. Panorama numérico e comparações ficam no aprofundamento (dados do bairro).
2. **Território:** mapa e lista equivalente (sem Mapbox, como no Expo Go, a lista é a visão principal) só com chamados de zeladoria do 1746. Atendimentos individuais da mesma base (Cadastro Único, IPTU, saúde, ônibus) e subtipos administrativos ou informativos ficam fora; o critério e as evidências estão em [`docs/classificacao-zeladoria.md`](docs/classificacao-zeladoria.md). Mapa, lista, filtros, contagens e resumo por bairro usam o mesmo critério; chamados sem coordenada continuam na lista. O atalho Buscar protocolo (aba Agir), que limpa os filtros e procura o número completo, o detalhe e os Salvos alcançam qualquer chamado; na barra do Explorar, a busca pelo protocolo respeita os filtros ativos. Alternância entre Mapa e Lista pela barra de busca e painel de filtros com rolagem interna.
3. **Detalhe do chamado:** priorizar problema, local, situação publicada, protocolo e datas; depois origem e limitações. Oferecer salvar/retirar dos salvos e acesso ao canal oficial, sem prometer integração de envio ou atualização em tempo real.
4. **Salvos:** facilitar o retorno aos registros que a pessoa escolheu salvar. Distinguir interesses pessoais da consulta geral aos chamados do município.
5. **Meu Perfil e Conta Cidadã:** visual suave com cartões sem sombras pesadas, alinhado ao padrão de navegação do menu lateral. Permite personalização de avatar com sanitização de imagem, métricas de chamados salvos e lugares configurados, além de exclusão permanente da conta (`DELETE /api/auth/profile`, com a senha) em conformidade com a LGPD, revogando sessões e apagando dados do servidor com confirmação segura.

Gráficos respondem a perguntas específicas em uma camada de aprofundamento. Novos dashboards e integrações ficam fora da prioridade deste redesenho.

## Capacidades atuais e limites de participação

Já existem consulta de chamados, salvamento persistente (local sem conta; na conta quando há login), mapa e lista de chamados de zeladoria e panorama de bairro. Escolas, unidades de saúde e praças (Serviços Públicos) saíram do app em 12/2026; ver [`docs/decisoes.md`](docs/decisoes.md). A entrada em Explorar prioriza mapa, salvos e demandas recentes; Agir põe ao alcance do polegar o atalho "Avisar um problema", que abre a conversa do WhatsApp do 1746, e atalhos para buscar protocolo, ver o mapa, o portal e os canais oficiais; num chamado encerrado, "O problema continua" abre a mesma conversa. O atendimento do 1746 no WhatsApp é um menu numerado que ignora texto livre, então o app não monta mensagem nem anexa foto; quem pede é o morador, e o app não registra nem acompanha o envio. Preferências permitem escolher bairro e apagar os salvos com confirmação. O Meu Perfil oferece personalização de avatar e encerramento voluntário definitivo da conta com limpeza no servidor. A atualização dos salvos consulta somente seus identificadores, preservando o resumo anterior em caso de falha.

Explorar permite consultar os chamados a 500 m, 1 km, 2 km ou 5 km de um ponto, com 1 km como padrão. A localização do aparelho só é solicitada por ação explícita; bairro manual continua disponível. Casa, Trabalho e outros lugares são endereços/referências com ponto confirmado no mapa ou por coordenadas, salvos apenas no aparelho e separados por sessão e município. Não há busca automática de endereços nem geocodificação de CEP nessa jornada. Ao reabrir o app, a localização atual aguarda nova captura, sem persistir coordenadas do dispositivo. O raio pode atravessar bairros e inclui somente chamados com ponto publicado; chamados sem ponto permanecem na consulta por bairro.

Explorar e o recorte por lugar compartilham lugar, abrangência e filtros de chamados. A escolha de um lugar ativa a camada 1746 e substitui uma área de mapa anterior. A busca pela área visível é uma escolha explícita, separada do raio do lugar salvo. O raio é identificado como filtro de chamados 1746.

Não existe integração de abertura de solicitações no 1746. O aplicativo não oferece cadastro de ocorrências, propostas, consultas ou ações públicas. Os endpoints legados de participação não são registrados na API. Migrações históricas são preservadas; as tabelas vazias de participação foram removidas pela migração `0019` após dump de segurança.

## Critérios de aceitação de produto

- Uma pessoa consegue abrir o app, encontrar um chamado, entender seu estado e salvá-lo sem interpretar gráficos.
- Quando não encontra um registro, há um próximo passo para o canal oficial; a interface não afirma que nenhum chamado existe.
- Situação, prazo, período dos dados e atualização são apresentados sem inventar informação ausente.
- Cada tela oferece uma tarefa identificável e uma continuação útil, com estados de carregamento, erro e vazio recuperáveis.
- Validar essas jornadas num aparelho Android com build de desenvolvimento (e no Expo Go, sem mapa); build e testes automatizados não substituem a avaliação de uso.

## Fontes e responsabilidades

SIURB/IPP: limites de bairros (camada 18). Central 1746/DATA.RIO: demandas via BigQuery. A evidência de uso e atribuição está em `docs/historico/evidencias/20-siurb-fontes.md` e consolidada em `docs/fontes-de-dados.md`.

O backend importa e valida; PostgreSQL conserva cadastros e proveniência; Fastify serve contratos públicos; Expo apresenta as evidências em Android e iOS (não há versão web publicada). O cliente não consulta os provedores de importação diretamente. O mapa utiliza Mapbox.

Importações administrativas são limitadas, auditadas e protegidas por trava por fonte. Publicações cadastrais são atômicas; falhas preservam a versão anterior. Builds e abertura de telas não sincronizam dados.

## Limites do significado

O recorte de zeladoria é uma decisão de tratamento dos dados: um chamado fora dele não é menos importante, apenas não tem um lugar na rua a mostrar. Bairro ambíguo continua sem vínculo. Proximidade entre chamados não estabelece causalidade ou responsabilidade. Extração completa de um cadastro não confirma atualização na origem nem cobertura histórica contínua do 1746.

Não completar campos ausentes com nomes, horários, imagens ou indicadores inventados. Nenhuma foto genérica representa um local real.

## Continuidade

IPS, obras, orçamento, transporte em tempo real, meteorologia e explicações por IA de dados públicos dependem de contratos, uso permitido e cobertura verificáveis. Não são capacidades desta entrega. Preservar navegação, identidade visual, acessibilidade e distinção entre leitura pública e participação autenticada.
