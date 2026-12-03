# Arquitetura: diagramas C4

O modelo C4 descreve um sistema em níveis de detalhe. Este documento apresenta os dois primeiros níveis e a organização interna do código:

- **Nível 1, Contexto:** o Remedin visto de fora e os sistemas com que ele se comunica.
- **Nível 2, Contêineres:** as unidades que compõem o Remedin e como elas se comunicam.

## Nível 1: Contexto

```mermaid
flowchart TB
    U(("Cidadão<br/>quer saber para que serve,<br/>se exige receita<br/>e qual é o preço máximo"))

    R["Remedin<br/>Catálogo unificado de medicamentos<br/>registrados no Brasil"]

    ANVISA["ANVISA<br/>Dados abertos de registro<br/>e lista de bulas"]
    CMED["CMED<br/>Lista de preços máximos"]
    DBIP["DB-IP<br/>Faixas de IP por estado"]
    BULA["Bulário Eletrônico<br/>Bula oficial em PDF"]

    U -->|"Busca por nome, substância<br/>ou finalidade"| R
    U -.->|"Abre a bula oficial"| BULA
    R -->|"Baixa registro e lista de bulas"| ANVISA
    R -->|"Baixa a lista de preços"| CMED
    R -->|"Baixa as faixas de IP"| DBIP

    classDef pessoa fill:#0B4884,stroke:#073B6F,color:#FFFFFF;
    classDef sistema fill:#1168BD,stroke:#0B4884,color:#FFFFFF;
    classDef externo fill:#999999,stroke:#6B6B6B,color:#FFFFFF;

    class U pessoa;
    class R sistema;
    class ANVISA,CMED,DBIP,BULA externo;
```

O Remedin importa quatro fontes:

| Fonte | Uso |
|---|---|
| Registro da ANVISA | Existência, situação, princípio ativo e fabricante do medicamento |
| Preços da CMED | Preço máximo por alíquota de ICMS e informação clínica ([ADR 0005](adr/0005-fonte-da-informacao-clinica.md)) |
| Lista de bulas da ANVISA | Data da bula vigente e link para o Bulário ([ADR 0015](adr/0015-bula-por-link-ao-bulario.md)) |
| Faixas de IP da DB-IP | Sugestão do estado do usuário ([ADR 0014](adr/0014-estado-pela-conexao.md)) |

O sistema não recebe dados pessoais. Não há cadastro para o público, os favoritos ficam apenas no navegador ([ADR 0013](adr/0013-favoritos-no-navegador.md)) e a contagem de acessos grava apenas página, estado, tipo de aparelho e uma sessão aleatória, sem IP ([ADR 0020](adr/0020-contagem-de-acessos-sem-dados-pessoais.md)). Isso reduz a superfície de segurança e as obrigações relativas à LGPD.

## Nível 2: Contêineres

```mermaid
flowchart TB
    U(("Cidadão"))

    subgraph Remedin["Remedin"]
        direction TB

        WEB["Remedin.Web<br/>React e TypeScript<br/>Site estático"]
        API["Remedin.Api<br/>.NET 9<br/>Consultas"]
        WORKER["Remedin.Worker<br/>.NET 9<br/>Cargas semanais"]
        DB[("PostgreSQL 18<br/>Catálogo unificado<br/>e busca textual")]
    end

    FONTES["ANVISA, CMED e DB-IP<br/>Arquivos CSV"]

    U -->|HTTPS| WEB
    WEB -->|"JSON/HTTPS"| API
    API -->|"Leitura (SQL)"| DB
    WORKER -->|"Escrita (COPY e SQL)"| DB
    WORKER -->|"HTTPS, semanal"| FONTES

    classDef pessoa fill:#0B4884,stroke:#073B6F,color:#FFFFFF;
    classDef container fill:#438DD5,stroke:#2E6295,color:#FFFFFF;
    classDef externo fill:#999999,stroke:#6B6B6B,color:#FFFFFF;

    class U pessoa;
    class WEB,API,WORKER,DB container;
    class FONTES externo;
```

| Contêiner | Responsabilidade | Hospedagem |
|---|---|---|
| Remedin.Web | Interface: busca, ficha, finalidades, favoritos e painel de acessos | Render, site estático |
| Remedin.Api | Busca, ficha, equivalentes, finalidades, localização, registro de acessos e painel | Render, Docker |
| Remedin.Worker | Cargas de registro, preço, bulas e faixas de IP | GitHub Actions, semanal |
| PostgreSQL | Catálogo, preços, bulas, faixas de IP, acessos e histórico de cargas | Neon |

