using System.IO;
using System.Collections.ObjectModel;
using System.Globalization;
using System.Text.RegularExpressions;
using CommunityToolkit.Mvvm.ComponentModel;
using CommunityToolkit.Mvvm.Input;
using CommunityToolkit.Mvvm.Messaging;
using RpcStudio.Models;
using RpcStudio.Services;

namespace RpcStudio.ViewModels;

public sealed record ProfilesChangedMessage;

public sealed partial class EditorViewModel : ObservableObject, IDisposable
{
    private readonly IRpcStorage _storage;
    private readonly IDialogService _dialogs;
    private readonly IMessenger _messenger;
    private readonly IImageUploader _uploader;
    private readonly IApplicationLookup _lookup;
    private readonly System.Timers.Timer _clock = new(1000);
    private DateTimeOffset _startedAt = DateTimeOffset.Now;
    private CancellationTokenSource? _lookupCts;

    public EditorViewModel(IRpcStorage storage, IDialogService dialogs, IMessenger messenger, IImageUploader uploader, IApplicationLookup lookup)
    {
        _storage = storage;
        _dialogs = dialogs;
        _messenger = messenger;
        _uploader = uploader;
        _lookup = lookup;
        foreach (var app in _lookup.Recent()) RecentApps.Add(app);

        Name = "Mon activité";
        Details = "Détails de l'activité";
        State = "État";
        Mode = "elapsed";
        Validate();

        _clock.Elapsed += (_, _) => OnPropertyChanged(nameof(TimeText));
        _clock.Start();
    }

    public IReadOnlyList<string> Types { get; } = ["PLAYING", "STREAMING", "LISTENING", "WATCHING", "COMPETING"];
    public IReadOnlyList<string> Statuses { get; } = ["online", "idle", "dnd", "invisible"];
    public IReadOnlyList<string> Modes { get; } = ["none", "elapsed", "custom"];

    public ObservableCollection<string> Issues { get; } = [];

    // ---- Champs de la configuration ----
    [ObservableProperty] private bool _enabled = true;
    [ObservableProperty] private string _applicationId = "";
    [ObservableProperty] private string _type = "PLAYING";
    [ObservableProperty] private string _name = "";
    [ObservableProperty] private string _details = "";
    [ObservableProperty] private string _state = "";
    [ObservableProperty] private string _url = "https://www.twitch.tv/discord";
    [ObservableProperty] private string _largeImageUrl = "";
    [ObservableProperty] private string _largeImageText = "";
    [ObservableProperty] private string _smallImageUrl = "";
    [ObservableProperty] private string _smallImageText = "";
    [ObservableProperty] private string _button1Label = "";
    [ObservableProperty] private string _button1Url = "";
    [ObservableProperty] private string _button2Label = "";
    [ObservableProperty] private string _button2Url = "";
    [ObservableProperty] private string _status = "online";
    [ObservableProperty] private string _mode = "none";
    [ObservableProperty] private int _elapsedOffsetSeconds;
    [ObservableProperty] private string _customStart = "";
    [ObservableProperty] private string _customEnd = "";
    [ObservableProperty] private int _partyCurrent;
    [ObservableProperty] private int _partyMax;

    // ---- Enregistrement ----
    [ObservableProperty] private string _profileName = "";
    [ObservableProperty] private string _feedback = "";

    // ---- Jeu (ID d'application) ----
    public ObservableCollection<AppEntry> RecentApps { get; } = [];

    [ObservableProperty] private string _applicationStatus = "";
    [ObservableProperty] private string _applicationIconUrl = "";
    [ObservableProperty] private string? _applicationName;
    [ObservableProperty] private AppEntry? _selectedRecent;

    // Appliquer aussi à config.json (donc au selfbot) à chaque enregistrement.
    [ObservableProperty] private bool _autoApply = true;

    public bool HasApplicationName => !string.IsNullOrEmpty(ApplicationName);

    partial void OnSelectedRecentChanged(AppEntry? value)
    {
        if (value is not null) ApplicationId = value.Id;
    }

    [RelayCommand]
    private void UseApplicationName()
    {
        if (HasApplicationName) Name = ApplicationName!;
    }

