# Fiscaliza aí — Produto

## Para que serve

O Fiscaliza aí ajuda quem mora no Rio a ver o que o 1746 publicou sobre problemas no bairro, acompanhar chamados e encontrar o canal oficial quando precisa pedir um serviço.

O app é independente. Quem precisa pedir um serviço faz a solicitação no canal oficial do 1746.

## Como usar

Você pode abrir o mapa e consultar chamados sem entrar. Nesse caso, os salvos ficam no aparelho. Ao entrar, a lista local é adotada pela conta uma vez, e os salvos passam a aparecer nos outros aparelhos (`/api/v1/saved-calls`). Mudanças feitas sem internet ficam pendentes até o app conseguir sincronizar.

No Perfil, você pode informar o CEP residencial. Os avisos no celular exigem conta.

1. **Explorar (entrada map-first):** o app abre no mapa do município do Rio de Janeiro. A busca e os filtros mudam a área durante a sessão. Pontos abrem um cartão flutuante com o resumo do chamado. Grupos de até 19 chamados abrem cartões que podem ser percorridos na horizontal. De 20 a 30, o toque abre a lista. Acima de 30, o mapa aproxima até o zoom 17, quando passa a abrir a lista. Se todos estiverem no mesmo ponto, a lista abre direto.
2. **Território:** mapa e lista equivalente (sem Mapbox, como no Expo Go, a lista é a visão principal) só com chamados de zeladoria do 1746. Atendimentos individuais da mesma base (Cadastro Único, IPTU, saúde, ônibus) e subtipos administrativos ou informativos ficam fora; o critério e as evidências estão em [`docs/classificacao-zeladoria.md`](docs/classificacao-zeladoria.md). Mapa, lista, filtros, contagens e resumo por bairro usam o mesmo critério; chamados sem coordenada continuam na lista. A lupa na barra inferior abre a busca de Explorar por rua, assunto ou protocolo completo. O detalhe e os Salvos também dão acesso ao chamado. Mapa e lista compartilham a busca e o recorte. Explorar abre no Rio inteiro, com todas as categorias, chamados em aberto e qualquer data. A lista sem texto ordena por data de abertura. Rua ou assunto priorizam a correspondência textual, com a data de abertura como desempate. O protocolo completo abre o chamado diretamente. Se uma busca em aberto ficar vazia, “Incluir encerrados” preserva o texto e os demais filtros. A barra de Explorar mostra Área, Categoria e Filtros.
3. **Detalhe do chamado:** priorizar problema, local, situação publicada, protocolo e datas; depois origem e limitações. Oferecer salvar/retirar dos salvos e acesso ao canal oficial, sem prometer integração de envio ou atualização em tempo real.
4. **Salvos:** facilitar o retorno aos registros que a pessoa escolheu salvar. Distinguir interesses pessoais da consulta geral aos chamados do município.
5. **Perfil e conta.** Reúne o avatar, o atalho para Salvos e as configurações da conta. A exclusão exige a senha, encerra as sessões e apaga os dados da conta no servidor.

## Consulta e canais oficiais

Em Explorar, a pessoa tem acesso ao mapa, aos chamados recentes e aos salvos. Em Perfil, “Solicitar serviço” abre o WhatsApp oficial do 1746. O botão “O problema continua”, nos chamados encerrados, leva ao mesmo canal. Como o atendimento por WhatsApp funciona com um menu numerado, a pessoa faz o pedido no próprio canal. O app abre a conversa sem montar mensagem, anexar foto ou acompanhar o envio.

Em Preferências, você pode configurar avisos e apagar todos os salvos após confirmar. Se a atualização de um salvo falhar, o app mantém o último resumo disponível.

Explorar permite consultar os chamados a 500 m, 1 km, 2 km ou 5 km de um ponto, com 1 km como padrão. A localização do aparelho só é solicitada por ação explícita; bairro manual continua disponível. O mapa volta ao município inteiro ao iniciar, e a localização fica disponível durante a sessão. O raio pode atravessar bairros e inclui somente chamados com ponto publicado; chamados sem ponto permanecem na consulta por bairro.

A ação “Buscar nesta área” aparece no mapa depois de mover ou aproximar a câmera. Ela aplica o enquadramento atual ao mapa e à lista, preservando texto e demais filtros. “Ver a cidade toda” volta ao recorte municipal. O raio é identificado como filtro de chamados 1746.

## Como conferir no app

- Uma pessoa consegue abrir o app, encontrar um chamado, entender seu estado e salvá-lo sem interpretar gráficos.
- Quando não encontra um registro, há um próximo passo para o canal oficial; a interface não afirma que nenhum chamado existe.
- Situação, prazo, período dos dados e atualização são apresentados sem inventar informação ausente.
- Cada tela oferece uma tarefa identificável e uma continuação útil, com estados de carregamento, erro e vazio recuperáveis.
- Validar essas jornadas num aparelho Android com build de desenvolvimento (e no Expo Go, sem mapa); build e testes automatizados não substituem a avaliação de uso.

## Fontes e responsabilidades

O SIURB/IPP fornece os limites de bairros (camada 18). A Central 1746/Data.Rio publica os chamados, consultados via BigQuery. A [documentação das fontes](docs/fontes-de-dados.md) reúne a atribuição e os limites dos dados.

Veja na [arquitetura](docs/arquitetura.md) como o servidor importa os dados e os entrega ao app.

## Limites do significado

O app cobre parte da base do 1746. Uma busca vazia pode refletir lacunas de cobertura ou de localização. O app só vincula um chamado a um bairro quando consegue identificá-lo. A situação «encerrado» indica o que o 1746 registrou. Confirmar o reparo exige verificar o local.

Não completar campos ausentes com nomes, horários, imagens ou indicadores inventados. Nenhuma foto genérica representa um local real.
