# Runbook

Procedimentos de operação do Remedin em produção, organizados por situação.

Para executar o projeto localmente, consulte a seção "Execução local" do [README](../README.md).

## Componentes em produção

| Componente | Hospedagem | Endereço ou local |
|---|---|---|
| Interface | Render, site estático | https://remedin.onrender.com |
| API | Render, Docker, região Ohio | https://remedin-api.onrender.com |
| Banco de dados | Neon, PostgreSQL 18, região us-east-2 (Ohio) | Painel do Neon |
| Carga de dados | GitHub Actions, toda segunda-feira às 06:17 (horário de Brasília) | Actions → Carga de dados |
| Migrations | GitHub Actions, automático no merge com migration nova, ou manual | Actions → Migrations |
| Verificação diária | GitHub Actions, todos os dias às 08:43 (horário de Brasília) | Actions → Verificação de produção |
| Painel de acessos | Parte da interface, com dados da API | https://remedin.onrender.com/admin |

A configuração dos serviços do Render está em [`render.yaml`](../render.yaml). Alterações nesse arquivo passam a valer após o merge na `main`.

A string de conexão do banco é configurada em dois lugares, com o mesmo valor:

- GitHub: secret `DATABASE_CONNECTION`, usado pela carga e pelas migrations;
- Render: variável `ConnectionStrings__Remedin` do serviço `remedin-api`.

O formato é o do Npgsql, diferente da URL exibida pelo Neon:

```
Host=...neon.tech;Database=neondb;Username=neondb_owner;Password=...;SSL Mode=Require;Channel Binding=Require
```

## Publicação de mudanças

Após o merge na `main`, o pipeline de CI é executado e, se aprovado, o Render publica automaticamente o que foi alterado: a API, quando há mudança no código .NET ou no `Dockerfile`, e a interface, quando há mudança em `src/Remedin.Web`.

### Mudanças com migration

O workflow de migrations é executado automaticamente quando o merge altera a pasta `src/Remedin.Infrastructure/Persistence/Migrations` ([ADR 0018](adr/0018-migrations-automaticas.md)). O Render publica a API em paralelo, portanto, por alguns minutos, a versão nova pode estar em execução com o schema anterior, ou o inverso.

Por esse motivo, toda migration deve ser compatível com a versão anterior da API:

- **Permitido:** criar tabela, acrescentar coluna ou índice.
- **Não permitido em uma única entrega:** remover ou renomear tabela ou coluna utilizada pela versão em produção. Nesse caso, divida a mudança em duas entregas: primeiro publique a API sem uso da estrutura e, em seguida, publique a migration que a remove.

**Migration que acrescenta coluna calculada na carga** (por exemplo, `presentations.institutional`): a coluna é criada com valor padrão. Após o merge, execute a carga de dados com a opção "reprocessar" marcada para preencher os valores.

### Aplicar migration manualmente

Actions → Migrations → Run workflow. Apenas as migrations pendentes são aplicadas. Executar com o banco atualizado não altera nada.

## Carga de dados

A carga é executada automaticamente toda segunda-feira, nesta ordem:

| Etapa | Fonte | Frequência de publicação da fonte |
|---|---|---|
| Registro | ANVISA, medicamentos registrados | Mensal |
| Preço | CMED, lista de preços | Mensal |
| Bulas | ANVISA, lista de bulas | Variável |
| Faixas de IP | DB-IP, IP to City Lite | Mensal |

Quando a fonte não publicou um arquivo novo, a etapa termina com o status `Skipped`, sem gravar dados. Esse é o comportamento esperado na maior parte das semanas. A etapa de faixas de IP verifica o mês da publicação antes de baixar o arquivo, que tem mais de 100 MB.

**Forçar uma carga**, por exemplo após alterar uma regra de leitura: Actions → Carga de dados → Run workflow, com a opção "reprocessar" marcada.

**Histórico de execuções**, além da aba Actions:

```sql
SELECT source, outcome, rows_read, accepted, started_at
FROM ingestion_runs
ORDER BY started_at DESC
LIMIT 10;
```

**Falha na carga:** o GitHub envia um e-mail, e os dados da carga anterior continuam disponíveis. Uma falha em uma etapa não desfaz as etapas anteriores: se a carga das faixas de IP falhar, por exemplo, o catálogo atualizado permanece gravado. Verifique o log do job:

- **Erro de rede ou HTTP:** a fonte estava indisponível. Execute novamente mais tarde.
- **"Cobertura do cruzamento abaixo do mínimo":** menos de 95% dos preços corresponderam a um medicamento registrado. Normalmente indica mudança no formato do arquivo da CMED. Não force a carga antes de analisar o arquivo.
- **`relation "..." does not exist`:** uma migration não foi aplicada. Execute o workflow de migrations e, em seguida, a carga.

