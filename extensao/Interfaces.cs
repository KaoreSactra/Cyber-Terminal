using System;
using System.Runtime.InteropServices;

namespace CyberTerminalShell;

// Interfaces do shell. A ordem dos métodos é a do Windows; os "Nao*" só ocupam a posição.

[ComVisible(true)]
[ComImport, Guid("a08ce4d0-fa25-44ab-b57c-c7b1c323e0b9"), InterfaceType(ComInterfaceType.InterfaceIsIUnknown)]
public interface IExplorerCommand
{
    [PreserveSig] int GetTitle(IShellItemArray? itens, out IntPtr nome);
    [PreserveSig] int GetIcon(IShellItemArray? itens, out IntPtr icone);
    [PreserveSig] int GetToolTip(IShellItemArray? itens, out IntPtr dica);
    [PreserveSig] int GetCanonicalName(out Guid nome);
    [PreserveSig] int GetState(IShellItemArray? itens, [MarshalAs(UnmanagedType.Bool)] bool podeDemorar, out uint estado);
    [PreserveSig] int Invoke(IShellItemArray? itens, IntPtr contexto);
    [PreserveSig] int GetFlags(out uint flags);
    [PreserveSig] int EnumSubCommands(out IntPtr comandos);
}

[ComVisible(true)]
[ComImport, Guid("fc4801a3-2ba9-11cf-a229-00aa003d7352"), InterfaceType(ComInterfaceType.InterfaceIsIUnknown)]
public interface IObjectWithSite
{
    void SetSite([MarshalAs(UnmanagedType.IUnknown)] object? site);
    [PreserveSig] int GetSite(ref Guid riid, out IntPtr site);
}

[ComVisible(true)]
[ComImport, Guid("b63ea76d-1f85-456f-a19c-48159efa858b"), InterfaceType(ComInterfaceType.InterfaceIsIUnknown)]
public interface IShellItemArray
{
    void NaoBindToHandler();
    void NaoGetPropertyStore();
    void NaoGetPropertyDescriptionList();
    void NaoGetAttributes();
    [PreserveSig] int GetCount(out uint total);
    [PreserveSig] int GetItemAt(uint indice, out IShellItem item);
}

[ComVisible(true)]
[ComImport, Guid("43826d1e-e718-42ee-bc55-a1e261c37bfe"), InterfaceType(ComInterfaceType.InterfaceIsIUnknown)]
public interface IShellItem
{
    void NaoBindToHandler();
    void NaoGetParent();
    [PreserveSig] int GetDisplayName(uint formato, out IntPtr nome);
}

[ComImport, Guid("6d5140c1-7436-11ce-8034-00aa006009fa"), InterfaceType(ComInterfaceType.InterfaceIsIUnknown)]
internal interface IServiceProviderCom
{
    [PreserveSig] int QueryService(ref Guid servico, ref Guid riid, [MarshalAs(UnmanagedType.IUnknown)] out object? objeto);
}

[ComImport, Guid("cde725b0-ccc9-4519-917e-325d72fab4ce"), InterfaceType(ComInterfaceType.InterfaceIsIUnknown)]
internal interface IFolderView
{
    void NaoGetCurrentViewMode();
    void NaoSetCurrentViewMode();
    [PreserveSig] int GetFolder(ref Guid riid, [MarshalAs(UnmanagedType.IUnknown)] out object? pasta);
}

[ComVisible(true)]
[ComImport, Guid("a88826f8-186f-4987-aade-ea0cef8fbfe8"), InterfaceType(ComInterfaceType.InterfaceIsIUnknown)]
public interface IEnumExplorerCommand
{
    [PreserveSig] int Next(uint quantos, IntPtr comandos, IntPtr obtidos);
    [PreserveSig] int Skip(uint quantos);
    [PreserveSig] int Reset();
    [PreserveSig] int Clone(out IntPtr copia);
}
