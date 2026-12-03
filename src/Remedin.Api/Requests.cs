namespace Remedin.Api;

public sealed record PageVisitRequest(string? Page, Guid Session);

public sealed record AdminLoginRequest(string? Username, string? Password);
