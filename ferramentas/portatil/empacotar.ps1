$ErrorActionPreference = 'Stop'
$raiz = (Resolve-Path (Join-Path $PSScriptRoot '..\..')).Path
$saida = Join-Path $raiz 'out'
$app = Join-Path $saida 'Horta Inteligente-win32-x64'
$icone = Join-Path $raiz 'recursos\icone-horta.ico'
$framework = Join-Path $env:WINDIR 'Microsoft.NET\Framework64\v4.0.30319'
$exe = Join-Path $saida 'Horta-Inteligente-Windows-x64-Portatil.exe'
$temporario = Join-Path $saida ('portatil-' + [Guid]::NewGuid().ToString('N'))

if (!(Test-Path -LiteralPath (Join-Path $app 'Horta Inteligente.exe'))) {
    throw 'Execute npm run package -- --platform win32 --arch x64 antes de gerar o portatil.'
}

New-Item -ItemType Directory -Path $temporario | Out-Null
try {
    Add-Type -AssemblyName System.IO.Compression.FileSystem
    $zip = Join-Path $temporario 'Horta.zip'
    [IO.Compression.ZipFile]::CreateFromDirectory($app, $zip, [IO.Compression.CompressionLevel]::Optimal, $false)
    $hash = (Get-FileHash -LiteralPath $zip -Algorithm SHA256).Hash.Substring(0, 24)
    $metadados = Join-Path $temporario 'Versao.cs'
    Set-Content -LiteralPath $metadados -Encoding UTF8 -Value ('[assembly: System.Reflection.AssemblyDescription("{0}")]' -f $hash)

    $argumentos = @('/nologo', '/target:winexe', '/platform:x64', '/optimize+', "/win32icon:$icone",
        '/reference:System.Windows.Forms.dll', '/reference:System.IO.Compression.dll',
        '/reference:System.IO.Compression.FileSystem.dll', "/resource:$zip,Horta.zip", "/out:$exe",
        (Join-Path $PSScriptRoot 'Inicializador.cs'), $metadados)
    & (Join-Path $framework 'csc.exe') @argumentos
    if ($LASTEXITCODE -ne 0) { throw 'Falha ao compilar o inicializador portatil.' }
    Get-Item -LiteralPath $exe
}
finally {
    $destinoLimpeza = (Resolve-Path -LiteralPath $temporario).Path
    if ($destinoLimpeza.StartsWith($saida + [IO.Path]::DirectorySeparatorChar, [StringComparison]::OrdinalIgnoreCase)) {
        Remove-Item -LiteralPath $destinoLimpeza -Recurse -Force
    }
}
