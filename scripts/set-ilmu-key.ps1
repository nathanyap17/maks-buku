# Run by Nathan: copies ILMU_API_KEY from backend/.env into Secret Manager,
# without the trailing newline that breaks keys. The key is never printed.
$ErrorActionPreference = 'Stop'
$envFile = Join-Path $PSScriptRoot '..\backend\.env'
$line = Get-Content $envFile | Where-Object { $_ -match '^\s*ILMU_API_KEY\s*=' } | Select-Object -First 1
$key = ($line -replace '^\s*ILMU_API_KEY\s*=', '').Trim().Trim('"').Trim("'")
if (-not $key) { throw 'ILMU_API_KEY is empty in backend/.env' }

$tmp = New-TemporaryFile
try {
    [IO.File]::WriteAllText($tmp.FullName, $key)
    gcloud secrets versions add ilmu-api-key --data-file="$($tmp.FullName)" `
        --configuration=maks-buku
    if ($LASTEXITCODE -ne 0) { throw 'gcloud failed' }
} finally {
    Remove-Item $tmp.FullName -Force
}
