$ErrorActionPreference = "Stop"

$projDir = (Resolve-Path (Join-Path $PSScriptRoot "..")).Path
$rootDemba = (Resolve-Path (Join-Path $projDir "..")).Path
$distDir = Join-Path $projDir "dist-installers"
New-Item -ItemType Directory -Path $distDir -Force | Out-Null

Write-Host "1) Build standalone D-ASSONG (DEMBA_LOCAL_MODE=1)..."
$env:DEMBA_LOCAL_MODE = "1"
Push-Location $projDir
try {
  npm run build
  if ($LASTEXITCODE -ne 0) { throw "Build Next.js échoué." }
}
finally {
  Pop-Location
  Remove-Item Env:DEMBA_LOCAL_MODE -ErrorAction SilentlyContinue
}

Write-Host "2) Préparation du bundle multiplateforme (Windows / macOS / Linux)..."
$bundleDir = Join-Path $projDir "installer\app-bundle"
if (Test-Path $bundleDir) { Remove-Item -Recurse -Force $bundleDir }
New-Item -ItemType Directory -Path $bundleDir -Force | Out-Null

robocopy (Join-Path $projDir ".next\standalone") $bundleDir /E /NFL /NDL /NJH /NJS /NC /NS /XD ".git" "public" /XF ".env*" "*.map" "*.d.ts" "*.runtime.dev.js" | Out-Null
$swcHelpersSrc = Join-Path $projDir "node_modules\@swc\helpers"
$swcHelpersDst = Join-Path $bundleDir "node_modules\@swc\helpers"
if ((Test-Path $swcHelpersSrc) -and -not (Test-Path $swcHelpersDst)) {
  New-Item -ItemType Directory -Path $swcHelpersDst -Force | Out-Null
  robocopy $swcHelpersSrc $swcHelpersDst /E /NFL /NDL /NJH /NJS /NC /NS /XF "*.map" "*.d.ts" | Out-Null
}
foreach ($rel in @("node_modules\@next\swc-win32-x64-msvc", "node_modules\typescript", "node_modules\lightningcss", "node_modules\lightningcss-win32-x64-msvc", "node_modules\@tailwindcss", "node_modules\@img", "node_modules\sharp", "node_modules\@types", "node_modules\jiti", "node_modules\tailwindcss", "node_modules\caniuse-lite", "node_modules\lucide-react", "node_modules\jspdf", "node_modules\html2canvas", "node_modules\canvg", "node_modules\dompurify", "node_modules\core-js", "node_modules\next\dist\compiled\next-devtools", "node_modules\next\dist\compiled\webpack")) {
  $p = Join-Path $bundleDir $rel
  if (Test-Path $p) { Remove-Item -Recurse -Force $p }
}
New-Item -ItemType Directory -Path (Join-Path $bundleDir ".next\static") -Force | Out-Null
robocopy (Join-Path $projDir ".next\static") (Join-Path $bundleDir ".next\static") /E /NFL /NDL /NJH /NJS /NC /NS /XF "*.map" | Out-Null

$zipCross = Join-Path $distDir "D-ASSONG-MultiOS-Installer.zip"
if (Test-Path $zipCross) { Remove-Item -Force $zipCross }
Add-Type -AssemblyName System.IO.Compression.FileSystem
[System.IO.Compression.ZipFile]::CreateFromDirectory((Join-Path $projDir "installer"), $zipCross, [System.IO.Compression.CompressionLevel]::Optimal, $false)
Write-Host "   -> Pack Multi-OS généré : $zipCross"

$winBuilder = Join-Path $rootDemba "scripts\build-standalone-local-exe.ps1"
if (Test-Path $winBuilder) {
  Write-Host "3) Génération de D-ASSONG-Setup.exe (Windows natif)..."
  & $winBuilder `
    -AppName "D-ASSONG" `
    -FolderName "D-ASSONG" `
    -Port 3011 `
    -ProjectDir $projDir `
    -TargetExePath (Join-Path $distDir "D-ASSONG-Setup.exe") `
    -TargetZipPath (Join-Path $distDir "D-ASSONG-Windows-Payload.zip") `
    -HomePath "/app"
}

$pubDownloads = Join-Path $projDir "public\downloads"
New-Item -ItemType Directory -Path $pubDownloads -Force | Out-Null
Copy-Item -Force $zipCross (Join-Path $pubDownloads "D-ASSONG-MultiOS-Installer.zip")
$setupExe = Join-Path $distDir "D-ASSONG-Setup.exe"
if (Test-Path $setupExe) {
  Copy-Item -Force $setupExe (Join-Path $pubDownloads "D-ASSONG-Setup.exe")
}

if (Test-Path $bundleDir) { Remove-Item -Recurse -Force $bundleDir }

Write-Host "Terminé ! Les installeurs sont dans $distDir et $pubDownloads"

