using MediQuick.API.Extensions;
using MediQuick.Core.DTOs;
using MediQuick.Core.Interfaces;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.AspNetCore.RateLimiting;

namespace MediQuick.API.Controllers;

[ApiController]
[Route("api/[controller]")]
public class AuthController : ControllerBase
{
    private readonly IAuthService _auth;
    private readonly IUserService _users;

    public AuthController(IAuthService auth, IUserService users)
    {
        _auth = auth;
        _users = users;
    }

    /// <summary>Register a new customer account.</summary>
    [HttpPost("register"), EnableRateLimiting("auth")]
    public async Task<ActionResult<AuthResponse>> Register(RegisterDto dto) => Ok(await _auth.RegisterAsync(dto));

    /// <summary>Log in and receive a JWT token.</summary>
    [HttpPost("login"), EnableRateLimiting("auth")]
    public async Task<ActionResult<AuthResponse>> Login(LoginDto dto) => Ok(await _auth.LoginAsync(dto));

    /// <summary>Current user (used by the frontend to restore a session).</summary>
    [HttpGet("me"), Authorize]
    public async Task<ActionResult<UserDto>> Me() => Ok(await _users.GetAsync(User.GetUserId()));
}
