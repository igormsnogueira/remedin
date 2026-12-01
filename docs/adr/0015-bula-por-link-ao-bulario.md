# ADR 0015: Acesso à bula por link ao Bulário Eletrônico

**Status:** aceita · **Data:** 09/11/2026

## Contexto

A bula é a fonte oficial mais completa sobre o medicamento e é publicada no Bulário Eletrônico da ANVISA.

O acesso direto ao PDF não é viável. A API interna do Bulário passou a exigir autenticação em 2025, e o download do arquivo depende de um identificador protegido e de verificação contra acesso automatizado. A única API que fornece o arquivo é comercial e paga.

O portal de dados abertos da ANVISA publica o arquivo `TA_CONSULTA_BULA_PRODUTO.CSV`, com uma linha por medicamento que possui bula, identificada pelo mesmo número de registro de 9 dígitos utilizado no catálogo.

## Decisão

A carga semanal importa esse arquivo e armazena, por número de registro, a data de publicação da bula vigente, em uma tabela dedicada (`leaflets`).

A ficha do medicamento exibe a data de publicação e um link para o Bulário já filtrado pelo número de registro, com uma orientação sobre onde baixar o PDF. Medicamentos sem bula no arquivo não exibem o link.

## Justificativa

Obter o PDF automaticamente exigiria contornar um mecanismo de proteção implementado deliberadamente pela ANVISA, o que não é adequado e tornaria a integração instável.

O link filtrado leva o usuário diretamente à linha do medicamento no Bulário, e a data permite avaliar se a bula está atualizada.

A tabela é separada da tabela de medicamentos porque o catálogo é regravado a cada carga da base de registro, o que removeria uma coluna adicionada a ele.

## Consequências

Na carga de novembro de 2026, 8.821 medicamentos do catálogo passaram a exibir o link.

A data no arquivo de origem utiliza o formato mês/dia/ano. A leitura trata esse formato e é coberta por teste.

O Bulário pode solicitar uma verificação de acesso humano antes de exibir o resultado. Esse comportamento está fora do controle do sistema.
