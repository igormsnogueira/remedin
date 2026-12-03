using System.Security.Cryptography;
using System.Text;
using Microsoft.AspNetCore.DataProtection;
using Microsoft.Extensions.Options;
using Remedin.Infrastructure.Security;

namespace Remedin.Api;

public sealed class AdminOptions
{
    public const string Section = "Admin";

    public string? Username { get; set; }

    public string? PasswordHash { get; set; }
}

public sealed record AdminSession(string Token, DateTimeOffset ExpiresAt);

// Um único usuário, definido por variável de ambiente. Sem as duas variáveis, o painel fica fechado.
public sealed class AdminAccess(IOptions<AdminOptions> options, IDataProtectionProvider protection)
{
    private const string Subject = "admin";

    private static readonly TimeSpan SessionLength = TimeSpan.FromHours(8);

    private readonly ITimeLimitedDataProtector _protector =
        protection.CreateProtector("Remedin.Admin.Session").ToTimeLimitedDataProtector();

    public AdminSession? SignIn(string? username, string? password)
    {
        var configured = options.Value;

        if (string.IsNullOrEmpty(configured.Username) || string.IsNullOrEmpty(configured.PasswordHash))
        {
            return null;
        }

        var sameUser = CryptographicOperations.FixedTimeEquals(
            Encoding.UTF8.GetBytes(username ?? string.Empty),
            Encoding.UTF8.GetBytes(configured.Username));

        // A senha é sempre verificada, mesmo com usuário errado, para o tempo de resposta não revelar qual dos dois falhou.
        var rightPassword = PasswordHash.Verify(password ?? string.Empty, configured.PasswordHash);

        if (!sameUser || !rightPassword)
        {
            return null;
        }

        var expiresAt = DateTimeOffset.UtcNow.Add(SessionLength);
        return new AdminSession(_protector.Protect(Subject, expiresAt), expiresAt);
    }

    public bool IsValid(string? token)
    {
        if (string.IsNullOrEmpty(token))
        {
            return false;
        }

        try
        {
            return _protector.Unprotect(token) == Subject;
        }
        catch (Exception exception) when (exception is CryptographicException or FormatException)
        {
            return false;
        }
    }

    public static string? BearerToken(HttpRequest request)
    {
        const string Prefix = "Bearer ";
        var header = request.Headers.Authorization.ToString();

        return header.StartsWith(Prefix, StringComparison.Ordinal) ? header[Prefix.Length..].Trim() : null;
    }
}
