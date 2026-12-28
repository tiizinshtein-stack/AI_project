using System.Text.Json;
using GamesServer.Models;

namespace GamesServer.Services;

// אחסון פשוט: הנתונים נשמרים בקובץ data.json לצד השרת
public class DataStore
{
    public class Data
    {
        public List<User> Users { get; set; } = new();
        public List<Win> Wins { get; set; } = new();
        public List<Goal> Goals { get; set; } = new();
        public List<AiLog> AiLogs { get; set; } = new();
    }

    private readonly string _path;
    private readonly object _lock = new();
    private Data _data;
    private static readonly JsonSerializerOptions Options = new(JsonSerializerDefaults.Web) { WriteIndented = true };

    public DataStore(IWebHostEnvironment env)
    {
        _path = Path.Combine(env.ContentRootPath, "data.json");
        _data = File.Exists(_path)
            ? JsonSerializer.Deserialize<Data>(File.ReadAllText(_path), Options) ?? new Data()
            : new Data();
    }

    // מריץ פעולה תחת נעילה ושומר לקובץ בסיומה
    public T Run<T>(Func<List<User>, List<Win>, T> action) =>
        Run(data => action(data.Users, data.Wins));

    // אותו דבר, עם גישה לכל הנתונים
    public T Run<T>(Func<Data, T> action)
    {
        lock (_lock)
        {
            var result = action(_data);
            File.WriteAllText(_path, JsonSerializer.Serialize(_data, Options));
            return result;
        }
    }
}
