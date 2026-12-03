---
name: Fiscaliza aí — aplicativo cidadão
description: Sistema visual territorial baseado nas referências aprovadas em 18/10/2026.
colors:
  primary: "#16576C"
  brandYellow: "#F4B400"
  ink: "#20262B"
  canvas: "#F3F4F6"
  surfaceRecessed: "#E8EBEF"
  surface: "#FFFFFF"
  surfaceRaised: "#FFFFFF"
  surfaceFloating: "#FFFFFF"
  surfaceSubdued: "#ECEEF1"
  muted: "#4F5B63"
  subtle: "#57636D"
  divider: "#D6DAE0"
  dividerSubtle: "#DBDEE3"
  border: "#D6DAE0"
  borderActive: "#16576C"
  accent: "#16576C"
  accentPressed: "#0F3D4C"
  risk: "#9E3431"
  riskSurface: "#FCEDEC"
  info: "#2D5A9B"
  infoSurface: "#E6EEF8"
  attention: "#835916"
  attentionSurface: "#F9F2E0"
  completed: "#236B50"
  completedSurface: "#E7F2EC"
typography:
  screenTitle:
    fontFamily: Instrument Sans
    fontSize: "26px"
    fontWeight: 600
    lineHeight: "32px"
    letterSpacing: "-0.3px"
  sectionTitle:
    fontFamily: Instrument Sans
    fontSize: "21px"
    fontWeight: 600
    lineHeight: "27px"
    letterSpacing: "-0.2px"
  body:
    fontFamily: Instrument Sans
    fontSize: "16px"
    fontWeight: 400
    lineHeight: "24px"
  label:
    fontFamily: Instrument Sans
    fontSize: "15px"
    fontWeight: 500
    lineHeight: "21px"
  meta:
    fontFamily: Instrument Sans
    fontSize: "13px"
    fontWeight: 400
    lineHeight: "18px"
  protocol:
    fontFamily: Instrument Sans
    fontSize: "13px"
    fontWeight: 500
    lineHeight: "18px"
  caption:
    fontFamily: Instrument Sans
    fontSize: "12px"
    fontWeight: 400
    lineHeight: "16px"
rounded:
  xs: "9999px"
  sm: "9999px"
  control: "9999px"
  compact: "9999px"
  avatar: "9999px"
  button: "9999px"
  card: "24px"
  panel: "24px"
  sheet: "28px"
  pill: "9999px"
spacing:
  xxs: "4px"
  xs: "8px"
  sm: "12px"
  md: "16px"
  lg: "20px"
  xl: "24px"
  xxl: "32px"
  xxxl: "40px"
components:
  button-primary:
    backgroundColor: "{colors.accent}"
    textColor: "{colors.onAccent}"
    typography: "{typography.label}"
    rounded: "{rounded.button}"
    padding: "12px 20px"
  button-secondary:
    backgroundColor: "{colors.surface}"
    textColor: "{colors.ink}"
    typography: "{typography.label}"
    rounded: "{rounded.button}"
    padding: "12px 20px"
  button-quiet:
    backgroundColor: "transparent"
    textColor: "{colors.ink}"
    typography: "{typography.label}"
    rounded: "{rounded.button}"
    padding: "12px 20px"
  button-destructive:
    backgroundColor: "{colors.risk}"
    textColor: "{colors.surface}"
    typography: "{typography.label}"
    rounded: "{rounded.button}"
    padding: "12px 20px"
  input:
    backgroundColor: "{colors.surfaceRecessed}"
    textColor: "{colors.ink}"
    rounded: "{rounded.button}"
    padding: "12px 16px"
  surface:
    backgroundColor: "{colors.surface}"
    textColor: "{colors.ink}"
    rounded: "{rounded.card}"
  detail-sheet:
    backgroundColor: "{colors.canvas}"
    textColor: "{colors.ink}"
    rounded: "{rounded.sheet}"
  navigation-bar:
    backgroundColor: "{colors.ink}"
    textColor: "{colors.surface}"
    height: "72px"
    rounded: "{rounded.control}"
  header-control:
    backgroundColor: "{colors.surface}"
    textColor: "{colors.ink}"
    width: "48px"
    height: "48px"
---

# Design System: Fiscaliza aí — aplicativo cidadão

## Visão geral

