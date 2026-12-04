$ErrorActionPreference = 'Stop'
$raiz = (Resolve-Path (Join-Path $PSScriptRoot '..\..')).Path
$saida = Join-Path $raiz 'out'
$app = Join-Path $saida 'Éden-win32-x64'
$icone = Join-Path $raiz 'recursos\icone-eden.ico'
$framework = Join-Path $env:WINDIR 'Microsoft.NET\Framework64\v4.0.30319'
$exe = Join-Path $saida 'Éden.exe'
$temporario = Join-Path $saida ('portatil-' + [Guid]::NewGuid().ToString('N'))

if (!(Test-Path -LiteralPath (Join-Path $app 'Éden.exe'))) {
    throw 'Execute npm run package -- --platform win32 --arch x64 antes de gerar o portatil.'
}

New-Item -ItemType Directory -Path $temporario | Out-Null
try {
    Add-Type -AssemblyName System.IO.Compression.FileSystem
    $zip = Join-Path $temporario 'Eden.zip'
    [IO.Compression.ZipFile]::CreateFromDirectory($app, $zip, [IO.Compression.CompressionLevel]::Optimal, $false)
    $hash = (Get-FileHash -LiteralPath $zip -Algorithm SHA256).Hash.Substring(0, 24)
    $metadados = Join-Path $temporario 'Versao.cs'
    $versaoApp = (Get-Content -LiteralPath (Join-Path $raiz 'package.json') -Raw | ConvertFrom-Json).version
    if ($versaoApp -notmatch '^(\d+\.\d+\.\d+)(?:[-+].+)?$') { throw 'Versao do aplicativo invalida.' }
    $versaoWindows = $Matches[1] + '.0'
    Set-Content -LiteralPath $metadados -Encoding UTF8 -Value @(
        ('[assembly: System.Reflection.AssemblyDescription("{0}")]' -f $hash),
        ('[assembly: System.Reflection.AssemblyFileVersion("{0}")]' -f $versaoWindows),
        ('[assembly: System.Reflection.AssemblyInformationalVersion("{0}")]' -f $versaoApp)
    )

    $argumentos = @('/nologo', '/codepage:65001', '/target:winexe', '/platform:x64', '/optimize+', "/win32icon:$icone",
        '/reference:System.Windows.Forms.dll', '/reference:System.IO.Compression.dll',
        '/reference:System.IO.Compression.FileSystem.dll', "/resource:$zip,Eden.zip", "/out:$exe",
        (Join-Path $PSScriptRoot 'Inicializador.cs'), $metadados)
    & (Join-Path $framework 'csc.exe') @argumentos
    if ($LASTEXITCODE -ne 0) { throw 'Falha ao compilar o inicializador portatil.' }
    $shell = New-Object -ComObject WScript.Shell
    $atalho = $shell.CreateShortcut((Join-Path $saida 'Éden.lnk'))
    $atalho.TargetPath = $exe
    $atalho.WorkingDirectory = $saida
    $atalho.IconLocation = "$exe,0"
    $atalho.Description = 'Éden'
    $atalho.Save()
    Get-Item -LiteralPath $exe, (Join-Path $saida 'Éden.lnk')
}
finally {
    $destinoLimpeza = (Resolve-Path -LiteralPath $temporario).Path
    if ($destinoLimpeza.StartsWith($saida + [IO.Path]::DirectorySeparatorChar, [StringComparison]::OrdinalIgnoreCase)) {
        Remove-Item -LiteralPath $destinoLimpeza -Recurse -Force
    }
}