    // Vérifie l'ID auprès de Discord (après 600 ms sans frappe) et affiche le nom / l'icône du jeu.
    private async Task LookupApplicationAsync()
    {
        _lookupCts?.Cancel();
        var cts = _lookupCts = new CancellationTokenSource();
        var id = ApplicationId.Trim();
        ApplicationName = null;
        ApplicationIconUrl = "";

        if (!Regex.IsMatch(id, @"^\d{15,25}$")) { ApplicationStatus = ""; return; }
        ApplicationStatus = "Recherche du jeu…";
        try
        {
            await Task.Delay(600, cts.Token);
            var info = await _lookup.LookupAsync(id, cts.Token);
            if (cts.IsCancellationRequested) return;
            if (info is null) { ApplicationStatus = "✖ ID inconnu de Discord"; return; }

            ApplicationName = info.Name;
            ApplicationIconUrl = info.IconUrl;
            ApplicationStatus = $"✔ {info.Name}";
            _lookup.Remember(new AppEntry(info.Id, info.Name));
            if (RecentApps.All(a => a.Id != info.Id)) RecentApps.Insert(0, new AppEntry(info.Id, info.Name));
        }
        catch (OperationCanceledException) { /* une saisie plus récente a pris le relais */ }
        catch (Exception) { if (!cts.IsCancellationRequested) ApplicationStatus = "⚠ Vérification impossible (réseau ?)"; }
    }

    // ---- Envoi d'images (catbox.moe, sans clé d'API) ----
    [ObservableProperty]
    [NotifyCanExecuteChangedFor(nameof(BrowseImageCommand), nameof(PasteImageCommand))]
    private bool _isUploading;

    private bool CanUpload() => !IsUploading;

    // Envoie l'image puis place l'URL obtenue dans la grande ou la petite image.
    public async Task UploadImageAsync(PickedImage image, bool large)
    {
        if (IsUploading) { Feedback = "Un envoi est déjà en cours."; return; }
        IsUploading = true;
        Feedback = "Envoi de l'image…";
        try
        {
            var url = await _uploader.UploadAsync(image.Data, image.Extension);
            if (large) LargeImageUrl = url; else SmallImageUrl = url;
            Feedback = $"Image envoyée ({(large ? "grande" : "petite")}) : {url}";
        }
        catch (Exception ex) { Feedback = "Envoi impossible : " + ex.Message; }
        finally { IsUploading = false; }
    }

    // Gère un glisser-déposer : fichier image, bitmap, ou URL https (utilisée telle quelle).
    public async Task HandleDropAsync(System.Windows.IDataObject data, bool large)
    {
        try
        {
            if (await ImageHelper.FromDataAsync(data) is { } image) { await UploadImageAsync(image, large); return; }
            if (ImageHelper.HttpsUrlFrom(data) is { } url)
            {
                if (large) LargeImageUrl = url; else SmallImageUrl = url;
                Feedback = "URL appliquée (aucun envoi nécessaire).";
                return;
            }
            Feedback = "Rien d'exploitable : dépose une image (png, jpg, gif, webp) ou une URL https.";
        }
        catch (Exception ex) { Feedback = "Dépôt impossible : " + ex.Message; }
    }

    // Colle l'image du presse-papiers ; false s'il n'y en avait pas.
    public async Task<bool> PasteClipboardImageAsync(bool large)
    {
        var image = await _dialogs.GetClipboardImageAsync();
        if (image is null) return false;
        await UploadImageAsync(image, large);
        return true;
    }

    [RelayCommand(CanExecute = nameof(CanUpload))]
    private async Task BrowseImageAsync(string slot)
    {
        var path = _dialogs.PickOpenFile("Images (*.png;*.jpg;*.jpeg;*.gif;*.webp)|*.png;*.jpg;*.jpeg;*.gif;*.webp");
        if (path is null) return;
        try
        {
            if (await ImageHelper.FromFileAsync(path) is { } image) await UploadImageAsync(image, slot != "Small");
            else Feedback = "Format non pris en charge.";
        }
        catch (Exception ex) { Feedback = "Lecture impossible : " + ex.Message; }
    }

    [RelayCommand(CanExecute = nameof(CanUpload))]
    private async Task PasteImageAsync(string slot)
    {
        if (!await PasteClipboardImageAsync(slot != "Small")) Feedback = "Aucune image dans le presse-papiers.";
    }

    // ---- Aperçu ----
    public string Header => Type switch
    {
        "STREAMING" => "Streame",
        "LISTENING" => "Écoute",
        "WATCHING" => "Regarde",
        "COMPETING" => "Participe à",
        _ => "Joue à"
    };

