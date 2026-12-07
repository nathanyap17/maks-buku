# Builds the web app into docs/ for GitHub Pages. Usage: scripts\build-web.ps1 -ApiUrl https://...run.app
param([Parameter(Mandatory)][string]$ApiUrl)
$ErrorActionPreference = 'Stop'
$root = Split-Path $PSScriptRoot -Parent

$env:EXPO_PUBLIC_API_URL = $ApiUrl
Push-Location (Join-Path $root 'mobile')
try {
    npx expo export --platform web --output-dir ../docs --clear
    if ($LASTEXITCODE -ne 0) { throw 'web export failed' }
} finally {
    Pop-Location
}
# Without this, GitHub Pages hides the _expo folder.
New-Item -ItemType File -Force (Join-Path $root 'docs\.nojekyll') | Out-Null
