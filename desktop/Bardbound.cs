using System;
using System.Diagnostics;
using System.Drawing;
using System.IO;
using System.Windows.Forms;
using Microsoft.Web.WebView2.Core;
using Microsoft.Web.WebView2.WinForms;

internal sealed class BardboundWindow : Form
{
    const string GameHost = "bardbound.example";
    readonly WebView2 stage = new WebView2();

    [STAThread]
    static void Main()
    {
        Application.EnableVisualStyles();
        Application.SetCompatibleTextRenderingDefault(false);
        Application.Run(new BardboundWindow());
    }

    BardboundWindow()
    {
        Text = "Bardbound · Ocarina Hero";
        Icon = Icon.ExtractAssociatedIcon(Application.ExecutablePath);
        BackColor = Color.FromArgb(13, 29, 36);
        MinimumSize = new Size(420, 420);
        StartPosition = FormStartPosition.CenterScreen;
        stage.Dock = DockStyle.Fill;
        stage.DefaultBackgroundColor = BackColor;
        Controls.Add(stage);
        Shown += StartGame;
    }

    protected override void OnLoad(EventArgs args)
    {
        var area = Screen.FromControl(this).WorkingArea;
        using (var graphics = CreateGraphics())
        {
            int width = Math.Min(area.Width, (int)Math.Round(1300 * graphics.DpiX / 96.0));
            int height = Math.Min(area.Height, (int)Math.Round(860 * graphics.DpiY / 96.0));
            SetBounds(area.Left + (area.Width - width) / 2, area.Top + (area.Height - height) / 2, width, height);
        }
        base.OnLoad(args);
    }

    async void StartGame(object sender, EventArgs args)
    {
        try
        {
            var content = Path.Combine(AppDomain.CurrentDomain.BaseDirectory, "web");
            if (!File.Exists(Path.Combine(content, "ocarina-hero", "index.html")))
                throw new IOException("Estrai tutti i file dello ZIP nella stessa cartella di Bardbound.exe.");
            var profile = Path.Combine(Environment.GetFolderPath(Environment.SpecialFolder.LocalApplicationData), "Bardbound", "Profilo");
            var environment = await CoreWebView2Environment.CreateAsync(null, profile);
            await stage.EnsureCoreWebView2Async(environment);
            var view = stage.CoreWebView2;
            view.SetVirtualHostNameToFolderMapping(GameHost, content, CoreWebView2HostResourceAccessKind.Deny);
            view.Settings.AreHostObjectsAllowed = false;
            view.Settings.IsWebMessageEnabled = false;
            view.NewWindowRequested += (s, e) => {
                e.Handled = true;
                if (e.IsUserInitiated) OpenExternal(e.Uri);
            };
            view.NavigationStarting += (s, e) => {
                Uri target;
                if (Uri.TryCreate(e.Uri, UriKind.Absolute, out target) && target.Scheme == "https" && target.Host == GameHost)
                    return;
                // Blob downloads are used by the score editor and the diary.
                if (e.Uri.StartsWith("blob:https://" + GameHost + "/", StringComparison.Ordinal)) return;
                e.Cancel = true;
                if (e.IsUserInitiated) OpenExternal(e.Uri);
            };
            view.Navigate("https://" + GameHost + "/ocarina-hero/index.html#brani");
            stage.Focus();
        }
        catch (WebView2RuntimeNotFoundException)
        {
            if (MessageBox.Show(this, "Per avviare Bardbound serve Microsoft Edge WebView2 Runtime. Aprire il download Microsoft?",
                Text, MessageBoxButtons.YesNo, MessageBoxIcon.Information) == DialogResult.Yes)
                OpenExternal("https://developer.microsoft.com/microsoft-edge/webview2/");
            Close();
        }
        catch (Exception ex)
        {
            MessageBox.Show(this, ex.Message, Text, MessageBoxButtons.OK, MessageBoxIcon.Error);
            Close();
        }
    }

    static void OpenExternal(string address)
    {
        Uri target;
        if (Uri.TryCreate(address, UriKind.Absolute, out target) && (target.Scheme == "https" || target.Scheme == "http"))
            Process.Start(new ProcessStartInfo(target.AbsoluteUri) { UseShellExecute = true });
    }
}
