using GamesServer.Models;
using GamesServer.Services;
using Microsoft.AspNetCore.Mvc;

namespace GamesServer.Controllers;

[ApiController]
[Route("api/goals")]
public class GoalsController(DataStore store, TokenStore tokens) : ControllerBase
{
    // GET api/goals/mine  - היעדים של בעלת הטוקן
    [HttpGet("mine")]
    public ActionResult<List<Goal>> Mine()
    {
        var userId = Request.GetUserId(tokens);
        if (userId is null) return Unauthorized();

        return store.Run(data => data.Goals.Where(g => g.UserId == userId).ToList());
    }

    // POST api/goals  - שמירת יעד
    [HttpPost]
    public ActionResult<Goal> Add(Goal goal)
    {
        var userId = Request.GetUserId(tokens);
        if (userId is null) return Unauthorized();

        // היעד מגיע מהמודל, ולכן לא סומכים עליו
        if (goal.Level is < 1 or > 3) return BadRequest("רמה חייבת להיות בין 1 ל-3");
        if (goal.TargetPoints <= 0) return BadRequest("ניקוד היעד חייב להיות חיובי");
        if (goal.Text.Length > 200) return BadRequest("טקסט היעד ארוך מ-200 תווים");

        return store.Run(data =>
        {
            goal.Id = data.Goals.Count == 0 ? 1 : data.Goals.Max(g => g.Id) + 1;
            goal.UserId = userId.Value; // דורס כל ערך שהגיע בגוף הבקשה
            goal.CreatedAt = DateTime.UtcNow.ToString("o");
            data.Goals.Add(goal);
            return goal;
        });
    }
}
