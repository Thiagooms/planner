$ErrorActionPreference = 'Stop'
$runner = Join-Path $PSScriptRoot 'scheduled-run.ps1'
$action = New-ScheduledTaskAction -Execute 'powershell.exe' -Argument "-NoProfile -ExecutionPolicy Bypass -WindowStyle Hidden -File `"$runner`""
$trigger = New-ScheduledTaskTrigger -Daily -At '21:00'
$settings = New-ScheduledTaskSettingsSet -StartWhenAvailable -RunOnlyIfNetworkAvailable -AllowStartIfOnBatteries -DontStopIfGoingOnBatteries -ExecutionTimeLimit (New-TimeSpan -Hours 12)
Register-ScheduledTask -TaskName 'Backup do planner' -Action $action -Trigger $trigger -Settings $settings -Force | Out-Null
Write-Host 'Backup agendado para todo dia, às 21h. Se o computador estiver desligado, roda quando ligar.'
