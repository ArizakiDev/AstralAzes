using System.IO;
using System.Windows;
using System.Windows.Media.Imaging;

namespace RpcStudio.Services;

// Image récupérée du presse-papiers ou d'un glisser-déposer, prête à être envoyée.
public sealed record PickedImage(byte[] Data, string Extension);

public static class ImageHelper
{
    public static byte[] ToPng(BitmapSource source)
    {
        var encoder = new PngBitmapEncoder();
        encoder.Frames.Add(BitmapFrame.Create(source));
        using var ms = new MemoryStream();
        encoder.Save(ms);
        return ms.ToArray();
    }

    // Lit un fichier image (png / jpg / gif / webp) ; null si le format n'est pas pris en charge.
    public static async Task<PickedImage?> FromFileAsync(string path)
    {
        if (!ImageUploader.IsSupported(path)) return null;
        return new PickedImage(await File.ReadAllBytesAsync(path), Path.GetExtension(path));
    }

    // Premier fichier image d'une liste (dépôt ou presse-papiers).
    public static async Task<PickedImage?> FromFilesAsync(IEnumerable<string>? files)
    {
        foreach (var f in files ?? [])
            if (File.Exists(f) && await FromFileAsync(f) is { } img) return img;
        return null;
    }

    // Extrait une image d'un IDataObject : fichier, bitmap (capture, copie depuis un navigateur...).
    public static async Task<PickedImage?> FromDataAsync(IDataObject data)
    {
        if (data.GetDataPresent(DataFormats.FileDrop) && data.GetData(DataFormats.FileDrop) is string[] files
            && await FromFilesAsync(files) is { } fromFile)
            return fromFile;

        if (data.GetDataPresent(DataFormats.Bitmap) && data.GetData(DataFormats.Bitmap) is BitmapSource bmp)
            return new PickedImage(ToPng(bmp), ".png");

        return null;
    }

    // URL https d'image/page glissée depuis un navigateur (utilisée telle quelle, sans envoi).
    public static string? HttpsUrlFrom(IDataObject data)
    {
        foreach (var format in new[] { DataFormats.UnicodeText, DataFormats.Text })
        {
            if (!data.GetDataPresent(format) || data.GetData(format) is not string text) continue;
            var line = text.Trim().Split('\n')[0].Trim();
            if (Uri.TryCreate(line, UriKind.Absolute, out var uri) && uri.Scheme == Uri.UriSchemeHttps) return uri.AbsoluteUri;
        }
        return null;
    }
}