**Norte criativo: "A cidade em primeiro plano".** Instrument Sans, base clara, tinta escura, azul-petróleo (`#16576C`) como ação e amarelo (`#F4B400`) só como detalhe de marca. O app é de leitura e acompanhamento de dados oficiais: não recebe ocorrências, propostas, consultas ou ações públicas. Jornadas e limites estão em `../PRODUCT.md`.

Este documento é a fonte única dos tokens e componentes. A fonte de verdade dos valores é `theme/`; nenhuma tela usa cor hex, `fontSize`, raio, sombra ou tamanho de ícone literais (o teste `tests/design-literals.test.cjs` só permite diminuir os existentes). Documentação de código não comprova inspeção visual em dispositivo.

## Estrutura da informação

- **Navegação** — quatro abas com ícones e rótulo visual na aba ativa. Todas mantêm nome acessível. O menu lateral agrupa atalhos por tarefa e abre por gesto nas abas principais, exceto no mapa.
- **Explorar (entrada):** o mapa ocupa o fundo e o painel persistente reúne resumo, lista e prévia. A busca se expande para a esquerda a partir da lupa na barra inferior. Tocar no mapa recolhe o campo. Filtros abre com Área, Situação e Categoria. Quando foi aberto (Últimos 7 dias, Últimos 30 dias ou Qualquer data, contados a partir de hoje; Datas escolhidas quando há datas) e tipo de serviço ficam em Mais filtros. O conteúdo rola acima do rodapé de ações. O recorte de área é escolhido dentro do mesmo painel. O mapa muda ao confirmar em Ver chamados. Filtros também abre pelo chip fixo no início da fileira do topo, no mapa e na lista; as escolhas aplicadas aparecem depois dele em etiquetas removíveis. No fim da fileira ficam atalhos de um toque: Perto de mim (1 km) e as categorias Iluminação, Vias e Asfalto, Limpeza e Lixo e Drenagem e Esgoto. Um toque liga, outro desliga; ligado, o atalho fica marcado e não se repete como etiqueta removível. Limpar filtros preserva o texto de busca. Qualifique se uma contagem se refere à área pesquisada ou aos itens carregados. Sem Mapbox, a lista ocupa a tela.
- **Conteúdo do mapa:** só chamados de zeladoria do 1746 (critério em `../docs/classificacao-zeladoria.md`). Serviços Públicos (escolas, saúde, praças) saiu do app em 12/2026. O recorte (bairro, ou lugar com raio de 500 m, 1 km, 2 km ou 5 km) vale para mapa e lista.
- **Chamado:** problema, local, situação publicada, protocolo, datas e prazo, nessa ordem. "Salvar chamado" e "Acessar atendimento oficial" são ações distintas, sem rolagem para a segunda. Com ponto publicado, o mapa ocupa o topo (até atrás da barra de status), com voltar, título e compartilhar flutuando sobre ele, e os dados vêm numa folha de cantos superiores arredondados que sobrepõe o mapa; sem ponto, a tela começa nos dados com o cabeçalho normal.
- **Perfil:** foto editável, nome, e-mail, atalho de salvos, CEP residencial e menu com Avisos, Preferências, Canais do 1746, Ajuda, Sobre e Conta. “Solicitar serviço” é um botão separado abaixo do menu e abre o WhatsApp oficial. Os chamados salvos ficam só na aba Salvos. Ações de sair e apagar a conta ficam em `AccountScreen`.
- **Telas de apoio:** `AccountScreen` concentra conta e privacidade; qualquer tela que passe de uma pergunta principal deve ser dividida assim, exceto o mapa.

**Linguagem.** O público são moradores do Rio, de todas as idades e escolaridades. Texto em português simples, sem jargão (SLA, recorte, equipamento, município, GPS...). Glossário, mensagens padrão e checklist de revisão em `../docs/ux-writing.md`; o teste `tests/ux-writing.test.cjs` bloqueia os termos proibidos.

**Diretriz de carga cognitiva.** Cada tela tem uma tarefa principal; conteúdos e ações são priorizados, o resto fica atrás de revelação progressiva ou vai para outra tela. Não sacrificar acessibilidade, descoberta nem eficiência de navegação só por minimalismo. Antes de mudar uma tela, justificar os elementos principais e apontar as fontes de sobrecarga; o estado atual está em `../docs/ux-justificativa-telas.md`.

