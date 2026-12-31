# tools/normalize.ps1 — приводит расширения фото к реальному формату.
# Gemini отдаёт JPEG, а файл может называться .png — браузеры это переживают,
# но правильнее хранить честное расширение.

$ErrorActionPreference = 'Stop'
$here = Split-Path -Parent $MyInvocation.MyCommand.Path
$img  = Join-Path (Split-Path -Parent $here) 'assets\img'

function Get-Signature([string]$path) {
  $bytes = [byte[]](Get-Content -Path $path -Encoding Byte -TotalCount 12)
  if ($bytes[0] -eq 0xFF -and $bytes[1] -eq 0xD8) { return 'jpg' }
  if ($bytes[0] -eq 0x89 -and $bytes[1] -eq 0x50) { return 'png' }
  if ($bytes[0] -eq 0x52 -and $bytes[1] -eq 0x49) { return 'webp' }
  if ($bytes[0] -eq 0x47 -and $bytes[1] -eq 0x49) { return 'gif' }
  return 'unknown'
}

Get-ChildItem $img -File | ForEach-Object {
  $real = Get-Signature $_.FullName
  $ext = $_.Extension.TrimStart('.').ToLower()
  if ($real -eq 'unknown' -or $real -eq $ext) { return }
  $target = [System.IO.Path]::ChangeExtension($_.FullName, $real)
  if (Test-Path $target) { Remove-Item $target -Force }
  Move-Item $_.FullName $target
  Write-Host ("{0} -> {1}" -f $_.Name, (Split-Path -Leaf $target))
}
