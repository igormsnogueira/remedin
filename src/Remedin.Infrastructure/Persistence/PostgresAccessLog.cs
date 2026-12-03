using Npgsql;
using NpgsqlTypes;
using Remedin.Application.Analytics;
using Remedin.Application.Catalog.Search;

namespace Remedin.Infrastructure.Persistence;

public sealed class PostgresAccessLog(RemedinDbContext context) : IPageViewStore, IAccessReport
{
    private const string Today = "(now() AT TIME ZONE 'America/Sao_Paulo')::date";

    // Um dia a mais que o período do painel, para o recorte pelo dia de Brasília não perder a borda.
    private const string Recent = """
        (SELECT page, session_id, state, device,
                (occurred_at AT TIME ZONE 'America/Sao_Paulo')::date AS day
         FROM page_views
         WHERE occurred_at >= now() - interval '31 days') AS recent
        """;

    private const string SummarySql = $"""
        SELECT count(*) FILTER (WHERE day = {Today})::int,
               count(DISTINCT session_id) FILTER (WHERE day = {Today})::int,
               count(*) FILTER (WHERE day > {Today} - 7)::int,
               count(DISTINCT session_id) FILTER (WHERE day > {Today} - 7)::int,
               count(*) FILTER (WHERE day > {Today} - 30)::int,
               count(DISTINCT session_id) FILTER (WHERE day > {Today} - 30)::int
        FROM {Recent};

        SELECT calendar.day::date, count(recent.session_id)::int, count(DISTINCT recent.session_id)::int
        FROM generate_series(({Today} - 29)::timestamp, {Today}::timestamp, interval '1 day') AS calendar(day)
        LEFT JOIN {Recent} ON recent.day = calendar.day::date
        GROUP BY calendar.day
        ORDER BY calendar.day;

        SELECT state, count(DISTINCT session_id)::int
        FROM {Recent}
        WHERE day > {Today} - 30
        GROUP BY state
        ORDER BY 2 DESC, state;

        SELECT device, count(DISTINCT session_id)::int
        FROM {Recent}
        WHERE day > {Today} - 30
        GROUP BY device
        ORDER BY 2 DESC, device;

        SELECT CASE
                   WHEN page LIKE '/medicamento/%' THEN '/medicamento/:registro'
                   WHEN page LIKE '/finalidades/%' THEN '/finalidades/:codigo'
                   ELSE page
               END AS section,
               count(*)::int
        FROM {Recent}
        WHERE day > {Today} - 30
        GROUP BY 1
        ORDER BY 2 DESC, 1;

        SELECT m.registration_number, m.name, count(*)::int
        FROM {Recent}
        JOIN medicines m ON m.registration_number = substr(recent.page, 14)::char(9)
        WHERE recent.day > {Today} - 30 AND recent.page LIKE '/medicamento/%'
        GROUP BY m.registration_number, m.name
        ORDER BY 3 DESC, m.name
        LIMIT 10;
        """;

    private const string HistorySql = """
        SELECT v.occurred_at, v.page, v.state, v.device, m.name, count(*) OVER () AS total
        FROM page_views v
        LEFT JOIN medicines m
               ON v.page LIKE '/medicamento/%'
              AND m.registration_number = substr(v.page, 14)::char(9)
        ORDER BY v.occurred_at DESC, v.id DESC
        LIMIT @limit OFFSET @offset;
        """;

    public async Task AddAsync(PageView view, CancellationToken cancellationToken)
    {
        ArgumentNullException.ThrowIfNull(view);

        var connection = await PostgresMedicineSearch.OpenAsync(context, cancellationToken);

        await using var command = new NpgsqlCommand(
            """
            INSERT INTO page_views (occurred_at, page, session_id, state, device)
            VALUES (@occurredAt, @page, @session, @state, @device);
            """,
            connection);

        command.Parameters.Add(new NpgsqlParameter("occurredAt", NpgsqlDbType.TimestampTz)
        {
            Value = view.OccurredAt.ToUniversalTime(),
        });
        command.Parameters.Add(new NpgsqlParameter("page", NpgsqlDbType.Text) { Value = view.Page });
        command.Parameters.Add(new NpgsqlParameter("session", NpgsqlDbType.Uuid) { Value = view.Session });
        command.Parameters.Add(new NpgsqlParameter("state", NpgsqlDbType.Char) { Value = (object?)view.State ?? DBNull.Value });
        command.Parameters.Add(new NpgsqlParameter("device", NpgsqlDbType.Text) { Value = view.Device });

        await command.ExecuteNonQueryAsync(cancellationToken);
    }

