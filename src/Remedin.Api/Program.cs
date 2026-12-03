using System.Threading.RateLimiting;
using Microsoft.AspNetCore.HttpLogging;
using Remedin.Api;
using Remedin.Application;
using Remedin.Application.Analytics;
using Remedin.Application.Catalog.Search;
using Remedin.Application.Location;
using Remedin.Domain.Medicines;
using Remedin.Infrastructure;

var builder = WebApplication.CreateBuilder(args);

var connectionString = builder.Configuration.GetConnectionString("Remedin")
    ?? throw new InvalidOperationException("Connection string 'Remedin' não configurada.");

builder.Services.AddApplication();
builder.Services.AddInfrastructure(connectionString);

builder.Services.AddDataProtection();
builder.Services.Configure<AdminOptions>(builder.Configuration.GetSection(AdminOptions.Section));
builder.Services.AddSingleton<AdminAccess>();

// O IP é só a chave do contador, em memória. Não vai para log nem para o banco.
const string VisitsLimit = "visitas";
const string LoginLimit = "login";

builder.Services.AddRateLimiter(options =>
{
    options.RejectionStatusCode = StatusCodes.Status429TooManyRequests;

    options.AddPolicy(VisitsLimit, context => RateLimitPartition.GetFixedWindowLimiter(
        ClientAddress.From(context)?.ToString() ?? "desconhecido",
        _ => new FixedWindowRateLimiterOptions { PermitLimit = 60, Window = TimeSpan.FromMinutes(1) }));

    options.AddPolicy(LoginLimit, context => RateLimitPartition.GetFixedWindowLimiter(
        ClientAddress.From(context)?.ToString() ?? "desconhecido",
        _ => new FixedWindowRateLimiterOptions { PermitLimit = 5, Window = TimeSpan.FromMinutes(5) }));
});

builder.Services.AddHealthChecks().AddCheck<DatabaseHealthCheck>("postgres");

// Sem cabeçalhos no log: eles podem carregar dado pessoal.
builder.Services.AddHttpLogging(options =>
{
    options.LoggingFields = HttpLoggingFields.RequestMethod
        | HttpLoggingFields.RequestPath
        | HttpLoggingFields.RequestQuery
        | HttpLoggingFields.ResponseStatusCode
        | HttpLoggingFields.Duration;
    options.CombineLogs = true;
});

const string FrontendCors = "frontend";
var allowedOrigins = builder.Configuration.GetSection("Cors:AllowedOrigins").Get<string[]>() ?? [];

builder.Services.AddCors(options => options.AddPolicy(
    FrontendCors,
    policy => policy.WithOrigins(allowedOrigins).AllowAnyHeader().AllowAnyMethod()));

var app = builder.Build();

app.UseWhen(
    context => !context.Request.Path.StartsWithSegments("/health"),
    branch => branch.UseHttpLogging());

app.UseCors(FrontendCors);

app.UseRateLimiter();

app.MapHealthChecks("/health");

// Curto o bastante para a carga semanal aparecer no mesmo dia.
var catalogCache = TimeSpan.FromMinutes(10);

app.MapGet("/estados", () => StateOptions.All).CacheInBrowser(TimeSpan.FromDays(1));

// O IP serve só para esta consulta: não vai para o log nem para o banco.
app.MapGet("/localizacao", async (
    HttpContext http,
    IStateLocator locator,
    CancellationToken cancellationToken) =>
{
    http.Response.Headers.CacheControl = "private, no-store";

    var address = ClientAddress.From(http);

    if (address is null || ClientAddress.IsPrivate(address))
    {
        return Results.Ok(new { state = (string?)null });
    }

    var state = await locator.FindStateAsync(address, cancellationToken);
    return Results.Ok(new { state });
});

app.MapGet("/medicamentos", async (
    string? q,
    IMedicineSearch search,
    CancellationToken cancellationToken,
    string uf = IcmsRates.DefaultState,
    int pagina = 1,
    int limite = Page.DefaultSize) =>
{
    if (string.IsNullOrWhiteSpace(q))
    {
        return Results.BadRequest(new { erro = "Informe o termo de busca em 'q'." });
    }

    if (!IcmsRates.TryGet(uf, out var rate))
    {
        return InvalidState(uf);
    }

    var results = await search.SearchAsync(q, uf, Page.Of(pagina, limite), cancellationToken);

    return Results.Ok(new SearchResults(q, uf.ToUpperInvariant(), rate, results));
}).CacheInBrowser(catalogCache);