    public bool HasDetails => !string.IsNullOrWhiteSpace(Details);
    public bool HasState => !string.IsNullOrWhiteSpace(State);
    public bool HasSmallImage => !string.IsNullOrWhiteSpace(SmallImageUrl);
    public bool HasParty => PartyMax > 0 && PartyCurrent > 0;
    public string PartyText => HasParty ? $"({PartyCurrent} sur {PartyMax})" : "";
    public bool HasButton1 => !string.IsNullOrWhiteSpace(Button1Label);
    public bool HasButton2 => !string.IsNullOrWhiteSpace(Button2Label);
    public bool HasButtons => HasButton1 || HasButton2;
    public bool HasTime => !string.IsNullOrEmpty(TimeText);

    public string TimeText
    {
        get
        {
            var now = DateTimeOffset.Now;
            switch (Mode)
            {
                case "elapsed":
                    return Format(now - _startedAt + TimeSpan.FromSeconds(ElapsedOffsetSeconds)) + " écoulé";
                case "custom":
                    var hasStart = TryParseDate(CustomStart, out var start);
                    var hasEnd = TryParseDate(CustomEnd, out var end);
                    if (hasEnd && end > now) return Format(end - now) + " restant";
                    if (hasStart && start <= now) return Format(now - start) + " écoulé";
                    return "";
                default:
                    return "";
            }
        }
    }

    public string Json => BuildConfigSafe();

    public RpcConfig ToConfig()
    {
        var cfg = new RpcConfig
        {
            Enabled = Enabled,
            ApplicationId = ApplicationId.Trim(),
            Type = Type,
            Name = Name.Trim(),
            Details = Details.Trim(),
            State = State.Trim(),
            Url = Url.Trim(),
            LargeImageUrl = LargeImageUrl.Trim(),
            LargeImageText = LargeImageText.Trim(),
            SmallImageUrl = SmallImageUrl.Trim(),
            SmallImageText = SmallImageText.Trim(),
            Status = Status,
            Timestamps = new RpcTimestamps
            {
                Mode = Mode,
                ElapsedOffsetSeconds = ElapsedOffsetSeconds,
                Start = CustomStart.Trim(),
                End = CustomEnd.Trim()
            },
            Party = new RpcParty { Current = PartyCurrent, Max = PartyMax }
        };
        if (HasButton1) cfg.Buttons.Add(new RpcButton { Label = Button1Label.Trim(), Url = Button1Url.Trim() });
        if (HasButton2) cfg.Buttons.Add(new RpcButton { Label = Button2Label.Trim(), Url = Button2Url.Trim() });
        return cfg;
    }

    public void Load(RpcConfig cfg)
    {
        Enabled = cfg.Enabled;
        ApplicationId = cfg.ApplicationId;
        Type = cfg.Type.ToUpperInvariant();
        Name = cfg.Name;
        Details = cfg.Details;
        State = cfg.State;
        Url = cfg.Url;
        LargeImageUrl = cfg.LargeImageUrl;
        LargeImageText = cfg.LargeImageText;
        SmallImageUrl = cfg.SmallImageUrl;
        SmallImageText = cfg.SmallImageText;
        Status = cfg.Status;
        Mode = cfg.Timestamps.Mode;
        ElapsedOffsetSeconds = cfg.Timestamps.ElapsedOffsetSeconds;
        CustomStart = cfg.Timestamps.Start;
        CustomEnd = cfg.Timestamps.End;
        PartyCurrent = cfg.Party.Current;
        PartyMax = cfg.Party.Max;
        Button1Label = cfg.Buttons.ElementAtOrDefault(0)?.Label ?? "";
        Button1Url = cfg.Buttons.ElementAtOrDefault(0)?.Url ?? "";
        Button2Label = cfg.Buttons.ElementAtOrDefault(1)?.Label ?? "";
        Button2Url = cfg.Buttons.ElementAtOrDefault(1)?.Url ?? "";
        _startedAt = DateTimeOffset.Now;
        Feedback = "";
    }

    // ---- Commandes ----
    [RelayCommand]
    private void New()
    {
        Load(new RpcConfig { Name = "Mon activité", Details = "Détails", State = "État", Timestamps = new RpcTimestamps { Mode = "elapsed" } });
        ProfileName = "";
    }

    [RelayCommand]
    private void ImportFromConfig()
    {
        if (!_storage.HasProject) { Feedback = "Aucun dossier de selfbot défini."; return; }
        try
        {
            var cfg = _storage.LoadFromConfigJson();
            if (cfg is null) { Feedback = "Aucune section rpc dans config.json."; return; }
            Load(cfg);
            Feedback = "Configuration importée depuis config.json.";
        }
        catch (Exception ex) { _dialogs.Error("Import impossible", ex.Message); }
    }

