namespace GamesServer.Models;

public class Win
{
    public int Id { get; set; }
    public int GameId { get; set; }
    public int GameNumber { get; set; }
    public int UserId { get; set; }
    public int Points { get; set; }
    public int TimeTaken { get; set; }
    public int Level { get; set; }
    public string PlayedAt { get; set; } = "";
}
