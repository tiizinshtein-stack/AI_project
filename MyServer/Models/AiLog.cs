using System.Text.Json;

namespace GamesServer.Models;

public class AiLog
{
    public int Id { get; set; }
    public string TraceId { get; set; } = "";
    public int UserId { get; set; }
    public string Feature { get; set; } = "";
    public string Model { get; set; } = "";
    public int InputTokens { get; set; }
    public int OutputTokens { get; set; }
    public decimal CostUsd { get; set; }
    public int ModelCalls { get; set; }
    public int ToolCalls { get; set; }
    public double LatencyMs { get; set; }
    public string Status { get; set; } = "";
    public string? ErrorMessage { get; set; }
    // מידע נוסף בכל מבנה JSON
    public JsonElement? Extra { get; set; }
    public string CreatedAt { get; set; } = "";
}
