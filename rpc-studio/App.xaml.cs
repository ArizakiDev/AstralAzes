using System.Windows;
using CommunityToolkit.Mvvm.Messaging;
using Microsoft.Extensions.DependencyInjection;
using Microsoft.Extensions.Hosting;
using RpcStudio.Services;
using RpcStudio.ViewModels;
using RpcStudio.Views;
using Wpf.Ui.Appearance;

namespace RpcStudio;

public partial class App : Application
{
    private IHost? _host;

    protected override void OnStartup(StartupEventArgs e)
    {
        base.OnStartup(e);

        _host = Host.CreateDefaultBuilder()
            .ConfigureServices(services =>
            {
                services.AddSingleton<IMessenger>(WeakReferenceMessenger.Default);
                services.AddSingleton<IRpcStorage, RpcStorage>();
                services.AddSingleton<IDialogService, DialogService>();
                services.AddSingleton<IImageUploader, ImageUploader>();
                services.AddSingleton<IApplicationLookup, ApplicationLookup>();

                services.AddSingleton<EditorViewModel>();
                services.AddSingleton<ProfilesViewModel>();
                services.AddSingleton<MainViewModel>();

                services.AddSingleton<MainWindow>();
            })
            .Build();

        ApplicationThemeManager.ApplySystemTheme();
        _host.Services.GetRequiredService<MainWindow>().Show();
    }

    protected override void OnExit(ExitEventArgs e)
    {
        _host?.Services.GetService<EditorViewModel>()?.Dispose();
        _host?.Dispose();
        base.OnExit(e);
    }
}
