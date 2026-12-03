<p align="center">
  <a href="https://remedin.onrender.com">
    <img src="docs/assets/banner.svg" alt="Remedin: para que serve o seu remédio e quanto a farmácia pode cobrar" width="100%">
  </a>
</p>

<p align="center">
  <a href="https://remedin.onrender.com"><img src="https://img.shields.io/badge/acessar-remedin.onrender.com-0f6e56?style=for-the-badge" alt="Acessar o Remedin"></a>
  <a href="https://github.com/igormsnogueira/remedin/actions/workflows/ci.yml"><img src="https://img.shields.io/github/actions/workflow/status/igormsnogueira/remedin/ci.yml?branch=main&style=for-the-badge&label=CI" alt="CI"></a>
  <a href="https://github.com/igormsnogueira/remedin/actions/workflows/smoke.yml"><img src="https://img.shields.io/github/actions/workflow/status/igormsnogueira/remedin/smoke.yml?branch=main&style=for-the-badge&label=produ%C3%A7%C3%A3o" alt="Verificação de produção"></a>
  <a href="LICENSE"><img src="https://img.shields.io/badge/licen%C3%A7a-MIT-0f3d2f?style=for-the-badge" alt="Licença MIT"></a>
</p>

<p align="center">
  <a href="#-o-problema">O problema</a> ·
  <a href="#-telas">Telas</a> ·
  <a href="#-em-números">Em números</a> ·
  <a href="#-arquitetura">Arquitetura</a> ·
  <a href="#-desafios-técnicos">Desafios técnicos</a> ·
  <a href="#-qualidade">Qualidade</a> ·
  <a href="#-execução-local">Execução local</a> ·
  <a href="#-documentação">Documentação</a>
</p>

<br>

## 💡 O problema

O preço máximo de cada medicamento no Brasil é definido pela CMED e varia conforme o ICMS de cada estado. A informação é pública, mas está distribuída em planilhas com dezenas de milhares de linhas, colunas técnicas e abreviações como `COM REV CT BL AL PLAS OPC X 30`. Na prática, quem compra não sabe quanto a farmácia pode cobrar, nem que existe uma opção equivalente mais barata.

> Losartana potássica 50 mg, caixa com 30 comprimidos, em São Paulo: o preço máximo vai de **R$ 16,55** a **R$ 71,76**, conforme o fabricante. Mesma substância, mesma dose, mesma quantidade.

O **Remedin** cruza as bases abertas da ANVISA e da CMED e apresenta, em linguagem comum:

| | |
|---|---|
| 🎯 **Para que serve** | Finalidade do medicamento em termos do dia a dia, como "Pressão alta" ou "Colesterol alto" |
| 📝 **Se exige receita** | Venda livre, receita comum, receita retida na farmácia ou controle especial |
| 💰 **Preço máximo no seu estado** | Calculado pela alíquota de ICMS do estado, detectado automaticamente pela conexão |
| ⚖️ **Equivalentes mais baratos** | Mesmo princípio ativo, dose e forma, comparados pelo preço por comprimido, por ml ou por grama |
| 📋 **Bula oficial** | Link direto para a versão vigente no Bulário Eletrônico da ANVISA |
| ⭐ **Favoritos** | Salvos no próprio navegador, sem cadastro e sem envio de dados |

> [!NOTE]
> O Remedin é uma ferramenta informativa e não substitui a orientação de médico ou farmacêutico.

<br>

## 📱 Telas

<table>
  <tr>
    <td colspan="2"><img src="docs/assets/telas/inicio.png" alt="Página inicial com a busca e um exemplo real de comparação de preço"></td>
  </tr>
  <tr>
    <td colspan="2" align="center"><sub><b>Página inicial</b> com busca por nome, substância ou sintoma e um exemplo real de comparação</sub></td>
  </tr>
  <tr>
    <td width="50%"><img src="docs/assets/telas/ficha.png" alt="Ficha do medicamento com preço máximo, receita e bula"></td>
    <td width="50%"><img src="docs/assets/telas/equivalentes.png" alt="Comparação de equivalentes pelo preço por unidade"></td>
  </tr>
  <tr>
    <td align="center"><sub><b>Ficha</b> com finalidade, receita, preço máximo no estado e bula</sub></td>
    <td align="center"><sub><b>Equivalentes</b> ordenados pelo preço por unidade</sub></td>
  </tr>
  <tr>
    <td width="50%"><img src="docs/assets/telas/finalidades.png" alt="Navegação por finalidade"></td>
    <td width="50%"><img src="docs/assets/telas/favoritos.png" alt="Lista de favoritos com o preço máximo atual"></td>
  </tr>
  <tr>
    <td align="center"><sub><b>Finalidades</b> em 16 grupos, para quem não sabe o nome do remédio</sub></td>
    <td align="center"><sub><b>Favoritos</b> salvos no navegador, com o preço máximo atualizado</sub></td>
  </tr>
