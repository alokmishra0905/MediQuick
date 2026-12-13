using System.Security.Claims;

namespace MediQuick.API.Extensions;

public static class ClaimsExtensions
{
    public static int GetUserId(this ClaimsPrincipal user)
    {
        var value = user.FindFirstValue(ClaimTypes.NameIdentifier);
        return int.TryParse(value, out var id) ? id : throw new UnauthorizedAccessException("Invalid token.");
    }

    public static bool IsStaff(this ClaimsPrincipal user) => user.IsInRole("Admin") || user.IsInRole("Pharmacist");
}
