# ADR 0013: Favoritos armazenados no navegador

**Status:** aceita · **Data:** 06/11/2026

## Contexto

Usuários de medicamentos de uso contínuo consultam repetidamente os mesmos produtos. Uma lista de favoritos reduz o esforço dessas consultas.

A abordagem convencional armazena a lista no servidor, associada a uma conta de usuário. Isso exige cadastro e autenticação. Além disso, uma lista de medicamentos associada a uma pessoa identificada constitui dado pessoal sensível referente à saúde, conforme a LGPD (Lei 13.709/2018, art. 5º, II).

## Decisão

A lista de favoritos é armazenada no `localStorage` do navegador. Não há conta de usuário, e o conteúdo da lista não é enviado à API.

Cada favorito registra apenas número de registro, nome, fabricante e princípio ativo. O preço não é armazenado: a página de favoritos consulta a API e exibe o preço máximo vigente para o estado selecionado.

A leitura da lista utiliza `useSyncExternalStore`, e o evento `storage` mantém a lista sincronizada entre abas do mesmo navegador. A lista é limitada a 100 itens, e registros inválidos no armazenamento são descartados durante a leitura.

## Justificativa

Sem armazenamento no servidor, o sistema não mantém base de dados pessoais sensíveis e, portanto, não precisa protegê-la, gerenciar consentimento ou atender pedidos de exclusão.

A ausência de cadastro também reduz a barreira de uso para o público-alvo, que inclui idosos.

O preço não é armazenado porque a CMED atualiza a lista mensalmente e o valor varia conforme o estado.

## Consequências

A lista não é compartilhada entre dispositivos e é perdida se o usuário limpar os dados do navegador. Esse comportamento é aceitável para o caso de uso previsto.

A página de favoritos realiza uma requisição à API por item. O limite de 100 itens mantém esse custo controlado.
