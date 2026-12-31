# Фото для сайта МРУМ через ProxyAPI (Gemini image).
# Ключ берётся из конфига opencode, см. tools/gen-image.js.
#
#   powershell -ExecutionPolicy Bypass -File tools\gen-photos.ps1
#
# Готовые файлы кладутся в assets\img\. Существующие файлы НЕ перезаписываются:
# чтобы перегенерировать, удалите их. Скрипт сам выбирает расширение по факту:
# Gemini часто отдаёт JPEG, поэтому имя файла далее проверяется магией и при
# необходимости переименовывается в .jpg (см. tools\normalize.ps1).

$ErrorActionPreference = 'Stop'
$here = Split-Path -Parent $MyInvocation.MyCommand.Path
$root = Split-Path -Parent $here          # site\
$out  = Join-Path $root 'assets\img'
$ref  = $out

$sylviaStyle = @'
Premium furniture from the 'Sylvia' collection: modern classic style, light oak veneer in a soft
milky-cream tone, framed paneled fronts, brushed brass handles, slender tapered legs.
Product catalogue photo in a studio on a seamless warm white background, soft even light, gentle
contact shadow, three-quarter view, ultra sharp and photorealistic.
Absolutely no text, no letters, no watermark, no people.
'@

$jobs = @(
  @{ file = 'sylvia-komod.png';    aspect = '3:2';  prompt = "$sylviaStyle`nSubject: A wide four-drawer chest of drawers (комод), centered, the whole piece visible with a small margin." }
  @{ file = 'sylvia-krovat.png';   aspect = '3:2';  prompt = "$sylviaStyle`nSubject: A queen-size bed with a tall upholstered beige linen headboard and a light oak frame, crisp white mattress, the whole piece visible." }
  @{ file = 'sylvia-shkaf.png';    aspect = '3:2';  prompt = "$sylviaStyle`nSubject: A tall wardrobe cabinet with paneled doors and a glazed upper section, brass handles, standing on tapered legs, the whole piece visible." }
  @{ file = 'sylvia-tumba.png';    aspect = '3:2';  prompt = "$sylviaStyle`nSubject: A compact bedside table with one drawer and an open lower shelf, the whole piece visible." }
  @{ file = 'sylvia-interior.png'; aspect = '16:9'; prompt = "Interior photo of an elegant bedroom in modern classic style with this collection: a bed with an upholstered beige headboard, two bedside tables, a wide chest of drawers and a tall wardrobe. Large window with sheer linen curtains, warm natural daylight, herringbone oak parquet, soft beige walls with mouldings, a few plants and ceramics. Wide angle, photorealistic interior photography. No text, no letters, no watermark, no people." }

  # ——— сцены с мебелью «Берген»: на входе чистое фото товара, без инфографики ———
  @{ file = 'bergen-office.png'; aspect = '16:9'; input = 'bergen-table-hero.jpg'; prompt = @'
Interior photograph of a cosy home office. The exact same light honey oak writing desk with two
drawers and black tapered metal legs from the reference photo stands against a warm beige plaster
wall with a large window. On the desk: an open laptop, a notebook, a ceramic mug and a brass desk
lamp. Nearby: a beige fabric armchair, a potted plant, a small bookshelf. Herringbone oak parquet
floor, woven rug, soft warm daylight. Reproduce the desk faithfully: same proportions, same wood
tone, same black metal legs, same brass handles. Photorealistic architectural interior photography.
No text, no letters, no watermark, no people.
'@ }
  @{ file = 'bergen-living.png'; aspect = '16:9'; input = 'bergen-vitrina.png'; prompt = @'
Interior photograph of an elegant living room in American classic style. The exact same tall narrow
dark charcoal ash display cabinet with a glazed upper door, a closed lower door and brass handles
from the reference photo stands against a light plaster wall. Inside the glazed section: glassware,
white ceramics, books, folded textiles, softly lit from inside. Nearby: a beige linen sofa with
cushions, a floor lamp, a large window with sheer curtains, oak floor with a woven rug, a green
plant. Reproduce the cabinet faithfully: same proportions, same dark charcoal wood tone, same brass
handles, same glass door proportions. Photorealistic architectural interior photography.
No text, no letters, no watermark, no people.
'@ }
  @{ file = 'showroom.png'; aspect = '16:9'; prompt = @'
Interior photograph of a premium furniture showroom hall. On display: a light oak modern-classic
bedroom set (a bed with a beige upholstered headboard, a wide four-drawer chest of drawers, a tall
wardrobe with paneled doors, a small bedside table with one drawer) with brushed brass handles, and
a tall dark charcoal ash display cabinet with a glazed door. Bright hall with concrete floor, tall
windows, black industrial ceiling with spotlights, a few plants and sample boards, subtle signage
without any letters. Wide angle, photorealistic architectural interior photography.
Absolutely no text, no letters, no watermark, no people.
'@ }
)

foreach ($j in $jobs) {
  $path = Join-Path $out $j.file
  $base = [System.IO.Path]::GetFileNameWithoutExtension($j.file)
  $existing = @('.png', '.jpg', '.webp', '.jpeg') | ForEach-Object { Join-Path $out ($base + $_) } | Where-Object { Test-Path $_ }
  if ($existing) { Write-Host "-- skip $base (уже есть: $(Split-Path -Leaf $existing[0]))"; continue }
  Write-Host "== $($j.file)"
  $args = @("$here\gen-image.js", '--out', $path, '--aspect', $j.aspect, '--size', '2K', '--prompt', $j.prompt)
  if ($j.input) { $args += @('--in', (Join-Path $ref $j.input)) }
  & node @args
}

& powershell -ExecutionPolicy Bypass -File "$here\normalize.ps1"
