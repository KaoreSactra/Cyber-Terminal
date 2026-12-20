# Visual do Cyber Terminal. Carregado depois do perfil do usuario, sem precisar do Oh My Posh.
# So ASCII de proposito: os simbolos vem de [char].
[Console]::OutputEncoding = [System.Text.Encoding]::UTF8

function global:Get-CtCor([string]$Hex, [int]$Camada = 38) {
    $n = [Convert]::ToInt32($Hex.TrimStart('#'), 16)
    "$([char]27)[$Camada;2;$($n -shr 16);$(($n -shr 8) -band 255);$($n -band 255)m"
}

# caminho curto: ~ para a pasta do usuario e no maximo 3 niveis
function global:Get-CtCaminho {
    $p = $PWD.ProviderPath
    if ($p -eq $HOME) { return '~' }
    if ($p.StartsWith("$HOME\", [StringComparison]::OrdinalIgnoreCase)) { $p = '~' + $p.Substring($HOME.Length) }
    $partes = @($p.Split('\') | Where-Object { $_ })
    if ($partes.Count -gt 4) { $partes = @($partes[0], '..') + $partes[-2..-1] }
    $partes -join '\'
}

function global:Get-CtGit {
    if (-not (Get-Command git -CommandType Application -ErrorAction SilentlyContinue)) { return }
    $linhas = @(git status --porcelain=v1 -b 2>$null)
    if (-not $linhas.Count) { return }
    $ramo = ($linhas[0] -replace '^## (No commits yet on )?', '') -replace '\.\.\..*$', ''
    $arquivos = @($linhas | Select-Object -Skip 1)
    $alterados = @($arquivos | Where-Object { $_[1] -ne ' ' }).Count
    $preparados = @($arquivos | Where-Object { $_[0] -ne ' ' -and $_[0] -ne '?' }).Count
    if ($alterados) { $ramo += "  $([char]0xF044) $alterados" }
    if ($preparados) { $ramo += "  $([char]0xF046) $preparados" }
    $ramo
}

function global:prompt {
    $ok = $?
    $saida = $global:LASTEXITCODE
    $e = [char]27
    $fim = "$e[0m"
    $corte = [char]0xE0BC
    $amarelo = '#fcee0a'; $ciano = '#19e6ff'; $rosa = '#ff2d78'; $campo = '#1b1030'; $tinta = '#050505'

    $caminho = Get-CtCaminho
    $ramo = Get-CtGit
    $usuario = " $env:USERNAME "
    $pasta = " $([char]0xF07C) $caminho "

    $linha = (Get-CtCor $amarelo 48) + (Get-CtCor $tinta) + "$e[1m$usuario$e[22m" +
        (Get-CtCor $campo 48) + (Get-CtCor $amarelo) + $corte + (Get-CtCor $ciano) + $pasta
    $largura = $usuario.Length + $pasta.Length + 2
    if ($ramo) {
        $linha += (Get-CtCor $rosa 48) + (Get-CtCor $campo) + $corte + (Get-CtCor $tinta) + " $ramo " + "$e[49m" + (Get-CtCor $rosa) + $corte + $fim
        $largura += $ramo.Length + 3
    } else {
        $linha += "$e[49m" + (Get-CtCor $campo) + $corte + $fim
    }

    # direita: duracao do ultimo comando (acima de 500 ms) e hora
    $tempo = ''
    $ultimo = Get-History -Count 1
    if ($ultimo) {
        $ms = ($ultimo.EndExecutionTime - $ultimo.StartExecutionTime).TotalMilliseconds
        if ($ms -ge 500) {
            $tempo = if ($ms -lt 1000) { "// $([int]$ms)ms " } else { "// $([Math]::Round($ms / 1000, 2))s " }
        }
    }
    $hora = "// $(Get-Date -Format 'HH:mm')"
    $espaco = $Host.UI.RawUI.WindowSize.Width - $largura - $tempo.Length - $hora.Length - 1
    if ($espaco -gt 0) {
        $linha += (' ' * $espaco) + (Get-CtCor $amarelo) + $tempo + (Get-CtCor $ciano) + $hora + $fim
    }

    $seta = "$([char]0x25B6)$([char]0x25B6)"
    $status = if ($ok) { (Get-CtCor $amarelo) + $seta } else { (Get-CtCor $rosa) + "$seta ERRO $(if ($saida) { $saida } else { 1 })" }

    $Host.UI.RawUI.WindowTitle = "$([char]0x25E2)$([char]0x25E4) $((Split-Path $PWD -Leaf).ToUpper()) // $([char]0x25E2)$([char]0x25E4)"
    $global:LASTEXITCODE = $saida
    "`n$linha`n$status$fim "
}

if (Get-Module PSReadLine) {
    Set-PSReadLineOption -Colors @{
        Command = '#fcee0a'; Parameter = '#ff2d78'; String = '#19e6ff'; Variable = '#c77dff'; Operator = '#ff2d78'
        Number = '#19e6ff'; Keyword = '#ff2d78'; Type = '#c77dff'; Member = '#e6fbff'; Comment = '#6f5f8f'
    }
    Set-PSReadLineKeyHandler -Key UpArrow -Function HistorySearchBackward
    Set-PSReadLineKeyHandler -Key DownArrow -Function HistorySearchForward
    Set-PSReadLineKeyHandler -Key Tab -Function MenuComplete
}

# limpa o que o perfil tiver escrito e mostra o aviso de entrada
Clear-Host
Write-Host "$(Get-CtCor '#ff2d78')// $(Get-CtCor '#19e6ff')sistema online $(Get-CtCor '#ff2d78')// $(Get-CtCor '#fcee0a')$(Get-Date -Format 'dd.MM.yyyy HH:mm')$([char]27)[0m"
