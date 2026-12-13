using MediQuick.Core.Interfaces;
using Microsoft.Extensions.Configuration;

namespace MediQuick.Infrastructure.Storage;

/// <summary>
/// Stores prescriptions in a folder that is NOT under wwwroot, so files can only be
/// downloaded through an authorised API endpoint.
/// </summary>
public class LocalFileStorage : IFileStorage
{
    private readonly string _root;

    public LocalFileStorage(IConfiguration configuration)
    {
        var configured = configuration["PrescriptionStorage:Path"];
        _root = Path.GetFullPath(string.IsNullOrWhiteSpace(configured) ? "App_Data/prescriptions" : configured);
        Directory.CreateDirectory(_root);
    }

    public async Task SaveAsync(Stream content, string storedFileName, CancellationToken ct = default)
    {
        await using var target = File.Create(ResolvePath(storedFileName));
        await content.CopyToAsync(target, ct);
    }

    public Stream Open(string storedFileName) => File.OpenRead(ResolvePath(storedFileName));

    public bool Exists(string storedFileName) => File.Exists(ResolvePath(storedFileName));

    // Path traversal protection: only a plain file name is accepted.
    private string ResolvePath(string storedFileName)
    {
        if (storedFileName != Path.GetFileName(storedFileName))
            throw new ArgumentException("Invalid file name.", nameof(storedFileName));
        return Path.Combine(_root, storedFileName);
    }
}
