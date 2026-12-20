param([switch]$Remover)
# Adiciona (ou remove, com -Remover) "Abrir no Terminal" e "Clonar aqui" no botao direito, so para este usuario.
$ErrorActionPreference = 'Stop'
$electron = Join-Path $PSScriptRoot 'node_modules\electron\dist\electron.exe'
$icone = Join-Path $PSScriptRoot 'assets\icone.ico'
$itens = @(
    @{ Nome = 'CyberTerminal'; Titulo = 'Abrir no Terminal'; Extra = '' }
    @{ Nome = 'CyberTerminalClonar'; Titulo = 'Clonar aqui'; Extra = ' --clonar' }
)

# chaves do nome antigo (GusSys)
foreach ($base in 'HKCU:\Software\Classes\Directory\Background\shell', 'HKCU:\Software\Classes\Directory\shell') {
    foreach ($antigo in 'GusSys', 'GusSysClonar') {
        if (Test-Path "$base\$antigo") { Remove-Item "$base\$antigo" -Recurse -Force }
    }
}

foreach ($item in $itens) {
    foreach ($base in 'HKCU:\Software\Classes\Directory\Background\shell', 'HKCU:\Software\Classes\Directory\shell') {
        $chave = "$base\$($item.Nome)"
        if ($Remover) {
            if (Test-Path $chave) { Remove-Item $chave -Recurse -Force }
            continue
        }
        if (-not (Test-Path $electron)) { throw "Electron nao encontrado em $electron. Rode npm install." }
        New-Item "$chave\command" -Force | Out-Null
        Set-ItemProperty $chave -Name '(default)' -Value $item.Titulo
        Set-ItemProperty $chave -Name 'Icon' -Value "`"$icone`""
        # o "\." evita que uma raiz como C:\ quebre as aspas
        Set-ItemProperty "$chave\command" -Name '(default)' -Value "`"$electron`" `"$PSScriptRoot`" `"--pasta=%V\.`"$($item.Extra)"
    }
}

if ($Remover) { Write-Host 'Itens removidos.' } else { Write-Host 'Itens "Abrir no Terminal" e "Clonar aqui" adicionados.' }
