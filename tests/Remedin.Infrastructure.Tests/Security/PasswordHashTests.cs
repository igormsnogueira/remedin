using Remedin.Infrastructure.Security;

namespace Remedin.Infrastructure.Tests.Security;

public class PasswordHashTests
{
    // Poucas iterações só para o teste ser rápido; em produção o hash usa 100 mil.
    private const int Iterations = 1_000;

    [Fact]
    public void Aceita_a_senha_correta()
    {
        var hash = PasswordHash.Create("senha-do-painel", Iterations);

        Assert.True(PasswordHash.Verify("senha-do-painel", hash));
    }

    [Fact]
    public void Recusa_senha_diferente()
    {
        var hash = PasswordHash.Create("senha-do-painel", Iterations);

        Assert.False(PasswordHash.Verify("Senha-do-painel", hash));
        Assert.False(PasswordHash.Verify(string.Empty, hash));
    }

    [Fact]
    public void Gera_salt_diferente_a_cada_hash()
    {
        Assert.NotEqual(PasswordHash.Create("senha", Iterations), PasswordHash.Create("senha", Iterations));
    }

    [Fact]
    public void Aceita_hash_gerado_por_outra_ferramenta_no_mesmo_formato()
    {
        // Gerado em Python: hashlib.pbkdf2_hmac('sha256', b'remedin', bytes(16), 1000).
        const string Hash = "pbkdf2-sha256$1000$AAAAAAAAAAAAAAAAAAAAAA==$Nl5cRxb94qS5g/0wfkT/t7eISkwDTRYViTLx8BVDwxQ=";

        Assert.True(PasswordHash.Verify("remedin", Hash));
    }

    [Theory]
    [InlineData(null)]
    [InlineData("")]
    [InlineData("senha-em-texto")]
    [InlineData("pbkdf2-sha256$abc$AAAA$AAAA")]
    [InlineData("pbkdf2-sha256$1000$não-é-base64$AAAA")]
    [InlineData("md5$1000$AAAA$AAAA")]
    public void Recusa_hash_mal_formado(string? hash)
    {
        Assert.False(PasswordHash.Verify("qualquer", hash));
    }
}
