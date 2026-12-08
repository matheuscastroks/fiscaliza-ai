# Integração das alterações locais em 08/12/2026

## Aceite

Reunir na `main` o trabalho local e das branches `artigo-cientifico`,
`explorar-filtros` e `revisao-classificacao-1746`, preservando as alterações,
resolvendo os conflitos, validando e enviando ao GitHub. Limpar as branches
incorporadas após confirmar o envio.

## Preservação e resolução

- Alterações sem commit preservadas em `d70b49b`, `47907f1` e `6e495b5`.
- Backup Git completo verificado, guardado localmente em
  `.validation/integracao-20261208/backup-antes-da-integracao.bundle`.
- Índice do artigo reúne o pacote científico e as referências do aplicativo.
- Painel mantém os filtros detalhados e o rodapé fixo com altura medida.
- Documentos de classificação mantêm a revisão local e as referências científicas.
- Revisão independente identificou snapshots offline anteriores à proteção de
  ocorrências sensíveis. A hidratação e a gravação dos Salvos agora ocultam rua,
  coordenadas e justificativa; o cache antigo de consultas é invalidado.
  O teste de regressão falhou antes da correção e passou depois. A segunda
  revisão confirmou o fechamento do achado.

## Verificação local

- App: 23 testes TypeScript, 166 testes Node e 44 testes Jest passaram.
- API: 113 testes passaram, sem testes pulados, com PostgreSQL 17 descartável
  em container separado, banco `fiscaliza_test`, na porta local 55432.
- Tipos e lint do app e da API passaram.
- Automação do repositório: 34 testes passaram.
- Exportação do bundle Android passou.
- Android físico, build de desenvolvimento instalado e bundle integrado via
  Metro: mapa abriu; painel de filtros e Mais filtros abriram; rolagem chegou
  ao tipo de serviço sem cobrir o rodapé; Ver chamados fechou o painel e
  retornou ao mapa. API de teste isolada, sem registros no percurso visual.
  Capturas e hierarquia da tela permanecem em `.validation/integracao-20261208/`.
- Este percurso não substitui a validação de um novo APK de distribuição,
  nem valida todos os fluxos do app. Sem nova validação web ou deploy manual.

O resultado do CI do SHA enviado é registrado separadamente na conversa.
