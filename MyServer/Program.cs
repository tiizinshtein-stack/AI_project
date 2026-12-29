using GamesServer.Services;

var builder = WebApplication.CreateBuilder(args);

builder.Services.AddControllers();
builder.Services.AddSingleton<DataStore>();
builder.Services.AddSingleton<TokenStore>();
builder.Services.AddHttpClient();          // לקריאות אל שרת Python

// מאפשר לאפליקציית האנגולר (localhost:4200) לפנות לשרת
builder.Services.AddCors(o => o.AddDefaultPolicy(p =>
    p.WithOrigins("http://localhost:4200").AllowAnyHeader().AllowAnyMethod()));

var app = builder.Build();

app.UseCors();
app.MapControllers();

app.Run();
