# Correções de regressões do backend

O plano reúne cinco falhas observadas no backend. Para cada caso, o teste deve reproduzir o problema antes da correção e confirmar o comportamento esperado depois.

**Escopo aprovado:** fila de avisos, revisita do 1746, retomada do SIURB, monitoramento de sincronização parcial e idempotência nos limites. Implementação nesta sessão, sem deploy.

**Arquitetura:** manter Fastify/Drizzle e os contratos públicos. Persistir datas de tentativa de aviso e de consulta dos chamados para alternar lotes; agendar cada camada SIURB separadamente. Adicionar uma migração nova, sem modificar migrações aplicadas.

## Tarefas e evidências

- [x] Avisos (`notifications.ts`, `schema.ts`, `0023_fair_background_batches.sql`, `backend-regressions.test.ts`): selecionar pendentes antes do limite; rotacionar tentativas falhas. Testes de lote menor que a fila, normalização de estado, falha e repetição sem duplicatas.
- [x] Revisita (`rio1746/sync.ts`, `rio1746/importer.ts`, `schema.ts`, migração nova, `backend-regressions.test.ts`): priorizar consultas nunca realizadas/mais antigas, marcar somente lotes consultados por completo. Testes de avanço após reconectar ao banco, conteúdo igual, registros ausentes na fonte e orçamento insuficiente.
- [x] SIURB (`scheduler.ts`, `backend-regressions.test.ts`): uma tarefa por fonte, bairros antes dos equipamentos; retomar apenas camadas pendentes após reinício.
- [x] Monitoramento (`scheduler.ts`, `scheduler.test.ts`, `backend-regressions.test.ts`): propagar o resultado do 1746 e sinalizar cobertura parcial/desconhecida como falha ao monitor. Um único ping por rodada impede que tarefas posteriores ocultem falhas. Testes também cobrem sucesso completo e rodada sem tarefas.
- [x] Limites (`saved-calls.ts`, `notifications.ts`, `backend-regressions.test.ts`): reconhecer vínculos existentes antes de rejeitar novas inclusões; testes conferem timestamps, limite, autorização e preservação de aviso pendente.

## Processo

Para cada tarefa: escrever regressão, executar contra o código anterior, corrigir e repetir o teste. Usar PostgreSQL isolado `fiscaliza_regression_test`; BigQuery e Expo substituídos apenas na fronteira HTTP/SDK. Ao final, executar `npm test --prefix back`, `npm run typecheck --prefix back`, `npm run lint --prefix back` e revisar o diff. Não usar os bancos dos containers existentes.

## Evidência de execução

- Antes das correções: nove regressões falharam pelas asserções esperadas, com PostgreSQL real.
- Typecheck, lint e `git diff --check` aprovados após as mudanças.
- Primeiro ciclo corrigido: as asserções de comportamento passaram; a limpeza do teste de retomada SIURB tentou excluir suas linhas depois de fechar o pool. A limpeza foi movida para antes do encerramento.
- Primeira suíte completa: 101 aprovados, uma falha em `SIURB publishes complete snapshots only, withdraws missing items and preserves the last good version on failures`. A consulta de diagnóstico confirmou dois registros sintéticos de 2030 que ficaram da limpeza defeituosa durante o ciclo anterior; o teste leu `received_count = 0` desses registros em vez dos 500 recebidos pela execução de 2026.
- Verificação final: `npm test --prefix back`, do zero em `fiscaliza_clean_regression_test`, concluiu com **102 aprovados, zero falhas e zero pulados**, em aproximadamente 4min56s. Inclui dez testes novos, as migrações e as integrações PostgreSQL existentes; BigQuery e Expo permanecem substituídos na fronteira externa.
- A suíte também emite um aviso de depreciação do driver `pg` durante o panorama de bairro, sobre consultas simultâneas no mesmo cliente; esse fluxo não foi alterado nesta tarefa.

## Revisão independente

Revisão estática do diff concluída sem achado acionável. Decisões sobre os limites apontados pelo revisor:

- Entrega exatamente uma vez após queda entre envio e confirmação permanece fora do escopo; a regressão impede repetir estados já confirmados e preserva a retentativa do que falhou.
- Inclusões simultâneas continuam sob a fila por usuário da instância única prevista no projeto; ampliar essa garantia para múltiplas instâncias não integra estes cinco achados.
- Os tetos de 5.000 avisos e 2.000 revisitas por rodada são preservados; a mudança garante rotação persistida, sem prometer esgotar a fila em uma rodada.
- O monitor agrega falhas da rodada atual. Histórico por tarefa entre rodadas distintas exige outro contrato de monitoramento e não foi incluído.
- Não há alegação de desempenho ou de duração dos locks da migração em produção; a verificação usa PostgreSQL isolado com dados de teste.
