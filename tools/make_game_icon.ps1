# Draws Pressure System's launcher icon: the original grumpy storm cloud with a lightning bolt,
# redrawn in the game's chunky style (dark outlines, solid black eyes, angry brows, shaded cloud).
# Output: res\mipmap\ic_launcher.png (192 x 192, from a 32 x 32 pixel design at 6x)
Add-Type -AssemblyName System.Drawing
$base = Split-Path $PSScriptRoot
$out = Join-Path $base 'res\mipmap\ic_launcher.png'
$S = 6
$bmp = New-Object System.Drawing.Bitmap 192, 192
$g = [System.Drawing.Graphics]::FromImage($bmp)
function Col($hex) { [System.Drawing.ColorTranslator]::FromHtml($hex) }

# Rounded dark-blue tile, as before
$g.SmoothingMode = 'AntiAlias'
$path = New-Object System.Drawing.Drawing2D.GraphicsPath
$r = 36
$path.AddArc(0, 0, $r, $r, 180, 90); $path.AddArc(192 - $r, 0, $r, $r, 270, 90)
$path.AddArc(192 - $r, 192 - $r, $r, $r, 0, 90); $path.AddArc(0, 192 - $r, $r, $r, 90, 90); $path.CloseFigure()
$bg = New-Object System.Drawing.Drawing2D.LinearGradientBrush (New-Object System.Drawing.Rectangle 0, 0, 192, 192), (Col '#2a1a5a'), (Col '#0a1028'), 90.0
$g.FillPath($bg, $path)
$g.SetClip($path)
$g.SmoothingMode = 'None'

function Set-Px([int]$x, [int]$y, [int]$w, [int]$h, $hex) { $g.FillRectangle((New-Object System.Drawing.SolidBrush (Col $hex)), $x * $S, $y * $S, $w * $S, $h * $S) }
$INK = '#1a1420'

# Lightning bolt first, so it comes out from behind the cloud: dark outline, yellow body, pale highlight
$bolt = @(
    @(15, 18, 3), @(14, 19, 3), @(14, 20, 3), @(13, 21, 3), @(13, 22, 3),
    @(12, 23, 8), @(15, 24, 3), @(14, 25, 3), @(14, 26, 3), @(13, 27, 3), @(12, 28, 2), @(11, 29, 2)
)   # x, y, width per row
foreach ($b in $bolt) { Set-Px ($b[0] - 1) ($b[1] - 1) ($b[2] + 2) 3 $INK }
foreach ($b in $bolt) { Set-Px $b[0] $b[1] $b[2] 1 '#ffe14a' }
foreach ($b in $bolt) { Set-Px $b[0] $b[1] 1 1 '#fff6c0' }
Set-Px 18 23 2 1 '#e8a800'

# The cloud: outline, then fill, then light top and dark underside
$parts = @(@(3, 9, 26, 9), @(6, 6, 9, 4), @(13, 4, 10, 6), @(21, 7, 6, 3))
foreach ($p in $parts) { Set-Px ($p[0] - 1) ($p[1] - 1) ($p[2] + 2) ($p[3] + 2) $INK }
foreach ($p in $parts) { Set-Px $p[0] $p[1] $p[2] $p[3] '#9aa8c8' }
Set-Px 6 6 7 1 '#c8d2ea'; Set-Px 13 4 8 2 '#c8d2ea'; Set-Px 21 7 4 1 '#c8d2ea'; Set-Px 3 9 4 1 '#c8d2ea'; Set-Px 7 7 3 1 '#e0e8f8'; Set-Px 14 5 4 1 '#e0e8f8'
Set-Px 3 16 26 2 '#5a6a8a'; Set-Px 5 15 22 1 '#7a88a8'

# Grumpy face: angry brows slanting in, solid black eyes, a frown, rosy cheeks
Set-Px 8 9 2 1 $INK; Set-Px 10 10 2 1 $INK
Set-Px 22 9 2 1 $INK; Set-Px 20 10 2 1 $INK
Set-Px 10 11 2 3 '#000000'; Set-Px 20 11 2 3 '#000000'
Set-Px 13 15 6 1 $INK; Set-Px 12 16 1 1 $INK; Set-Px 19 16 1 1 $INK
Set-Px 7 14 2 1 '#e8a0b0'; Set-Px 23 14 2 1 '#e8a0b0'

# A few raindrops
foreach ($d in @(@(6, 21), @(8, 25), @(24, 20), @(26, 24), @(22, 27))) { Set-Px $d[0] $d[1] 1 2 '#7fc8ff' }

$g.Dispose()
$bmp.Save($out, [System.Drawing.Imaging.ImageFormat]::Png); $bmp.Dispose()
"icon: $out"
