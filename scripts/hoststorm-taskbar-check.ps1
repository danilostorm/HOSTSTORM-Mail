param([Parameter(Mandatory=$true)][string]$WindowHandle,
      [Parameter(Mandatory=$true)][string]$EvidenceDirectory)
$ErrorActionPreference = 'Stop'
Add-Type -AssemblyName System.Drawing
Add-Type @'
using System; using System.Runtime.InteropServices;
public static class HoststormWindowIcon {
 [DllImport("user32.dll")] public static extern IntPtr SendMessageTimeout(IntPtr h, uint m, IntPtr w, IntPtr l, uint f, uint t, out IntPtr r);
}
'@
$handle = [IntPtr]::Zero
$window = [IntPtr]([Int64]::Parse($WindowHandle))
[void][HoststormWindowIcon]::SendMessageTimeout($window,127,[IntPtr]1,[IntPtr]::Zero,2,2000,[ref]$handle)
if ($handle -eq [IntPtr]::Zero) { throw 'Window did not expose its taskbar icon' }
$icon = [Drawing.Icon]::FromHandle($handle)
$bitmap = $icon.ToBitmap()
try {
  $blue = 0; $yellow = 0
  for ($y=0; $y -lt $bitmap.Height; $y++) {
    for ($x=0; $x -lt $bitmap.Width; $x++) {
      $p = $bitmap.GetPixel($x,$y)
      if ($p.A -lt 100) { continue }
      if ($p.R -lt 100 -and $p.G -gt 100 -and $p.B -gt 140) { $blue++ }
      if ($p.R -gt 180 -and $p.G -gt 120 -and $p.B -lt 120) { $yellow++ }
    }
  }
  $bitmap.Save((Join-Path $EvidenceDirectory 'taskbar-native.png'),[Drawing.Imaging.ImageFormat]::Png)
  $result = [PSCustomObject]@{Width=$bitmap.Width;Height=$bitmap.Height;BluePixels=$blue;YellowPixels=$yellow}
  $result | ConvertTo-Json | Set-Content (Join-Path $EvidenceDirectory 'taskbar-native.json')
  if ($blue -lt 5 -or $yellow -lt 5) { throw 'Native taskbar icon is not the blue/yellow HOSTSTORM logo' }
  $result | ConvertTo-Json
} finally { $bitmap.Dispose(); $icon.Dispose() }