app.MapGet("/medicamentos/{registro}", async (
    string registro,
    IMedicineDetails details,
    CancellationToken cancellationToken,
    string uf = IcmsRates.DefaultState) =>
{
    if (!IcmsRates.TryGet(uf, out _))
    {
        return InvalidState(uf);
    }

    var medicine = await details.FindAsync(registro, uf, cancellationToken);

    return medicine is null ? Results.NotFound() : Results.Ok(medicine);
}).CacheInBrowser(catalogCache);

app.MapGet("/finalidades", async (
    IMedicinePurposes purposes,
    CancellationToken cancellationToken) => await purposes.ListAsync(cancellationToken))
    .CacheInBrowser(TimeSpan.FromHours(1));

app.MapGet("/finalidades/{codigo}", async (
    string codigo,
    IMedicinePurposes purposes,
    CancellationToken cancellationToken,
    string uf = IcmsRates.DefaultState,
    int pagina = 1,
    int limite = Page.DefaultSize) =>
{
    if (!IcmsRates.TryGet(uf, out _))
    {
        return InvalidState(uf);
    }

    var result = await purposes.FindAsync(codigo, uf, Page.Of(pagina, limite), cancellationToken);

    return result is null ? Results.NotFound() : Results.Ok(result);
}).CacheInBrowser(catalogCache);

app.MapGet("/medicamentos/{registro}/alternativas", async (
    string registro,
    IMedicineAlternatives alternatives,
    CancellationToken cancellationToken,
    string uf = IcmsRates.DefaultState) =>
{
    if (!IcmsRates.TryGet(uf, out _))
    {
        return InvalidState(uf);
    }

    var result = await alternatives.FindAsync(registro, uf, cancellationToken);

    return result is null ? Results.NotFound() : Results.Ok(result);
}).CacheInBrowser(catalogCache);

app.MapPost("/visitas", async (
    PageVisitRequest request,
    HttpContext http,
    RecordPageView record,
    CancellationToken cancellationToken) =>
{
    if (request.Session == Guid.Empty)
    {
        return Results.BadRequest(new { erro = "Informe a sessão em 'session'." });
    }

    var address = ClientAddress.From(http);

    await record.ExecuteAsync(
        new PageVisit(
            request.Page ?? string.Empty,
            request.Session,
            address is null || ClientAddress.IsPrivate(address) ? null : address,
            http.Request.Headers.UserAgent.ToString()),
        cancellationToken);

    return Results.NoContent();
}).RequireRateLimiting(VisitsLimit);

app.MapPost("/admin/login", (AdminLoginRequest request, AdminAccess access, HttpContext http) =>
{
    http.Response.Headers.CacheControl = "no-store";

    var session = access.SignIn(request.Username, request.Password);

    return session is null ? Results.Unauthorized() : Results.Ok(session);
}).RequireRateLimiting(LoginLimit);

var admin = app.MapGroup("/admin").AddEndpointFilter(async (context, next) =>
{
    var http = context.HttpContext;
    http.Response.Headers.CacheControl = "no-store";

    var access = http.RequestServices.GetRequiredService<AdminAccess>();

    return access.IsValid(AdminAccess.BearerToken(http.Request))
        ? await next(context)
        : Results.Unauthorized();
});

admin.MapGet("/resumo", (IAccessReport report, CancellationToken cancellationToken) =>
    report.SummarizeAsync(cancellationToken));

admin.MapGet("/acessos", (IAccessReport report, CancellationToken cancellationToken, int pagina = 1) =>
    report.ListAsync(Page.Of(pagina, Page.MaximumSize), cancellationToken));

app.Run();

static IResult InvalidState(string uf) =>
    Results.BadRequest(new
    {
        erro = $"Unidade da federação desconhecida: '{uf}'.",
        aceitos = IcmsRates.States.Order(),
    });
