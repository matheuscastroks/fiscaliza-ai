# Referências e Evidências para Publicação

Ao escrever sobre o Fiscaliza aí, use este índice para encontrar a fonte de cada afirmação e saber como o resultado foi verificado.

## 1. Mapa de Fontes por Tópico

| Tópico | Documentos primários no repositório |
| --- | --- |
| **Propósito, pilares e escopo do produto** | [PRODUCT.md](../../PRODUCT.md) |
| **Arquitetura técnica e fluxo de dados** | [arquitetura.md](../arquitetura.md), [decisoes.md](../decisoes.md) |
| **Integração 1746/DATA.RIO e SIURB/IPP** | [fontes-de-dados.md](../fontes-de-dados.md), [rio1746-diagnostico.md](../integracoes/rio1746-diagnostico.md) |
| **Sistema visual, UX e linguagem simples** | [front/DESIGN.md](../../front/DESIGN.md), [ux-justificativa-telas.md](../ux-justificativa-telas.md), [ux-writing.md](../ux-writing.md) |
| **Cobertura espacial do mapa e paginação** | [Arquitetura da API](../arquitetura.md), [classificação de zeladoria](../classificacao-zeladoria.md) |
| **Cobertura e qualidade dos dados** | [Auditoria de coordenadas](auditoria-coordenadas-2025-09-21_2026-09-20.json), [amostra semanal de zeladoria](auditoria-zeladoria-2026-09-14_2026-09-20.json) |
| **Validação de backend e aparelho** | [Testes da API](../../back/test), [CI](../../.github/CI.md), [verificações no Android](../evidencia-ux-android.md) |

## 2. Separação de Níveis de Evidência

Ao citar resultados deste repositório, mantenha a distinção explícita entre:
- **Código / testes automatizados:** executados via Node (`node --test`), Jest + React Native Testing Library, TypeScript (`tsc --noEmit`) e `expo lint`.
- **Banco local isolado:** testes de integração Fastify + PostgreSQL 17 em banco terminado em `_test`.
- **Dispositivo físico Android:** [verificações manuais no Samsung](../evidencia-ux-android.md).
- **Produção:** registre a versão avaliada e os resultados das [checagens de operação](../../deploy/README.md).

Não atribua ganhos de desempenho, métricas de usabilidade com moradores ou funcionamento em produção sem registro correspondente nesses documentos.

## 3. Cuidados Pré-Publicação

- **Capturas de tela:** nunca publique capturas armazenadas localmente em `.validation/` sem revisar e ocultar eventuais notificações ou dados pessoais do aparelho.
- **Atribuição de dados públicos:** ao exibir mapas ou estatísticas do SIURB/IPP, cite a fonte oficial (*Instituto Pereira Passos / Prefeitura da Cidade do Rio de Janeiro — CC BY 4.0*) e, para demandas urbanas, *Central 1746 / DATA.RIO*.
