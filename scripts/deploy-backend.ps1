# CC only, after Nathan approves.
$ErrorActionPreference = 'Stop'
$project = 'sfws-jbh-ilmu-workspace-26'
$backend = Join-Path $PSScriptRoot '..\backend'

gcloud run deploy maks-buku-api `
    --source $backend `
    --configuration=maks-buku --project=$project --region=asia-southeast1 `
    --allow-unauthenticated `
    --service-account="maks-buku-run@$project.iam.gserviceaccount.com" `
    --set-secrets=ILMU_API_KEY=ilmu-api-key:latest `
    --set-env-vars="^;^STORE=gcp;GCP_PROJECT=$project;GCS_BUCKET=$project-scans;ALLOWED_ORIGINS=https://nathanyap17.github.io,http://localhost:8081" `
    --min-instances=1 --max-instances=2 --memory=1Gi --timeout=180
if ($LASTEXITCODE -ne 0) { throw 'deploy failed' }
