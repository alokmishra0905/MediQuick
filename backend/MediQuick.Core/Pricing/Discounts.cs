namespace MediQuick.Core.Pricing;

/// <summary>Module 1 - interface + polymorphism: each strategy calculates its own discount.</summary>
public interface IDiscountStrategy
{
    string Name { get; }
    decimal Calculate(decimal subTotal);
}

public class PercentageDiscount : IDiscountStrategy
{
    private readonly decimal _percent;

    public PercentageDiscount(string name, decimal percent)
    {
        if (percent is < 0 or > 100) throw new ArgumentOutOfRangeException(nameof(percent));
        Name = name;
        _percent = percent;
    }

    public string Name { get; }
    public decimal Calculate(decimal subTotal) => Math.Round(subTotal * _percent / 100m, 2);
}

/// <summary>1 loyalty point = 1 currency unit, capped at 20% of the subtotal.</summary>
public class LoyaltyPointsDiscount : IDiscountStrategy
{
    public const decimal MaxShareOfSubTotal = 0.20m;
    private readonly int _availablePoints;

    public LoyaltyPointsDiscount(int availablePoints) => _availablePoints = Math.Max(0, availablePoints);

    public string Name => "Loyalty points";
    public int PointsUsed { get; private set; }

    public decimal Calculate(decimal subTotal)
    {
        var cap = Math.Floor(subTotal * MaxShareOfSubTotal);
        PointsUsed = (int)Math.Min(_availablePoints, cap);
        return PointsUsed;
    }
}

public static class DiscountCalculator
{
    /// <summary>Applies every strategy to the subtotal. The total discount can never exceed the subtotal.</summary>
    public static decimal TotalDiscount(decimal subTotal, IEnumerable<IDiscountStrategy> strategies)
    {
        var total = strategies.Sum(s => s.Calculate(subTotal));
        return Math.Min(total, subTotal);
    }

    public static int PointsEarned(decimal orderTotal) => (int)Math.Floor(orderTotal / 10m);
}
