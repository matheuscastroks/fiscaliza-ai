# Reprodução e leitura dos indicadores

## Dados e figuras do período

Os dados agregados incluem os **1.449.491 registros** da Central 1746/Data.Rio nas partições de **21/09/2025 a 20/09/2026**, inclusive. A análise aplica dois critérios de seleção ao mesmo conjunto. O JSON contém a consulta BigQuery e a identificação da regra aplicada. As figuras territoriais usam a malha de bairros do SIURB/IPP. [Dados agregados do período](dados/auditoria-reexecutada.json) · [Metodologia](../metodologia.md)

Na raiz do repositório, com as dependências do backend instaladas, execute `node docs/artigo/v2/consolidar.mjs` para gerar as tabelas e figuras a partir dos dados do período e dos resultados das consultas. Para a Figura 4, execute `python docs/artigo/v2/gerar-mapa.py` com Matplotlib. A figura mostra a proporção de coordenadas plausíveis por bairro antes das restrições de exposição. O gráfico comparativo mede posições publicáveis e a cobertura adicional da lista. As figuras estão disponíveis em SVG e PNG a 300 dpi.

## Projeção anual para avaliação funcional

A [consulta SQL](dados/extracao-funcional.sql) minimiza os dados na fonte. Ela gera um identificador numérico sem correspondência persistida com o protocolo original e mantém apenas a data civil de abertura e encerramento. Logradouro e justificativa originais ficam fora da projeção. A lista de pares autorizados na consulta limita quais posições podem ser disponibilizadas, arredondadas a três casas decimais. Para os subtipos protegidos, a fonte informa somente a classe da coordenada. A presença de bairro é verificada pelos dados cadastrais.

A avaliação usou o aplicativo e a API do commit `f1d77d57ae47a64dae06fe247ba12a38506eea9f`. Os 184 pares selecionados seguem a regra de classificação descrita na [metodologia](../metodologia.md). No aplicativo, Explorar segue o recorte temático, enquanto a consulta de um identificador conhecido pode recuperar chamados de outros temas.

As classes da posição original são plausível, ausente (ao menos um componente nulo após conversão) e inválida (par presente fora dos limites). Para testar a ocultação na API e no cliente, o carregador insere uma posição de controle fixa nos casos sensíveis com posição plausível na fonte e textos fictícios nos campos protegidos. O teste usa registros reais com campos minimizados e controles deliberadamente fictícios. Identificadores substitutos exercitam a busca exata, sem demonstrar equivalência com o protocolo oficial. A aproximação das posições conserva a lógica de contagem, mas pode modificar limites visuais, coincidências, agrupamentos e o comportamento de filtros por área em casos de borda.

O SQL serve para reprodução da avaliação, e o carregador usa a conversão de dados do importador da aplicação. O índice espacial da API prescreve a máscara e os tipos consultáveis em condições normais. A categoria preservada nesta projeção permite verificar a distribuição das categorias por par. Todos os resultados publicados são agregados. O cruzamento categoria × par omite frequências inferiores a cinco e mantém a soma em uma linha agregada.

Use Node 24, o PostgreSQL descartável e uma credencial de leitura do BigQuery. A variável de conexão precisa apontar para `127.0.0.1` e o banco `fiscaliza_artigo`. Confira a estimativa antes de passar o teto em bytes.

```powershell
npm run migrate --prefix back
node back/dist/back/src/siurb-cli.js 18
node docs/artigo/v2/carregar-base.mjs
node docs/artigo/v2/carregar-base.mjs 500000000
# Em outro terminal, mantenha a API local rodando.
node docs/artigo/v2/iniciar-api.mjs
# Com a API rodando, execute estes dois comandos.
node docs/artigo/v2/verificar-api.mjs
node docs/artigo/v2/consolidar.mjs
```

`DATABASE_URL` e `ARTIGO_DATABASE_URL` devem apontar para o mesmo banco isolado. O serviço HTTP deve escutar só no loopback e `ARTIGO_API_URL` deve apontar para seu prefixo `/api/`. Ao abrir o app Expo, configure `EXPO_PUBLIC_API_URL` com a mesma instância. No Android conectado via USB, redirecione a porta para a máquina. A camada SIURB utilizada pela API é a camada oficial 18. Nesta execução, o importador aceitou as 167 geometrias oficiais. A malha simplificada arquivada para as figuras não entrou na API, pois uma de suas geometrias (Caju) foi rejeitada pela validação usual.

## Conferência da cobertura

Para comparar mapa e lista use os mesmos filtros, sem recortar artificialmente a lista pela área visível. A amostra intencional de bairros contrasta as proporções de coordenadas publicáveis. `locatedTotal` é a quantidade que pode receber pontos sob o filtro. Cada célula espacial informa quantos registros reúne. A soma dessas quantidades deve coincidir com `visibleTotal` no enquadramento usado. O mapa pode agrupar mais de um registro em um único símbolo. A lista divulga `total` e segue por cursor, sem exigir uma contagem nova a cada página. O procedimento percorre as páginas dos quatro bairros e verifica repetições. A lista da cidade é verificada pelo total e por uma continuação, sem percorrer todas as páginas.

O período do artigo é definido pelo campo `data_particao`. O filtro de intervalo nas telas e na API opera sobre a **data de abertura**. A comparação de cobertura usa todos os estados administrativos do recorte. A avaliação ocorreu em ambiente controlado, sem participação de moradores.

Para verificar as consultas no Android, abra Explorar em cada um dos quatro bairros e anote as contagens do mapa e da lista. Use o detalhamento territorial para filtrar bairro e data e incluir todas as situações. Abra a lista e confirme a referência ao bairro. Em seguida, busque o identificador local de um registro protegido com bairro, abra a ficha, salve o chamado e confira o item em Salvos. Obtenha o identificador na mesma base consultada pelo aplicativo.

No ensaio complementar, `node docs/artigo/v2/iniciar-api.mjs --prazo-ampliado` serviu o mesmo código e banco com prazo SQL de 90 segundos, na porta 43137. Foram consultados a lista municipal (`limit=1`, cujo total inclui todos os registros), o mapa com o enquadramento `viewNorth=-22.69&viewSouth=-23.16&viewEast=-43.09&viewWest=-43.81` e o catálogo `/api/rio1746/filters`. Compare a soma das células com `visibleTotal` e a seleção de subtipos com os quatro itens protegidos. A ampliação do prazo se restringiu ao ensaio complementar. [Resultado](evidencias/api-cidade-prazo-ampliado.json)
