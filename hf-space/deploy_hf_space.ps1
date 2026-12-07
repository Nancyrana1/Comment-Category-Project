# Deploy the CommentIQ backend to a Hugging Face Docker Space.
#
# Usage (from the repository root):
#   $env:HF_TOKEN = "hf_..."          # write token
#   .\hf-space\deploy_hf_space.ps1
#
# Optional overrides:
#   $env:HF_SPACE = "NANCYRANA/commentiq-api"
#   $env:CORS_ORIGINS = "https://commentiq-frontend.vercel.app"
#
# The backend .env supplies YOUTUBE_API_KEY, CLERK_ISSUER and CLERK_JWKS_URL.

$ErrorActionPreference = "Stop"

$RepoRoot = Split-Path -Parent $PSScriptRoot
$Backend = Join-Path $RepoRoot "backend"
$SpaceFiles = $PSScriptRoot

$Repo = if ($env:HF_SPACE) { $env:HF_SPACE } else { "NANCYRANA/commentiq-api" }
$Cors = if ($env:CORS_ORIGINS) {
    $env:CORS_ORIGINS
} else {
    "https://commentiq-frontend.vercel.app,http://localhost:5173,http://127.0.0.1:5173"
}

if (-not $env:HF_TOKEN) {
    throw "Set HF_TOKEN to a Hugging Face token with write access."
}

# Read backend secrets from backend/.env without echoing them.
$envFile = Join-Path $Backend ".env"
if (-not (Test-Path $envFile)) {
    throw "Missing backend/.env with YOUTUBE_API_KEY and Clerk settings."
}
$settings = @{}
Get-Content $envFile | Where-Object { $_ -match "^\s*[^#].*=" } | ForEach-Object {
    $name, $value = $_ -split "=", 2
    $settings[$name.Trim()] = $value.Trim()
}
$YoutubeKey = $settings["YOUTUBE_API_KEY"]
$ClerkIssuer = $settings["CLERK_ISSUER"]
$ClerkJwks = $settings["CLERK_JWKS_URL"]
if (-not $YoutubeKey) { throw "YOUTUBE_API_KEY missing from backend/.env" }

Write-Host "Creating Space $Repo (if needed)..."
hf repos create $Repo --type space --sdk docker --public --exist-ok --flavor cpu-basic

Write-Host "Uploading Space metadata and Dockerfile..."
hf upload $Repo (Join-Path $SpaceFiles "Dockerfile") Dockerfile --repo-type space
hf upload $Repo (Join-Path $SpaceFiles "README.md") README.md --repo-type space
hf upload $Repo (Join-Path $SpaceFiles "requirements.txt") requirements.txt --repo-type space

Write-Host "Uploading backend code and model artifacts (this can take a while)..."
hf upload $Repo $Backend . --repo-type space `
    --exclude "venv/**" `
    --exclude "**/__pycache__/**" `
    --exclude "*.pyc" `
    --exclude ".env" `
    --exclude ".env.example" `
    --exclude "data/**" `
    --exclude "scripts/**" `
    --exclude "tests/**" `
    --exclude "TRAINING.md" `
    --exclude "contact_email.py" `
    --commit-message "Deploy CommentIQ API with full model stack"

Write-Host "Setting Space secrets and variables..."
hf spaces secrets add $Repo --secrets "YOUTUBE_API_KEY=$YoutubeKey"
hf spaces variables add $Repo `
    -e "CLERK_ISSUER=$ClerkIssuer" `
    -e "CLERK_JWKS_URL=$ClerkJwks" `
    -e "ALLOW_DEV_AUTH=false" `
    -e "CORS_ORIGINS=$Cors" `
    -e "DATABASE_PATH=/app/data/commentiq.db" `
    -e "TF_CPP_MIN_LOG_LEVEL=2" `
    -e "TOKENIZERS_PARALLELISM=false"

Write-Host "Waiting for the Space to build and start..."
hf spaces wait $Repo --timeout 60m

Write-Host "Done. API: https://$($Repo.ToLower().Replace('/', '-')).hf.space"
