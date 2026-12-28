namespace GamesServer.Models;

public class GameCount
{
    public int UserId { get; set; }
    public int GameId { get; set; }
    public int Count { get; set; }
}

public class User
{
    public string FirstName { get; set; } = "";
    public string LastName { get; set; } = "";
    public string Username { get; set; } = "";
    public string PhoneNumber { get; set; } = "";
    public string Email { get; set; } = "";
    public string IdNumber { get; set; } = "";
    public List<GameCount> GamesCounter { get; set; } = new();
}

public class LoginRequest
{
    public string Username { get; set; } = "";
    public string PhoneNumber { get; set; } = "";
}

public record LoginResponse(User User, string Token);
