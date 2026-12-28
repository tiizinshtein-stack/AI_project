using System.Collections.Concurrent;
using System.Security.Cryptography;

namespace GamesServer.Services;

// שומר בזיכרון את הטוקנים שחולקו: טוקן ← מספר המשתמשת
public class TokenStore
{
    // בטוח לגישה מכמה בקשות במקביל
    private readonly ConcurrentDictionary<string, int> _tokens = new();

    public string Create(int userId)
    {
        // 32 בתים אקראיים ממחולל קריפטוגרפי: אי אפשר לנחש טוקן כזה
        var token = Convert.ToHexString(RandomNumberGenerator.GetBytes(32));
        _tokens[token] = userId;
        return token;
    }

    public int? GetUserId(string? token)
    {
        if (string.IsNullOrWhiteSpace(token))
            return null;
        return _tokens.TryGetValue(token, out var userId) ? userId : null;
    }

    public void Remove(string? token)
    {
        if (!string.IsNullOrWhiteSpace(token))
            _tokens.TryRemove(token, out _);
    }
}
