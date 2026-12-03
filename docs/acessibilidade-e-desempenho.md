# Acessibilidade e desempenho

**Data:** 02/12/2026 · **Ambiente:** produção (https://remedin.onrender.com)

## Escopo

Páginas verificadas: início, resultado de busca, ficha do medicamento, lista de finalidades, medicamentos de uma finalidade, favoritos e página não encontrada. Cada página foi verificada em três larguras: desktop, celular (375 px) e 320 px.

A referência de acessibilidade é a WCAG (Web Content Accessibility Guidelines), o padrão internacional do W3C para sites acessíveis a pessoas com deficiência visual, motora ou cognitiva e a idosos. A versão usada é a 2.2.

Cada regra da WCAG, chamada de critério, tem um número (por exemplo, 1.4.3 trata de contraste) e um nível de exigência:

| Nível | Significado |
|---|---|
| A | Requisitos mínimos. Sem eles, parte do público não consegue usar o site. |
| AA | Nível usado como referência pela maioria das legislações de acessibilidade. No Brasil, o eMAG, modelo de acessibilidade do governo federal, é baseado na WCAG. É a meta deste projeto. |
| AAA | Nível mais rigoroso, aplicado a critérios específicos quando faz sentido para o público. |

Como boa parte do público é formada por idosos, os controles principais também foram avaliados contra a recomendação de 44 px de altura para alvos de toque, que é do nível AAA (critério 2.5.5).

## Método

1. Inspeção das páginas em produção com scripts executados no navegador, que levantam a estrutura de títulos, as regiões da página, os rótulos de campos, os nomes acessíveis de botões e links, o contraste de cada texto, o tamanho dos alvos de toque e a existência de rolagem horizontal.
2. Teste do comportamento do foco do teclado nas ações que alteram a página.
3. Medição do carregamento com as APIs de desempenho do navegador (Navigation Timing, Largest Contentful Paint e Layout Shift) e verificação dos cabeçalhos HTTP da interface e da API.
4. Revisão do código dos componentes envolvidos.

## Acessibilidade

### Resultado das verificações

| Verificação | Critério da WCAG | Resultado |
|---|---|---|
| Idioma da página | 3.1.1 | Atende. O documento declara `pt-BR`. |
| Título de cada página | 2.4.2 | Atende. Cada rota define o próprio título, com o nome da página e o nome do site. |
| Atalho para o conteúdo | 2.4.1 | Atende. O link "Pular para o conteúdo" é o primeiro item focável. |
| Regiões da página | 1.3.1 | Atende. Cabeçalho, navegação principal, conteúdo, busca e rodapé estão marcados. |
| Estrutura de títulos | 1.3.1 | Atende. Um `h1` por página, sem saltos de nível. |
| Rótulos de campos | 3.3.2 e 4.1.2 | Atende. Todos os campos têm rótulo associado, inclusive quando o rótulo fica oculto. |
| Nome acessível de botões e links | 4.1.2 | Atende. Nenhum controle sem nome. |
| Ícones | 1.1.1 | Atende. Ícones decorativos estão ocultos para leitores de tela. |
| Contraste de texto | 1.4.3 | Atende em todas as páginas verificadas. Detalhes na seção seguinte. |
| Foco visível | 2.4.7 | Atende. Anel de foco global, com cor própria sobre o fundo escuro do cabeçalho. |
| Movimento reduzido | 2.3.3 | Atende. Animações e transições são desativadas com `prefers-reduced-motion`. |
| Reflow em 320 px | 1.4.10 | Atende. Nenhuma página apresenta rolagem horizontal. |
| Ampliação | 1.4.4 | Atende. A página não bloqueia o zoom do navegador. |
| Mensagens de estado | 4.1.3 | Atende. Contagem de resultados e avisos de carregamento usam `aria-live` ou `role="status"`. |
| Ordem do foco | 2.4.3 | **Não atendia.** Ver problema 1. |
| Tamanho dos alvos de toque | 2.5.8 | **Não atendia** em um controle. Ver problema 2. |

### Contraste

As combinações de cor usadas no texto foram medidas com a fórmula de luminância relativa da WCAG. O mínimo é 4,5:1 para texto comum e 3:1 para texto grande.

| Texto | Fundo | Contraste |
|---|---|---|
| Branco, título e chips da página inicial | Verde escuro `#0f3d2f` | 12,15:1 |
| Verde claro `#9fe1cb`, destaques da página inicial | Verde escuro `#0f3d2f` | 8,16:1 |
| Texto secundário da página inicial | Verde escuro `#0f3d2f` | 7,77:1 |
| Links do menu | Verde escuro `#0f3d2f` | 8,10:1 |
| Verde `#0f6e56`, preços e links | Branco | 6,20:1 |
| Texto secundário `#4a5a53` | Fundo da página `#f7f9f7` | 6,90:1 |
| Aviso "Exige receita" `#8a5a00` | Branco | 5,93:1 |

A verificação automática apontou contraste insuficiente no topo da página inicial. Era um falso positivo: o fundo verde dessa área é pintado com `border-image`, que a verificação não reconhece como cor de fundo. Os valores da tabela foram conferidos individualmente.

### Problemas encontrados e correções

**1. Foco perdido em "Mostrar mais"** (critério 2.4.3)

Na lista de equivalentes, o botão "Mostrar mais" desaparece depois de usado. O foco do teclado ia para o início da página, e quem navega pelo teclado ou por leitor de tela precisava percorrer a página inteira para voltar à lista.

Correção: ao expandir a lista, o foco passa para o primeiro medicamento que acabou de aparecer. Comportamento coberto por teste automatizado.

**2. Alvos de toque pequenos** (critério 2.5.8 e recomendação de 44 px)

| Controle | Altura medida | Situação | Altura após a correção |
|---|---|---|---|
| "Outras dosagens e formas" | 22 px | Abaixo do mínimo de 24 px da WCAG | 46 px |
| "Embalagens para hospitais e redes" | Mesmo estilo do item anterior | Abaixo do mínimo de 24 px da WCAG | 46 px |
| "Mostrar mais" | 30 px | Abaixo da recomendação de 44 px | 46 px |
| Links "Finalidades" e "Favoritos" do menu | 38 px | Abaixo da recomendação de 44 px | 46 px |

Os demais controles já tinham pelo menos 44 px ou ocupam a linha inteira, como as linhas de resultado e de embalagem, que são clicáveis em toda a área.

**3. Aviso de servidor iniciando sem bloquear a página**

Depois de 15 minutos sem acesso, a API é suspensa e a primeira consulta leva cerca de 25 segundos. O aviso exibido nesse período ficava no rodapé e não impedia o uso da página. O usuário podia clicar em busca, filtros e links que ainda não respondiam, sem entender por que nada acontecia. Comportamento reproduzido em produção após a suspensão da API: o aviso apareceu aos 2,5 segundos e a resposta chegou aos 26 segundos.

Correção: o aviso passa a ser uma janela modal no centro da tela, com o fundo escurecido. O elemento `<dialog>` aberto com `showModal()` deixa o resto da página inerte, mantém o foco do teclado dentro do aviso e é anunciado pelos leitores de tela. A tecla Esc não fecha o aviso enquanto o servidor liga. Quando a API responde, o aviso mostra "Pronto!" por 1,6 segundo e fecha sozinho, devolvendo o foco ao ponto em que o usuário estava. Comportamento coberto por testes automatizados.

## Desempenho

### Situação encontrada

| Item | Valor medido |
|---|---|
| JavaScript inicial | 109 KB transferidos, 340 KB descompactados, em um único arquivo |
| CSS | 9 KB transferidos |
| Fontes | 2 arquivos WOFF2 de 17 KB, apenas com caracteres latinos |
| Compressão | Brotli |
| Cache dos arquivos estáticos | 1 ano, `immutable`, nos arquivos com hash no nome |
| Maior elemento exibido (LCP) | Título da página inicial, texto e não imagem |
| Deslocamento de layout (CLS) | 0,001 |
| Resposta da API ativa | 170 a 500 ms |
| Resposta da API após suspensão | cerca de 20 s, característica do plano gratuito |
| Cache das respostas da API | Nenhum. Toda visita a uma página repetia as consultas. |

A interface já estava em bom estado: arquivos comprimidos e com cache longo, fontes leves, nenhuma imagem pesada e layout estável. O maior custo para o usuário é a suspensão da API, que já tem tratamento na interface com o aviso de carregamento.

### Melhorias aplicadas

**1. Cache das respostas da API no navegador.** As respostas de sucesso passam a informar por quanto tempo podem ser reaproveitadas:

| Endpoint | Tempo |
|---|---|
| `/estados` | 1 dia |
| `/finalidades` | 1 hora |
| Busca, ficha, equivalentes e medicamentos por finalidade | 10 minutos |
| `/localizacao` | Sem cache, como antes |

Ao voltar para uma página já visitada, o navegador usa a resposta guardada, sem nova consulta. Isso também evita esperar a API acordar quando a página já foi vista nos últimos minutos. Os dados mudam uma vez por semana, então um cache de 10 minutos não causa informação desatualizada na prática. Respostas de erro não são guardadas.

**2. Conexão antecipada com a API.** O HTML passa a declarar `preconnect` para o endereço da API. O navegador resolve o DNS e abre a conexão segura enquanto o JavaScript ainda está sendo baixado, e a primeira consulta não espera por essas etapas.

**3. Divisão do código por página.** A página inicial continua no pacote principal. A ficha, as finalidades e os favoritos passam a ser baixados na primeira visita a cada uma. Quem entra pela página inicial baixa menos código antes de ver a página.

**4. Cor do navegador no celular.** A `theme-color` era branca, enquanto o cabeçalho é verde escuro. Com o ajuste, a barra do navegador no celular acompanha o cabeçalho.

### Limitações conhecidas

- Com a divisão por página, quem estiver com o site aberto durante uma nova publicação pode encontrar a página de erro ao navegar, porque os arquivos da versão anterior deixam de existir. Recarregar a página resolve.
- A verificação com leitor de tela foi feita pela árvore de acessibilidade do navegador. Não houve teste com usuários de leitores de tela.
