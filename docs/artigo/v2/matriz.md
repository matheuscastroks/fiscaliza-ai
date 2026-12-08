# Matriz de evidências

| Questão | Procedimento | Resultado observado | Inferência sustentada | Limite |
| --- | --- | --- | --- | --- |
| Como a finalidade altera o recorte? | Comparar as regras na mesma extração, com exemplos de tipo e subtipo | 12 pares e 42.449 registros adicionados. Alvará incluiu 5.026 fiscalizações de ocupação do espaço público | Tipo administrativo e pertinência à zeladoria são critérios distintos | A classificação expressa o escopo da pesquisa e não passou por validação independente |
| Que registros a representação cartográfica deixa de mostrar? | Medir posição plausível, restrições e referência por bairro | 437.529 posições publicáveis. Outros 297.871 registros têm bairro disponível, além de 2.843 sem posição publicável nem bairro | A lista pode recuperar registros com bairro ausentes do mapa. O complemento varia territorialmente | As proporções descrevem dados registrados, sem medir discriminação territorial ou uso pela população |
| Qual o efeito das restrições? | Contabilizar os quatro subtipos e comparar coordenadas plausíveis e publicáveis | 31.131 registros protegidos e 19.779 posições plausíveis retidas | A restrição tem efeito mensurável no mapa, preservando a contagem temática | A redução da exposição direta não estabelece anonimato |
| As consultas do aplicativo respeitam as distinções do estudo? | Exercitar API e interface com projeção anual minimizada, casos protegidos e paginação | 114.284 registros em quatro bairros e 117 páginas, sem repetições. A API representou 66.749 registros no mapa e 47.535 adicionais na lista. Foram verificados quatro subtipos via API e um percurso protegido no Android | A referência por bairro permitiu recuperar os registros ausentes da representação cartográfica. A máscara se manteve nas formas de consulta exercitadas | As coordenadas arredondadas, identificadores substitutos e controles fictícios limitam a extrapolação. O mapa municipal e o catálogo exigiram prazo ampliado no ambiente avaliado |

[Tabela por bairro](dados/cobertura-definitiva-por-bairro.csv) · [Pares adicionados](dados/adicoes-tematicas.csv) · [Distribuição de protegidos](dados/subtipos-protegidos.csv) · [Reprodução](reproducao.md)

## Evidências recuperadas na revisão

| Material na versão anterior | Uso na pesquisa |
| --- | --- |
| Auditoria definitiva, resultado de integridade, CSV de bairros e serviços e respostas do BigQuery | Resultados sobre registros reais. Recalculados para a versão atual e acompanhados da diferença entre as extrações |
| SQL, regra compartilhada e rastreabilidade das decisões, incluindo a triagem e o Guia de Serviços | Evidência metodológica. Explica as decisões e permite recuperar o critério aplicado |
| Auditorias anteriores anual, semanal e diária | Evidência de exploração e de sensibilidade a janelas e critérios. A semana e o dia têm denominadores próprios. A auditoria anterior de coordenadas usava outra definição de ausência |
| Testes de backend e do aplicativo, resultados automatizados e verificação dos sete chamados fictícios no Samsung | Evidência de engenharia preservada. Prova de cenários construídos em teste |
| Capturas antigas de consulta e acompanhamento | Ilustração do desenho anterior. A versão registrada nas legendas antecede a revisão da classificação |
| Figura de coordenadas válidas | Resultado quantitativo. A leitura refere-se à fonte antes das restrições. Sua interpretação depende do critério retangular e do denominador por bairro |
| Afirmações sobre resolução dos problemas, adoção, usabilidade, participação ou desigualdade de acesso | Exigem dados adicionais sobre moradores, eventos ocorridos ou acesso aos serviços |
