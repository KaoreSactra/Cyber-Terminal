# Gera icone.png (256) e icone.ico (16 a 256) no estilo Cyberpunk HUD
Add-Type -AssemblyName System.Drawing

function Get-Cor([string]$hex, [int]$a = 255) { [System.Drawing.Color]::FromArgb($a, [System.Drawing.ColorTranslator]::FromHtml($hex)) }
function Get-Poligono([float]$f, [float[]]$n) {
    $p = New-Object 'System.Drawing.PointF[]' ($n.Length / 2)
    for ($i = 0; $i -lt $p.Length; $i++) { $p[$i] = New-Object System.Drawing.PointF(($n[2 * $i] * $f), ($n[2 * $i + 1] * $f)) }
    , $p
}

# desenho numa grade de 256; nos tamanhos pequenos, borda mais grossa e sem detalhes
function New-Icone([int]$tam) {
    $f = $tam / 256.0
    $bmp = New-Object System.Drawing.Bitmap($tam, $tam, [System.Drawing.Imaging.PixelFormat]::Format32bppArgb)
    $g = [System.Drawing.Graphics]::FromImage($bmp)
    $g.SmoothingMode = 'AntiAlias'
    $g.PixelOffsetMode = 'HighQuality'

    $forma = Get-Poligono $f @(52, 12, 244, 12, 244, 204, 204, 244, 12, 244, 12, 52)
    $g.FillPolygon((New-Object System.Drawing.SolidBrush (Get-Cor '#100820')), $forma)
    $borda = [Math]::Max(1.5, 14 * $f)
    $g.DrawPolygon((New-Object System.Drawing.Pen((Get-Cor '#ff2d78'), $borda)), $forma)

    $amarelo = New-Object System.Drawing.SolidBrush (Get-Cor '#fcee0a')
    $ciano = New-Object System.Drawing.SolidBrush (Get-Cor '#19e6ff')
    # >> do prompt
    $g.FillPolygon($amarelo, (Get-Poligono $f @(48, 62, 84, 62, 136, 118, 84, 174, 48, 174, 100, 118)))
    $g.FillPolygon($amarelo, (Get-Poligono $f @(118, 62, 154, 62, 206, 118, 154, 174, 118, 174, 170, 118)))
    # cursor
    $g.FillPolygon($ciano, (Get-Poligono $f @(96, 192, 208, 192, 194, 214, 82, 214)))
    if ($tam -ge 48) {
        $g.FillPolygon($ciano, (Get-Poligono $f @(244, 204, 244, 244, 204, 244)))
    }
    $g.Dispose()
    $bmp
}

$tamanhos = 16, 24, 32, 48, 64, 128, 256
$pngs = foreach ($t in $tamanhos) {
    $bmp = New-Icone $t
    $ms = New-Object System.IO.MemoryStream
    $bmp.Save($ms, [System.Drawing.Imaging.ImageFormat]::Png)
    if ($t -eq 256) { $bmp.Save("$PSScriptRoot\icone.png", [System.Drawing.Imaging.ImageFormat]::Png) }
    $bmp.Dispose()
    , $ms.ToArray()
}

# formato ICO com entradas em PNG
$saida = New-Object System.IO.MemoryStream
$w = New-Object System.IO.BinaryWriter($saida)
$w.Write([uint16]0); $w.Write([uint16]1); $w.Write([uint16]$tamanhos.Count)
$pos = 6 + 16 * $tamanhos.Count
for ($i = 0; $i -lt $tamanhos.Count; $i++) {
    $lado = if ($tamanhos[$i] -eq 256) { 0 } else { $tamanhos[$i] }
    $w.Write([byte]$lado); $w.Write([byte]$lado); $w.Write([byte]0); $w.Write([byte]0)
    $w.Write([uint16]1); $w.Write([uint16]32)
    $w.Write([uint32]$pngs[$i].Length); $w.Write([uint32]$pos)
    $pos += $pngs[$i].Length
}
foreach ($p in $pngs) { $w.Write([byte[]]$p) }
$w.Flush()
[System.IO.File]::WriteAllBytes("$PSScriptRoot\icone.ico", $saida.ToArray())
"icone.ico: $($saida.Length) bytes"
