using RpcStudio.ViewModels;
using Wpf.Ui.Appearance;
using Wpf.Ui.Controls;

namespace RpcStudio.Views;

public partial class MainWindow : FluentWindow
{
    public MainWindow(MainViewModel viewModel)
    {
        DataContext = viewModel;
        InitializeComponent();
        SystemThemeWatcher.Watch(this);
    }
}
