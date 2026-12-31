# Generates mroom.ico (dark rounded square with a brass "M") for the desktop shortcut.
# Uses classic BMP/DIB entries (widest compatibility: Explorer, .NET, shortcuts).
# ASCII-only on purpose: [char]0x041C is the Cyrillic letter "M" from the logo.
Add-Type -AssemblyName System.Drawing

$out = Join-Path $PSScriptRoot 'mroom.ico'
$sizes = 16, 20, 24, 32, 40, 48, 64, 128, 256
$letter = [string][char]0x041C
$images = @()

foreach ($s in $sizes) {
  $bmp = New-Object System.Drawing.Bitmap($s, $s, [System.Drawing.Imaging.PixelFormat]::Format32bppArgb)
  $g = [System.Drawing.Graphics]::FromImage($bmp)
  $g.SmoothingMode = [System.Drawing.Drawing2D.SmoothingMode]::AntiAlias
  $g.TextRenderingHint = [System.Drawing.Text.TextRenderingHint]::AntiAliasGridFit
  $g.Clear([System.Drawing.Color]::Transparent)

  $r = [math]::Max(2, [int]($s * 0.22))
  $d = $r * 2
  $path = New-Object System.Drawing.Drawing2D.GraphicsPath
  $path.AddArc(0, 0, $d, $d, 180, 90)
  $path.AddArc($s - $d, 0, $d, $d, 270, 90)
  $path.AddArc($s - $d, $s - $d, $d, $d, 0, 90)
  $path.AddArc(0, $s - $d, $d, $d, 90, 90)
  $path.CloseFigure()

  $bg = New-Object System.Drawing.SolidBrush ([System.Drawing.Color]::FromArgb(23, 20, 17))
  $g.FillPath($bg, $path)

  $fs = [float]($s * 0.60)
  $font = New-Object System.Drawing.Font('Georgia', $fs, [System.Drawing.FontStyle]::Bold, [System.Drawing.GraphicsUnit]::Pixel)
  $fmt = New-Object System.Drawing.StringFormat
  $fmt.Alignment = [System.Drawing.StringAlignment]::Center
  $fmt.LineAlignment = [System.Drawing.StringAlignment]::Center
  $fg = New-Object System.Drawing.SolidBrush ([System.Drawing.Color]::FromArgb(217, 181, 126))
  $rect = New-Object System.Drawing.RectangleF(0, 0, $s, $s)
  $g.DrawString($letter, $font, $fg, $rect, $fmt)
  $g.Dispose()

  # pixel data -> BGRA, top-down
  $rc = New-Object System.Drawing.Rectangle(0, 0, $s, $s)
  $bd = $bmp.LockBits($rc, [System.Drawing.Imaging.ImageLockMode]::ReadOnly, [System.Drawing.Imaging.PixelFormat]::Format32bppArgb)
  $stride = $bd.Stride
  $pixels = New-Object byte[] ($stride * $s)
  [System.Runtime.InteropServices.Marshal]::Copy($bd.Scan0, $pixels, 0, $pixels.Length)
  $bmp.UnlockBits($bd)
  $bmp.Dispose()

  # DIB (BITMAPINFOHEADER + XOR bitmap bottom-up + AND mask)
  $ms = New-Object System.IO.MemoryStream
  $bw = New-Object System.IO.BinaryWriter($ms)
  $bw.Write([UInt32]40)
  $bw.Write([Int32]$s)
  $bw.Write([Int32]($s * 2))
  $bw.Write([UInt16]1)
  $bw.Write([UInt16]32)
  $bw.Write([UInt32]0)
  $bw.Write([UInt32]($s * $s * 4))
  $bw.Write([Int32]0); $bw.Write([Int32]0)
  $bw.Write([UInt32]0); $bw.Write([UInt32]0)
  for ($y = $s - 1; $y -ge 0; $y--) { $bw.Write($pixels, $y * $stride, $s * 4) }
  $maskRow = [int]([math]::Ceiling($s / 32.0)) * 4
  $zero = New-Object byte[] $maskRow
  for ($y = 0; $y -lt $s; $y++) { $bw.Write($zero) }
  $bw.Flush()
  $images += ,$ms.ToArray()
  $bw.Dispose(); $ms.Dispose()
}

$stream = [System.IO.File]::Create($out)
$bw = New-Object System.IO.BinaryWriter($stream)
$bw.Write([UInt16]0); $bw.Write([UInt16]1); $bw.Write([UInt16]$sizes.Count)
$offset = 6 + 16 * $sizes.Count
for ($i = 0; $i -lt $sizes.Count; $i++) {
  $s = $sizes[$i]
  $dim = if ($s -ge 256) { 0 } else { $s }
  $bw.Write([Byte]$dim); $bw.Write([Byte]$dim)
  $bw.Write([Byte]0); $bw.Write([Byte]0)
  $bw.Write([UInt16]1); $bw.Write([UInt16]32)
  $bw.Write([UInt32]$images[$i].Length)
  $bw.Write([UInt32]$offset)
  $offset += $images[$i].Length
}
foreach ($img in $images) { $bw.Write($img) }
$bw.Flush(); $bw.Close(); $stream.Close()

Write-Host "OK: $out ($((Get-Item $out).Length) bytes, $($sizes.Count) sizes)"