</table>

<br>

## 📊 Em números

<table>
  <tr>
    <td align="center" width="25%"><h3>32.776</h3><sub>medicamentos no catálogo</sub></td>
    <td align="center" width="25%"><h3>99,96%</h3><sub>dos preços cruzados com o registro</sub></td>
    <td align="center" width="25%"><h3>27</h3><sub>estados com preço por alíquota de ICMS</sub></td>
    <td align="center" width="25%"><h3>8.821</h3><sub>medicamentos com link para a bula</sub></td>
  </tr>
  <tr>
    <td align="center"><h3>391</h3><sub>testes automatizados</sub></td>
    <td align="center"><h3>20</h3><sub>decisões de arquitetura registradas</sub></td>
    <td align="center"><h3>4</h3><sub>fontes públicas atualizadas toda semana</sub></td>
    <td align="center"><h3>R$ 0</h3><sub>de custo mensal de infraestrutura</sub></td>
  </tr>
</table>

<br>

## 🏗️ Arquitetura

O núcleo do projeto é a **engenharia de dados**: um worker agendado baixa, valida, normaliza e cruza bases públicas de formatos diferentes, e uma API de leitura expõe o catálogo unificado para a interface.

```mermaid
flowchart LR
    subgraph Fontes["Fontes públicas"]
        direction TB
        A["ANVISA<br/>Registro"]
        B["CMED<br/>Preços e informação clínica"]
        C["ANVISA<br/>Lista de bulas"]
        D["DB-IP<br/>Faixas de IP por estado"]
    end

    subgraph Remedin["Remedin"]
        direction TB
        W["Worker<br/>carga semanal"]
        DB[("PostgreSQL 18<br/>catálogo unificado<br/>e busca textual")]
        API["API<br/>consultas"]
    end

    FE["Interface<br/>React"]
    U(("Cidadão"))
    BUL["Bulário Eletrônico"]

    A & B & C & D --> W
    W -->|"COPY binário"| DB
    DB --> API
    API -->|"JSON"| FE
    U --> FE
    FE -.->|"link"| BUL

    classDef fonte fill:#e1f5ee,stroke:#0f6e56,color:#0f3d2f;
    classDef nucleo fill:#0f6e56,stroke:#0f3d2f,color:#ffffff;
    classDef ui fill:#0f3d2f,stroke:#0f3d2f,color:#ffffff;

    class A,B,C,D,BUL fonte;
    class W,DB,API nucleo;
    class FE,U ui;
```

O back-end segue **Clean Architecture** com **CQRS** e um agregado de domínio `Medicine`. A regra de dependência é verificada por teste: o build falha se `Domain` ou `Application` referenciarem infraestrutura.

| Lado | Responsabilidade | Exemplos |
|---|---|---|
| **Comandos** | Cargas executadas pelo worker, que registram sua execução e ignoram arquivos já processados, e registro de acessos pela API. | `ImportRegistrySnapshot`, `ImportPriceList`, `ImportLeaflets`, `ImportIpStateRanges`, `RecordPageView` |
| **Consultas** | Leitura pela API, sem passar pelo domínio. A busca usa uma projeção com `tsvector`. | Busca, ficha, equivalentes, finalidades, localização, resumo e histórico de acessos |

API e worker são unidades de deploy separadas, e não microsserviços: as fontes mudam no máximo uma vez por mês, e serviços de ingestão independentes escreveriam nas mesmas tabelas ([ADR 0003](docs/adr/0003-monolito-modular.md)). Os diagramas C4 estão em [`docs/arquitetura-c4.md`](docs/arquitetura-c4.md).

<br>

## 🧩 Desafios técnicos

