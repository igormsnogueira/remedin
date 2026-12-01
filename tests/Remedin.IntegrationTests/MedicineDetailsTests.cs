using Remedin.Application.Catalog.Ingestion;
using Remedin.Application.Catalog.Search;
using Remedin.Infrastructure.Persistence;
using static Remedin.IntegrationTests.SampleCatalog;

namespace Remedin.IntegrationTests;

[Collection(PostgresCollection.Name)]
public sealed class MedicineDetailsTests(PostgresFixture database) : IAsyncLifetime
{
    public async Task InitializeAsync()
    {
        await database.ResetAsync();
        await database.LoadAsync(Registry(), Prices());
    }

    public Task DisposeAsync() => Task.CompletedTask;

    private async Task<MedicineDetail?> FindAsync(string registration, string state)
    {
        await using var context = database.CreateContext();
        return await new PostgresMedicineDetails(context).FindAsync(registration, state, CancellationToken.None);
    }

    [Fact]
    public async Task Ficha_traz_as_embalagens_com_o_preco_do_estado()
    {
        var detail = await FindAsync(Dipirona, "SP");

        Assert.NotNull(detail);
        Assert.Equal("DIPIRONA", detail.Name);
        Assert.Equal(3, detail.Presentations.Count);
        Assert.Equal(10.00m, detail.CheapestConsumerPrice);
        Assert.Equal("Analgésico e antitérmico de venda livre", detail.Purpose);
    }

    [Fact]
    public async Task Embalagens_institucionais_vem_marcadas()
    {
        var detail = await FindAsync(Dipirona, "SP");

        Assert.NotNull(detail);
        var institutional = detail.Presentations.Where(p => p.Institutional).Select(p => p.Description);
        Assert.Equal(
            new[] { "500 MG COM CT BL AL PLAS X 10 (EMB FRAC)", "500 MG COM CT BL AL PLAS X 500" },
            institutional.Order(StringComparer.Ordinal));
    }

    [Fact]
    public async Task Sem_preco_publicado_para_a_aliquota_o_valor_fica_vazio()
    {
        var detail = await FindAsync(Dipirona, "SC");

        Assert.NotNull(detail);
        Assert.All(detail.Presentations, p => Assert.Null(p.ConsumerPrice));
    }

    [Fact]
    public async Task Bula_aparece_quando_carregada_e_some_quando_sai_da_lista()
    {
        await using (var context = database.CreateContext())
        {
            await new PostgresLeaflets(context).ReplaceAllAsync(
                [new Leaflet(Dipirona, new DateOnly(2026, 6, 15))], CancellationToken.None);
        }

        Assert.Equal(new DateOnly(2026, 6, 15), (await FindAsync(Dipirona, "SP"))?.LeafletPublishedOn);

        await using (var context = database.CreateContext())
        {
            await new PostgresLeaflets(context).ReplaceAllAsync([], CancellationToken.None);
        }

        Assert.Null((await FindAsync(Dipirona, "SP"))?.LeafletPublishedOn);
    }

    [Fact]
    public async Task Registro_inexistente_devolve_nulo()
    {
        Assert.Null(await FindAsync("999999999", "SP"));
    }
}
