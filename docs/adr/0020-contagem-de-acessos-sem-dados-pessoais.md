# ADR 0020: Contagem de acessos sem dados pessoais

**Status:** aceita · **Data:** 03/12/2026

## Contexto

Para acompanhar o uso do Remedin e avaliar o alcance do projeto, é necessário saber quantas pessoas acessam o site, de quais estados, por qual tipo de aparelho e quais páginas e medicamentos são mais consultados.

O sistema não coleta dados pessoais: não há cadastro, os favoritos ficam no navegador ([ADR 0013](0013-favoritos-no-navegador.md)) e o IP usado para sugerir o estado não é guardado ([ADR 0014](0014-estado-pela-conexao.md)). A medição precisa manter esse compromisso.

Foram avaliadas três alternativas:

| Alternativa | Limitação |
|---|---|
| Google Analytics | Usa cookies e envia dados de navegação a terceiros, o que exige aviso de consentimento pela LGPD |
| Ferramentas sem cookie, como Plausible ou Umami | Exigem plano pago ou a hospedagem de mais um serviço |
| Registro próprio no banco do sistema | Requer tabela, endpoints e painel de consulta |

## Decisão

Registrar os acessos no próprio banco, com um painel restrito em `/admin`.

**Registro.** A cada troca de página, a interface envia para `POST /visitas` a página visitada e um identificador de sessão. A API grava:

| Campo | Conteúdo |
|---|---|
| Data e hora | Momento do registro |
| Página | Apenas rotas conhecidas, como `/medicamento/155840428`. A busca é gravada como `/busca`, sem o termo digitado. Qualquer outro endereço é gravado como `/outra`. |
| Estado | Obtido pelas faixas de IP já existentes no banco |
| Aparelho | Celular ou computador, deduzido do User-Agent, que não é gravado |
| Sessão | Identificador aleatório gerado pela aba do navegador, descartado quando a aba é fechada |

O IP é usado apenas para consultar o estado e como chave, em memória, do limite de 60 registros por minuto por conexão. Não é gravado nem registrado em log. Robôs de busca e ferramentas de teste, identificados pelo User-Agent, não são contados.

**Painel.** O acesso usa um único usuário, definido pelas variáveis de ambiente `Admin__Username` e `Admin__PasswordHash`. A senha é armazenada apenas como hash PBKDF2-SHA256 com salt. O login é limitado a 5 tentativas a cada 5 minutos por conexão e devolve um token protegido pelo Data Protection do ASP.NET Core, válido por 8 horas. A interface envia o token no cabeçalho `Authorization` e o guarda apenas na aba atual.

No painel, um acesso corresponde a uma sessão, isto é, à visita de uma pessoa, independentemente de quantas páginas ela abra. Os totais de hoje, dos últimos 7 dias e dos últimos 30 dias, o gráfico diário e a divisão por estado e por aparelho contam sessões. As páginas e os medicamentos mais vistos contam páginas vistas, porque medem o que é mais consultado. O histórico lista cada página vista, paginado. Os períodos são calculados pelo horário de Brasília.

## Justificativa

É a única alternativa que mede o uso sem enviar dados de navegação a terceiros e sem custo adicional. Nenhum campo gravado identifica a pessoa, e por isso não há necessidade de aviso de consentimento.

O termo de busca não é gravado porque pode conter informação de saúde digitada pelo usuário.

O painel usa token em vez de cookie porque a interface (`remedin.onrender.com`) e a API (`remedin-api.onrender.com`) são tratadas pelo navegador como sites diferentes: `onrender.com` faz parte da Public Suffix List, e os navegadores bloqueiam cookies entre sites.

## Consequências

O histórico começa na publicação desta mudança. Não há dados de acessos anteriores.

Os números representam um mínimo, não o total exato: visitas com JavaScript bloqueado, ou feitas enquanto a API está indisponível, não são registradas.

Os acessos do próprio administrador, ao navegar pelo site, também são contados.

Cada registro ocupa algumas dezenas de bytes. Com 100 acessos por dia, o volume anual fica em poucos megabytes, dentro do limite de 1 GB do plano gratuito do Neon.

As chaves do Data Protection ficam apenas no contêiner da API. Quando a API é reiniciada ou publicada, as sessões do painel deixam de valer e é necessário entrar novamente.
