using System;
using System.Diagnostics;
using System.IO;
using System.Runtime.InteropServices;
using System.Runtime.Versioning;

[assembly: SupportedOSPlatform("windows")]

namespace CyberTerminalShell;

/// <summary>
/// Item "Terminal" do menu do Windows 11, com o submenu. O CLSID também está no AppxManifest.xml.
/// Os itens do submenu herdam daqui e não precisam de registro.
/// </summary>
[ComVisible(true)]
[Guid("8F3C2A61-5D4E-4B7A-9C1E-2A6F0D9B7E53")]
[ClassInterface(ClassInterfaceType.None)]
public class ComandoAbrir : IExplorerCommand, IObjectWithSite
{
    private const int S_OK = 0;
    private const int E_NOTIMPL = unchecked((int)0x80004001);
    private const int E_FAIL = unchecked((int)0x80004005);
    private const uint SIGDN_FILESYSPATH = 0x80058000;

    private object? _site;

    protected virtual string Titulo => "Terminal";
    protected virtual string? Opcao => null;
    protected virtual bool TemSubmenu => true;

    // a DLL fica em <projeto>\extensao\pacote
    private static string Raiz =>
        Path.GetFullPath(Path.Combine(Path.GetDirectoryName(typeof(ComandoAbrir).Assembly.Location)!, "..", ".."));

    public int GetTitle(IShellItemArray? itens, out IntPtr nome)
    {
        nome = Marshal.StringToCoTaskMemUni(Titulo);
        return S_OK;
    }

    public int GetIcon(IShellItemArray? itens, out IntPtr icone)
    {
        icone = Marshal.StringToCoTaskMemUni(Path.Combine(Raiz, "assets", "icone.ico"));
        return S_OK;
    }

    public int GetToolTip(IShellItemArray? itens, out IntPtr dica)
    {
        dica = IntPtr.Zero;
        return E_NOTIMPL;
    }

    public int GetCanonicalName(out Guid nome)
    {
        nome = GetType().GUID;
        return S_OK;
    }

    public int GetState(IShellItemArray? itens, bool podeDemorar, out uint estado)
    {
        estado = 0; // habilitado
        return S_OK;
    }

    public int Invoke(IShellItemArray? itens, IntPtr contexto)
    {
        try
        {
            var pasta = PastaDosItens(itens) ?? PastaDaJanela()
                ?? Environment.GetFolderPath(Environment.SpecialFolder.DesktopDirectory);
            var inicio = new ProcessStartInfo(Path.Combine(Raiz, "node_modules", "electron", "dist", "electron.exe"));
            inicio.ArgumentList.Add(Raiz);
            inicio.ArgumentList.Add("--pasta=" + pasta);
            if (Opcao is not null) inicio.ArgumentList.Add(Opcao);
            Process.Start(inicio)?.Dispose();
            return S_OK;
        }
        catch (Exception)
        {
            return E_FAIL; // nunca deixar exceção subir para o Explorer
        }
    }

    public int GetFlags(out uint flags)
    {
        flags = TemSubmenu ? 1u : 0u; // ECF_HASSUBCOMMANDS
        return S_OK;
    }

    public int EnumSubCommands(out IntPtr comandos)
    {
        comandos = IntPtr.Zero;
        if (!TemSubmenu) return E_NOTIMPL;
        // os filhos não recebem SetSite do Explorer: repassa o do pai
        ComandoAbrir abrir = new ComandoItemAbrir(), clonar = new ComandoClonar();
        abrir.SetSite(_site);
        clonar.SetSite(_site);
        comandos = Marshal.GetComInterfaceForObject(new ListaComandos([abrir, clonar]), typeof(IEnumExplorerCommand));
        return S_OK;
    }

    public void SetSite(object? site) => _site = site;

    public int GetSite(ref Guid riid, out IntPtr site)
    {
        site = IntPtr.Zero;
        return E_NOTIMPL;
    }

    private static string? Caminho(IShellItem item)
    {
        if (item.GetDisplayName(SIGDN_FILESYSPATH, out var ponteiro) != S_OK) return null;
        var caminho = Marshal.PtrToStringUni(ponteiro);
        Marshal.FreeCoTaskMem(ponteiro);
        return caminho;
    }

    private static string? PastaDosItens(IShellItemArray? itens)
    {
        if (itens is null || itens.GetCount(out var total) != S_OK || total == 0) return null;
        return itens.GetItemAt(0, out var item) == S_OK ? Caminho(item) : null;
    }

    // clique no fundo da pasta: não vem item, a pasta é a da janela aberta
    private string? PastaDaJanela()
    {
        if (_site is not IServiceProviderCom provedor) return null;
        var sidVisao = new Guid("cde725b0-ccc9-4519-917e-325d72fab4ce"); // SID_SFolderView
        var iidVisao = typeof(IFolderView).GUID;
        if (provedor.QueryService(ref sidVisao, ref iidVisao, out var objeto) != S_OK || objeto is not IFolderView visao) return null;
        var iidItem = typeof(IShellItem).GUID;
        return visao.GetFolder(ref iidItem, out var pasta) == S_OK && pasta is IShellItem item ? Caminho(item) : null;
    }
}
