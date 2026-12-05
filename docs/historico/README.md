# Histórico de Planejamento e Evidências — Fiscaliza aí

Aqui ficam os planos, relatórios e resultados de cada fase. Para saber como o app funciona hoje, comece pelo [documento de produto](../../PRODUCT.md) e pela [documentação atual](../). As regras de trabalho estão em [AGENTS.md](../../AGENTS.md).

## Documentação vigente (fora do histórico)

- [Arquitetura técnica](../arquitetura.md) e [Decisões de engenharia](../decisoes.md)
- [Fontes de dados oficiais e limites](../fontes-de-dados.md)
- [Justificativa de UX por tela](../ux-justificativa-telas.md) e [Guia de UX Writing](../ux-writing.md)
- [Pendências abertas (backlog)](../backlog/pendencias.md) e [Proposta de lista paginada](../backlog/proposta-lista-chamados.md)
- [Referências e evidências para publicação](../artigo/README.md)

## Registro da revisão geral (novembro de 2026)

- **Evidências por fase:** [Fase 0 — produção](evidencias/2026-11-13-fase0-producao.md), [Fase 1 — privacidade e legado](evidencias/2026-11-13-fase1-privacidade.md), [Fase 2 — backend](evidencias/2026-11-13-fase2-backend.md), [Fase 3 — app](evidencias/2026-11-13-fase3-app-robustez.md), [Fase 4 — interface no aparelho](evidencias/2026-11-13-fase4-interface-s22.md).
- **Quadros e revisões:** [37 — plano de melhorias](planos/37-plano-melhorias-frontend.md), [40 — quadro final](planos/40-quadro-final-plano.md), [41 — revisão de backend e infra](planos/41-revisao-backend-infra.md), [42 — revisão geral e pendências](planos/42-revisao-geral-pendencias.md), [44 — revisão do Dependabot](planos/44-revisao-dependabot.md).

## Decisões históricas de referência

| Documento | Assunto |
| --- | --- |
| [12](planos/12-municipio-por-cep.md) | Município vinculado à conta por CEP |
| [14](planos/14-consolidacao-territorial.md) | Consolidação territorial (bairros, equipamentos) |
| [17](planos/17-identidade-referencia.md) | Identidade visual de referência |
| [18](planos/18-desktop-alinhado.md) | Desktop alinhado ao móvel |
| [19](planos/19-onboarding-ilustrado.md) | Onboarding ilustrado |
| [36](planos/36-contas-sem-administracao.md) | Contas sem papéis de administração |
| [Desempenho do mapa](planos/map-performance.md) | Experimento reproduzível de abertura do mapa |
| [Dados dinâmicos](planos/dynamic-data-performance.md) | Avaliação de dados dinâmicos |

## Mudanças que ainda explicam o código

- [Migração para Mapbox](implementacao/2026-11-01-migracao-mapbox.md) — por que o mapa passou da WebView para camadas nativas.
- [Separação entre app e API](implementacao/2026-11-04-migracao-front-back.md) — como se chegou a `front/`, `back/` e `shared/`.

As [especificações](especificacoes/), os [relatórios](relatorios/) e as [evidências](evidencias/) mantêm as decisões, medições e verificações das outras entregas.

Para entender por que as antigas funções de participação e a seção Serviços Públicos saíram do app, consulte as [decisões de engenharia](../decisoes.md#5-funcionalidades-removidas).
