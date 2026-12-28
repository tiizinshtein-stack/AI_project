using GamesServer.Models;
using GamesServer.Services;
using Microsoft.AspNetCore.Mvc;

namespace GamesServer.Controllers;

[ApiController]
[Route("api/wins")]
public class WinsController(DataStore store, TokenStore tokens) : ControllerBase
{
    // GET api/wins                      - כל הניצחונות של כולם
    // GET api/wins?userId=1&gameId=1    - עם סינון (לא חובה)
    [HttpGet]
    public List<Win> Get(int? userId, int? gameId) =>
        store.Run((_, wins) => wins
            .Where(w => (userId == null || w.UserId == userId) && (gameId == null || w.GameId == gameId))
            .ToList());

    // GET api/wins/mine  - הניצחונות של בעלת הטוקן
    [HttpGet("mine")]
    public ActionResult<List<Win>> Mine()
    {
        var userId = Request.GetUserId(tokens);
        if (userId is null) return Unauthorized();

        return store.Run((_, wins) => wins.Where(w => w.UserId == userId).ToList());
    }

    // POST api/wins  - השרת מקצה id חדש ומחזיר את הניצחון
    [HttpPost]
    public Win Add(Win win) =>
        store.Run((_, wins) =>
        {
            win.Id = wins.Count == 0 ? 1 : wins.Max(w => w.Id) + 1;
            wins.Add(win);
            return win;
        });
}
