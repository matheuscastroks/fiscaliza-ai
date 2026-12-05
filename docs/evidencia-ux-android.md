# Verificação do app no Android

Use um build de desenvolvimento num aparelho físico para conferir o mapa nativo e a navegação. O Expo Go permite conferir a experiência em lista. Teste com e sem rede, fonte ampliada e largura compacta.

| Jornada | O que conferir |
| --- | --- |
| Explorar | Mapa, marcadores e grupos aparecem com dados. A lista respeita a mesma busca e os mesmos filtros. Uma busca vazia oferece um próximo passo. |
| Localização | Com o GPS desligado ou a permissão negada, a consulta por bairro continua disponível. |
| Detalhe e Salvos | O detalhe corresponde ao protocolo selecionado. O chamado salvo reaparece em Salvos. |
| Busca e canais oficiais | A lupa abre a busca pelo protocolo em Explorar. Os canais do 1746 em Perfil abrem no aplicativo correspondente. |
| Conta | O cadastro leva à confirmação da cidade por CEP. O perfil reflete o CEP confirmado e a saída encerra a sessão. Use uma conta de teste. |
| Dados do bairro | A navegação para o mapa conserva o período consultado. Mudar o período preserva a posição de leitura. |

## Evidência em aparelho

No Samsung SM-S901E, um build de desenvolvimento exibiu grupos do 1746, abriu a lista, consultou um detalhe e reencontrou o chamado em Salvos. No Expo Go, a lista foi exibida como conteúdo principal. O Samsung também exibiu o estado sem conexão e retomou a consulta ao reconectar.

Com fonte a 135%, a captura mostrou a barra de abas de Explorar legível e sem sobreposição. Em uma API isolada, o Samsung validou o cadastro, a confirmação da cidade por CEP, o CEP no perfil e a saída da conta.

Registre a versão do build ao repetir o teste. A leitura completa por TalkBack e a acessibilidade em iOS ainda precisam de validação em aparelho.
