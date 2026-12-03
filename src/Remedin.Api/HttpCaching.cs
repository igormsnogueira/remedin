namespace Remedin.Api;

public static class HttpCaching
{
    // Os dados mudam no máximo uma vez por semana. Reaproveitar a resposta no navegador evita
    // nova consulta ao voltar de página e cobre os minutos em que a API está suspensa.
    public static RouteHandlerBuilder CacheInBrowser(this RouteHandlerBuilder builder, TimeSpan duration)
    {
        var header = $"public, max-age={(int)duration.TotalSeconds}";

        return builder.AddEndpointFilter(async (context, next) =>
        {
            var response = context.HttpContext.Response;

            // Só respostas de sucesso: um 404 ou 400 não deve ficar guardado.
            response.OnStarting(() =>
            {
                if (response.StatusCode == StatusCodes.Status200OK)
                {
                    response.Headers.CacheControl = header;
                }

                return Task.CompletedTask;
            });

            return await next(context);
        });
    }
}
