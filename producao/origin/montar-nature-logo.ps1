param(
    [Parameter(Mandatory)] [string] $Pasta,
    [Parameter(Mandatory)] [string] $FFmpeg,
    [Parameter(Mandatory)] [string] $Audio,
    [switch] $EdicaoFinal,
    [switch] $Refracao
)
$ErrorActionPreference = 'Stop'
$Pasta = (Resolve-Path -LiteralPath $Pasta).Path
$Audio = (Resolve-Path -LiteralPath $Audio).Path
$video = Join-Path $Pasta 'Origin-Light-and-Matter-Nature-Logo.mp4'
$quadros = Join-Path $Pasta 'quadros/nature-logo_%04d.png'
$titulo = Join-Path $Pasta 'titulo-120.png'
$posicaoTitulo = '816:626'
$codecAudio = @('-c:a', 'aac', '-b:a', '320k')
$resolucao = '1920x1080'
$escalaTitulo = ''
if ($EdicaoFinal) {
    $video = Join-Path $Pasta 'Origin-Light-and-Matter-Final.mp4'
    $quadros = Join-Path $Pasta 'quadros/origin-final_%04d.png'
    $titulo = Join-Path $PSScriptRoot 'wordmark-marfim.png'
    $posicaoTitulo = '872:619'
    $codecAudio = @('-c:a', 'copy')
}
if ($Refracao) {
    $video = Join-Path $Pasta 'Origin-Refraction-Previa.mp4'
    $quadros = Join-Path $Pasta 'quadros/refraction_%04d.png'
    $titulo = Join-Path $PSScriptRoot 'wordmark-marfim.png'
    $posicaoTitulo = '426:323'
    $codecAudio = @('-c:a', 'copy')
    $resolucao = '960x540'
    $escalaTitulo = 'scale=108:-1:flags=lanczos,'
}

# 190 quadros em 279936 amostras de áudio a 44100 Hz.
$fps = '116375/3888'
$fade = 'clip((N-99)/13,0,1)'
$alpha = "alpha(X,Y)*($fade)*($fade)*(3-2*($fade))"
$filtro = "[0:v]format=gbrp[fundo];[1:v]format=gbrp[render];[fundo][render]blend=all_mode=screen:shortest=1[vidro];[2:v]format=rgba,${escalaTitulo}geq=r='r(X,Y)':g='g(X,Y)':b='b(X,Y)':a='$alpha'[titulo];[vidro][titulo]overlay=${posicaoTitulo}:format=rgb:shortest=1,format=yuv420p[video]"

& $FFmpeg -hide_banner -loglevel error -n -filter_complex_threads 2 `
    -f lavfi -i "color=c=0x050605:s=${resolucao}:r=$fps,format=rgb24" `
    -framerate $fps -i $quadros -loop 1 -framerate $fps -i $titulo -i $Audio `
    -filter_complex $filtro -map '[video]' -map '3:a:0' `
    -c:v libx264 -preset slow -crf 15 @codecAudio `
    -video_track_timescale 116375 -movie_timescale 44100 -movflags +faststart $video
if ($LASTEXITCODE) { throw 'Falha ao compor a abertura com Nature Logo.' }
