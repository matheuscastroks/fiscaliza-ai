# Verificação técnica para o artigo

A referência de código é o commit [`ed271e9`](https://github.com/matheuscastroks/fiscaliza-ai/commit/ed271e947cdd6112db7f37b76a251ca65bd808ed). O [CI desse commit](https://github.com/matheuscastroks/fiscaliza-ai/actions/runs/47487997498) passou no app e na API com PostgreSQL. O teste manual de 05/12/2026 usou o Samsung Galaxy S22 com APK de desenvolvimento recompilado e o código servido pelo Metro.

| Cenário | Ambiente | Resultado ou evidência |
| --- | --- | --- |
| Consulta por bairro e chamados sem ponto | CI com PostgreSQL | A lista incluiu o chamado de zeladoria sem coordenada no bairro selecionado. A lista no Samsung também informou a quantidade de chamados sem ponto no recorte apresentado. [Teste do recorte](../../back/test/zeladoria.test.ts) |
| Filtro de zeladoria | CI com PostgreSQL | Chamados administrativos ficaram fora de Explorar. A consulta por protocolo continuou acessível para registros fora do recorte. [Teste do recorte](../../back/test/zeladoria.test.ts) |
| Mapa e agrupamentos | Samsung, build de desenvolvimento | O mapa exibiu marcadores e grupos. Um grupo de sete chamados abriu os cartões correspondentes. [Teste das faixas de agrupamento](../../front/tests/cluster-action.test.ts) |
| Busca e Salvos | Samsung, build de desenvolvimento | A busca pelo protocolo `24306116` retornou um chamado. Três chamados públicos foram salvos em uma conta de teste e reapareceram na aba Salvos. |
| Mudança de situação | Verificação anterior no Samsung com API isolada | Envio de aviso e abertura da ficha foram verificados com dados sintéticos. A jornada de avisos não foi repetida no APK distribuído. |
| Ausência de conexão | Verificação anterior no Samsung | O app informou perda de conexão e retomou a consulta ao reconectar. [Evidência em aparelho](../evidencia-ux-android.md) |
| Falha de sincronização | CI com PostgreSQL | Uma falha em partição posterior preservou a publicação anterior. [Teste de sincronização](../../back/test/sync-safety.test.ts) |
| Privacidade | Revisão de código e fonte | O número de porta fica fora da resposta pública. [Privacidade dos dados](../fontes-de-dados.md) |
| Atendimento oficial | Revisão de interface | A tela oferece telefone, WhatsApp e portal oficiais. A abertura dos três destinos não foi repetida neste ciclo. [Tela de canais](../../front/app/OfficialServicesScreen.tsx) |
| Contraste | Testes automatizados da interface | Passaram as verificações do texto secundário e dos rótulos e ícones da navegação nos dois temas. [Testes de interface](../../front/tests/ui-behavior.test.cjs) |

## Operação e distribuição

Na primeira checagem de 05/12/2026, a última partição publicada era de 02/12. A tentativa de 04/12 havia falhado por um erro de DNS ao acessar `oauth2.googleapis.com`, antes da consulta ao BigQuery. DNS e HTTPS responderam no contêiner em uma checagem posterior.

Às 21h33 de 05/12/2026 (horário de Brasília), a API respondeu com saúde `ok`. O estado da sincronização do 1746 era `partial` para a janela solicitada de 01/12 a 04/12, com última partição publicada de 04/12. A execução, concluída às 8h01, registrou 17.055 linhas recebidas, 11.518 importadas e 815 atualizadas. O endpoint de saúde informou 27/11 como a data do último sucesso completo. [Saúde da API](https://fiscalizaai.matheuscastroks.com.br/api/health/deep) · [Estado da sincronização](https://fiscalizaai.matheuscastroks.com.br/api/rio1746/sync-status)

Na ficha, “Atualizado pelo 1746” e “Atualizado no app” se referem ao chamado exibido. A última sincronização da base é consultada pela API. [Ficha do chamado](../../front/features/city/call-details/OfficialCallDetailsScreen.tsx)

O APK do Expo tem versão `1.0.2`, código `3` e SHA-256 `5cb176c768d3b355ef8a95f0e298aeb12e9862c340adf4f54dc16b93d67c6b5b`. Em 05/12/2026, a tentativa de atualizar a instalação no Samsung com `adb install -r` retornou `INSTALL_FAILED_UPDATE_INCOMPATIBLE` por diferença de assinatura. O aparelho manteve a versão de desenvolvimento `1.0.1`. O teste funcional do APK distribuído exige outro aparelho ou a desinstalação da versão de desenvolvimento, com perda dos dados locais. [Distribuição no Android](../../README.md#instalar-no-android)

Continuam pendentes a execução do APK distribuído em aparelho físico, novas medições da versão atual e uma avaliação completa de contraste, ampliação de fonte e navegação com TalkBack em um aparelho de entrada.