| Desafio | Solução | Decisão |
|---|---|---|
| As bases da ANVISA e da CMED não compartilham uma chave explícita. | O número de registro da ANVISA corresponde aos 9 primeiros dígitos do código de 13 dígitos da CMED. A carga é interrompida se a cobertura do cruzamento ficar abaixo de 95%. | [0002](docs/adr/0002-chave-de-cruzamento.md) |
| O usuário busca com e sem acento, por marca, substância ou sintoma. | Busca textual do PostgreSQL com pesos por campo, `unaccent` em função imutável e similaridade por trigramas (`pg_trgm`). | [0008](docs/adr/0008-relevancia-da-busca.md) |
| O preço máximo muda conforme o ICMS de cada um dos 27 estados. | Preço armazenado por alíquota e selecionado pelo estado do usuário. | [0006](docs/adr/0006-preco-por-aliquota-de-icms.md), [0012](docs/adr/0012-preco-guardado-por-aliquota-servida.md) |
| Caixas de 7, 30 e 60 comprimidos, frascos de 100 e 200 ml: o menor preço nem sempre é o mais barato. | Comparação pelo preço por comprimido, por ml ou por grama, a partir da descrição da embalagem. | [0011](docs/adr/0011-comparacao-por-unidade.md), [0017](docs/adr/0017-comparacao-de-formas-medidas.md) |
| Embalagens hospitalares, com centenas de unidades, distorcem a comparação. | Regra de domínio que identifica embalagens institucionais e as retira da comparação. | [0016](docs/adr/0016-embalagens-institucionais.md) |
| Detectar o estado sem pedir permissão, sem API paga e sem armazenar o IP. | Faixas de IP brasileiras carregadas no próprio banco, com 12 MB, consultadas por intervalo. | [0014](docs/adr/0014-estado-pela-conexao.md) |
| O Bulário Eletrônico não permite acesso automatizado aos PDFs. | Lista oficial de bulas importada e link direto para a versão vigente de cada medicamento. | [0015](docs/adr/0015-bula-por-link-ao-bulario.md) |
| Hospedagem gratuita, com API e banco que hibernam por inatividade. | Aviso de carregamento na interface, verificação diária de produção e migrations aplicadas automaticamente. | [0018](docs/adr/0018-migrations-automaticas.md) |
| Medir o alcance do projeto sem coletar dados pessoais nem usar ferramentas de terceiros. | Registro próprio de acessos com estado, aparelho e página, sem IP e sem termo de busca, e painel restrito com senha guardada só como hash. | [0020](docs/adr/0020-contagem-de-acessos-sem-dados-pessoais.md) |

<br>

## ✅ Qualidade

- **391 testes automatizados**: 270 no back-end, em cinco projetos (domínio, aplicação, infraestrutura, arquitetura e integração), e 121 no front-end.
- **Testes de integração com PostgreSQL 18 real**, em contêiner (Testcontainers), cobrindo busca, ficha, equivalentes, finalidades e carga ([ADR 0019](docs/adr/0019-testes-de-integracao.md)).
- **Testes de arquitetura** (NetArchTest) que garantem a regra de dependência entre camadas.
- **Testes do front-end** (Vitest e Testing Library) cobrindo a interpretação das embalagens da CMED, o preço por unidade, os favoritos, a detecção do estado e os componentes de busca.
- **CI** com build em Release, avisos tratados como erro (`-warnaserror`), lint e testes do front-end.
- **Verificação diária de produção**: API, busca, site e ficha.
- **20 ADRs** registrando o contexto e a justificativa de cada decisão relevante.

<br>

## 🛠️ Tecnologias

<p align="center">
  <img src="https://skillicons.dev/icons?i=cs,dotnet,postgres,react,ts,vite,vitest,docker,githubactions" alt="C#, .NET, PostgreSQL, React, TypeScript, Vite, Vitest, Docker e GitHub Actions">
</p>

| Camada | Tecnologia |
|---|---|
| **Back-end** | .NET 9, ASP.NET Core Minimal API, Entity Framework Core 9 com Npgsql |
| **Banco de dados** | PostgreSQL 18, `tsvector`, `pg_trgm`, `unaccent` e `COPY` binário |
| **Front-end** | React 19, TypeScript, Vite, React Router, CSS Modules |
| **Testes** | xUnit, NetArchTest, Testcontainers, Vitest, Testing Library |
| **Infraestrutura** | Docker, GitHub Actions, Render e Neon, todos em planos gratuitos |

<details>
<summary><b>📂 Estrutura do repositório</b></summary>

<br>

```
remedin/
├── docs/                        # Análises das fontes, ADRs, diagramas C4 e runbook
├── src/
│   ├── Remedin.Domain/          # Regras de negócio
│   ├── Remedin.Application/     # Comandos, consultas e interfaces
│   ├── Remedin.Infrastructure/  # Banco de dados, leitura das fontes e migrations
│   ├── Remedin.Api/             # API publicada
│   ├── Remedin.Worker/          # Cargas de dados
│   └── Remedin.Web/             # Interface web
├── tests/                       # Domínio, aplicação, infraestrutura, arquitetura e integração
├── data/                        # Amostras das bases da ANVISA e da CMED
├── scripts/                     # Scripts de análise das bases
└── docker-compose.yml           # Banco, API e worker para desenvolvimento local
```

</details>

<br>

## ▶️ Execução local

<details>
<summary><b>Back-end</b> (.NET 9 e Docker)</summary>

<br>

