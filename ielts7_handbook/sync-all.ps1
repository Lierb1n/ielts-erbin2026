$ErrorActionPreference = 'Stop'
$root = Split-Path -Parent $MyInvocation.MyCommand.Path
$workspace = Split-Path -Parent $root

node (Join-Path $root 'src\render.mjs')
node (Join-Path $root 'src\render-vocab-book.mjs')

$pdfs = @(
  (Join-Path $workspace '雅思7分冲刺复习手册_2026年11月.pdf'),
  (Join-Path $workspace '雅思高频遗忘词攻坚单词本.pdf')
)
Write-Host "✔ Built latest PDFs directly inside iCloud workspace: $workspace"
Get-Item -Path $pdfs | Select-Object Name, Length, LastWriteTime
