# Pendências Abertas (Backlog)

Pendências de operação e melhorias em avaliação.

## 1. Ações Operacionais do Mantenedor

- Confirmar a próxima sincronização do 1746. Se a falha de DNS voltar, verificar a resolução de `oauth2.googleapis.com` dentro do agendador. [Última verificação](../artigo/verificacao.md#operação-e-distribuição)
- Distribuir em produção um build Android com o `projectId` do EAS quando houver uma nova versão. O projeto `@couks/fiscaliza-ai` está vinculado ao app e a credencial FCM v1 está associada ao pacote Android. O envio por mudança de situação e a abertura do detalhe pelo aviso foram validados no Samsung com dados sintéticos e API isolada.
- Configurar monitores externos (Healthchecks.io / UptimeRobot) para os pings já emitidos pelo agendador e backup, além de cópia externa periódica de `backups/`.
- Restringir no Google Cloud a chave Android antiga do Firebase e avaliar oportunamente a eventual troca do identificador de pacote (`com.anonymous.fiscalizaai`).

## 2. Melhorias Técnicas Futuras

- **Lista paginada de chamados sem rolagem infinita:** especificação pronta em [proposta-lista-chamados.md](proposta-lista-chamados.md) (ainda não implementada).
- **Refatoração incremental de componentes extensos:** dividir trechos restantes de `OfficialCallDetailsScreen` (controlador) e `useTerritoryView`, e migrar os testes `.cjs` remanescentes que leem código-fonte para testes comportamentais com Jest + RNTL.
- **Avaliação com moradores:** validar textos de interface (`docs/ux-writing.md`), contraste e fluidez em aparelhos Android de entrada com fonte ampliada.
