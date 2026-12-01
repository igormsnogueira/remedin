using Remedin.Application.Catalog.Search;
using Remedin.Infrastructure.Persistence;
using static Remedin.IntegrationTests.SampleCatalog;

namespace Remedin.IntegrationTests;

[Collection(PostgresCollection.Name)]
public sealed class AlternativesTests(PostgresFixture database) : IAsyncLifetime
{
    public async Task InitializeAsync()
    {
        await database.ResetAsync();
        await database.LoadAsync(Registry(), Prices());
    }

    public Task DisposeAsync() => Task.CompletedTask;

    private async Task<AlternativesResult> FindAsync(string registration)
    {
        await using var context = database.CreateContext();
        var result = await new PostgresMedicineAlternatives(context)
            .FindAsync(registration, "SP", CancellationToken.None);

        Assert.NotNull(result);
        return result;
    }

    [Fact]
    public async Task Lista_quem_tem_o_mesmo_principio_ativo_e_marca_o_atual()
    {
        var result = await FindAsync(Dipirona);

        Assert.Equal(new[] { Dipirona, Novalgina }, result.Alternatives.Select(a => a.RegistrationNumber).Order(StringComparer.Ordinal));
        Assert.Equal(Dipirona, Assert.Single(result.Alternatives, a => a.IsCurrent).RegistrationNumber);
    }

    [Fact]
    public async Task Embalagem_institucional_nao_entra_na_comparacao()
    {
        // A caixa de 500 sai a R$ 0,20 por comprimido e seria a escolhida se contasse.
        var result = await FindAsync(Dipirona);

        var dipirona = Assert.Single(result.Alternatives, a => a.RegistrationNumber == Dipirona);
        Assert.Equal("500 MG COM CT BL AL PLAS X 10", dipirona.Presentation);
        Assert.Equal(1.00m, dipirona.PricePerUnit);
    }

    [Fact]
    public async Task Aponta_a_opcao_mais_barata_por_unidade_e_a_economia()
    {
        var result = await FindAsync(Novalgina);

        Assert.Equal(Dipirona, result.CheapestComparable?.RegistrationNumber);
        Assert.Equal(1.50m, result.SavingsPerUnit);
    }

    [Fact]
    public async Task Outro_principio_ativo_nao_aparece()
    {
        var result = await FindAsync(Losartana);

        Assert.Equal(new[] { Losartana }, result.Alternatives.Select(a => a.RegistrationNumber));
    }
}
