param(
    [string] $OutputDirectory = (Join-Path $PSScriptRoot 'dist'),
    [string] $SdkArchive
)
$ErrorActionPreference = 'Stop'
$packageVersion = '1.0.4370.26'
$expectedHash = '1C0DACAC84B70109B3FD42F90C53A0BA942ABC3A87590D7A4E0CCD86E4A06CF4'
$repository = Split-Path $PSScriptRoot -Parent
$game = Join-Path $repository 'ocarina-hero'
$destination = [IO.Directory]::CreateDirectory($OutputDirectory).FullName
$tempRoot = [IO.Path]::GetTempPath()
$staging = [IO.Directory]::CreateDirectory((Join-Path $tempRoot ('bardbound-build-' + [guid]::NewGuid()))).FullName
try {
    if (!$SdkArchive) {
        $SdkArchive = Join-Path $staging 'sdk.zip'
        $package = "https://api.nuget.org/v3-flatcontainer/microsoft.web.webview2/$packageVersion/microsoft.web.webview2.$packageVersion.nupkg"
        Invoke-WebRequest $package -OutFile $SdkArchive -UseBasicParsing
    }
    if ((Get-FileHash -LiteralPath $SdkArchive).Hash -ne $expectedHash) { throw 'Hash SHA-256 del pacchetto SDK inatteso.' }
    Add-Type -AssemblyName System.IO.Compression.FileSystem
    Add-Type -AssemblyName System.Drawing
    $sdk = Join-Path $staging 'sdk'
    [IO.Compression.ZipFile]::ExtractToDirectory((Resolve-Path $SdkArchive).Path, $sdk)
    $app = [IO.Directory]::CreateDirectory((Join-Path $staging 'Bardbound')).FullName
    $web = [IO.Directory]::CreateDirectory((Join-Path $app 'web')).FullName
    $content = [IO.Directory]::CreateDirectory((Join-Path $web 'ocarina-hero')).FullName
    Get-ChildItem -LiteralPath $game -File | Where-Object Extension -in '.js','.css','.html','.md','.webmanifest','.json' | Copy-Item -Destination $content
    foreach ($folder in 'audio','assets','vendor') { Copy-Item -LiteralPath (Join-Path $game $folder) -Destination $content -Recurse }
    foreach ($file in 'midi.js','LICENZA-CONTENUTI.md') { Copy-Item -LiteralPath (Join-Path $repository $file) -Destination $web }
    foreach ($lib in 'Core','WinForms') {
        Copy-Item -LiteralPath (Join-Path $sdk "lib/net462/Microsoft.Web.WebView2.$lib.dll") -Destination $app
    }
    Copy-Item -LiteralPath (Join-Path $sdk 'runtimes/win-x64/native/WebView2Loader.dll') -Destination $app
    foreach ($notice in 'LICENSE','NOTICE') {
        Copy-Item -LiteralPath (Join-Path $sdk "$notice.txt") -Destination (Join-Path $app "WebView2-$notice.txt")
    }
    Copy-Item -LiteralPath (Join-Path $PSScriptRoot 'Leggimi.txt') -Destination $app

    $icon = Join-Path $staging 'Bardbound.ico'
    $source = [Drawing.Image]::FromFile((Join-Path $game 'assets/kit/brand/launcher.png'))
    $iconImage = New-Object Drawing.Bitmap($source, 256, 256)
    $png = New-Object IO.MemoryStream
    try { $iconImage.Save($png, [Drawing.Imaging.ImageFormat]::Png) }
    finally { $iconImage.Dispose(); $source.Dispose() }
    $writer = [IO.BinaryWriter]::new([IO.File]::Create($icon))
    try {
        $writer.Write([byte[]](0,0,1,0,1,0,0,0,0,0,1,0,32,0))
        $writer.Write([int]$png.Length)
        $writer.Write([int]22)
        $writer.Write($png.ToArray())
    } finally { $writer.Dispose(); $png.Dispose() }

    $compiler = Join-Path $env:WINDIR 'Microsoft.NET/Framework64/v4.0.30319/csc.exe'
    & $compiler /nologo /target:winexe /platform:x64 /optimize+ /utf8output /codepage:65001 "/win32icon:$icon" "/win32manifest:$PSScriptRoot/app.manifest" "/out:$app/Bardbound.exe" /reference:System.Drawing.dll /reference:System.Windows.Forms.dll "/reference:$app/Microsoft.Web.WebView2.Core.dll" "/reference:$app/Microsoft.Web.WebView2.WinForms.dll" (Join-Path $PSScriptRoot 'Bardbound.cs')
    if ($LASTEXITCODE -ne 0) { throw 'Compilazione di Bardbound.exe fallita.' }
    $name = "Bardbound-Windows-x64.zip"
    $archive = Join-Path $staging $name
    [IO.Compression.ZipFile]::CreateFromDirectory($app, $archive, [IO.Compression.CompressionLevel]::Optimal, $true)
    Copy-Item -LiteralPath $archive -Destination (Join-Path $destination $name) -Force
    Get-Item -LiteralPath (Join-Path $destination $name) | Select-Object FullName, Length
}
finally {
    $resolved = (Resolve-Path -LiteralPath $staging).Path
    if ([IO.Path]::GetDirectoryName($resolved) -eq $tempRoot.TrimEnd('\') -and [IO.Path]::GetFileName($resolved) -like 'bardbound-build-*') {
        Remove-Item -LiteralPath $resolved -Recurse -Force
    }
}
