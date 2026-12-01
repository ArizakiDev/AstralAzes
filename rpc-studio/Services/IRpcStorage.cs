using RpcStudio.Models;

namespace RpcStudio.Services;

public interface IRpcStorage
{
    string? ProjectDirectory { get; }
    bool HasProject { get; }
    void SetProjectDirectory(string path);

    IReadOnlyList<string> ListProfiles();
    RpcConfig? LoadProfile(string name);
    string SaveProfile(string name, RpcConfig config);
    void DeleteProfile(string name);

    RpcConfig? LoadFromConfigJson();

    // Remplace uniquement la section "rpc" de config.json (sauvegarde config.json.bak).
    void ApplyToConfigJson(RpcConfig config);

    string Serialize(RpcConfig config);
    RpcConfig? Deserialize(string json);
}
