using GamesServer.Models;
using GamesServer.Services;
using Microsoft.AspNetCore.Mvc;

namespace GamesServer.Controllers;

[ApiController]
[Route("api/auth")]
public class AuthController(DataStore store, TokenStore tokens) : ControllerBase
{
    // POST api/auth/register
    [HttpPost("register")]
    public IActionResult Register(User user)
    {
        if (string.IsNullOrWhiteSpace(user.Username) || string.IsNullOrWhiteSpace(user.PhoneNumber)
            || string.IsNullOrWhiteSpace(user.IdNumber))
            return BadRequest("חסרים פרטים");

        var created = store.Run((users, _) =>
        {
            if (users.Any(u => u.IdNumber == user.IdNumber || u.Username == user.Username
                               || u.PhoneNumber == user.PhoneNumber))
                return false;
            user.GamesCounter = new();
            users.Add(user);
            return true;
        });

        return created ? Ok(user) : Conflict("הפרטים שהוזנו כבר רשומים במערכת");
    }

    // POST api/auth/login
    [HttpPost("login")]
    public IActionResult Login(LoginRequest req)
    {
        var user = store.Run((users, _) =>
            users.FirstOrDefault(u => u.Username == req.Username && u.PhoneNumber == req.PhoneNumber));

        if (user is null)
            return Unauthorized("שם משתמש או מספר טלפון שגויים");

        if (!int.TryParse(user.IdNumber, out var userId))
            return StatusCode(500, "מספר הזהות השמור במערכת אינו תקין");

        var token = tokens.Create(userId);
        return Ok(new LoginResponse(user, token));
    }

    [HttpPost("logout")]
    public IActionResult Logout()
    {
        tokens.Remove(Request.GetToken());
        return NoContent();
    }

    // GET api/auth/username-exists?username=foo   (בשביל הולידטור בטופס ההרשמה)
    [HttpGet("username-exists")]
    public bool UsernameExists(string username) =>
        store.Run((users, _) => users.Any(u => u.Username == username));

    // GET api/auth/phone-exists?phoneNumber=0501234567
    [HttpGet("phone-exists")]
    public bool PhoneExists(string phoneNumber) =>
        store.Run((users, _) => users.Any(u => u.PhoneNumber == phoneNumber));
}
