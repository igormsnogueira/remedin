using System.Net;
using Remedin.Application.Analytics;
using Remedin.Application.Location;

namespace Remedin.Application.Tests.Analytics;

public class RecordPageViewTests
{
    private const string Chrome =
        "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0 Safari/537.36";

    private const string Iphone =
        "Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Mobile/15E148";

    private static readonly DateTimeOffset Now = new(2026, 12, 3, 15, 0, 0, TimeSpan.Zero);

    private static readonly Guid Session = Guid.Parse("6f1c2a4e-1d3b-4c5a-9e8f-0a1b2c3d4e5f");

    private readonly FakeStore _store = new();

    [Fact]
    public async Task Grava_a_pagina_com_o_estado_da_conexao_e_o_aparelho()
    {
        var recorded = await RecordAsync("/medicamento/155840428", IPAddress.Parse("177.0.0.10"), Iphone);

        Assert.True(recorded);
        Assert.Equal(
            new PageView(Now, "/medicamento/155840428", Session, "SC", Devices.Mobile),
            Assert.Single(_store.Views));
    }

    [Fact]
    public async Task Sem_endereco_grava_sem_estado()
    {
        await RecordAsync("/", address: null, Chrome);

        var view = Assert.Single(_store.Views);
        Assert.Null(view.State);
        Assert.Equal(Devices.Desktop, view.Device);
    }

    [Theory]
    [InlineData("Mozilla/5.0 (compatible; Googlebot/2.1; +http://www.google.com/bot.html)")]
    [InlineData("Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 HeadlessChrome/131.0 Safari/537.36")]
    [InlineData("Mozilla/5.0 (Linux; Android 11) Chrome/131.0 Mobile Safari/537.36 Chrome-Lighthouse")]
    [InlineData("curl/8.7.1")]
    [InlineData("")]
    [InlineData(null)]
    public async Task Robos_e_ferramentas_nao_sao_contados(string? userAgent)
    {
        var recorded = await RecordAsync("/", IPAddress.Parse("177.0.0.10"), userAgent);

        Assert.False(recorded);
        Assert.Empty(_store.Views);
    }

    [Theory]
    [InlineData("/", "/")]
    [InlineData("", "/")]
    [InlineData("/busca", "/busca")]
    [InlineData("/favoritos/", "/favoritos")]
    [InlineData("/finalidades", "/finalidades")]
    [InlineData("/finalidades/c", "/finalidades/C")]
    [InlineData("/medicamento/155840428", "/medicamento/155840428")]
    [InlineData("/medicamento/1558", RecordPageView.OtherPage)]
    [InlineData("/?q=dipirona", RecordPageView.OtherPage)]
    [InlineData("/qualquer/coisa", RecordPageView.OtherPage)]
    [InlineData("<script>", RecordPageView.OtherPage)]
    public void Grava_apenas_paginas_conhecidas(string page, string expected)
    {
        Assert.Equal(expected, RecordPageView.NormalizePage(page));
    }

    [Theory]
    [InlineData(Iphone, Devices.Mobile)]
    [InlineData("Mozilla/5.0 (Linux; Android 14; SM-S918B) AppleWebKit/537.36 Chrome/131.0 Safari/537.36", Devices.Mobile)]
    [InlineData("Mozilla/5.0 (iPad; CPU OS 17_0 like Mac OS X) AppleWebKit/605.1.15", Devices.Mobile)]
    [InlineData(Chrome, Devices.Desktop)]
    public void Identifica_o_tipo_de_aparelho(string userAgent, string expected)
    {
        Assert.Equal(expected, RecordPageView.DeviceOf(userAgent));
    }

    private Task<bool> RecordAsync(string page, IPAddress? address, string? userAgent)
    {
        var command = new RecordPageView(_store, new FakeLocator(), new FixedClock(Now));
        return command.ExecuteAsync(new PageVisit(page, Session, address, userAgent), CancellationToken.None);
    }

    private sealed class FakeStore : IPageViewStore
    {
        public List<PageView> Views { get; } = [];

        public Task AddAsync(PageView view, CancellationToken cancellationToken)
        {
            Views.Add(view);
            return Task.CompletedTask;
        }
    }

    private sealed class FakeLocator : IStateLocator
    {
        public Task<string?> FindStateAsync(IPAddress address, CancellationToken cancellationToken) =>
            Task.FromResult<string?>(address.ToString().StartsWith("177.", StringComparison.Ordinal) ? "SC" : null);
    }

    private sealed class FixedClock(DateTimeOffset now) : TimeProvider
    {
        public override DateTimeOffset GetUtcNow() => now;
    }
}
