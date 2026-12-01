using Remedin.Application.Catalog.Search;
using Remedin.Infrastructure.Persistence;
using static Remedin.IntegrationTests.SampleCatalog;

namespace Remedin.IntegrationTests;

[Collection(PostgresCollection.Name)]
public sealed class SearchTests(PostgresFixture database) : IAsyncLifetime
{
    public async Task InitializeAsync()
    {
        await database.ResetAsync();
        await database.LoadAsync(Registry(), Prices());
    }

    public Task DisposeAsync() => Task.CompletedTask;

    private async Task<PagedResults<MedicineSummary>> SearchAsync(string term, int size = 20)
    {
        await using var context = database.CreateContext();
        return await new PostgresMedicineSearch(context)
            .SearchAsync(term, "SP", Page.Of(1, size), CancellationToken.None);
    }

    [Fact]
    public async Task Nome_exato_vem_antes_de_quem_so_tem_o_principio_ativo()
    {
        var results = await SearchAsync("dipirona");

        Assert.Equal(Dipirona, results.Items[0].RegistrationNumber);
        Assert.Contains(results.Items, item => item.RegistrationNumber == Novalgina);
    }

    [Theory]
    [InlineData("losartana potassica", Losartana)]
    [InlineData("dipiroma", Dipirona)]
    public async Task Encontra_sem_acento_e_com_erro_de_digitacao(string term, string expected)
    {
        var results = await SearchAsync(term);

        Assert.Contains(results.Items, item => item.RegistrationNumber == expected);
    }

    [Fact]
    public async Task Encontra_pela_finalidade_em_linguagem_comum()
    {
        var results = await SearchAsync("antitérmico");

        Assert.Contains(results.Items, item => item.RegistrationNumber == Dipirona);
        Assert.DoesNotContain(results.Items, item => item.RegistrationNumber == Losartana);
    }

    [Fact]
    public async Task Preco_a_partir_de_ignora_embalagem_institucional()
    {
        var results = await SearchAsync("dipirona");

        var dipirona = Assert.Single(results.Items, item => item.RegistrationNumber == Dipirona);
        Assert.Equal(10.00m, dipirona.CheapestConsumerPrice);
    }

    [Fact]
    public async Task Medicamento_sem_preco_aparece_sem_valor()
    {
        var results = await SearchAsync("dipirona gotas");

        var semPreco = Assert.Single(results.Items, item => item.RegistrationNumber == SemPreco);
        Assert.Null(semPreco.CheapestConsumerPrice);
    }

    [Fact]
    public async Task Paginacao_informa_o_total_da_busca()
    {
        var results = await SearchAsync("dipirona", size: 1);

        Assert.Single(results.Items);
        Assert.True(results.Total >= 2);
        Assert.True(results.HasNext);
    }

    [Fact]
    public async Task Termo_curto_demais_nao_busca()
    {
        var results = await SearchAsync("di");

        Assert.Empty(results.Items);
        Assert.Equal(0, results.Total);
    }
}