Teste em cada tela: *onde estou? o que posso fazer aqui? para onde vou depois?* Rótulos de tarefa ("Salvar chamado"), nunca slogans.

## Cores

Papéis separados de marca, texto, navegação, seleção e estado. Valores claros e escuros em `theme/colors.ts`.

- **Ação** — `primary`/`accent` `#16576C` no claro e `#79CBD5` no escuro. Use `onAccent` sobre ação preenchida, `primary` para controles ativos e `onSurfaceBrand` para a assinatura visual.
- **Aparência** — acompanha o sistema. A base clara é neutra com superfícies brancas. No escuro, a base é um grafite levemente azulado, não preto: a profundidade vai de `#14171B` no rebaixo, `#1A1E23` no fundo, a `#3A4149` nas superfícies flutuantes. Os estados usam pares semânticos próprios, com texto ou símbolo para comunicar a diferença.
- **Marca:** `brandYellow` `#F4B400` só em logotipo e detalhes pontuais; nunca como botão amplo nem como estado `attention`.
- **Conteúdo:** `ink`, `muted`, `subtle`; fundos tonais em camadas `surfaceRecessed` (côncavo), `canvas` (nível 0), `surface` (+1), `surfaceRaised` (+2), `surfaceFloating` (+3) e `surfaceSubdued` (desabilitado/neutro); divisores suaves `dividerSubtle`. Bordas `borderActive`/`risk` ficam restritas a foco de acessibilidade, erro de validação e conectores gráficos.
- **Estados:** `risk`, `attention`, `completed`, `info` (cada um com `…Surface`). Em andamento usa `primary`; aberto usa `info`. Cor acompanha o texto e nunca substitui a situação do servidor. Recebida/pendente é neutro, não risco.
- **Categorias de chamados:** paleta derivada da marca em `theme/` (claro/escuro), sem cores Tailwind/Material.
- **Logotipo:** grafia **Fiscaliza aí**; `AppBrandGlyph` preserva as duas cores do símbolo, sem `tintColor`.

## Tipografia

Instrument Sans local (`useFonts` em `app/_layout.tsx`), pesos 400/500/600; 700 só em `display`, se existir. Não existem 800/900. `AppText` escolhe o arquivo por `fontForWeight`.

| Token | Uso |
| --- | --- |
| `screenTitle` | título de tela |
| `sectionTitle` | seção e título de cartão |
| `body` | texto corrido |
| `label` | ações e rótulos, em caixa normal |
| `meta` | local, data, tipo, situação |
| `protocol` | identificadores, `tabular-nums` |
| `caption` | ajuda e complemento |

Sem CAIXA ALTA espaçada. Preserve o escalonamento de texto do sistema.

## Layout, formas e elevação

- **Ícones:** priorize rótulos claros. Em listas e seções, omita o ícone quando ele apenas repetir o título. Preserve ícones que comunicam estado ou indicam uma ação, como voltar, buscar, limpar e abrir um item. Controles sem texto precisam de um rótulo acessível.

- **Ordem de leitura:** abrir com a informação ou ação que realiza a tarefa principal. Em detalhes de chamados, a sequência é problema, local, situação, prazo, protocolo e histórico. O rodapé fixo do detalhe tem Salvar chamado como ação principal e o portal do 1746 ao lado, como secundária. Em Agir, iniciar pela escolha da tarefa; exibir canais e opções auxiliares no fluxo correspondente.
- **Escolhas e áreas seguras:** opções curtas de igual importância usam seletor compacto se couberem. Em espaço estreito ou com texto ampliado, usar linhas em coluna com estado selecionado explícito. Margens e conteúdo devem respeitar a área segura e manter ações acessíveis com teclado e navegação por leitor de tela.
- **Profundidade:** usar uma única superfície elevada por plano funcional. Dentro de um painel, separar o cabeçalho, os resultados e as ações com alinhamento e espaço. Para erros, mostrar a falha perto da região afetada, manter resultados prévios quando disponíveis e oferecer uma ação de recuperação.


