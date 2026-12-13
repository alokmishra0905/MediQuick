namespace MediQuick.Core.Exceptions;

/// <summary>Base class for expected (business) errors. The API maps StatusCode to an HTTP response.</summary>
public abstract class AppException : Exception
{
    protected AppException(string message, int statusCode) : base(message) => StatusCode = statusCode;
    public int StatusCode { get; }
}

public class NotFoundException : AppException
{
    public NotFoundException(string message) : base(message, 404) { }
}

public class BusinessRuleException : AppException
{
    public BusinessRuleException(string message) : base(message, 400) { }
}

public class ForbiddenException : AppException
{
    public ForbiddenException(string message = "You are not allowed to perform this action.") : base(message, 403) { }
}

public class ConflictException : AppException
{
    public ConflictException(string message) : base(message, 409) { }
}

public class PaymentFailedException : AppException
{
    public PaymentFailedException(string message) : base(message, 402) { }
}

public class UnauthorizedAppException : AppException
{
    public UnauthorizedAppException(string message) : base(message, 401) { }
}
