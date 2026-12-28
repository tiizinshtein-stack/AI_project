using GamesServer.Models;
using GamesServer.Services;
using Microsoft.AspNetCore.Mvc;

namespace GamesServer.Controllers;

[ApiController]
[Route("api/ai-logs")]
public class AiLogsController(DataStore store, TokenStore tokens, IConfiguration config) : ControllerBase
{
    // POST api/ai-logs  - רשומת לוג מהסוכן, רק עם מפתח הסוכן
    [HttpPost]
    public ActionResult<AiLog> Add(AiLog log)
    {
        var agentKey = config["Agent:AgentKey"];
        if (string.IsNullOrEmpty(agentKey) || Request.Headers["X-Agent-Key"] != agentKey)
            return Unauthorized();

        return store.Run(data =>
        {
            log.Id = data.AiLogs.Count == 0 ? 1 : data.AiLogs.Max(l => l.Id) + 1;
            log.CreatedAt = DateTime.UtcNow.ToString("o");
            data.AiLogs.Add(log);
            return log;
        });
    }

    // GET api/ai-logs/mine  - הלוגים של בעלת הטוקן, מהחדש לישן, עם סיכום
    [HttpGet("mine")]
    public IActionResult Mine()
    {
        var userId = Request.GetUserId(tokens);
        if (userId is null) return Unauthorized();

        var logs = store.Run(data => data.AiLogs
            .Where(l => l.UserId == userId)
            .OrderByDescending(l => l.Id)
            .ToList());

        return Ok(new
        {
            calls = logs.Count,
            totalCostUsd = logs.Sum(l => l.CostUsd),
            averageLatencyMs = logs.Count == 0 ? 0 : logs.Average(l => l.LatencyMs),
            logs
        });
    }
}
