# 04 — Wireframes, protótipo e sistema visual

O plano descreve como sair dos fluxos já escolhidos para os primeiros desenhos das telas.

**Estado:** planejada. **Entrada:** jornadas e navegação revisadas. **Skills:** `brainstorming` para alternativas; `frontend-design` para direção visual após a definição dos fluxos.

## Checklist de design e revisão

- [ ] Construir wireframes das tarefas essenciais, incluindo estados vazios, erro e recuperação.
- [ ] Comparar direções de interface pelo esforço da tarefa, legibilidade e contexto municipal, não apenas pela aparência.
- [ ] Apresentar protótipo navegável e registrar avaliação em `plan/evidence/04-usabilidade.md`.
- [ ] Especificar tokens e componentes em `plan/specs/interface-design.md`, incluindo estados e comportamento Android/iOS.
- [ ] Aplicar `frontend-design` ao conteúdo específico do Fiscaliza aí. Orientações sobre hero, CSS e hover não devem ser transplantadas para React Native; convenções móveis e acessibilidade prevalecem sobre novidade estética.
- [ ] Revisar com o usuário a especificação visual e os fluxos antes de gerar tarefas de implementação.

**Saída:** protótipo avaliado e especificação revisada. Figma é uma ferramenta opcional; usar as skills já fornecidas pelo plugin caso seja escolhido, sem reinstalá-las.

## Objetivo

Validar compreensão e execução das tarefas antes de consolidar o acabamento visual.

## Sequência

1. Criar wireframes com conteúdo municipal plausível, priorizando hierarquia e navegação para os dois perfis.
2. Prototipar registro, revisão, confirmação, acompanhamento e triagem, incluindo falha de envio e permissão negada.
3. Avaliar tarefas com participantes representativos quando disponíveis. Registrar método, limitações, evidências e revisões; avaliação interna não equivale a teste com usuários.
4. Consolidar identidade visual e componentes depois das correções de fluxo; realizar nova avaliação no protótipo refinado.

## Diretrizes de interface

- Tipografia legível, contraste verificável, informação além da cor, áreas de toque adequadas e suporte a ampliação de texto e leitores de tela.
- Padrões consistentes para botões, campos, mensagens, filtros, indicadores de status e confirmação de ações.
- Sistema visual com tokens de cor, espaçamento e tipografia, estados dos componentes e exemplos de aplicação.
- Textos em português que expliquem consequência, próximo passo e recuperação de erro; permissões devem refletir a finalidade real.
- Mapa acompanhado de alternativa em lista. Nenhuma tarefa essencial deve depender apenas da leitura visual do mapa.
- Fotos e localização com revisão antes do envio; ações que descartem trabalho devem comunicar a consequência.

## Entregáveis e conclusão

Wireframes, protótipo navegável, relatório de avaliação e especificação de componentes/estados. Concluir quando os problemas críticos de compreensão e execução identificados tiverem solução validada ou limitação explicitamente registrada. A escolha da ferramenta de prototipagem deve considerar o acesso disponível, sem tornar um fornecedor requisito do produto.
