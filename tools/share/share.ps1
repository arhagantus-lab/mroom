<#
  МРУМ — «Ссылка заказчику».

  Сайт опубликован на GitHub Pages по постоянному адресу:
    https://mrympf.ru/

  Что делает скрипт:
    показывает небольшое окно с этой ссылкой; ссылка сразу копируется
    в буфер обмена — её можно вставить в сообщение заказчику.

  Ссылка постоянная: работает всегда, компьютер может быть выключен.

  Запуск (обычно через ярлык на рабочем столе):
    powershell -STA -ExecutionPolicy Bypass -File share.ps1
  Проверка без окна (печатает ссылку и выходит):
    powershell -ExecutionPolicy Bypass -File share.ps1 -NoGui
  Дополнительно (для отладки):
    -AutoCloseSec N — открыть окно и автоматически закрыть через N секунд.
#>

param([switch]$NoGui, [int]$AutoCloseSec = 0)

$ErrorActionPreference = 'Stop'
Add-Type -AssemblyName System.Windows.Forms
Add-Type -AssemblyName System.Drawing

$SiteUrl = 'https://mrympf.ru/'

if ($NoGui) {
  Write-Output $SiteUrl
  exit 0
}

[System.Windows.Forms.Application]::EnableVisualStyles()

$ink   = [System.Drawing.Color]::FromArgb(23, 20, 17)
$paper = [System.Drawing.Color]::FromArgb(251, 248, 243)
$brass = [System.Drawing.Color]::FromArgb(138, 90, 34)

$form = New-Object System.Windows.Forms.Form
$form.Text = 'МРУМ — ссылка для заказчика'
$form.ClientSize = New-Object System.Drawing.Size(560, 250)
$form.StartPosition = 'CenterScreen'
$form.FormBorderStyle = 'FixedDialog'
$form.MaximizeBox = $false
$form.MinimizeBox = $false
$form.TopMost = $true
$form.BackColor = $paper
$form.Font = New-Object System.Drawing.Font('Segoe UI', 10)

$title = New-Object System.Windows.Forms.Label
$title.Text = 'Ссылка для заказчика'
$title.Font = New-Object System.Drawing.Font('Georgia', 15, [System.Drawing.FontStyle]::Bold)
$title.ForeColor = $ink
$title.Location = New-Object System.Drawing.Point(24, 20)
$title.AutoSize = $true
$form.Controls.Add($title)

$hint = New-Object System.Windows.Forms.Label
$hint.Text = 'Постоянная ссылка на сайт — можно отправлять заказчику в любой момент. ' +
             'Работает всегда, даже когда этот компьютер выключен.'
$hint.ForeColor = [System.Drawing.Color]::FromArgb(110, 100, 89)
$hint.Location = New-Object System.Drawing.Point(26, 58)
$hint.Size = New-Object System.Drawing.Size(508, 42)
$form.Controls.Add($hint)

$box = New-Object System.Windows.Forms.TextBox
$box.Text = $SiteUrl
$box.ReadOnly = $true
$box.Font = New-Object System.Drawing.Font('Consolas', 11)
$box.Location = New-Object System.Drawing.Point(26, 108)
$box.Size = New-Object System.Drawing.Size(508, 30)
$box.BackColor = [System.Drawing.Color]::White
$box.BorderStyle = 'FixedSingle'
$form.Controls.Add($box)

$status = New-Object System.Windows.Forms.Label
$status.Text = ''
$status.ForeColor = $brass
$status.Location = New-Object System.Drawing.Point(26, 144)
$status.Size = New-Object System.Drawing.Size(508, 22)
$form.Controls.Add($status)

function Set-Status($t) { $status.Text = $t }

$btnCopy = New-Object System.Windows.Forms.Button
$btnCopy.Text = 'Скопировать ссылку'
$btnCopy.Location = New-Object System.Drawing.Point(26, 178)
$btnCopy.Size = New-Object System.Drawing.Size(190, 44)
$btnCopy.FlatStyle = 'Flat'
$btnCopy.BackColor = $brass
$btnCopy.ForeColor = [System.Drawing.Color]::White
$btnCopy.FlatAppearance.BorderSize = 0
$btnCopy.Font = New-Object System.Drawing.Font('Segoe UI', 10, [System.Drawing.FontStyle]::Bold)
$form.Controls.Add($btnCopy)

$btnOpen = New-Object System.Windows.Forms.Button
$btnOpen.Text = 'Открыть сайт'
$btnOpen.Location = New-Object System.Drawing.Point(224, 178)
$btnOpen.Size = New-Object System.Drawing.Size(150, 44)
$btnOpen.FlatStyle = 'Flat'
$btnOpen.BackColor = [System.Drawing.Color]::White
$btnOpen.FlatAppearance.BorderColor = [System.Drawing.Color]::FromArgb(230, 220, 203)
$form.Controls.Add($btnOpen)

$btnClose = New-Object System.Windows.Forms.Button
$btnClose.Text = 'Закрыть'
$btnClose.Location = New-Object System.Drawing.Point(382, 178)
$btnClose.Size = New-Object System.Drawing.Size(152, 44)
$btnClose.FlatStyle = 'Flat'
$btnClose.BackColor = [System.Drawing.Color]::White
$btnClose.FlatAppearance.BorderColor = [System.Drawing.Color]::FromArgb(230, 220, 203)
$form.Controls.Add($btnClose)

function Copy-Link {
  try {
    [System.Windows.Forms.Clipboard]::SetText($SiteUrl)
    Set-Status '✓ Ссылка скопирована — вставьте её в сообщение заказчику.'
  } catch {
    $box.SelectAll(); $box.Focus()
    Set-Status 'Скопируйте вручную: ссылка выделена (Ctrl+C).'
  }
}

$btnCopy.Add_Click({ Copy-Link })
$btnOpen.Add_Click({ Start-Process $SiteUrl })
$btnClose.Add_Click({ $form.Close() })
$form.Add_Shown({ Copy-Link })

if ($AutoCloseSec -gt 0) {
  $script:autoTimer = New-Object System.Windows.Forms.Timer
  $script:autoTimer.Interval = $AutoCloseSec * 1000
  $script:autoTimer.Add_Tick({ $script:autoTimer.Stop(); $form.Close() })
  $form.Add_Shown({ $script:autoTimer.Start() })
}

[void]$form.ShowDialog()
