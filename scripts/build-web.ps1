# CC only. Publishes landing/ to docs/ and the hardcoded browser prototype to docs/app/.
$ErrorActionPreference = 'Stop'
$root = Split-Path $PSScriptRoot -Parent
$landing = Join-Path $root 'landing'
$docs = Join-Path $root 'docs'
if (-not (Test-Path (Join-Path $landing 'index.html'))) { throw 'landing/index.html is missing' }

$env:EXPO_PUBLIC_DEMO = '1'
Push-Location (Join-Path $root 'mobile')
try {
    npx expo export --platform web --output-dir ../docs/app --clear
    if ($LASTEXITCODE -ne 0) { throw 'web export failed' }
} finally {
    Pop-Location
    # Never leave this set: an APK built in the same shell would become the prototype.
    Remove-Item Env:EXPO_PUBLIC_DEMO
    # The flag is also baked into Metro's cache, which an APK build would reuse.
    Remove-Item (Join-Path $env:TEMP 'metro-cache') -Recurse -Force -ErrorAction SilentlyContinue
}
# docs/ is fully generated, so drop the old root build before copying the landing page.
Get-ChildItem $docs -Force | Where-Object Name -ne 'app' | Remove-Item -Recurse -Force
Copy-Item (Join-Path $landing '*') $docs -Recurse
# Without this, GitHub Pages hides the _expo folder.
New-Item -ItemType File -Force (Join-Path $root 'docs\.nojekyll') | Out-Null
