# Reprodução e leitura dos indicadores

## Auditoria definitiva

O agregado de 06/12/2026 é recuperável no Git e contém a consulta, o identificador do trabalho BigQuery e o vínculo com a regra aplicada. A execução foi concluída às 05:25 UTC, com 166.570.265 bytes processados. A versão individual dessa extração não foi localizada. Os backups do aplicativo constituem bases operacionais e não documentam um snapshot equivalente da janela anual.

Na raiz do repositório, com as dependências do backend instaladas, execute `node docs/artigo/v2/consolidar.mjs`. O script deriva os CSV da extração publicada e gera SVG e PNG a 300 dpi. Para a Figura 4, execute `python docs/artigo/v2/gerar-mapa.py` com Matplotlib. Ela utiliza a malha arquivada e a mesma técnica do [procedimento original](../gerar-figuras-definitivas.py), com os agregados da reexecução. O mapa tem como variável a proporção de pontos plausíveis antes das restrições. O gráfico comparativo mede posições publicáveis e a cobertura adicional da lista.

## Projeção anual para avaliação funcional

A consulta SQL executa a minimização na fonte. A revisão automática de execução rejeitou a primeira proposta, que incluía campos de origem potencialmente sensíveis. A consulta executada gera um identificador numérico sem correspondência persistida com o protocolo original e mantém apenas a data civil de abertura e encerramento. Logradouro e justificativa originais ficam fora da projeção. Somente pares publicáveis conhecidos da auditoria definitiva podem fornecer posições, arredondadas a três casas decimais. Para os subtipos protegidos, a fonte informa somente a classe da coordenada. A presença de bairro é verificada pelos dados cadastrais.

A API e o aplicativo foram executados a partir de `f1d77d57ae47a64dae06fe247ba12a38506eea9f`. A regra compartilhada tem o mesmo SHA-256 registrado na primeira auditoria. Os 184 pares selecionados no agregado original foram reavaliados com o código atual, sem divergências de inclusão ou de exposição. No aplicativo, o recorte normal de Explorar e a consulta de um identificador conhecido têm finalidades distintas. A segunda pode recuperar chamados de temas fora do recorte.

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

O período empírico é imposto na fonte por `data_particao`. O filtro de intervalo nas telas e na API opera sobre a **data de abertura**. O procedimento registra o total com e sem esse segundo filtro para evidenciar diferenças entre os dois conceitos. A configuração padrão do aplicativo mostra chamados em aberto. A comparação anual considera todas as situações administrativas disponíveis. A testagem controlada do aplicativo independe de avaliação com moradores.

Para repetir a inspeção no Android, abra Explorar em cada um dos quatro bairros e anote a contagem informada pelo mapa e pela lista. Use os parâmetros de bairro e data do detalhamento territorial para selecionar explicitamente todas as situações. Abra a lista e confirme que a referência ao bairro foi mantida. Em seguida, busque um identificador local de um registro protegido com bairro, abra a ficha, salve-a e confira o resultado na tela de Salvos. Os identificadores são atribuídos durante a leitura e podem mudar entre execuções. Se a tela estiver vinculada a outra API, valide a conexão antes de registrar a evidência.

No ensaio complementar, `node docs/artigo/v2/iniciar-api.mjs --prazo-ampliado` serviu o mesmo código e banco com prazo SQL de 90 segundos, na porta 43137. Foram consultados a lista municipal (`limit=1`, cujo total inclui todos os registros), o mapa com o enquadramento `viewNorth=-22.69&viewSouth=-23.16&viewEast=-43.09&viewWest=-43.81` e o catálogo `/api/rio1746/filters`. Compare a soma das células com `visibleTotal` e a seleção de subtipos com os quatro itens protegidos. A ampliação do prazo se restringiu ao ensaio complementar. [Resultado](evidencias/api-cidade-prazo-ampliado.json)
