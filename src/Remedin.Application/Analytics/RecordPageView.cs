using System.Text.RegularExpressions;
using Remedin.Application.Location;

namespace Remedin.Application.Analytics;

public sealed partial class RecordPageView(
    IPageViewStore store,
    IStateLocator locator,
    TimeProvider clock)
{
    public const string OtherPage = "/outra";

    private static readonly string[] FixedPages = ["/", "/busca", "/finalidades", "/favoritos"];

    // Robôs de busca, ferramentas de teste e o Lighthouse não são visitantes.
    private static readonly string[] AutomatedAgents =
        ["bot", "crawl", "spider", "slurp", "headless", "lighthouse", "curl", "python", "go-http", "axios"];

    public async Task<bool> ExecuteAsync(PageVisit visit, CancellationToken cancellationToken)
    {
        ArgumentNullException.ThrowIfNull(visit);

        if (IsAutomated(visit.UserAgent))
        {
            return false;
        }

        var state = visit.Address is null
            ? null
            : await locator.FindStateAsync(visit.Address, cancellationToken);

        await store.AddAsync(
            new PageView(clock.GetUtcNow(), NormalizePage(visit.Page), visit.Session, state, DeviceOf(visit.UserAgent)),
            cancellationToken);

        return true;
    }

    // Só páginas conhecidas são gravadas como vieram; o resto vira "/outra" para o
    // registro não aceitar texto livre.
    public static string NormalizePage(string? page)
    {
        var path = (page ?? string.Empty).Trim().TrimEnd('/');
        path = path.Length == 0 ? "/" : path;

        if (FixedPages.Contains(path, StringComparer.Ordinal))
        {
            return path;
        }

        if (MedicinePage().IsMatch(path))
        {
            return path;
        }

        var purpose = PurposePage().Match(path);

        return purpose.Success
            ? $"/finalidades/{purpose.Groups["code"].Value.ToUpperInvariant()}"
            : OtherPage;
    }

    public static string DeviceOf(string? userAgent) =>
        userAgent is not null && (userAgent.Contains("Mobi", StringComparison.Ordinal)
            || userAgent.Contains("Android", StringComparison.Ordinal)
            || userAgent.Contains("iPad", StringComparison.Ordinal))
            ? Devices.Mobile
            : Devices.Desktop;

    public static bool IsAutomated(string? userAgent) =>
        string.IsNullOrWhiteSpace(userAgent)
        || AutomatedAgents.Any(agent => userAgent.Contains(agent, StringComparison.OrdinalIgnoreCase));

    [GeneratedRegex(@"^/medicamento/[0-9]{9}$")]
    private static partial Regex MedicinePage();

    [GeneratedRegex(@"^/finalidades/(?<code>[A-Za-z])$")]
    private static partial Regex PurposePage();
}
