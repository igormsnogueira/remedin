# ADR 0016: Embalagens institucionais fora da comparação de preços

**Status:** aceita · **Data:** 10/11/2026

## Contexto

A lista da CMED inclui, sem campo que as identifique, embalagens destinadas a hospitais, órgãos públicos e redes de farmácias: caixas com centenas de comprimidos, caixas com dezenas de frascos e embalagens fracionáveis.

O preço por unidade dessas embalagens tende a ser menor, e por isso elas eram selecionadas na comparação entre equivalentes ([ADR 0011](0011-comparacao-por-unidade.md)). A ficha apresentava como opção mais econômica uma embalagem que não é vendida ao consumidor no balcão.

Distribuição das 22.666 apresentações não hospitalares na base de novembro de 2026:

| Unidades por embalagem | Apresentações |
|---|---|
| Quantidade não identificada | 5.719 |
| 1 a 30 | 12.939 |
| 31 a 60 | 2.529 |
| 61 a 100 | 709 |
| 101 a 200 | 331 |
| 201 a 500 | 346 |
| Acima de 500 | 93 |

## Decisão

Uma regra de domínio (`Packaging.IsInstitutional`) classifica como institucional a embalagem que atende a pelo menos um dos critérios:

- a descrição contém `(EMB FRAC)` ou `(EMB HOSP)`;
- a embalagem contém 20 ou mais frascos, ampolas, bisnagas ou seringas (por exemplo, `CX 50 FR` e `CX 100 BG`);
- a embalagem contém mais de 200 unidades.

A classificação é gravada na carga de preços, na coluna `institutional`. A comparação entre equivalentes e o preço mínimo exibido na busca e nas finalidades desconsideram essas embalagens. A ficha exibe todas as embalagens, com as institucionais em uma seção recolhida.

## Justificativa

O limite de 200 unidades preserva embalagens de tratamento contínuo vendidas no varejo, como caixas com 120 comprimidos.

O limite de 20 recipientes diferencia caixas institucionais de embalagens de varejo com poucos recipientes, como `CT 4 SER`. Na amostra verificada, a menor caixa classificada continha 24 frascos.

## Consequências

Foram classificadas 913 apresentações: 215 fracionáveis, 24 hospitalares, 235 caixas com múltiplos recipientes e 439 com mais de 200 unidades.

Como a classificação é calculada durante a carga, qualquer alteração na regra exige reprocessar a carga de preços.
