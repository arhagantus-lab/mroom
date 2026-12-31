# Generates logo assets for the MROOM site from the source logo image.
# ASCII only (PowerShell 5.1 without BOM reads non-ASCII as ANSI).
#
# Outputs (into D:\Mroom\site\assets\img):
#   logo-mark.png  - circular emblem, corners transparent, light interior set to paper (#FBF8F3)
#   logo-full.png  - full lockup (emblem + wordmark + slogan), light background transparent
#
# Source: D:\Mroom\Logo\image_66b4f6ac.jpeg (1120 x 894, background ~ (229,230,232))

param(
  [string]$Source = 'D:\Mroom\Logo\image_66b4f6ac.jpeg',
  [string]$OutDir = 'D:\Mroom\site\assets\img'
)

Add-Type -AssemblyName System.Drawing

$PaperR = 251; $PaperG = 248; $PaperB = 243
$BGR = 229; $BGG = 230; $BGB = 232

function Get-Distance([int]$r, [int]$g, [int]$b) {
  return ([math]::Abs($r - $BGR) + [math]::Abs($g - $BGG) + [math]::Abs($b - $BGB))
}

# Crop a region into a new 32bppArgb bitmap
function Crop([System.Drawing.Bitmap]$src, [int]$x, [int]$y, [int]$w, [int]$h) {
  $rect = New-Object System.Drawing.Rectangle($x, $y, $w, $h)
  $dst = New-Object System.Drawing.Bitmap($w, $h, [System.Drawing.Imaging.PixelFormat]::Format32bppArgb)
  $g = [System.Drawing.Graphics]::FromImage($dst)
  $g.DrawImage($src, (New-Object System.Drawing.Rectangle(0, 0, $w, $h)), $rect, [System.Drawing.GraphicsUnit]::Pixel)
  $g.Dispose()
  return $dst
}

# Returns a byte[] BGRA of the bitmap (locked read)
function GetPixels([System.Drawing.Bitmap]$bmp) {
  $rect = New-Object System.Drawing.Rectangle(0, 0, $bmp.Width, $bmp.Height)
  $data = $bmp.LockBits($rect, [System.Drawing.Imaging.ImageLockMode]::ReadOnly, [System.Drawing.Imaging.PixelFormat]::Format32bppArgb)
  $len = $data.Stride * $bmp.Height
  $buf = New-Object byte[] $len
  [System.Runtime.InteropServices.Marshal]::Copy($data.Scan0, $buf, 0, $len)
  $stride = $data.Stride
  $bmp.UnlockBits($data)
  return @($buf, $stride)
}

function SetPixels([System.Drawing.Bitmap]$bmp, [byte[]]$buf) {
  $rect = New-Object System.Drawing.Rectangle(0, 0, $bmp.Width, $bmp.Height)
  $data = $bmp.LockBits($rect, [System.Drawing.Imaging.ImageLockMode]::WriteOnly, [System.Drawing.Imaging.PixelFormat]::Format32bppArgb)
  [System.Runtime.InteropServices.Marshal]::Copy($buf, 0, $data.Scan0, $buf.Length)
  $bmp.UnlockBits($data)
}

$src = [System.Drawing.Bitmap]::FromFile($Source)
Write-Host ("source: {0} x {1}" -f $src.Width, $src.Height)

# ---------------- logo-mark.png : circular emblem ----------------
$side = 480
$cx = 567; $cy = 357
$mx = $cx - [int]($side / 2)
$my = $cy - [int]($side / 2)
$mark = Crop $src $mx $my $side $side

$rp = GetPixels $mark
$buf = $rp[0]; $stride = $rp[1]
$radius = ($side / 2.0) - 2
$rcx = $side / 2.0
$rcy = $side / 2.0
$r2 = $radius * $radius
for ($yy = 0; $yy -lt $side; $yy++) {
  $rowBase = $yy * $stride
  $dy = $yy - $rcy
  for ($xx = 0; $xx -lt $side; $xx++) {
    $i = $rowBase + $xx * 4
    $b = $buf[$i]; $g = $buf[$i + 1]; $r = $buf[$i + 2]
    $dx = $xx - $rcx
    if (($dx * $dx + $dy * $dy) -gt $r2) {
      $buf[$i + 3] = 0   # outside circle -> transparent
      continue
    }
    $d = GetDistance $r $g $b
    if ($d -le 45) {
      $buf[$i] = $PaperB; $buf[$i + 1] = $PaperG; $buf[$i + 2] = $PaperR; $buf[$i + 3] = 255
    } else {
      $buf[$i + 3] = 255
    }
  }
}
SetPixels $mark $buf
$markPath = Join-Path $OutDir 'logo-mark.png'
$mark.Save($markPath, [System.Drawing.Imaging.ImageFormat]::Png)
$mark.Dispose()
Write-Host "wrote $markPath"

# ---------------- logo-full.png : full lockup with transparent background ----------------
# content vertical extent 118..820; horizontal leaders extend near the edges
$fx = 300; $fy = 108; $fw = 520; $fh = 726
$full = Crop $src $fx $fy $fw $fh
$rp2 = GetPixels $full
$buf2 = $rp2[0]; $stride2 = $rp2[1]
for ($i = 0; $i -lt $buf2.Length; $i += 4) {
  $b = $buf2[$i]; $g = $buf2[$i + 1]; $r = $buf2[$i + 2]
  $d = GetDistance $r $g $b
  if ($d -le 30) {
    $buf2[$i + 3] = 0
  } elseif ($d -ge 75) {
    $buf2[$i + 3] = 255
  } else {
    $a = [int](255.0 * ($d - 30) / 45.0)
    $buf2[$i + 3] = [byte]$a
  }
}
SetPixels $full $buf2
$fullPath = Join-Path $OutDir 'logo-full.png'
$full.Save($fullPath, [System.Drawing.Imaging.ImageFormat]::Png)
$full.Dispose()
Write-Host "wrote $fullPath"

$src.Dispose()
Write-Host "done"
