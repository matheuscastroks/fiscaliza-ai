# Verificação técnica com dados sintéticos

Este documento registra os testes técnicos da versão `artigo-v1.0`. As evidências das consultas aos registros da Central 1746/Data.Rio no período de 21/09/2025 a 20/09/2026 constam na [matriz de evidências do artigo](v2/matriz.md).

O código avaliado corresponde ao commit `6d15df4c2b62adc33441e9c2c617ab6ff61b6184`. O APK usado no teste em aparelho foi montado a partir de `faf94c878642ae23945390c9ed387e80399d16fa`, que tem os mesmos arquivos de aplicação, regra e testes. A identificação e o SHA-256 conferido no aparelho constam no [registro Android](verificacao/android.json).

## Testes automatizados

| Ambiente | Casos aprovados | Cobertura |
| --- | ---: | --- |
| API e PostgreSQL 17 descartável | 111 | Regras de seleção e exposição, mapa, lista, filtros, consulta por protocolo, salvos, sincronização e migrações |
| Aplicativo, Node TypeScript | 23 | Lógica e funções puras |
| Aplicativo, Node CommonJS | 164 | Comportamento, regras de interface e integração de módulos |
| Aplicativo, Jest | 42 | Componentes em 13 suítes |
| **Aplicativo, total** | **229** | Soma das três suítes de execução |

O registro de contagens foi extraído dos relatórios das suítes. As verificações direcionadas que repetem casos dessas suítes não entram na soma. [Resultados legíveis por máquina](verificacao/testes-automatizados.json) · [Testes da API](../../back/test) · [Testes do aplicativo](../../front/tests)

## Samsung físico

A verificação foi realizada em 06/12/2026 no Samsung SM-S901E com Android 16. O APK local de auditoria era a versão 1.0.1, código 2, para arm64. O aparelho acessou a API revisada via USB e um PostgreSQL descartável com sete chamados sintéticos. Uma conta de teste teve o município preenchido diretamente nesse banco, dispensando o uso de um CEP residencial.

| Cenário | Observação |
| --- | --- |
| Mapa | A base cartográfica renderizou e exibiu os dois pontos publicáveis do cenário. [Captura](verificacao/mapa.png) |
| Lista | Seis chamados do recorte, dos quais quatro apareceram sem ponto no mapa. [Captura](verificacao/lista.png) |
| Filtros | Remoção Gratuita isolou o único chamado sintético desse tipo. [Captura](verificacao/filtro.png) |
| Protocolo | Depois de limpar um filtro incompatível, a busca exata recuperou o chamado sintético de Cadastro Único fora do recorte temático. [Captura](verificacao/protocolo.png) |
| Salvos | Dois chamados permaneceram associados à conta de teste, incluindo um fora do recorte e um sensível. A presença foi conferida na interface e no banco. [Captura](verificacao/salvos.png) |
| Proteção | Nos quatro detalhes sensíveis, estavam visíveis o bairro e o protocolo. Logradouro, coordenadas, mapa do local e justificativa protegidos ficaram indisponíveis. [Exemplo de detalhe](verificacao/protecao.png) · [Verificação HTTP dos quatro casos](verificacao/api-dados-sinteticos.json) |

As capturas mostram registros sintéticos. A barra de notificações do aparelho foi excluída das imagens publicadas. O teste funcional se limita ao cenário registrado no aparelho. Push, consulta de CEP, caches offline de instalações já existentes e operação de produção estão fora desta evidência.
