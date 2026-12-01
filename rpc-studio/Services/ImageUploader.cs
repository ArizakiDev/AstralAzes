using System.IO;
using System.Net.Http;
using System.Net.Http.Headers;

namespace RpcStudio.Services;

public interface IImageUploader
{
    // Envoie une image et renvoie son URL https directe. Lève une exception explicite en cas d'échec.
    Task<string> UploadAsync(byte[] data, string extension, CancellationToken ct = default);
}

// Hébergement gratuit, sans clé d'API ni compte :
// 1. catbox.moe (liens directs permanents) ;
// 2. 0x0.st en secours.
// Le nom du fichier local n'est jamais transmis (nom aléatoire) ; l'image est publique pour qui a le lien.
public sealed class ImageUploader : IImageUploader
{
    public const long MaxBytes = 10L * 1024 * 1024;
    public static readonly string[] Extensions = [".png", ".jpg", ".jpeg", ".gif", ".webp"];

    private static readonly HttpClient Http = CreateClient();

    private static HttpClient CreateClient()
    {
        var http = new HttpClient { Timeout = TimeSpan.FromSeconds(90) };
        http.DefaultRequestHeaders.UserAgent.ParseAdd("RpcStudio/1.0");
        return http;
    }

    public static bool IsSupported(string path) =>
        Extensions.Contains(Path.GetExtension(path).ToLowerInvariant());

    public async Task<string> UploadAsync(byte[] data, string extension, CancellationToken ct = default)
    {
        extension = extension.StartsWith('.') ? extension.ToLowerInvariant() : "." + extension.ToLowerInvariant();
        if (!Extensions.Contains(extension)) throw new InvalidOperationException("Format non pris en charge (png, jpg, gif, webp).");
        if (data.Length == 0) throw new InvalidOperationException("Image vide.");
        if (data.Length > MaxBytes) throw new InvalidOperationException($"Image trop lourde ({data.Length / 1024 / 1024} Mo, maximum {MaxBytes / 1024 / 1024} Mo).");

        var fileName = $"rpc-{Guid.NewGuid():N}{extension}";
        var errors = new List<string>();

        foreach (var (name, send) in new (string, Func<Task<string>>)[]
                 {
                     ("catbox.moe", () => PostAsync("https://catbox.moe/user/api.php", data, fileName, extension, "fileToUpload", new() { ["reqtype"] = "fileupload" }, ct)),
                     ("0x0.st", () => PostAsync("https://0x0.st", data, fileName, extension, "file", new(), ct))
                 })
        {
            try { return await send(); }
            catch (OperationCanceledException) when (ct.IsCancellationRequested) { throw; }
            catch (Exception ex) { errors.Add($"{name} : {ex.Message}"); }
        }
        throw new InvalidOperationException(string.Join(" | ", errors));
    }

    private static async Task<string> PostAsync(string endpoint, byte[] data, string fileName, string extension, string fileField, Dictionary<string, string> fields, CancellationToken ct)
    {
        using var form = new MultipartFormDataContent();
        foreach (var (k, v) in fields) form.Add(new StringContent(v), k);

        var file = new ByteArrayContent(data);
        file.Headers.ContentType = new MediaTypeHeaderValue(extension switch
        {
            ".png" => "image/png",
            ".gif" => "image/gif",
            ".webp" => "image/webp",
            _ => "image/jpeg"
        });
        form.Add(file, fileField, fileName);

        using var response = await Http.PostAsync(endpoint, form, ct);
        var body = (await response.Content.ReadAsStringAsync(ct)).Trim();
        if (!response.IsSuccessStatusCode) throw new InvalidOperationException($"HTTP {(int)response.StatusCode} {Truncate(body)}");
        if (!Uri.TryCreate(body, UriKind.Absolute, out var uri) || uri.Scheme != Uri.UriSchemeHttps)
            throw new InvalidOperationException($"réponse inattendue : {Truncate(body)}");
        return uri.AbsoluteUri;
    }

    private static string Truncate(string s) => s.Length <= 120 ? s : s[..120] + "…";
}
