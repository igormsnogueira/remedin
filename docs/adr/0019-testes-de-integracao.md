# ADR 0019: Testes de integração com PostgreSQL real

**Status:** aceita · **Data:** 30/11/2026

## Contexto

Os testes automatizados cobriam domínio, aplicação, leitura de arquivos e regras de arquitetura. As consultas SQL e as cargas de dados não tinham cobertura: busca com relevância, ficha, equivalentes, finalidades e importação por `COPY`.

Essas consultas utilizam recursos específicos do PostgreSQL que não existem em bancos em memória: `tsvector` com pesos, `pg_trgm`, `unaccent`, tipo `inet`, funções de janela e `COPY` binário.

## Decisão

O projeto `Remedin.IntegrationTests` inicia um contêiner PostgreSQL 18, mesma versão usada em produção, por meio do Testcontainers. Os testes aplicam todas as migrations e carregam um catálogo de exemplo utilizando as mesmas classes da carga de produção.

O catálogo de exemplo contém os cenários relevantes: nome exato, mesmo princípio ativo em outra marca, embalagem institucional com menor preço por unidade, medicamento sem preço e medicamento de outra finalidade.

Os testes de integração são executados junto dos demais, tanto localmente quanto no pipeline de CI.

## Justificativa

Um banco substituto executaria um SQL diferente do utilizado em produção. Com o PostgreSQL real, os testes falham pelos mesmos motivos que a produção falharia.

O carregamento pelas classes de produção também valida as próprias cargas: marcação de preço, chave do princípio ativo, finalidade traduzida e classificação de embalagens institucionais.

## Consequências

A execução dos testes exige Docker. O contêiner é criado uma vez por execução e removido ao final, e a suíte de integração leva cerca de 10 segundos.

A primeira execução em cada máquina baixa a imagem do PostgreSQL e, por isso, é mais demorada, inclusive no CI.