```bash
docker compose up -d db
dotnet tool install --global dotnet-ef --version "9.0.*"
dotnet ef database update -p src/Remedin.Infrastructure -s src/Remedin.Api
dotnet run --project src/Remedin.Worker
dotnet run --project src/Remedin.Api
```

O worker executa as cargas uma vez e encerra. A primeira execução baixa todas as fontes e leva alguns minutos.

O banco local usa a porta **5433**, e não a 5432, para não conflitar com um PostgreSQL instalado na máquina. Se esse conflito ocorrer, a mensagem exibida é `role "remedin" does not exist`, porque a conexão é feita no PostgreSQL local.

As extensões `unaccent` e `pg_trgm` são criadas pela própria migration, para que o mesmo schema seja usado em desenvolvimento e em produção.

Para verificar a API: `curl http://localhost:5032/health` retorna `Healthy`, ou status 503 se o banco estiver indisponível.

</details>

<details>
<summary><b>Interface</b> (Node 22)</summary>

<br>

```bash
cd src/Remedin.Web
npm install
npm run dev
```

A interface abre em `http://localhost:5173` e consome a API pelo endereço definido em `.env.development`. A origem do front-end precisa constar em `Cors:AllowedOrigins` na configuração da API. Caso contrário, o navegador bloqueia as requisições.

</details>

<details>
<summary><b>Testes</b></summary>

<br>

```bash
dotnet test                         # back-end
cd src/Remedin.Web && npm test      # front-end
```

Os testes de integração do back-end iniciam um PostgreSQL 18 em contêiner, por isso o Docker precisa estar em execução.

</details>

<details>
<summary><b>Somente com Docker</b>, sem o SDK do .NET</summary>

<br>

```bash
docker compose up -d --build          # banco e API
docker compose run --rm worker        # cargas de dados, sob demanda
```

Nesse modo a API usa a configuração por variáveis de ambiente, como em produção, e ocupa a porta 5032. Por isso não pode rodar ao mesmo tempo que o `dotnet run`. O schema continua sendo aplicado pelo `dotnet ef database update`.

</details>

<br>

## 📚 Documentação

| Documento | Conteúdo |
|---|---|
| [Arquitetura C4](docs/arquitetura-c4.md) | Diagramas de contexto e de contêineres, organização do código |
| [Decisões de arquitetura](docs/adr/) | 20 ADRs com contexto, decisão, justificativa e consequências |
| [Análise da base da ANVISA](docs/analise-dados-anvisa.md) | Estrutura, volume e qualidade dos dados de registro |
| [Análise da base da CMED](docs/analise-dados-cmed.md) | Estrutura dos preços e cobertura do cruzamento com o registro |
| [Acessibilidade e desempenho](docs/acessibilidade-e-desempenho.md) | Verificações de acessibilidade pelo padrão internacional WCAG, contraste, tamanho dos botões, carregamento e melhorias aplicadas |
| [Runbook](docs/runbook.md) | Publicação, migrations, cargas, troca de senha e resolução de problemas |

### Fontes de dados

| Fonte | Responsável | Uso |
|---|---|---|
| [Medicamentos Registrados no Brasil](https://dados.gov.br/dataset/medicamentos-registrados-no-brasil) | ANVISA | Registro, situação, princípio ativo e fabricante |
| [Preço de Medicamentos](https://dados.gov.br/dados/conjuntos-dados/preco-de-medicamentos-no-brasil-consumidor) | CMED | Preço máximo ao consumidor por alíquota e informação clínica |
| [Lista de bulas](https://dados.anvisa.gov.br/dados/CONSULTAS/DOCUMENTOS/) | ANVISA | Medicamentos com bula e data da versão vigente |
| [Bulário Eletrônico](https://consultas.anvisa.gov.br/#/bulario/) | ANVISA | Bula completa, acessada por link |
| [IP to City Lite](https://db-ip.com/db/download/ip-to-city-lite) | DB-IP | Faixas de IP por estado |

O Remedin cita as fontes e apresenta a informação como derivada dos dados oficiais, sem se apresentar como fonte oficial.

<br>

## 📜 Licença

Distribuído sob a licença **MIT**. Veja o arquivo [`LICENSE`](LICENSE).

Os dados de medicamentos pertencem à ANVISA e à CMED e são utilizados conforme as licenças de dados abertos das respectivas fontes. A localização aproximada usa dados de [IP Geolocation by DB-IP](https://db-ip.com), sob licença Creative Commons BY 4.0.

<br>

<p align="center">
  <a href="https://remedin.onrender.com"><b>remedin.onrender.com</b></a>
  <br>
  <sub>Informação de medicamentos acessível a todos.</sub>
</p>
