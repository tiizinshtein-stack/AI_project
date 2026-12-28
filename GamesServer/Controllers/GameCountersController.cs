using GamesServer.Models;
using GamesServer.Services;
using Microsoft.AspNetCore.Mvc;

namespace GamesServer.Controllers;

[ApiController]
[Route("api/game-counter")]
public class GameCountersController(DataStore store) : ControllerBase
{
    // POST api/game-counter/next?userId=1&gameId=1
    // מעלה את מונה המשחקים של השחקן במשחק הזה ומחזיר את המספר החדש
    [HttpPost("next")]
    public int Next(int userId, int gameId) =>
        store.Run((users, _) =>
        {
            var user = users.FirstOrDefault(u => int.TryParse(u.IdNumber, out var id) && id == userId);
            var counts = user?.GamesCounter ?? new List<GameCount>();
            var c = counts.FirstOrDefault(x => x.GameId == gameId);
            if (c is null)
            {
                c = new GameCount { UserId = userId, GameId = gameId, Count = 0 };
                counts.Add(c);
            }
            c.Count++;
            return c.Count;
        });
}
