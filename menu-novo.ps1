param([switch]$Remover)
# Registra (ou remove, com -Remover) o Cyber Terminal no menu de contexto do Windows 11.
# Precisa do Modo de Desenvolvedor ligado, porque o pacote nao e assinado.
$ErrorActionPreference = 'Stop'

# pacote do nome antigo (GusSys): sai antes, porque usa os mesmos comandos
Get-AppxPackage -Name 'Gus.GusSys' | Remove-AppxPackage
Remove-Item "$PSScriptRoot\extensao\pacote\GusSys*" -Force -ErrorAction SilentlyContinue

if ($Remover) {
    Get-AppxPackage -Name 'Gus.CyberTerminal' | Remove-AppxPackage
    Write-Host 'Extensao removida.'
    return
}

$modo = Get-ItemProperty 'HKLM:\SOFTWARE\Microsoft\Windows\CurrentVersion\AppModelUnlock' -ErrorAction SilentlyContinue
if ($modo.AllowDevelopmentWithoutDevLicense -ne 1) {
    throw 'Ligue o Modo de Desenvolvedor (Configuracoes > Para desenvolvedores) e rode de novo.'
}

$env:DOTNET_CLI_TELEMETRY_OPTOUT = '1'
# o comhost guarda a lista de comandos mas nao muda de data, e o build nao o recopia: apaga antes
$comhost = "$PSScriptRoot\extensao\pacote\CyberTerminalShell.comhost.dll"
if (Test-Path $comhost) { Remove-Item $comhost -Force }
dotnet build "$PSScriptRoot\extensao\CyberTerminalShell.csproj" -c Release -o "$PSScriptRoot\extensao\pacote"
if ($LASTEXITCODE -ne 0) { throw 'Falha ao compilar a extensao.' }

# o icone do submenu vem do logo do pacote, procurado ao lado do manifesto
New-Item "$PSScriptRoot\extensao\assets" -ItemType Directory -Force | Out-Null
Copy-Item "$PSScriptRoot\assets\icone.png" "$PSScriptRoot\extensao\assets\icone.png" -Force

Add-AppxPackage -Register "$PSScriptRoot\extensao\AppxManifest.xml" -ExternalLocation $PSScriptRoot
Write-Host 'Extensao registrada. Se nao aparecer no menu, reinicie o Explorer ou saia e entre na conta.'