    public async Task<AccessSummary> SummarizeAsync(CancellationToken cancellationToken)
    {
        var connection = await PostgresMedicineSearch.OpenAsync(context, cancellationToken);

        await using var command = new NpgsqlCommand(SummarySql, connection);
        await using var reader = await command.ExecuteReaderAsync(cancellationToken);

        await reader.ReadAsync(cancellationToken);
        var today = new AccessTotals(reader.GetInt32(0), reader.GetInt32(1));
        var lastSevenDays = new AccessTotals(reader.GetInt32(2), reader.GetInt32(3));
        var lastThirtyDays = new AccessTotals(reader.GetInt32(4), reader.GetInt32(5));

        await reader.NextResultAsync(cancellationToken);
        var daily = new List<DailyAccess>();
        while (await reader.ReadAsync(cancellationToken))
        {
            daily.Add(new DailyAccess(reader.GetFieldValue<DateOnly>(0), reader.GetInt32(1), reader.GetInt32(2)));
        }

        await reader.NextResultAsync(cancellationToken);
        var states = await ReadCountsAsync(reader, cancellationToken);

        await reader.NextResultAsync(cancellationToken);
        var devices = await ReadCountsAsync(reader, cancellationToken);

        await reader.NextResultAsync(cancellationToken);
        var sections = await ReadCountsAsync(reader, cancellationToken);

        await reader.NextResultAsync(cancellationToken);
        var medicines = new List<MedicineAccess>();
        while (await reader.ReadAsync(cancellationToken))
        {
            medicines.Add(new MedicineAccess(reader.GetString(0), reader.GetString(1), reader.GetInt32(2)));
        }

        return new AccessSummary(today, lastSevenDays, lastThirtyDays, daily, states, devices, sections, medicines);
    }

    public async Task<PagedResults<AccessEntry>> ListAsync(Page page, CancellationToken cancellationToken)
    {
        ArgumentNullException.ThrowIfNull(page);

        var connection = await PostgresMedicineSearch.OpenAsync(context, cancellationToken);

        await using var command = new NpgsqlCommand(HistorySql, connection);
        command.Parameters.Add(new NpgsqlParameter("limit", NpgsqlDbType.Integer) { Value = page.Size });
        command.Parameters.Add(new NpgsqlParameter("offset", NpgsqlDbType.Integer) { Value = page.Offset });

        await using var reader = await command.ExecuteReaderAsync(cancellationToken);

        var entries = new List<AccessEntry>();
        var total = 0;

        while (await reader.ReadAsync(cancellationToken))
        {
            entries.Add(new AccessEntry(
                reader.GetFieldValue<DateTimeOffset>(0),
                reader.GetString(1),
                reader.IsDBNull(2) ? null : reader.GetString(2),
                reader.GetString(3),
                reader.IsDBNull(4) ? null : reader.GetString(4)));

            total = (int)reader.GetInt64(5);
        }

        return PagedResults<AccessEntry>.Of(entries, total, page);
    }

    private static async Task<IReadOnlyList<AccessCount>> ReadCountsAsync(
        NpgsqlDataReader reader,
        CancellationToken cancellationToken)
    {
        var counts = new List<AccessCount>();

        while (await reader.ReadAsync(cancellationToken))
        {
            counts.Add(new AccessCount(reader.IsDBNull(0) ? null : reader.GetString(0), reader.GetInt32(1)));
        }

        return counts;
    }
}
