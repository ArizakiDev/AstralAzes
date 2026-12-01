namespace RpcStudio.Models;

// Même schéma que la section "rpc" de config.json (et que les profils rpc-profiles/*.json).
public sealed class RpcConfig
{
    public bool Enabled { get; set; } = true;
    public string ApplicationId { get; set; } = "";
    public string Type { get; set; } = "PLAYING";
    public string Name { get; set; } = "";
    public string Details { get; set; } = "";
    public string State { get; set; } = "";
    public string Url { get; set; } = "https://www.twitch.tv/discord";
    public string LargeImageUrl { get; set; } = "";
    public string LargeImageText { get; set; } = "";
    public string SmallImageUrl { get; set; } = "";
    public string SmallImageText { get; set; } = "";
    public List<RpcButton> Buttons { get; set; } = [];
    public string Status { get; set; } = "online";
    public RpcTimestamps Timestamps { get; set; } = new();
    public RpcParty Party { get; set; } = new();
}

public sealed class RpcButton
{
    public string Label { get; set; } = "";
    public string Url { get; set; } = "";
}

public sealed class RpcTimestamps
{
    // none | elapsed | custom
    public string Mode { get; set; } = "none";
    public int ElapsedOffsetSeconds { get; set; }
    public string Start { get; set; } = "";
    public string End { get; set; } = "";
}

public sealed class RpcParty
{
    public int Current { get; set; }
    public int Max { get; set; }
}