- `AppScreen`: largura fluida até 760, áreas seguras. Ritmo de 4 (`spacing`): `contentPadding = lg`, `gutter = md`, `rowGap = sm`, `sectionGap = xl`. Acima de 1100 há navegação lateral e conteúdo até 1200.
- **Raios** (`layout.radius`): formato pill, sem squircle. Botões, botões flutuantes, chips, campos de uma linha, barras (busca, abas, resumo do mapa), avatares e indicadores usam cantos totalmente arredondados (`xs`, `sm`, `compact`, `control`, `avatar`, `button`, `pill`). Blocos de várias linhas (cartões, painéis, avisos e campo de texto longo) usam `card`/`panel` 24, o maior raio que não corta o conteúdo nas pontas; folhas usam `sheet` 28 nos cantos superiores.
- **Ícones** (`layout.iconSize`): `sm 16`, `md 20`, `lg 24`.
- **Elevação e Iluminação Direcional** (`theme/elevation.ts`): cinco níveis via `boxShadow` nativo (`none`, `recessed`, `subtle`, `raised`, `floating`) sensíveis ao tema claro/escuro. Superfícies elevadas recebem highlight superior interno (`inset 0 1px 0`) + sombra de contato + sombra ambiente; superfícies côncavas (`recessed`) recebem sombra interna superior + highlight inferior. Contraste tonal e sombras multicamadas substituem bordas estruturais de `1px`. Texto sobre foto usa gradiente funcional de contraste.
- Alvos de toque de pelo menos 48. Nunca animação `entering` em `Marker`; movimento reduzido torna transições imediatas.

## Componentes

Cada componente tem variantes fechadas e estados acessíveis.

- `AppButton`: `primary` (cor de ação, `subtle`), `secondary` (`surface` + `subtle`, sem borda), `quiet` (transparente, plano), `destructive` (`risk`, `subtle`). Altura mínima 54; um botão primário por tela; carregamento e bloqueio declarados; confirmação visual só após a resposta da API.
- `AppInput`: placeholder no lugar de rótulo persistente, altura mínima 56, poço côncavo (`surfaceRecessed` + `recessed`, sem borda em repouso); foco aplica `borderWidth.focus` (`borderActive`); erro usa `risk` com mensagem anunciada; preserva texto em falhas.
- `AppHeader`: faixa `headerBand` (petróleo `#16576C` no claro, `#2B6676` no escuro, nunca o ciano de ação) até atrás da barra de status, com ícones claros nela; título e controles circulares flutuando sobre a faixa. A folha começa com dois cantos côncavos sobrepostos ao conteúdo, sem ocupar altura: o primeiro item fica a `contentPadding` (20) da faixa e, ao rolar, passa por baixo dos cantos. Ícones interativos exigem nome acessível.
- `AppTabBar` usa superfície flutuante e seleção em azul-petróleo no claro ou ciano no escuro. A barra fica fora da lista de resultados em tela cheia e das rotas internas.
- Em Explorar, o mapa mantém um atalho de resultados e uma prévia de marcador. O atalho fica centralizado acima da barra de abas, mostra o total de chamados da área pesquisada (ou o estado da busca) e some enquanto uma prévia ou grupo está aberto. Ele abre uma lista virtualizada em tela cheia com os mesmos filtros, ações de salvar e localizar, e retorno ao mesmo recorte do mapa.
- “Buscar nesta área” e o aviso de carregamento ficam centralizados logo abaixo da fileira de filtros, que nunca se desloca quando eles aparecem ou somem. Os chips da fileira têm a mesma sombra flutuante dos demais controles do mapa, sem recorte da área de rolagem. Esses controles usam a mesma superfície flutuante dos controles laterais, quando a pessoa muda o enquadramento ou os resultados atuais deixam o mapa vazio. O botão usa os limites medidos do mapa para recortar a consulta e a lista. A lista mantém o recorte aplicado enquanto a pessoa explora o mapa. Diferencie área vazia, falta de conexão e falha de carregamento. Os controles da direita sobem quando um cartão ou painel é aberto.
- `SideMenu`/`AppDrawer`: destinos reais, sem pontuação fictícia nem selo institucional; o botão de menu existe em todas as abas principais e é sempre o mesmo `MenuButton` (ícone `menu`, ou o avatar com conta), no mapa e nos cabeçalhos.
- `DetailSheet`, `AppBottomSheetModal`: espaçamento declarado no `BottomSheetView` (`paddingHorizontal: contentPadding`, `paddingTop: md`, `paddingBottom: max(insets.bottom + md, xxl)`).
- Confirmações e avisos que precisam de uma resposta usam `AppConfirmationSheet`. O painel cresce até 85% da altura disponível, mantém as ações no rodapé e permite rolar mensagens longas acima delas. Use verbos específicos, como “Apagar salvos” e “Sair em todos”.
- Base compartilhada: `IconButton`, `Chip` (tonal claro em repouso, escuro elevado quando selecionado), `StatusBadge`, `IconTile`, `ListRow`/`InsetGroup`, `Surface` (camada tonal elevada com `clipContent` opcional, proibido aninhar), `SectionHeader`, `ScreenState` (carregando, erro com nova tentativa, vazio com ação) e `CallSummary` (miolo único do chamado, usado na lista e no sheet). Telas antigas ainda têm blocos próprios que devem migrar para esses componentes.

