param(
    [Parameter(Mandatory)] [string] $Pasta,
    [Parameter(Mandatory)] [string] $FFmpeg,
    [ValidateSet('animatic', 'master')] [string] $Etapa = 'master'
)
$ErrorActionPreference = 'Stop'
$Pasta = (Resolve-Path -LiteralPath $Pasta).Path
$largura = 1920
$altura = 1080
$escala = 1
if ($Etapa -eq 'animatic') {
    $largura = 960
    $altura = 540
    $escala = 0.5
}
$titulo = Join-Path $Pasta "titulo-$Etapa.png"
$x = 840 * $escala
$y = 604 * $escala
$u = 'clip((N-72)/23,0,1)'
$a = "alpha(X,Y)*($u)*($u)*(3-2*($u))"
$filtros = "[0:v]format=gbrp[fundo];[1:v]format=gbrp[render];[fundo][render]blend=all_mode=screen[vidro];[2:v]format=rgba,geq=r='r(X,Y)':g='g(X,Y)':b='b(X,Y)':a='$a'[titulo];[vidro][titulo]overlay=${x}:${y}:format=rgb,format=yuv420p"
$saida = Join-Path $Pasta "Origin-Light-and-Matter-$Etapa.mp4"
& $FFmpeg -hide_banner -loglevel error -y -filter_complex_threads 2 `
    -f lavfi -i "color=c=0x050605:s=${largura}x${altura}:r=30,format=rgb24" `
    -framerate 30 -i (Join-Path $Pasta "quadros/${Etapa}_%04d.png") `
    -loop 1 -framerate 30 -i $titulo -filter_complex $filtros -frames:v 108 -an `
    -c:v libx264 -preset slow -crf 15 -movflags +faststart $saida
if ($LASTEXITCODE) { throw "Falha ao compor $Etapa." }
if ($Etapa -eq 'master') {
    & $FFmpeg -hide_banner -loglevel error -y -i $saida -vf 'select=eq(n\,107)' `
        -frames:v 1 (Join-Path $Pasta 'Origin-ultimo-quadro.png')
    if ($LASTEXITCODE) { throw 'Falha ao extrair o último quadro.' }
}
