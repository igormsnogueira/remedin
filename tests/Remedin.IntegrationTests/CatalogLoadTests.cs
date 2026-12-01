using static Remedin.IntegrationTests.SampleCatalog;

namespace Remedin.IntegrationTests;

[Collection(PostgresCollection.Name)]
public sealed class CatalogLoadTests(PostgresFixture database) : IAsyncLifetime
{
    public Task InitializeAsync() => database.ResetAsync();

    public Task DisposeAsync() => Task.CompletedTask;

    [Fact]
    public async Task Carga_de_preco_completa_o_catalogo()
    {
        await database.LoadAsync(Registry(), Prices());

        Assert.True(await database.ScalarAsync<bool>(
            $"SELECT has_price FROM medicines WHERE registration_number = '{Dipirona}'"));
        Assert.False(await database.ScalarAsync<bool>(
            $"SELECT has_price FROM medicines WHERE registration_number = '{SemPreco}'"));
        Assert.Equal("Analgésico e antitérmico de venda livre", await database.ScalarAsync<string>(
            $"SELECT purpose_label FROM medicines WHERE registration_number = '{Dipirona}'"));
        Assert.Equal("DIPIRONA", await database.ScalarAsync<string>(
            $"SELECT substance_key FROM medicines WHERE registration_number = '{Novalgina}'"));
    }

    [Fact]
    public async Task Carga_grava_a_marcacao_de_embalagem_institucional()
    {
        await database.LoadAsync(Registry(), Prices());

        Assert.Equal(2L, await database.ScalarAsync<long>(
            "SELECT count(*) FROM presentations WHERE institutional"));
    }

    [Fact]
    public async Task Nova_carga_do_registro_remove_quem_saiu_da_base()
    {
        await database.LoadAsync(Registry(), []);

        var remaining = Registry().Where(m => m.RegistrationNumber.Value != SemPreco).ToList();
        await database.LoadAsync(remaining, []);

        Assert.Equal(3L, await database.ScalarAsync<long>("SELECT count(*) FROM medicines"));
    }

    [Fact]
    public async Task Nova_carga_de_preco_substitui_a_anterior()
    {
        await database.LoadAsync(Registry(), Prices());
        await database.LoadAsync(Registry(), [Prices()[0]]);

        Assert.Equal(3L, await database.ScalarAsync<long>("SELECT count(*) FROM presentations"));
        Assert.False(await database.ScalarAsync<bool>(
            $"SELECT has_price FROM medicines WHERE registration_number = '{Losartana}'"));
    }
}
