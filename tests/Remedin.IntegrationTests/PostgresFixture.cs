using Microsoft.EntityFrameworkCore;
using Npgsql;
using Remedin.Application.Catalog.Ingestion;
using Remedin.Domain.Medicines;
using Remedin.Infrastructure.Persistence;
using Testcontainers.PostgreSql;

namespace Remedin.IntegrationTests;

// Um PostgreSQL de verdade, na mesma versão da produção, com todas as migrations aplicadas.
public sealed class PostgresFixture : IAsyncLifetime
{
    private readonly PostgreSqlContainer _container = new PostgreSqlBuilder("postgres:18").Build();

    public async Task InitializeAsync()
    {
        await _container.StartAsync();

        await using var context = CreateContext();
        await context.Database.MigrateAsync();
    }

    public Task DisposeAsync() => _container.DisposeAsync().AsTask();

    public RemedinDbContext CreateContext() =>
        new(new DbContextOptionsBuilder<RemedinDbContext>()
            .UseNpgsql(_container.GetConnectionString())
            .Options);

    public async Task ResetAsync()
    {
        await ExecuteAsync(
            "TRUNCATE medicines, presentations, prices, leaflets, ip_state_ranges, ingestion_runs, page_views CASCADE;");
    }

    public async Task LoadAsync(IReadOnlyList<Medicine> registry, IReadOnlyList<PricedMedicine> prices)
    {
        await using var context = CreateContext();
        await new MedicineCatalog(context).ReplaceAllAsync(registry, CancellationToken.None);
        await new MedicinePriceStore(context).ReplaceAllAsync(prices, CancellationToken.None);
    }

    public async Task ExecuteAsync(string sql)
    {
        await using var connection = new NpgsqlConnection(_container.GetConnectionString());
        await connection.OpenAsync();
        await using var command = new NpgsqlCommand(sql, connection);
        await command.ExecuteNonQueryAsync();
    }

    public async Task<T?> ScalarAsync<T>(string sql)
    {
        await using var connection = new NpgsqlConnection(_container.GetConnectionString());
        await connection.OpenAsync();
        await using var command = new NpgsqlCommand(sql, connection);
        var value = await command.ExecuteScalarAsync();
        return value is null or DBNull ? default : (T)value;
    }
}

[CollectionDefinition(Name)]
public sealed class PostgresCollection : ICollectionFixture<PostgresFixture>
{
    public const string Name = "postgres";
}
