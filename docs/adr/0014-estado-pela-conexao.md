# ADR 0014: Detecção do estado pela conexão, com base de dados própria

**Status:** aceita · **Data:** 08/11/2026

## Contexto

O preço máximo depende da alíquota de ICMS do estado ([ADR 0006](0006-preco-por-aliquota-de-icms.md)). O sistema exibia os preços de São Paulo por padrão, e o usuário de outro estado precisava alterar o seletor manualmente.

A API de geolocalização do navegador sempre solicita permissão ao usuário. Sem permissão, a informação disponível é o endereço IP, e a conversão de IP em estado exige uma base de faixas de endereços.

Foram avaliadas três alternativas:

| Alternativa | Limitação |
|---|---|
| Geolocalização do navegador | Exige permissão do usuário e conversão da coordenada em estado |
| API externa de geolocalização por IP | Envia o IP de cada visitante a terceiros; o plano gratuito tem limite de requisições por minuto, compartilhado por todo o sistema |
| Base de faixas de IP carregada no banco do sistema | Requer carga de dados, tabela e migration |

## Decisão

Utilizar a base gratuita IP to City Lite, da DB-IP, carregada no PostgreSQL do sistema.

A carga semanal verifica se a publicação do mês já foi importada. Caso não tenha sido, baixa o arquivo, processa o conteúdo em fluxo, mantém apenas as faixas do Brasil, converte o nome do estado em sigla e agrupa faixas contíguas do mesmo estado.

A API expõe o endpoint `GET /localizacao`, que retorna a sigla do estado ou nulo. O endereço IP é utilizado apenas nessa consulta: não é registrado em log nem persistido.

No front-end, a seleção manual do usuário tem prioridade sobre a detecção. Na ausência de resultado, o padrão continua sendo SP.

## Justificativa

É a única alternativa automática que não transfere o IP do visitante a terceiros e não impõe limite de uso. O espaço ocupado é pequeno, e a licença Creative Commons BY 4.0 exige apenas atribuição.

## Consequências

Na carga de novembro de 2026 foram lidas 486.209 faixas do Brasil, armazenadas como 121.501 após o agrupamento, ocupando 12 MB. Todos os nomes de estado foram reconhecidos.

A estimativa por IP pode apontar outro estado, especialmente em redes móveis. Por esse motivo, o seletor de estado permanece disponível em todas as páginas.

O rodapé do site exibe o link "IP Geolocation by DB-IP", exigido pela licença.

O arquivo descompactado ultrapassa 600 MB. O processamento em fluxo mantém o consumo de memória compatível com os executores do GitHub Actions.
