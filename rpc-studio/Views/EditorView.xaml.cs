using System.Windows;
using System.Windows.Controls;
using System.Windows.Input;
using System.Windows.Media;
using RpcStudio.Services;
using RpcStudio.ViewModels;

namespace RpcStudio.Views;

public partial class EditorView : UserControl
{
    public EditorView() => InitializeComponent();

    private EditorViewModel? Vm => DataContext as EditorViewModel;

    // Le dépôt vise-t-il une image, ou une URL https ? (le texte ordinaire reste géré par la TextBox)
    private static bool Accepts(IDataObject data) =>
        data.GetDataPresent(DataFormats.FileDrop) || data.GetDataPresent(DataFormats.Bitmap) || ImageHelper.HttpsUrlFrom(data) is not null;

    private static void Highlight(Border zone, bool on)
    {
        if (on) zone.BorderBrush = Application.Current.TryFindResource("SystemAccentColorPrimaryBrush") as Brush ?? Brushes.DodgerBlue;
        else zone.ClearValue(Border.BorderBrushProperty);
        zone.BorderThickness = new Thickness(on ? 2 : 1);
    }

    // Événements « Preview » (tunnel) : ils passent avant la TextBox, qui sinon intercepterait le dépôt.
    private void Zone_DragOver(object sender, DragEventArgs e)
    {
        if (sender is not Border zone) return;
        if (!Accepts(e.Data)) return; // texte ordinaire : comportement normal de la TextBox
        e.Effects = DragDropEffects.Copy;
        e.Handled = true;
        Highlight(zone, true);
    }

    private void Zone_DragLeave(object sender, DragEventArgs e)
    {
        if (sender is Border zone) Highlight(zone, false);
    }

    private async void Zone_Drop(object sender, DragEventArgs e)
    {
        if (sender is not Border zone) return;
        Highlight(zone, false);
        if (Vm is not { } vm || !Accepts(e.Data)) return;
        e.Handled = true;
        await vm.HandleDropAsync(e.Data, (zone.Tag as string) != "Small");
    }

    // Zone d'image (« Large » / « Small ») contenant l'élément qui a le focus, sinon null.
    private string? FocusedSlot()
    {
        var node = Keyboard.FocusedElement as DependencyObject;
        while (node is not null)
        {
            if (node is Border { Tag: "Large" or "Small" } b) return (string)b.Tag;
            node = node is Visual or System.Windows.Media.Media3D.Visual3D ? VisualTreeHelper.GetParent(node) : LogicalTreeHelper.GetParent(node);
        }
        return null;
    }

    // Ctrl+V : si le presse-papiers contient une image, elle est envoyée dans la zone qui a le focus
    // (grande image par défaut). Un texte copié n'est jamais intercepté hors des zones d'image.
    protected override async void OnPreviewKeyDown(KeyEventArgs e)
    {
        base.OnPreviewKeyDown(e);
        if (e.Key != Key.V || Keyboard.Modifiers != ModifierKeys.Control || Vm is not { IsUploading: false } vm) return;

        var slot = FocusedSlot();
        var contientImage = Clipboard.ContainsImage() || Clipboard.ContainsFileDropList();
        if (!contientImage || (slot is null && Clipboard.ContainsText())) return;

        e.Handled = true;
        if (!await vm.PasteClipboardImageAsync(slot != "Small"))
            vm.Feedback = "Aucune image exploitable dans le presse-papiers.";
    }
}
