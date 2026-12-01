using CommunityToolkit.Mvvm.ComponentModel;
using CommunityToolkit.Mvvm.Input;
using CommunityToolkit.Mvvm.Messaging;
using RpcStudio.Services;

namespace RpcStudio.ViewModels;

public sealed partial class MainViewModel : ObservableObject, IRecipient<OpenProfileMessage>
{
    private readonly IRpcStorage _storage;
    private readonly IDialogService _dialogs;

    public MainViewModel(EditorViewModel editor, ProfilesViewModel profiles, IRpcStorage storage, IDialogService dialogs, IMessenger messenger)
    {
        Editor = editor;
        Profiles = profiles;
        _storage = storage;
        _dialogs = dialogs;
        messenger.Register(this);
        _current = editor;

        if (_storage.HasProject) Editor.ImportFromConfigCommand.Execute(null);
    }

    public EditorViewModel Editor { get; }
    public ProfilesViewModel Profiles { get; }

    [ObservableProperty] private object _current;

    public bool IsEditor => ReferenceEquals(Current, Editor);
    public bool IsProfiles => ReferenceEquals(Current, Profiles);
    public string ProjectText => _storage.ProjectDirectory ?? "Aucun dossier de selfbot sélectionné";

    partial void OnCurrentChanged(object value)
    {
        OnPropertyChanged(nameof(IsEditor));
        OnPropertyChanged(nameof(IsProfiles));
    }

    public void Receive(OpenProfileMessage message)
    {
        Editor.Load(message.Config);
        Editor.ProfileName = message.Name;
        Current = Editor;
    }

    [RelayCommand] private void ShowEditor() => Current = Editor;

    [RelayCommand]
    private void ShowProfiles()
    {
        Profiles.RefreshCommand.Execute(null);
        Current = Profiles;
    }

    [RelayCommand]
    private void ChooseProject()
    {
        var dir = _dialogs.PickFolder("Dossier du selfbot (contient config.json et index.js)");
        if (dir is null) return;
        try
        {
            _storage.SetProjectDirectory(dir);
            OnPropertyChanged(nameof(ProjectText));
            Profiles.RefreshCommand.Execute(null);
            Editor.ImportFromConfigCommand.Execute(null);
        }
        catch (Exception ex) { _dialogs.Error("Dossier invalide", ex.Message); }
    }
}