Estados remotos: toda leitura tem carregando, erro recuperável, vazio e conteúdo; falha de atualização preserva o conteúdo anterior.

## Do / Don't

**Do:** usar tokens de `theme/` e componentes compartilhados antes de criar variações; mostrar situação textual e a próxima ação; informar origem e período dos dados; testar conteúdo longo, erro, vazio, fonte ampliada, claro e escuro.

**Don't:** valores literais fora de `theme/`; bordas estruturais de `1px` para dividir layout (use contraste tonal e elevação; bordas ficam restritas a foco, erro e conectores); card dentro de card; ranking competitivo; slogans ou vínculo institucional fictício; confundir encerramento administrativo com resolução; fotografia genérica como evidência; afirmar revisão visual, teste nativo ou desempenho sem evidência específica.

## Camadas e fichas cadastrais

Equipamentos usam ficha sem foto genérica: categoria, nome oficial ou aviso de ausência, endereço, contatos, funcionamento informado e proveniência. Sem apoio, avaliação ou status de atendimento. Polígonos de espaços públicos ficam no detalhe; o marcador derivado não indica entrada. Contagens são cadastros com bairro confirmado e não sugerem capacidade ou qualidade; faltando publicação, mostrar "indisponível" e não zero.

No mapa, cada chamado com categoria aparece como um pin branco nos dois temas, com sombra curta (mais densa no mapa escuro) para dar relevo, e um círculo interno na cor da categoria. O ícone representa a categoria geral (`resolveServiceCategoryTheme`) e o pin aumenta ao selecionar um chamado. Os símbolos são imagens registradas no Mapbox. Grupos continuam como círculos com contagem, só a partir de 6 chamados: grupos menores voltam a ser pinos, mesmo encostados. Chamados no mesmo ponto exato ficam num círculo com a contagem, porque pinos empilhados não poderiam ser tocados. Chamados cujo tipo ainda é desconhecido aparecem como pontos simples. O afastamento máximo mostra o município inteiro (`useMunicipalityMapBounds`). O mapa vai até o topo e o estilo acompanha o tema do app.

No mapa, o raio ativo aparece em metros com contorno tracejado. O ponto azul com borda branca é só a última captura do aparelho, com horário e precisão; lugares salvos têm centro próprio.

## Apresentação inicial e estados vazios

A apresentação inicial aparece uma vez por aparelho, com "Pular" sempre visível, e tem três telas: para que serve (exemplo ilustrado com os elementos do mapa, sem foto), como funciona (Encontre, Acompanhe, Peça, com os limites: o app não é da Prefeitura, não envia pedidos, e encerrado não quer dizer resolvido) e onde olhar primeiro (perto de mim, um bairro ou a cidade toda). A área escolhida vale só para aquela abertura; nas seguintes o mapa abre no Rio de Janeiro inteiro. Sem permissão de localização, a tela continua aberta e oferece as outras opções. Revista pela Ajuda, mostra só as duas primeiras telas. A permissão de notificação nunca é pedida na apresentação: depois do primeiro chamado salvo sem conta, um painel único explica o que a conta acrescenta (avisos e salvos em outro aparelho) e leva ao cadastro, que termina na tela de Avisos. Estados vazios usam o ícone da tarefa, texto curto e uma ação quando houver um próximo passo. Sem resultado: ação "Acessar atendimento oficial" e o aviso de que ausência aqui não prova ausência de chamado no 1746.
