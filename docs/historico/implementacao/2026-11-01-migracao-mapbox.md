# Como o mapa passou para o Mapbox

A migração de novembro de 2026 trocou o mapa Leaflet em WebView por um mapa nativo. No mapa antigo, cada marcador gerava elementos DOM/SVG e o tema escuro aplicava filtros CSS. Atualizar o estado da tela a cada movimento da câmera também provocava renderizações durante gestos.

O app passou a usar Mapbox para desenhar pontos e grupos em camadas nativas. A implementação atual recebe células espaciais da API, em vez de baixar todos os chamados para desenhar o mapa. Sem o módulo nativo, como no Expo Go, o app mostra a lista.

O token público do mapa fica em `EXPO_PUBLIC_MAPBOX_ACCESS_TOKEN`. A configuração do build fica em [`front/app.config.js`](../../../front/app.config.js). Para entender a consulta espacial e como medir o tempo de abertura, veja a [arquitetura atual](../../arquitetura.md) e o [experimento de desempenho do mapa](../planos/map-performance.md).
