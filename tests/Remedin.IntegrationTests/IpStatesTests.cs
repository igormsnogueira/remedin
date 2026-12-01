using System.Net;
using Remedin.Application.Location;
using Remedin.Infrastructure.Persistence;

namespace Remedin.IntegrationTests;

[Collection(PostgresCollection.Name)]
public sealed class IpStatesTests(PostgresFixture database) : IAsyncLifetime
{
    private static readonly IpStateRange SantaCatarina =
        new(IPAddress.Parse("177.0.0.0"), IPAddress.Parse("177.0.0.255"), "SC");

    private static readonly IpStateRange SaoPaulo =
        new(IPAddress.Parse("189.0.0.0"), IPAddress.Parse("189.0.0.255"), "SP");

    private static readonly IpStateRange SantaCatarinaIpv6 =
        new(IPAddress.Parse("2804:30c::"), IPAddress.Parse("2804:30c:ffff:ffff:ffff:ffff:ffff:ffff"), "SC");

    public async Task InitializeAsync()
    {
        await database.ResetAsync();
        await ReplaceAsync([SantaCatarina, SaoPaulo, SantaCatarinaIpv6]);
    }

    public Task DisposeAsync() => Task.CompletedTask;

    private async Task ReplaceAsync(IReadOnlyList<IpStateRange> ranges)
    {
        await using var context = database.CreateContext();
        await new PostgresIpStates(context).ReplaceAllAsync(ranges, CancellationToken.None);
    }

    private async Task<string?> FindAsync(string address)
    {
        await using var context = database.CreateContext();
        return await new PostgresIpStates(context).FindStateAsync(IPAddress.Parse(address), CancellationToken.None);
    }

    [Theory]
    [InlineData("177.0.0.10", "SC")]
    [InlineData("189.0.0.255", "SP")]
    [InlineData("::ffff:177.0.0.10", "SC")]
    [InlineData("2804:30c:1f49:3a01::1", "SC")]
    public async Task Encontra_o_estado_da_faixa(string address, string expected)
    {
        Assert.Equal(expected, await FindAsync(address));
    }

    [Theory]
    [InlineData("177.0.1.1")]
    [InlineData("8.8.8.8")]
    public async Task Endereco_fora_das_faixas_nao_tem_estado(string address)
    {
        Assert.Null(await FindAsync(address));
    }

    [Fact]
    public async Task Nova_carga_substitui_as_faixas()
    {
        await ReplaceAsync([SaoPaulo]);

        Assert.Null(await FindAsync("177.0.0.10"));
        Assert.Equal("SP", await FindAsync("189.0.0.5"));
    }
}
