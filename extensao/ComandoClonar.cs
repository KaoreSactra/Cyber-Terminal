using System;
using System.Runtime.InteropServices;

namespace CyberTerminalShell;

[ComVisible(true)]
[Guid("C5B1D7E4-2F8A-4C36-9D05-7A1E4B6F3C92")]
[ClassInterface(ClassInterfaceType.None)]
public sealed class ComandoItemAbrir : ComandoAbrir
{
    protected override string Titulo => "Abrir no Terminal";
    protected override bool TemSubmenu => false;
}

/// <summary>"Clonar aqui": abre o Cyber Terminal na pasta e roda git clone do link copiado.</summary>
[ComVisible(true)]
[Guid("8AD0CF1A-CC0B-42E4-AE4F-A002A45959B5")]
[ClassInterface(ClassInterfaceType.None)]
public sealed class ComandoClonar : ComandoAbrir
{
    protected override string Titulo => "Clonar aqui";
    protected override string? Opcao => "--clonar";
    protected override bool TemSubmenu => false;
}

[ComVisible(true)]
[Guid("E2A9C6F1-7B34-4D88-AF52-3C0D9E1B5A64")]
[ClassInterface(ClassInterfaceType.None)]
public sealed class ListaComandos(IExplorerCommand[] comandos) : IEnumExplorerCommand
{
    private int _posicao;

    public int Next(uint quantos, IntPtr saida, IntPtr obtidos)
    {
        var total = 0;
        while (total < quantos && _posicao < comandos.Length)
            Marshal.WriteIntPtr(saida, total++ * IntPtr.Size,
                Marshal.GetComInterfaceForObject(comandos[_posicao++], typeof(IExplorerCommand)));
        if (obtidos != IntPtr.Zero) Marshal.WriteInt32(obtidos, total);
        return total == quantos ? 0 : 1; // S_OK ou S_FALSE
    }

    public int Skip(uint quantos)
    {
        _posicao += (int)quantos;
        return _posicao <= comandos.Length ? 0 : 1;
    }

    public int Reset()
    {
        _posicao = 0;
        return 0;
    }

    public int Clone(out IntPtr copia)
    {
        copia = IntPtr.Zero;
        return unchecked((int)0x80004001); // E_NOTIMPL
    }
}