## Troca da senha do banco

Obrigatória sempre que a senha for exposta fora dos dois locais de configuração, como em chat, issue, commit, log ou captura de tela. Os logs do GitHub Actions deste repositório são públicos.

1. Neon → projeto `remedin` → Connect → Reset password.
2. GitHub → Settings → Secrets and variables → Actions → editar `DATABASE_CONNECTION`.
3. Render → `remedin-api` → Environment → editar `ConnectionStrings__Remedin` → salvar e publicar.

Entre os passos 1 e 3, a API fica sem acesso ao banco. Execute os três passos em sequência.

## Painel de acessos

O painel em `/admin` usa um único usuário, configurado no Render, serviço `remedin-api`, em Environment ([ADR 0020](adr/0020-contagem-de-acessos-sem-dados-pessoais.md)):

| Variável | Conteúdo |
|---|---|
| `Admin__Username` | Nome de usuário do painel |
| `Admin__PasswordHash` | Hash da senha, no formato `pbkdf2-sha256$iterações$salt$hash` |

Sem as duas variáveis, o painel recusa qualquer login.

**Gerar o hash da senha.** O comando abaixo pede a senha sem exibi-la e imprime o hash. A senha não fica no histórico do terminal.

```bash
python3 -c "import hashlib,os,base64,getpass; s=os.urandom(16); p=getpass.getpass('Senha: ').encode(); print('pbkdf2-sha256\$100000\$'+base64.b64encode(s).decode()+'\$'+base64.b64encode(hashlib.pbkdf2_hmac('sha256',p,s,100000)).decode())"
```

Copie a linha impressa para `Admin__PasswordHash`, salve e publique o serviço. Nunca registre a senha em texto em issue, commit ou chat.

**Trocar a senha.** Gere um novo hash e substitua o valor da variável. As sessões abertas continuam válidas até expirar, em no máximo 8 horas, ou até a próxima publicação da API.

**Muitas tentativas.** Após 5 tentativas de login em 5 minutos, a API responde com status 429 e o painel pede para aguardar.

**Execução local.** Defina as mesmas variáveis no terminal antes do `dotnet run`, por exemplo `export Admin__Username=admin` e `export Admin__PasswordHash='...'`, com o hash entre aspas simples.

## Resolução de problemas

**A primeira consulta leva cerca de 25 segundos.** Comportamento esperado: a API estava suspensa por inatividade. A interface exibe um aviso de carregamento após 2,5 segundos de espera.

**O site abre, mas nenhuma consulta carrega, e o console do navegador indica erro de CORS.** O endereço da interface não corresponde a `Cors__AllowedOrigins__0` no `render.yaml`.

**`/health` retorna 503.** O log da API no Render informa a causa na linha do health check. "Timeout" logo após um período de inatividade indica que o Neon está sendo retomado e se resolve sozinho. "Password authentication failed" indica problema de senha: veja a seção anterior.

**A verificação diária falhou.** O nome da etapa com falha indica o componente afetado: API, busca, site ou ficha.

**O estado não é detectado automaticamente.** Verifique se a última execução da etapa de faixas de IP terminou com sucesso e se a tabela `ip_state_ranges` contém registros. Na ausência de detecção, o site usa SP e o funcionamento não é afetado.

**Os agendamentos deixaram de ser executados.** O GitHub desativa agendamentos de repositórios públicos após 60 dias sem commits e envia um aviso por e-mail. Para reativar: Actions → workflow → Enable workflow.

## Limites dos planos gratuitos

| Serviço | Limite | Efeito |
|---|---|---|
| Render, API | Suspensão após 15 minutos sem acesso; 0,1 CPU e 512 MB de memória | A primeira requisição leva cerca de 25 segundos; as seguintes, cerca de 0,2 segundo |
| Render, interface | Distribuída por CDN | Não é suspensa |
| Neon | 1 GB de armazenamento por projeto; 100 horas de processamento por mês; suspensão após 5 minutos ocioso | O banco ocupa cerca de 110 MB, incluindo 12 MB de faixas de IP |
| GitHub Actions | Minutos ilimitados em repositório público | Agendamentos desativados após 60 dias sem atividade |

**Não utilize monitoramento externo com acessos frequentes.** Ele manteria a API e o banco ativos continuamente, e o plano gratuito do Neon limita as horas de processamento. A verificação diária cobre essa necessidade sem esse custo.

**Antes de uma apresentação**, acesse o site alguns minutos antes, para que a API já esteja ativa.
