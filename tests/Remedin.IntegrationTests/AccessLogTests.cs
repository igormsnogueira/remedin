using Remedin.Application.Analytics;
using Remedin.Application.Catalog.Search;
using Remedin.Infrastructure.Persistence;

namespace Remedin.IntegrationTests;

[Collection(PostgresCollection.Name)]
public sealed class AccessLogTests(PostgresFixture database) : IAsyncLifetime
{
    private static readonly Guid First = Guid.NewGuid();
    private static readonly Guid Second = Guid.NewGuid();
    private static readonly Guid LastWeek = Guid.NewGuid();
    private static readonly Guid LongAgo = Guid.NewGuid();

    public async Task InitializeAsync()
    {
        await database.ResetAsync();
        await database.LoadAsync(SampleCatalog.Registry(), SampleCatalog.Prices());
    }

    public Task DisposeAsync() => Task.CompletedTask;

    [Fact]
    public async Task Conta_acessos_e_sessoes_por_periodo()
    {
        await AddVisitsFromSeveralPeriodsAsync();

        var summary = await SummarizeAsync();

        Assert.Equal(new AccessTotals(Views: 3, Sessions: 2), summary.Today);
        Assert.Equal(new AccessTotals(Views: 3, Sessions: 2), summary.LastSevenDays);
        Assert.Equal(new AccessTotals(Views: 4, Sessions: 3), summary.LastThirtyDays);
    }

    [Fact]
    public async Task Tem_uma_linha_para_cada_um_dos_ultimos_30_dias_mesmo_sem_acesso()
    {
        await AddVisitsFromSeveralPeriodsAsync();

        var summary = await SummarizeAsync();

        Assert.Equal(30, summary.Daily.Count);
        Assert.Equal(3, summary.Daily[^1].Views);
        Assert.Equal(2, summary.Daily[^1].Sessions);
        Assert.Equal(4, summary.Daily.Sum(day => day.Views));
        Assert.Equal(summary.Daily.OrderBy(day => day.Date), summary.Daily);
    }

    [Fact]
    public async Task Conta_sessoes_por_estado_e_aparelho_e_paginas_por_secao()
    {
        await AddAsync("/medicamento/101000003", First, "SC", Devices.Mobile);
        await AddAsync("/medicamento/101000001", First, "SC", Devices.Mobile);
        await AddAsync("/busca", Second, "SP", Devices.Desktop);
        await AddAsync("/finalidades/C", Second, null, Devices.Desktop);
        await AddAsync("/", LastWeek, "SC", Devices.Mobile);

        var summary = await SummarizeAsync();

        Assert.Equal(new AccessCount[] { new("SC", 2), new("SP", 1), new(null, 1) }, summary.States);
        Assert.Equal(new AccessCount[] { new(Devices.Mobile, 2), new(Devices.Desktop, 1) }, summary.Devices);
        Assert.Equal(
            new AccessCount[]
            {
                new("/medicamento/:registro", 2), new("/", 1), new("/busca", 1), new("/finalidades/:codigo", 1),
            },
            summary.Sections);
    }

    [Fact]
    public async Task Remedios_mais_vistos_trazem_o_nome_do_catalogo()
    {
        await AddAsync($"/medicamento/{SampleCatalog.Losartana}", First);
        await AddAsync($"/medicamento/{SampleCatalog.Losartana}", Second);
        await AddAsync($"/medicamento/{SampleCatalog.Dipirona}", First);
        await AddAsync("/medicamento/999999999", First);

        var summary = await SummarizeAsync();

        Assert.Equal(
            new MedicineAccess[]
            {
                new(SampleCatalog.Losartana, "LOSARTANA POTÁSSICA", 2),
                new(SampleCatalog.Dipirona, "DIPIRONA", 1),
            },
            summary.Medicines);
    }

    [Fact]
    public async Task Historico_mostra_o_mais_recente_primeiro_em_paginas()
    {
        await AddAsync("/", First, ago: TimeSpan.FromMinutes(30));
        await AddAsync($"/medicamento/{SampleCatalog.Losartana}", First, ago: TimeSpan.FromMinutes(20));
        await AddAsync("/favoritos", Second, "SP", Devices.Desktop, ago: TimeSpan.FromMinutes(10));

        await using var context = database.CreateContext();
        var history = await new PostgresAccessLog(context).ListAsync(Page.Of(1, 2), CancellationToken.None);

        Assert.Equal(3, history.Total);
        Assert.True(history.HasNext);
        Assert.Equal(
            new[] { "/favoritos", $"/medicamento/{SampleCatalog.Losartana}" },
            history.Items.Select(entry => entry.Page));
        Assert.Equal("SP", history.Items[0].State);
        Assert.Null(history.Items[0].MedicineName);
        Assert.Equal("LOSARTANA POTÁSSICA", history.Items[1].MedicineName);
    }

    private async Task AddVisitsFromSeveralPeriodsAsync()
    {
        await AddAsync("/", First);
        await AddAsync("/busca", First);
        await AddAsync("/", Second);
        await AddAsync("/", LastWeek, ago: TimeSpan.FromDays(10));
        await AddAsync("/", LongAgo, ago: TimeSpan.FromDays(40));
    }

    private async Task AddAsync(
        string page,
        Guid session,
        string? state = "SC",
        string device = Devices.Mobile,
        TimeSpan? ago = null)
    {
        await using var context = database.CreateContext();
        await new PostgresAccessLog(context).AddAsync(
            new PageView(DateTimeOffset.UtcNow - (ago ?? TimeSpan.Zero), page, session, state, device),
            CancellationToken.None);
    }

    private async Task<AccessSummary> SummarizeAsync()
    {
        await using var context = database.CreateContext();
        return await new PostgresAccessLog(context).SummarizeAsync(CancellationToken.None);
    }
}
