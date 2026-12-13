using MediQuick.Infrastructure.Security;
using Xunit;

namespace MediQuick.Tests.Unit;

public class PasswordHasherTests
{
    private readonly PasswordHasher _hasher = new();

    [Fact]
    public void Hash_IsNotThePlainPassword_AndVerifies()
    {
        var hash = _hasher.Hash("Secret@123");
        Assert.DoesNotContain("Secret@123", hash);
        Assert.True(_hasher.Verify("Secret@123", hash));
    }

    [Fact]
    public void Verify_FailsForWrongPassword() =>
        Assert.False(_hasher.Verify("wrong", _hasher.Hash("Secret@123")));

    [Fact]
    public void Hash_UsesRandomSalt() =>
        Assert.NotEqual(_hasher.Hash("same"), _hasher.Hash("same"));

    [Fact]
    public void Verify_ReturnsFalseForMalformedHash() =>
        Assert.False(_hasher.Verify("x", "not-a-valid-hash"));
}