    [RelayCommand]
    private void ApplyToConfig()
    {
        if (!HasBlockingIssue() && _storage.HasProject)
        {
            if (!_dialogs.Confirm("Appliquer", "Remplacer la section rpc de config.json ?\nUne copie config.json.bak est créée. Redémarre le selfbot (ou utilise +rpc reset) pour l'appliquer.")) return;
            try
            {
                _storage.ApplyToConfigJson(ToConfig());
                Feedback = "config.json mis à jour (sauvegarde : config.json.bak).";
            }
            catch (Exception ex) { _dialogs.Error("Écriture impossible", ex.Message); }
        }
        else Feedback = "Corrige les erreurs avant d'appliquer.";
    }

    [RelayCommand]
    private void SaveProfile()
    {
        if (!_storage.HasProject) { Feedback = "Aucun dossier de selfbot défini."; return; }
        if (HasBlockingIssue()) { Feedback = "Corrige les erreurs avant d'enregistrer."; return; }
        var hasName = !string.IsNullOrWhiteSpace(ProfileName);
        if (!hasName && !AutoApply) { Feedback = "Donne un nom au profil (ou active l'écrasement de config.json)."; return; }
        try
        {
            var parts = new List<string>();
            if (hasName)
            {
                var saved = _storage.SaveProfile(ProfileName, ToConfig());
                ProfileName = saved;
                parts.Add($"Profil « {saved} » enregistré (+rpcprofile use {saved})");
                _messenger.Send(new ProfilesChangedMessage());
            }
            if (AutoApply)
            {
                // Écrase directement la section rpc de config.json ; le selfbot en marche la réapplique de lui-même.
                _storage.ApplyToConfigJson(ToConfig());
                parts.Add("config.json écrasé : le selfbot applique tout de suite (copie : config.json.bak)");
            }
            Feedback = string.Join(" · ", parts);
        }
        catch (Exception ex) { Feedback = ex.Message; }
    }

    [RelayCommand]
    private void CopyJson()
    {
        _dialogs.CopyToClipboard(Json);
        Feedback = "JSON copié dans le presse-papiers.";
    }

    [RelayCommand]
    private void ExportFile()
    {
        var path = _dialogs.PickSaveFile("Fichier JSON (*.json)|*.json", "rpc.json");
        if (path is null) return;
        try { File.WriteAllText(path, Json + "\n"); Feedback = "Fichier exporté."; }
        catch (Exception ex) { _dialogs.Error("Export impossible", ex.Message); }
    }

    [RelayCommand]
    private void ImportFile()
    {
        var path = _dialogs.PickOpenFile("Fichier JSON (*.json)|*.json");
        if (path is null) return;
        try
        {
            var cfg = _storage.Deserialize(File.ReadAllText(path));
            if (cfg is null) { Feedback = "Fichier vide."; return; }
            Load(cfg);
            Feedback = "Fichier importé.";
        }
        catch (Exception ex) { _dialogs.Error("Import impossible", ex.Message); }
    }

    [RelayCommand]
    private void RestartTimer()
    {
        _startedAt = DateTimeOffset.Now;
        OnPropertyChanged(nameof(TimeText));
    }

    // ---- Réactivité ----
    protected override void OnPropertyChanged(System.ComponentModel.PropertyChangedEventArgs e)
    {
        base.OnPropertyChanged(e);
        switch (e.PropertyName)
        {
            case nameof(ApplicationId): _ = LookupApplicationAsync(); break;
            case nameof(ApplicationName): OnPropertyChanged(nameof(HasApplicationName)); break;
            case nameof(Type): OnPropertyChanged(nameof(Header)); break;
            case nameof(Details): OnPropertyChanged(nameof(HasDetails)); break;
            case nameof(State): OnPropertyChanged(nameof(HasState)); break;
            case nameof(SmallImageUrl): OnPropertyChanged(nameof(HasSmallImage)); break;
            case nameof(PartyCurrent) or nameof(PartyMax):
                OnPropertyChanged(nameof(HasParty));
                OnPropertyChanged(nameof(PartyText));
                break;
            case nameof(Button1Label): OnPropertyChanged(nameof(HasButton1)); OnPropertyChanged(nameof(HasButtons)); break;
            case nameof(Button2Label): OnPropertyChanged(nameof(HasButton2)); OnPropertyChanged(nameof(HasButtons)); break;
            case nameof(Mode) or nameof(ElapsedOffsetSeconds) or nameof(CustomStart) or nameof(CustomEnd):
                OnPropertyChanged(nameof(TimeText));
                OnPropertyChanged(nameof(HasTime));
                break;
        }

        if (e.PropertyName is nameof(Json) or nameof(Issues) or nameof(Feedback) or nameof(ProfileName) or nameof(IsUploading)
            or nameof(ApplicationStatus) or nameof(ApplicationIconUrl) or nameof(ApplicationName) or nameof(HasApplicationName)
            or nameof(SelectedRecent) or nameof(AutoApply)
            or nameof(TimeText) or nameof(HasTime) or nameof(Header) or nameof(HasDetails) or nameof(HasState)
            or nameof(HasSmallImage) or nameof(HasParty) or nameof(PartyText)
            or nameof(HasButton1) or nameof(HasButton2) or nameof(HasButtons))
            return;

        Validate();
        OnPropertyChanged(nameof(Json));
    }

