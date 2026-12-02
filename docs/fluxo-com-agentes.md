# Fluxo de trabalho com agentes

Use uma ficha na conversa, issue ou PR e mantenha ali as decisões e os resultados. Um agente conduz a mudança do levantamento à verificação final. Em ajustes pequenos e reversíveis, o pedido e uma verificação objetiva costumam bastar. Peça uma revisão independente quando houver impacto em autorização, privacidade, dados persistidos, migrações, rotinas agendadas ou operação de produção.

## Da ideia ao deploy

O brainstorming é um espaço para explorar ideias e alternativas livremente. Quando uma direção for escolhida para implementação, passe ao alinhamento funcional.

1. **Alinhe o comportamento com o usuário.** Leia o [PRODUCT.md](../PRODUCT.md), as decisões registradas e o código. Identifique quem é afetado e o que já está definido. Pergunte sobre as decisões em aberto que mudam o resultado, começando pelas de maior impacto. Use cenários concretos de sucesso e falha. Por exemplo, “se eu desligar os avisos neste celular, o outro continua recebendo?”. Faça outra rodada de perguntas quando uma resposta revelar uma decisão nova. Se o pedido já trouxer o comportamento e a verificação, aproveite esse alinhamento.
2. **Registre o aceite antes de implementar.** Use a ficha para registrar o que foi acordado, o que precisa ser preservado e como verificar cada comportamento relevante. Resolva com o usuário as decisões em aberto antes de implementar a parte afetada. Se surgir uma decisão de produto durante o trabalho, alinhe-a e atualize a mesma ficha. Em mudanças de interface, registre as rotas e os estados relevantes, mantenha a referência do estado atual separada da proposta e confirme o desenho aprovado no Penpot ou na ferramenta combinada antes de alterar o código.
3. **Implemente e teste.** Preserve os contratos e o trabalho existente. Para um bug, reproduza o comportamento e adicione um teste de regressão quando a suíte ainda não o cobre. Use PostgreSQL descartável para validar consultas, persistência e migrações. No Expo, rode testes, typecheck e lint. Para comportamento nativo, confira o fluxo em Android e registre essa evidência separadamente da validação web e do código.
4. **Revise o diff contra a ficha.** Quando o risco exigir uma segunda leitura, entregue ao revisor a ficha, o diff e as verificações executadas. Peça cenários concretos que ainda podem falhar. Confira dados existentes, autorização, operações repetidas, concorrência e recuperação conforme o escopo. O agente responsável resolve os achados relevantes e repete os checks afetados.
5. **Publique e confirme.** Acompanhe o CI do SHA publicado pelo [fluxo do GitHub Actions](../.github/README.md). Com autorização de produção, use a imagem desse SHA e siga o [runbook de deploy](../deploy/README.md) para backup, migrações e recuperação, conforme a mudança. Confirme a imagem em execução, o HTTP 200 do endpoint público de saúde e o estado e os logs do agendador quando o backend for publicado.

CI aprovado, serviço saudável e rotina automática concluída são verificações diferentes. Se a mudança afeta um job, confirme a primeira execução após o deploy pelo histórico e pelos logs. Registre o estado e a cobertura quando houver. Se ainda não rodou, indique a pendência e o horário previsto.

## Ficha curta

```text
Problema e quem é afetado:
Aceite (comportamentos acordados e o que preservar):
Verificação (como comprovar e em qual ambiente):
```

Ao fechar a tarefa, acrescente os checks executados, os resultados e o que ficou pendente na mesma ficha. Inclua links para o CI e para a evidência pertinente.

## Exemplo da fila de avisos do 1746

```text
Problema e quem é afetado:
Um aviso com falha pode atrasar os demais avisos dos moradores que
acompanham chamados.

Aceite:
O limite conta só avisos pendentes. Se um envio falhar, os próximos
lotes avançam e o aviso pode ser tentado outra vez após reiniciar.
Avisos já confirmados ficam fora da fila.

Verificação:
Reproduzir com PostgreSQL descartável e simular o serviço de push.
Rodar a suíte do backend e acompanhar o CI.
Em produção, confirmar a migração, o estado da API e do agendador
e o resultado da primeira rodada automática do 1746.
```
