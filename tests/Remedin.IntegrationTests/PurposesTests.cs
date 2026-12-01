using Remedin.Application.Catalog.Search;
using Remedin.Infrastructure.Persistence;
using static Remedin.IntegrationTests.SampleCatalog;

namespace Remedin.IntegrationTests;

[Collection(PostgresCollection.Name)]
public sealed class PurposesTests(PostgresFixture database) : IAsyncLifetime
{
    public async Task InitializeAsync()
    {
        await database.ResetAsync();
        await database.LoadAsync(Registry(), Prices());
    }

    public Task DisposeAsync() => Task.CompletedTask;

    [Fact]
    public async Task Conta_os_medicamentos_com_preco_de_cada_finalidade()
    {
        await using var context = database.CreateContext();
        var purposes = await new PostgresMedicinePurposes(context).ListAsync(CancellationToken.None);

        Assert.Equal(2, Assert.Single(purposes, p => p.Code == "N").MedicineCount);
        Assert.Equal(1, Assert.Single(purposes, p => p.Code == "C").MedicineCount);
        Assert.DoesNotContain(purposes, p => p.Code == "A");
    }

    [Fact]
    public async Task Lista_os_medicamentos_do_mais_barato_ao_mais_caro()
    {
        await using var context = database.CreateContext();
        var purpose = await new PostgresMedicinePurposes(context)
            .FindAsync("N", "SP", Page.Of(1), CancellationToken.None);

        Assert.NotNull(purpose);
        Assert.Equal("Sistema nervoso e dor", purpose.Label);
        Assert.Equal(new[] { Dipirona, Novalgina }, purpose.Medicines.Items.Select(m => m.RegistrationNumber));
        Assert.Equal(10.00m, purpose.Medicines.Items[0].CheapestConsumerPrice);
    }

    [Fact]
    public async Task Finalidade_desconhecida_devolve_nulo()
    {
        await using var context = database.CreateContext();
        var purpose = await new PostgresMedicinePurposes(context)
            .FindAsync("Z", "SP", Page.Of(1), CancellationToken.None);

        Assert.Null(purpose);
    }
}
