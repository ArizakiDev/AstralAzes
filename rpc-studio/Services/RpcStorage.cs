using System.IO;
using System.Text.Json;
using System.Text.Json.Nodes;
using System.Text.RegularExpressions;
using RpcStudio.Models;

namespace RpcStudio.Services;

public sealed partial class RpcStorage : IRpcStorage
{
    private static readonly JsonSerializerOptions Options = new(JsonSerializerDefaults.Web)
    {
        WriteIndented = true,
        Encoder = System.Text.Encodings.Web.JavaScriptEncoder.UnsafeRelaxedJsonEscaping,
        PropertyNameCaseInsensitive = true
    };

    private static readonly string SettingsPath = Path.Combine(
        Environment.GetFolderPath(Environment.SpecialFolder.ApplicationData), "RpcStudio", "settings.json");

    public RpcStorage() => ProjectDirectory = Detect();

    public string? ProjectDirectory { get; private set; }
    public bool HasProject => ProjectDirectory is not null;

    private string ProfilesDir => Path.Combine(ProjectDirectory!, "rpc-profiles");
    private string ConfigPath => Path.Combine(ProjectDirectory!, "config.json");

    public void SetProjectDirectory(string path)
    {
        if (!IsProject(path))
            throw new InvalidOperationException("Ce dossier ne contient pas config.json et index.js du selfbot.");
        ProjectDirectory = path;
        Directory.CreateDirectory(Path.GetDirectoryName(SettingsPath)!);
        File.WriteAllText(SettingsPath, JsonSerializer.Serialize(new { projectDirectory = path }));
    }

    public IReadOnlyList<string> ListProfiles()
    {
        if (!HasProject || !Directory.Exists(ProfilesDir)) return [];
        return Directory.EnumerateFiles(ProfilesDir, "*.json")
            .Select(Path.GetFileNameWithoutExtension)
            .OfType<string>()
            .Order()
            .ToList();
    }

    public RpcConfig? LoadProfile(string name)
    {
        var file = Path.Combine(ProfilesDir, SafeName(name) + ".json");
        return File.Exists(file) ? Deserialize(File.ReadAllText(file)) : null;
    }

    public string SaveProfile(string name, RpcConfig config)
    {
        var safe = SafeName(name);
        if (safe.Length == 0)
            throw new InvalidOperationException("Nom de profil invalide (lettres, chiffres, - et _).");
        Directory.CreateDirectory(ProfilesDir);
        File.WriteAllText(Path.Combine(ProfilesDir, safe + ".json"), Serialize(config) + "\n");
        return safe;
    }

    public void DeleteProfile(string name)
    {
        var file = Path.Combine(ProfilesDir, SafeName(name) + ".json");
        if (File.Exists(file)) File.Delete(file);
    }

    public RpcConfig? LoadFromConfigJson()
    {
        if (!HasProject) return null;
        var root = JsonNode.Parse(File.ReadAllText(ConfigPath));
        return root?["rpc"]?.Deserialize<RpcConfig>(Options);
    }

    public void ApplyToConfigJson(RpcConfig config)
    {
        var root = JsonNode.Parse(File.ReadAllText(ConfigPath)) as JsonObject
                   ?? throw new InvalidOperationException("config.json illisible.");
        File.Copy(ConfigPath, ConfigPath + ".bak", overwrite: true);
        root["rpc"] = JsonSerializer.SerializeToNode(config, Options);
        File.WriteAllText(ConfigPath, root.ToJsonString(Options) + "\n");
    }

    public string Serialize(RpcConfig config) => JsonSerializer.Serialize(config, Options);

    public RpcConfig? Deserialize(string json) => JsonSerializer.Deserialize<RpcConfig>(json, Options);

    private static string SafeName(string name) => NameFilter().Replace(name.ToLowerInvariant(), "");

    [GeneratedRegex("[^a-z0-9_-]")]
    private static partial Regex NameFilter();

    private static bool IsProject(string dir) =>
        File.Exists(Path.Combine(dir, "config.json")) && File.Exists(Path.Combine(dir, "index.js"));

    // Remonte depuis l'exécutable, puis lit le dernier dossier mémorisé.
    private static string? Detect()
    {
        for (var dir = new DirectoryInfo(AppContext.BaseDirectory); dir is not null; dir = dir.Parent)
            if (IsProject(dir.FullName)) return dir.FullName;

        try
        {
            if (File.Exists(SettingsPath))
            {
                var saved = JsonNode.Parse(File.ReadAllText(SettingsPath))?["projectDirectory"]?.GetValue<string>();
                if (saved is not null && IsProject(saved)) return saved;
            }
        }
        catch { /* paramètres corrompus : le dossier sera redemandé */ }
        return null;
    }
}
