using System.Net;
using Remedin.Application.Catalog.Search;

namespace Remedin.Application.Analytics;

// Nenhum campo identifica a pessoa: o IP só serve para achar o estado e não é gravado.
public sealed record PageView(
    DateTimeOffset OccurredAt,
    string Page,
    Guid Session,
    string? State,
    string Device);

public sealed record PageVisit(string Page, Guid Session, IPAddress? Address, string? UserAgent);

public static class Devices
{
    public const string Mobile = "mobile";
    public const string Desktop = "desktop";
}

public interface IPageViewStore
{
    Task AddAsync(PageView view, CancellationToken cancellationToken);
}

public sealed record AccessTotals(int Views, int Sessions);

public sealed record DailyAccess(DateOnly Date, int Views, int Sessions);

public sealed record AccessCount(string? Key, int Count);

public sealed record MedicineAccess(string RegistrationNumber, string Name, int Views);

// Acesso é a visita de uma pessoa, ou seja, uma sessão. Estados e aparelhos contam sessões;
// seções e medicamentos contam páginas vistas.
public sealed record AccessSummary(
    AccessTotals Today,
    AccessTotals LastSevenDays,
    AccessTotals LastThirtyDays,
    IReadOnlyList<DailyAccess> Daily,
    IReadOnlyList<AccessCount> States,
    IReadOnlyList<AccessCount> Devices,
    IReadOnlyList<AccessCount> Sections,
    IReadOnlyList<MedicineAccess> Medicines);

public sealed record AccessEntry(
    DateTimeOffset OccurredAt,
    string Page,
    string? State,
    string Device,
    string? MedicineName);

public interface IAccessReport
{
    // Períodos contados pelo dia de Brasília, não pelo dia em UTC.
    Task<AccessSummary> SummarizeAsync(CancellationToken cancellationToken);

    Task<PagedResults<AccessEntry>> ListAsync(Page page, CancellationToken cancellationToken);
}