    // ---- Validation ----
    private bool _blocking;
    private bool HasBlockingIssue() => _blocking;

    private void Validate()
    {
        var issues = new List<string>();
        var blocking = false;

        void Error(string message) { issues.Add("✖ " + message); blocking = true; }
        void Warn(string message) => issues.Add("⚠ " + message);

        if (!Regex.IsMatch(ApplicationId.Trim(), @"^\d{15,25}$")) Error("ID d'application : 15 à 25 chiffres requis.");
        if (string.IsNullOrWhiteSpace(Name)) Error("Le titre est obligatoire.");
        if (Name.Length > 128) Error("Titre : 128 caractères maximum.");
        if (Details.Length > 128) Error("Détails : 128 caractères maximum.");
        if (State.Length > 128) Error("État : 128 caractères maximum.");

        if (Type == "STREAMING" && !IsHttps(Url)) Error("Streaming : une URL https (Twitch / YouTube) est requise.");
        if (!string.IsNullOrWhiteSpace(LargeImageUrl) && !IsHttps(LargeImageUrl)) Warn("Grande image : URL https conseillée.");
        if (!string.IsNullOrWhiteSpace(SmallImageUrl) && !IsHttps(SmallImageUrl)) Warn("Petite image : URL https conseillée.");

        foreach (var (label, url, n) in new[] { (Button1Label, Button1Url, 1), (Button2Label, Button2Url, 2) })
        {
            if (string.IsNullOrWhiteSpace(label)) continue;
            if (label.Length > 32) Error($"Bouton {n} : libellé de 32 caractères maximum.");
            if (!IsHttps(url)) Error($"Bouton {n} : URL https requise.");
        }
        if (string.IsNullOrWhiteSpace(Button1Label) && !string.IsNullOrWhiteSpace(Button2Label))
            Warn("Bouton 2 défini sans bouton 1.");

        if ((PartyCurrent > 0 || PartyMax > 0) && (PartyCurrent < 1 || PartyCurrent > PartyMax))
            Error("Groupe : la taille actuelle doit être entre 1 et la taille max.");

        if (Mode == "custom")
        {
            if (!string.IsNullOrWhiteSpace(CustomStart) && !TryParseDate(CustomStart, out _)) Error("Début : date invalide (ex: 2026-11-24T20:00:00).");
            if (!string.IsNullOrWhiteSpace(CustomEnd) && !TryParseDate(CustomEnd, out _)) Error("Fin : date invalide.");
        }
        if (Type == "LISTENING" && Mode == "elapsed") Warn("Écoute : Discord affiche une barre de progression si début ET fin sont définis (mode custom).");

        Issues.Clear();
        foreach (var i in issues) Issues.Add(i);
        _blocking = blocking;
        OnPropertyChanged(nameof(Issues));
    }

    private string BuildConfigSafe()
    {
        try { return _storage.Serialize(ToConfig()); }
        catch (Exception ex) { return ex.Message; }
    }

    private static bool IsHttps(string value) =>
        Uri.TryCreate(value?.Trim(), UriKind.Absolute, out var uri) && uri.Scheme == Uri.UriSchemeHttps;

    private static bool TryParseDate(string value, out DateTimeOffset date) =>
        DateTimeOffset.TryParse(value, CultureInfo.InvariantCulture, DateTimeStyles.AssumeLocal, out date);

    private static string Format(TimeSpan span)
    {
        if (span < TimeSpan.Zero) span = TimeSpan.Zero;
        return span.TotalHours >= 1
            ? $"{(int)span.TotalHours}:{span.Minutes:00}:{span.Seconds:00}"
            : $"{span.Minutes:00}:{span.Seconds:00}";
    }

    public void Dispose() => _clock.Dispose();
}
