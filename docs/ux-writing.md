# Guia de UX Writing — Fiscaliza aí

Público: moradores do Rio de Janeiro, de todas as idades e níveis de escolaridade, usando o celular na rua, muitas vezes com pressa. A linguagem precisa ser simples, direta e sem termo técnico. Isto é um guia de redação com base em práticas de linguagem simples (conteúdo para serviços públicos) e de UX Writing; não substitui teste de compreensão com moradores.

O [guia de comunicação do Material Design](https://codelabs.developers.google.com/codelabs/material-communication-guidance) orienta as escolhas de linguagem. Use palavras que as pessoas conhecem, dê nomes claros às ações e explique como recuperar uma tarefa quando algo falhar.

## Princípios

1. **Fale como uma pessoa, em português do Brasil.** Trate por "você". Tom acolhedor e objetivo, sem gíria forçada e sem formalidade de ofício.
2. **Uma ideia por frase, frases curtas.** Comece pelo que importa. Evite parágrafos; use listas curtas.
3. **Palavras do dia a dia.** Se um termo técnico for inevitável, explique na mesma tela ou troque por um sinônimo comum.
4. **Botões são verbos de ação.** "Salvar chamado", "Ver no mapa", "Tentar de novo". Nada de "Confirmar operação".
5. **Erros dizem o que houve e o que fazer**, sem culpar a pessoa e sem código. "Sem internet no momento. Confira sua conexão e tente de novo."
6. **Estados vazios sugerem o próximo passo.** "Nenhum chamado por aqui. Tente outro bairro ou veja a cidade toda."
7. **Não prometa o que o app não faz.** O Fiscaliza aí mostra o que a Prefeitura divulga e leva ao canal oficial; ele não abre chamado nem garante resolução.
8. **Consistência.** Um nome para cada coisa, em todas as telas (glossário abaixo).
9. **Números, datas e horas no formato brasileiro** (dd/mm/aaaa, 14h30, "há 3 dias").
10. **Acessibilidade.** Rótulos para leitor de tela completos e naturais, sem abreviação; o texto visível e o rótulo dizem a mesma coisa.
11. **Mostre a informação onde ela ajuda.** Mantenha as contagens junto aos filtros. Explique o efeito de uma ação no painel de confirmação e coloque as ações no rodapé.

## Glossário (evitar → usar)

| Evitar | Usar |
| --- | --- |
| SLA, prazo estourado | prazo; "passou do prazo" |
| recorte, território, entorno | área, lugar, "perto daqui" |
| município | cidade |
| equipamentos públicos, zeladoria | o problema em si ("buraco", "poste apagado"); "chamados da rua" |
| camadas, domínio | tipos de problema |
| raio | distância ("até 1 km") |
| GPS, localização atual | minha localização |
| domicílio | onde você mora |
| alertas, notificações | avisos |
| sincronizar, importar, publicar | atualizar; "a Prefeitura divulgou" |
| dados abertos, DATA.RIO, PCRJ | "dados da Prefeitura do Rio (Data.Rio)", só onde a fonte importa |
| demanda, registro, ocorrência | chamado |
| cadastro | cadastro apenas para conta; para serviços, "informações" |
| encerramento administrativo | "encerrado" + aviso de que não garante solução |
| solicitação | pedido (ou "chamado" quando for o do 1746) |
| API, servidor, erro 500 | "o app", "um problema do nosso lado" |

Mantidos por serem conhecidos dos cariocas: **1746** (nome do serviço), **chamado**, **protocolo**, **CEP**, **bairro**, **WhatsApp**.

## Mensagens padrão

- Sem internet: "Sem internet no momento. Confira sua conexão e tente de novo."
- Falha do app: "Algo deu errado do nosso lado. Tente de novo em instantes."
- Sem resultado: "Não achamos chamados com esses filtros. Tente limpar os filtros."
- Localização: "Para ver chamados perto de você, permita a localização. Ou escolha um bairro."
- Salvo: "Chamado salvo. Ele aparece na aba Salvos."
- Antes de apagar: diga o que some e se dá para desfazer.
- Sobre o 1746: "O Fiscaliza aí não é da Prefeitura e não abre chamados. Para pedir um serviço, use um canal oficial."

## Como revisar um texto

1. Uma pessoa sem familiaridade entenderia na primeira leitura?
2. Tem sigla, termo técnico ou palavra de repartição? Troque.
3. Dá para cortar a metade sem perder o sentido?
4. O botão diz o que vai acontecer?
5. Se der errado, a pessoa sabe o que fazer?
