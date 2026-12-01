namespace RpcStudio.Services;

public interface IDialogService
{
    string? PickFolder(string title);
    string? PickOpenFile(string filter);
    string? PickSaveFile(string filter, string defaultName);
    bool Confirm(string title, string message);
    void Info(string title, string message);
    void Error(string title, string message);
    void CopyToClipboard(string text);
    // Image du presse-papiers (capture, image copiée ou fichier image copié) ; null s'il n'y en a pas.
    Task<PickedImage?> GetClipboardImageAsync();
}
