using System.IO;
using System.Net.Http;
using System.Text.Json;

namespace RpcStudio.Services;

// Jeu / application Discord identifié par son ID.
public sealed record AppEntry(string Id, string Name)
{
    public override string ToString() => $"{Name}  ({Id})";
}

public sealed record AppInfo(string Id, string Name, string IconUrl);

public interface IApplicationLookup
{
    // Nom et icône publics d'une application (null si l'ID est inconnu de Discord ; lève une exception si le réseau échoue).
    Task<AppInfo?> LookupAsync(string id, CancellationToken ct = default);

    IReadOnlyList<AppEntry> Recent();
    void Remember(AppEntry app);
}

// Interroge l'endpoint public /applications/{id}/rpc (sans authentification) et garde les 12 derniers jeux vérifiés.
public sealed class ApplicationLookup : IApplicationLookup
{
    private const int MaxRecent = 12;
    private static readonly HttpClient Http = CreateClient();

    private static readonly string RecentPath = Path.Combine(
        Environment.GetFolderPath(Environment.SpecialFolder.ApplicationData), "RpcStudio", "recent-apps.json");

    private static HttpClient CreateClient()
    {
        var http = new HttpClient { Timeout = TimeSpan.FromSeconds(10) };
        http.DefaultRequestHeaders.UserAgent.ParseAdd("RpcStudio/1.0");
        return http;
    }

    public async Task<AppInfo?> LookupAsync(string id, CancellationToken ct = default)
    {
        using var response = await Http.GetAsync($"https://discord.com/api/v9/applications/{Uri.EscapeDataString(id)}/rpc", ct);
        if (response.StatusCode is System.Net.HttpStatusCode.NotFound or System.Net.HttpStatusCode.BadRequest) return null;
        response.EnsureSuccessStatusCode();

        using var doc = JsonDocument.Parse(await response.Content.ReadAsStringAsync(ct));
        var root = doc.RootElement;
        var name = root.TryGetProperty("name", out var n) ? n.GetString() : null;
        if (string.IsNullOrWhiteSpace(name)) return null;
        var icon = root.TryGetProperty("icon", out var i) && i.ValueKind == JsonValueKind.String ? i.GetString() : null;
        return new AppInfo(id, name, icon is null ? "" : $"https://cdn.discordapp.com/app-icons/{id}/{icon}.png?size=64");
    }

    public IReadOnlyList<AppEntry> Recent()
    {
        try
        {
            return File.Exists(RecentPath)
                ? JsonSerializer.Deserialize<List<AppEntry>>(File.ReadAllText(RecentPath)) ?? []
                : [];
        }
        catch { return []; } // fichier corrompu : la liste repart de zéro
    }

    public void Remember(AppEntry app)
    {
        try
        {
            var list = Recent().Where(a => a.Id != app.Id).Prepend(app).Take(MaxRecent).ToList();
            Directory.CreateDirectory(Path.GetDirectoryName(RecentPath)!);
            File.WriteAllText(RecentPath, JsonSerializer.Serialize(list));
        }
        catch { /* la liste des récents est facultative */ }
    }
}
