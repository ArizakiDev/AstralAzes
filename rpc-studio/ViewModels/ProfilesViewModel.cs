using System.IO;
using System.Collections.ObjectModel;
using CommunityToolkit.Mvvm.ComponentModel;
using CommunityToolkit.Mvvm.Input;
using CommunityToolkit.Mvvm.Messaging;
using RpcStudio.Models;
using RpcStudio.Services;

namespace RpcStudio.ViewModels;

public sealed record OpenProfileMessage(string Name, RpcConfig Config);

public sealed partial class ProfilesViewModel : ObservableObject, IRecipient<ProfilesChangedMessage>
{
    private readonly IRpcStorage _storage;
    private readonly IDialogService _dialogs;
    private readonly IMessenger _messenger;

    public ProfilesViewModel(IRpcStorage storage, IDialogService dialogs, IMessenger messenger)
    {
        _storage = storage;
        _dialogs = dialogs;
        _messenger = messenger;
        messenger.Register(this);
        Refresh();
    }

    public ObservableCollection<string> Profiles { get; } = [];

    [ObservableProperty]
    [NotifyCanExecuteChangedFor(nameof(OpenCommand), nameof(DeleteCommand), nameof(DuplicateCommand))]
    private string? _selected;

    public bool IsEmpty => Profiles.Count == 0;
    public string FolderText => _storage.HasProject ? Path.Combine(_storage.ProjectDirectory!, "rpc-profiles") : "Aucun dossier de selfbot défini";

    public void Receive(ProfilesChangedMessage message) => Refresh();

    [RelayCommand]
    private void Refresh()
    {
        Profiles.Clear();
        foreach (var p in _storage.ListProfiles()) Profiles.Add(p);
        OnPropertyChanged(nameof(IsEmpty));
        OnPropertyChanged(nameof(FolderText));
    }

    [RelayCommand(CanExecute = nameof(HasSelection))]
    private void Open()
    {
        var cfg = _storage.LoadProfile(Selected!);
        if (cfg is null) { _dialogs.Error("Profil", "Profil introuvable ou illisible."); return; }
        _messenger.Send(new OpenProfileMessage(Selected!, cfg));
    }

    [RelayCommand(CanExecute = nameof(HasSelection))]
    private void Duplicate()
    {
        var cfg = _storage.LoadProfile(Selected!);
        if (cfg is null) return;
        var name = $"{Selected}-copie";
        _storage.SaveProfile(name, cfg);
        Refresh();
        Selected = name;
    }

    [RelayCommand(CanExecute = nameof(HasSelection))]
    private void Delete()
    {
        if (!_dialogs.Confirm("Supprimer", $"Supprimer définitivement le profil « {Selected} » ?")) return;
        _storage.DeleteProfile(Selected!);
        Refresh();
    }

    private bool HasSelection() => !string.IsNullOrEmpty(Selected);
}
