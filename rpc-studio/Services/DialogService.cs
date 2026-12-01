using System.Windows;
using Microsoft.Win32;

namespace RpcStudio.Services;

public sealed class DialogService : IDialogService
{
    public string? PickFolder(string title)
    {
        var dlg = new OpenFolderDialog { Title = title };
        return dlg.ShowDialog() == true ? dlg.FolderName : null;
    }

    public string? PickOpenFile(string filter)
    {
        var dlg = new OpenFileDialog { Filter = filter };
        return dlg.ShowDialog() == true ? dlg.FileName : null;
    }

    public string? PickSaveFile(string filter, string defaultName)
    {
        var dlg = new SaveFileDialog { Filter = filter, FileName = defaultName };
        return dlg.ShowDialog() == true ? dlg.FileName : null;
    }

    public bool Confirm(string title, string message) =>
        MessageBox.Show(message, title, MessageBoxButton.YesNo, MessageBoxImage.Question) == MessageBoxResult.Yes;

    public void Info(string title, string message) =>
        MessageBox.Show(message, title, MessageBoxButton.OK, MessageBoxImage.Information);

    public void Error(string title, string message) =>
        MessageBox.Show(message, title, MessageBoxButton.OK, MessageBoxImage.Error);

    public void CopyToClipboard(string text) => Clipboard.SetText(text);

    public async Task<PickedImage?> GetClipboardImageAsync()
    {
        try
        {
            // Fichier image copié depuis l'Explorateur
            if (Clipboard.ContainsFileDropList()
                && await ImageHelper.FromFilesAsync(Clipboard.GetFileDropList().Cast<string>()) is { } fichier)
                return fichier;

            // Capture d'écran / image copiée
            if (Clipboard.ContainsImage() && Clipboard.GetImage() is { } bitmap)
                return new PickedImage(ImageHelper.ToPng(bitmap), ".png");
        }
        catch (System.Runtime.InteropServices.COMException)
        {
            // Presse-papiers momentanément verrouillé par une autre application
        }
        return null;
    }
}