A API e o worker são unidades de deploy separadas. A carga é agendada, não deve ser disparada por tráfego web e precisa poder ser executada sob demanda para reprocessamento. A separação também isola falhas: uma carga interrompida não afeta a busca.

## Organização interna

O back-end segue Clean Architecture, com a regra de dependência apontando para dentro e verificada por teste ([ADR 0004](adr/0004-clean-architecture-e-cqrs.md)).

```
src/
├── Remedin.Domain/            # Agregado Medicine, apresentações, preços e regras de negócio
│   ├── Medicines/             #   registro, embalagem, receita, finalidade, estados e ICMS
│   └── Ingestion/             #   histórico de execução das cargas
├── Remedin.Application/       # Comandos, consultas e interfaces           → Domain
│   ├── Catalog/Ingestion/     #   cargas de registro, preço e bulas
│   ├── Catalog/Search/        #   busca, ficha, equivalentes e finalidades
│   ├── Location/              #   carga das faixas de IP e localização
│   └── Analytics/             #   registro e relatório de acessos
├── Remedin.Infrastructure/    # PostgreSQL, leitura das fontes, migrations → Application
├── Remedin.Api/               # Minimal API
├── Remedin.Worker/            # Execução das cargas
└── Remedin.Web/               # Interface React, organizada por funcionalidade

tests/
├── Remedin.Domain.Tests/          # Regras de negócio
├── Remedin.Application.Tests/     # Comandos e consultas, com dependências simuladas
├── Remedin.Infrastructure.Tests/  # Leitura dos arquivos das fontes
├── Remedin.Architecture.Tests/    # Regra de dependência entre camadas
└── Remedin.IntegrationTests/      # Consultas e cargas contra PostgreSQL real (Testcontainers)
```

A camada `Application` não conhece EF Core, Npgsql nem `HttpClient`. Ela declara interfaces como `IRegistrySnapshotSource`, `IMedicineSearch` e `IStateLocator`, que `Infrastructure` implementa.

O front-end é organizado por funcionalidade (`features/`): busca, ficha, equivalentes, finalidades, favoritos, seleção de estado e página inicial. Componentes sem regra de negócio ficam em `shared/`.

## Decisões relacionadas

| Assunto | ADR |
|---|---|
| Agregado de medicamento e apresentações | [0001](adr/0001-agregado-medicamento.md) |
| Chave de cruzamento entre preço e registro | [0002](adr/0002-chave-de-cruzamento.md) |
| Monolito modular | [0003](adr/0003-monolito-modular.md) |
| Clean Architecture com CQRS | [0004](adr/0004-clean-architecture-e-cqrs.md) |
| Fonte da informação clínica | [0005](adr/0005-fonte-da-informacao-clinica.md) |
| Preço por alíquota de ICMS | [0006](adr/0006-preco-por-aliquota-de-icms.md) |
| Recorte do catálogo e da busca | [0007](adr/0007-recorte-do-catalogo.md) |
| Relevância da busca | [0008](adr/0008-relevancia-da-busca.md) |
| Fonte de verdade por campo | [0009](adr/0009-fonte-de-verdade-por-campo.md) |
| Equivalência por princípio ativo | [0010](adr/0010-equivalencia-por-principio-ativo.md) |
| Comparação de preço por unidade | [0011](adr/0011-comparacao-por-unidade.md) |
| Preço armazenado por alíquota atendida | [0012](adr/0012-preco-guardado-por-aliquota-servida.md) |
| Favoritos armazenados no navegador | [0013](adr/0013-favoritos-no-navegador.md) |
| Detecção do estado pela conexão | [0014](adr/0014-estado-pela-conexao.md) |
| Acesso à bula por link ao Bulário | [0015](adr/0015-bula-por-link-ao-bulario.md) |
| Embalagens institucionais fora da comparação | [0016](adr/0016-embalagens-institucionais.md) |
| Comparação de formas líquidas e de liberação prolongada | [0017](adr/0017-comparacao-de-formas-medidas.md) |
| Aplicação automática de migrations | [0018](adr/0018-migrations-automaticas.md) |
| Testes de integração com PostgreSQL real | [0019](adr/0019-testes-de-integracao.md) |
| Contagem de acessos sem dados pessoais | [0020](adr/0020-contagem-de-acessos-sem-dados-pessoais.md) |
