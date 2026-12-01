# ADR 0018: Aplicação automática de migrations no merge

**Status:** aceita · **Data:** 09/11/2026

## Contexto

O workflow de migrations era executado apenas manualmente, para evitar que o schema do banco ficasse à frente da versão publicada da API em caso de atraso no deploy.

Em novembro de 2026, uma migration foi incorporada à branch `main` sem a execução do workflow, e a carga agendada falhou porque a tabela de faixas de IP não existia.

## Decisão

O workflow de migrations passa a ser executado automaticamente em todo push na `main` que altere a pasta de migrations. A execução manual continua disponível.

## Justificativa

As migrations do projeto são aditivas: criam tabelas ou acrescentam colunas. A versão anterior da API ignora estruturas que não utiliza, de modo que a aplicação imediata não causa falhas.

O risco efetivo era a omissão da etapa manual, que só se manifesta na carga seguinte, dias após o merge.

## Consequências

Migrations que removam ou renomeiem estruturas continuam exigindo procedimento manual, porque nesse caso a ordem entre deploy e alteração de schema é relevante. O [runbook](../runbook.md) descreve como dividir a mudança em duas entregas.

Migrations que acrescentam colunas calculadas durante a carga, como a classificação de embalagens institucionais, são criadas com valor padrão. Nesses casos, é necessário executar a carga com reprocessamento após o merge.
