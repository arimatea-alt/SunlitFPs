Add-Type -AssemblyName System.Drawing
$texDir = Join-Path $PSScriptRoot "textures"
$tifs = Get-ChildItem -Path $texDir -Filter "*.tif*" -ErrorAction SilentlyContinue
if (-not $tifs) {
  Write-Host "Tidak ada file .tif di $texDir"
  exit 0
}
foreach ($f in $tifs) {
  $outPath = Join-Path $texDir ($f.BaseName + ".png")
  $img = [System.Drawing.Image]::FromFile($f.FullName)
  $img.Save($outPath, [System.Drawing.Imaging.ImageFormat]::Png)
  $img.Dispose()
  Write-Host "Converted: $($f.Name) -> $($f.BaseName).png"
}
