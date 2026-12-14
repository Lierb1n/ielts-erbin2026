$ErrorActionPreference = 'Stop'
$root = Split-Path -Parent $MyInvocation.MyCommand.Path
$workspace = Split-Path -Parent $root

Write-Host "1/8 Building 01_雅思语法体系手册.html..."
node (Join-Path $root 'src\build-grammar-html.mjs')
if ($LASTEXITCODE -ne 0) { exit $LASTEXITCODE }

Write-Host "2/8 Building 02_雅思动态词汇本.html..."
node (Join-Path $root 'src\build-vocab-html.mjs')
if ($LASTEXITCODE -ne 0) { exit $LASTEXITCODE }

Write-Host "3/8 Building 03_雅思综合实战训练台.html..."
node (Join-Path $root 'src\build-trainer-html.mjs')
if ($LASTEXITCODE -ne 0) { exit $LASTEXITCODE }

Write-Host "4/8 Building 04_雅思每日打卡与课表.html..."
node (Join-Path $root 'src\build-checkin-html.mjs')
if ($LASTEXITCODE -ne 0) { exit $LASTEXITCODE }

Write-Host "5/8 Building static site & ZIP bundle..."
node (Join-Path $root 'src\build-site.mjs')
if ($LASTEXITCODE -ne 0) { exit $LASTEXITCODE }

Write-Host "6/8 Updating incremental neural MP3 audio packs..."
node (Join-Path $root 'src\build-audio.mjs')
if ($LASTEXITCODE -ne 0) { exit $LASTEXITCODE }

if (-not $env:GITHUB_TOKEN) {
  $homeGhToken = Join-Path $env:USERPROFILE '.ielts_gh_token'
  $workspaceGhToken = Join-Path $workspace '.ielts_gh_token'

  if (Test-Path $homeGhToken) {
    Write-Host "Using GitHub token from user home directory."
  } elseif (Test-Path $workspaceGhToken) {
    $env:GITHUB_TOKEN = (Get-Content $workspaceGhToken -Raw).Trim()
    Write-Host "Using GitHub token from workspace."
  }
}

Write-Host "7/8 Deploying to GitHub Pages..."
node (Join-Path $root 'src\deploy-github.mjs')
if ($LASTEXITCODE -ne 0) { exit $LASTEXITCODE }

Write-Host "8/8 Syncing workspace sources to GitHub (workspace branch)..."
node (Join-Path $root 'src\sync-workspace.mjs') --push "auto-sync after deploy-web"
if ($LASTEXITCODE -ne 0) { exit $LASTEXITCODE }

Write-Host "✔ Web build, GitHub Pages deploy & workspace sync complete (PDFs untouched)."
