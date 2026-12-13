using MediQuick.Core.DTOs;
using MediQuick.Core.Entities;
using MediQuick.Core.Enums;
using MediQuick.Core.Exceptions;
using MediQuick.Core.Interfaces;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.Logging;

namespace MediQuick.Infrastructure.Services;

public class AuthService : IAuthService
{
    private readonly IUnitOfWork _uow;
    private readonly IPasswordHasher _hasher;
    private readonly ITokenService _tokens;
    private readonly ILogger<AuthService> _logger;

    public AuthService(IUnitOfWork uow, IPasswordHasher hasher, ITokenService tokens, ILogger<AuthService> logger)
    {
        _uow = uow;
        _hasher = hasher;
        _tokens = tokens;
        _logger = logger;
    }

    public async Task<AuthResponse> RegisterAsync(RegisterDto dto)
    {
        var email = dto.Email.Trim().ToLowerInvariant();
        if (await _uow.Users.QueryNoTracking().AnyAsync(u => u.Email == email))
            throw new ConflictException("An account with this email already exists.");

        var role = await _uow.Roles.Query().FirstAsync(r => r.Name == RoleNames.Customer);
        var user = new User
        {
            FullName = dto.FullName.Trim(),
            Email = email,
            Phone = dto.Phone,
            PasswordHash = _hasher.Hash(dto.Password),
            RoleId = role.Id,
            Role = role
        };
        await _uow.Users.AddAsync(user);
        await _uow.SaveChangesAsync();

        _logger.LogInformation("New customer registered: {UserId} ({Email})", user.Id, user.Email);
        var (token, expires) = _tokens.CreateToken(user, role.Name);
        return new AuthResponse(token, expires, user.ToDto());
    }

    public async Task<AuthResponse> LoginAsync(LoginDto dto)
    {
        var email = dto.Email.Trim().ToLowerInvariant();
        var user = await _uow.Users.Query().Include(u => u.Role).FirstOrDefaultAsync(u => u.Email == email);

        // Same message for "unknown email" and "wrong password" so attackers cannot enumerate accounts.
        if (user is null || !_hasher.Verify(dto.Password, user.PasswordHash))
        {
            _logger.LogWarning("Failed login attempt for {Email}", email);
            throw new UnauthorizedAppException("Invalid email or password.");
        }
        if (!user.IsActive)
            throw new ForbiddenException("This account has been deactivated. Please contact support.");

        _logger.LogInformation("User {UserId} logged in as {Role}", user.Id, user.Role!.Name);
        var (token, expires) = _tokens.CreateToken(user, user.Role!.Name);
        return new AuthResponse(token, expires, user.ToDto());
    }
}

public class UserService : IUserService
{
    private readonly IUnitOfWork _uow;

    public UserService(IUnitOfWork uow) => _uow = uow;

    public async Task<UserDto> GetAsync(int userId)
    {
        var user = await _uow.Users.QueryNoTracking().Include(u => u.Role).FirstOrDefaultAsync(u => u.Id == userId)
                   ?? throw new NotFoundException("User not found.");
        return user.ToDto();
    }

    public async Task<UserDto> UpdateProfileAsync(int userId, UpdateProfileDto dto)
    {
        var user = await _uow.Users.Query().Include(u => u.Role).FirstOrDefaultAsync(u => u.Id == userId)
                   ?? throw new NotFoundException("User not found.");
        user.FullName = dto.FullName.Trim();
        user.Phone = dto.Phone;
        user.Address = dto.Address;
        await _uow.SaveChangesAsync();
        return user.ToDto();
    }

    public async Task<IReadOnlyList<UserDto>> ListCustomersAsync(string? search)
    {
        var query = _uow.Users.QueryNoTracking().Include(u => u.Role).Where(u => u.Role!.Name == RoleNames.Customer);
        if (!string.IsNullOrWhiteSpace(search))
            query = query.Where(u => u.FullName.Contains(search) || u.Email.Contains(search));
        var users = await query.OrderBy(u => u.FullName).ToListAsync();
        return users.Select(u => u.ToDto()).ToList();
    }

    public async Task<UserDto> SetActiveAsync(int userId, bool isActive)
    {
        var user = await _uow.Users.Query().Include(u => u.Role).FirstOrDefaultAsync(u => u.Id == userId)
                   ?? throw new NotFoundException("User not found.");
        if (user.Role!.Name != RoleNames.Customer)
            throw new BusinessRuleException("Only customer accounts can be activated or deactivated here.");
        user.IsActive = isActive;
        await _uow.SaveChangesAsync();
        return user.ToDto();
    }
}
