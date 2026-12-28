Set-Location (Join-Path $PSScriptRoot '..\..')
node node_modules/tsx/dist/cli.mjs scripts/backup/run.ts
if ($LASTEXITCODE -ne 0) {
  $message = 'O backup do planner falhou. Rode npm run backup na pasta do projeto para ver o motivo.'
  (New-Object -ComObject WScript.Shell).Popup($message, 0, 'Backup do planner', 4096 + 48) | Out-Null
}
