# Creates the desktop shortcut "МРУМ — ссылка заказчику".
$desktop = [Environment]::GetFolderPath('Desktop')
$ps      = Join-Path $env:SystemRoot 'System32\WindowsPowerShell\v1.0\powershell.exe'
$share   = Join-Path $PSScriptRoot 'share.ps1'
$icon    = Join-Path $PSScriptRoot 'mroom.ico'
$lnkPath = Join-Path $desktop 'МРУМ — ссылка заказчику.lnk'

$ws  = New-Object -ComObject WScript.Shell
$lnk = $ws.CreateShortcut($lnkPath)
$lnk.TargetPath       = $ps
$lnk.Arguments        = '-NoProfile -STA -ExecutionPolicy Bypass -WindowStyle Hidden -File "' + $share + '"'
$lnk.WorkingDirectory = $PSScriptRoot
$lnk.IconLocation     = $icon + ',0'
$lnk.Description      = 'МРУМ — получить ссылку для заказчика'
$lnk.Save()

Write-Host ("OK: " + (Test-Path $lnkPath) + " -> " + $lnkPath)
