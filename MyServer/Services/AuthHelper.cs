using Microsoft.AspNetCore.Http;

namespace GamesServer.Services;

public static class AuthHelper
{
    private const string BearerPrefix = "Bearer ";

    // מחלץ את הטוקן מהכותרת Authorization: Bearer <token>
    public static string? GetToken(this HttpRequest request)
    {
        var header = request.Headers.Authorization.ToString();
        if (!header.StartsWith(BearerPrefix, StringComparison.OrdinalIgnoreCase))
            return null;
        var token = header[BearerPrefix.Length..].Trim();
        return token.Length == 0 ? null : token;
    }

    // מספר המשתמשת המחוברת לפי הטוקן, או null
    public static int? GetUserId(this HttpRequest request, TokenStore tokens) =>
        tokens.GetUserId(request.GetToken());
}
