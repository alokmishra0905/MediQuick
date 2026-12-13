using MediQuick.Core.Pricing;
using Xunit;

namespace MediQuick.Tests.Unit;

public class DiscountTests
{
    [Fact]
    public void PercentageDiscount_CalculatesPercentOfSubtotal()
    {
        IDiscountStrategy strategy = new PercentageDiscount("Coupon", 10);
        Assert.Equal(5.00m, strategy.Calculate(50m));
    }

    [Fact]
    public void LoyaltyDiscount_IsCappedAtTwentyPercentOfSubtotal()
    {
        var loyalty = new LoyaltyPointsDiscount(availablePoints: 1000);
        var discount = loyalty.Calculate(100m);
        Assert.Equal(20m, discount);
        Assert.Equal(20, loyalty.PointsUsed);
    }

    [Fact]
    public void LoyaltyDiscount_NeverUsesMorePointsThanAvailable()
    {
        var loyalty = new LoyaltyPointsDiscount(availablePoints: 5);
        Assert.Equal(5m, loyalty.Calculate(100m));
        Assert.Equal(5, loyalty.PointsUsed);
    }

    [Fact]
    public void TotalDiscount_NeverExceedsSubtotal()
    {
        var strategies = new List<IDiscountStrategy> { new PercentageDiscount("A", 90), new PercentageDiscount("B", 90) };
        Assert.Equal(100m, DiscountCalculator.TotalDiscount(100m, strategies));
    }

    [Theory]
    [InlineData(0, 0)]
    [InlineData(99.99, 9)]
    [InlineData(250, 25)]
    public void PointsEarned_IsOnePointPerTen(decimal total, int expected) =>
        Assert.Equal(expected, DiscountCalculator.PointsEarned(total));

    [Fact]
    public void PercentageDiscount_RejectsInvalidPercent() =>
        Assert.Throws<ArgumentOutOfRangeException>(() => new PercentageDiscount("Bad", 150));
}
