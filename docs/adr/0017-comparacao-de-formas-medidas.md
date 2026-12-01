# ADR 0017: Comparação de formas líquidas e de liberação prolongada

**Status:** aceita · **Data:** 10/11/2026

## Contexto

A [ADR 0011](0011-comparacao-por-unidade.md) restringiu a comparação por unidade às formas sólidas. Com isso, a lista de equivalentes apresentava comparações inadequadas:

- frascos de 10 ml e de 20 ml da mesma solução ordenados pelo preço do frasco;
- soluções em gotas listadas junto de comprimidos, uma com preço por embalagem e outra com preço por unidade;
- comprimidos de liberação prolongada listados junto de comprimidos de liberação imediata, como se fossem substituíveis.

## Decisão

A comparação passa a partir da embalagem selecionada pelo usuário:

- **Formas contadas** (comprimidos e cápsulas): mesma dosagem em mg, comparadas pelo preço por unidade.
- **Formas medidas** (gotas, xaropes e cremes): mesma concentração, comparadas pelo preço por ml ou por grama, calculado a partir do volume informado na descrição.
- **Liberação prolongada** é comparada apenas com liberação prolongada. A liberação retardada é comparada com a liberação imediata.

A interface apresenta a descrição da CMED em linguagem comum, por exemplo "30 comprimidos revestidos de liberação prolongada · 500 mg". Embalagens que diferem apenas no material do blister são exibidas uma única vez.

## Justificativa

A comparação pelo preço do frasco favorece a embalagem menor, que tem rendimento inferior. O preço por ml aplica às formas líquidas o mesmo critério já usado para comprimidos.

A liberação prolongada altera a posologia diária e, portanto, não substitui a liberação imediata.

A liberação retardada não é separada porque a fonte indica "LIB RETARD" em parte das cápsulas de omeprazol e omite a indicação em outras do mesmo tipo. A separação ocultaria equivalentes válidos.

## Consequências

O preço por ml é calculado no front-end, a partir da descrição. A API continua calculando o preço por unidade apenas para as formas contadas.

A conversão da descrição é conservadora: quando a forma farmacêutica não é reconhecida, a interface exibe o texto original da CMED.
