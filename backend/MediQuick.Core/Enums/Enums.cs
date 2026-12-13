namespace MediQuick.Core.Enums;

public static class RoleNames
{
    public const string Admin = "Admin";
    public const string Pharmacist = "Pharmacist";
    public const string Customer = "Customer";
    public const string Staff = "Admin,Pharmacist";
}

public enum OrderStatus { Pending, Processing, Shipped, OutForDelivery, Delivered, Cancelled }

public enum PrescriptionStatus { Pending, Approved, Rejected }

public enum PaymentMethod { CashOnDelivery, Online }

public enum PaymentStatus { Pending, Paid, Failed, Refunded }
