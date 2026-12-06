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
| **Cobertura e qualidade dos dados** | [Auditoria geral de coordenadas](auditoria-coordenadas-2025-09-21_2026-09-20.json), [auditoria anual de zeladoria](auditoria-zeladoria-2025-09-21_2026-09-20.json), [amostra semanal de zeladoria](auditoria-zeladoria-2026-09-14_2026-09-20.json) |
| **Validação de backend e aparelho** | [Matriz de verificação](verificacao.md), [testes da API](../../back/test), [CI](../../.github/CI.md), [verificações no Android](../evidencia-ux-android.md) |

## Reproduzir a auditoria anual de zeladoria

Rode na raiz com Node 22.18 ou superior e uma credencial autorizada no BigQuery. O primeiro comando estima o volume. O segundo executa a consulta e grava o relatório em `docs/artigo/`.

```powershell
node back/scripts/auditoria-zeladoria.mjs 2025-09-21 2026-09-20
node back/scripts/auditoria-zeladoria.mjs 2025-09-21 2026-09-20 --run
```

A extração de 05/12/2026 selecionou 695.794 registros da fonte pública. A consulta agrega linhas com `COUNT(*)` e o relatório não contém a contagem de protocolos distintos. O retângulo de importação testa a plausibilidade dos pontos, e o vínculo com o bairro usa o cadastro de referência do Data.Rio. Setembro de 2025 e setembro de 2026 são meses parciais nesta janela.

Para reproduzir as Figuras 4 e 5, instale `matplotlib` no ambiente Python e use o JSON publicado. O comando gera PNG e SVG com os totais por tipo de serviço e os oito bairros identificados com mais registros no recorte. As contagens por bairro são absolutas, sem ajuste por população ou área.

```powershell
python docs/artigo/gerar-figuras.py docs/artigo/auditoria-zeladoria-2025-09-21_2026-09-20.json .validation/figuras-artigo
```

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
