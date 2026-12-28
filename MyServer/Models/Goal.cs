namespace GamesServer.Models;

public class Goal
{
    public int Id { get; set; }
    public int UserId { get; set; }
    public int GameId { get; set; }
    public int Level { get; set; }
    public int TargetPoints { get; set; }
    public string Text { get; set; } = "";
    public string CreatedAt { get; set; } = "";
}
