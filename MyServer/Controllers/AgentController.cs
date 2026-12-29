using GamesServer.Services;
using Microsoft.AspNetCore.Mvc;

namespace GamesServer.Controllers;

// מה ש-Angular שולח. אין כאן userId: השרת קובע אותו מהטוקן
public record ChatMessageRequest(string Message, string CurrentRoute);
public record CoachResumeRequest(string WorkflowId, bool Approved, string? Feedback);

[ApiController]
[Route("api/agent")]
public class AgentController(TokenStore tokens, IHttpClientFactory httpFactory, IConfiguration config)
    : ControllerBase
{
    // POST api/agent/chat
    [HttpPost("chat")]
    public async Task<IActionResult> Chat(ChatMessageRequest body)
    {
        var userId = Request.GetUserId(tokens);          // מי שלחה, לפי הטוקן
        if (userId is null) return Unauthorized();       // בלי טוקן תקין: 401

        return await Forward("chat", new
        {
            message = body.Message,
            currentRoute = body.CurrentRoute,
            userId,
            traceId = TraceId()
        });
    }

    // POST api/agent/coach/resume
    [HttpPost("coach/resume")]
    public async Task<IActionResult> Resume(CoachResumeRequest body)
    {
        var userId = Request.GetUserId(tokens);
        if (userId is null) return Unauthorized();

        return await Forward("coach/resume", new
        {
            workflowId = body.WorkflowId,
            approved = body.Approved,
            feedback = body.Feedback,
            userId,
            traceId = TraceId()
        });
    }

    // מזהה למעקב בלוגים: מהכותרת אם הגיעה, ואחרת מזהה חדש
    private string TraceId()
    {
        var header = Request.Headers["X-Trace-Id"].ToString();
        return header.Length > 0 ? header : Guid.NewGuid().ToString();
    }

    // החלק המשותף: שליחה ל-Python והחזרת התשובה כמו שהיא
    private async Task<IActionResult> Forward(string path, object body)
    {
        var client = httpFactory.CreateClient();
        client.Timeout = TimeSpan.FromSeconds(60);       // המאמן קורא למודל כמה פעמים

        using var request = new HttpRequestMessage(HttpMethod.Post, $"{config["Agent:PythonUrl"]}/{path}");
        request.Content = JsonContent.Create(body);      // הופך את האובייקט ל-JSON
        // שתי הכותרות: טוקן המשתמשת (כמו שהגיע) והסוד המשותף
        request.Headers.TryAddWithoutValidation("Authorization", Request.Headers.Authorization.ToString());
        request.Headers.TryAddWithoutValidation("X-Agent-Key", config["Agent:AgentKey"]);

        try
        {
            using var response = await client.SendAsync(request);
            // שגיאה מ-Python (למשל מפתח שגוי) לא מועברת ל-Angular כמו שהיא
            if (!response.IsSuccessStatusCode) return Unavailable();

            var json = await response.Content.ReadAsStringAsync();
            return Content(json, "application/json");
        }
        // HttpRequestException: שרת Python כבוי. TaskCanceledException: עבר ה-Timeout
        catch (Exception e) when (e is HttpRequestException or TaskCanceledException)
        {
            return Unavailable();
        }
    }

    private ObjectResult Unavailable() =>
        StatusCode(503, new { reply = "הסוכן לא זמין כרגע", status = "error" });
}