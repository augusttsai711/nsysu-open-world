# fetch-nsysu-data.ps1
# Fetches real OpenStreetMap campus geometry + Open-Meteo 30m DEM elevation for NSYSU
# and outputs data/nsysu-world.js (window.NSYSU_WORLD = {...};) in UTF-8 without BOM.

$ErrorActionPreference = "Stop"
[Console]::OutputEncoding = [System.Text.Encoding]::UTF8
$inv = [System.Globalization.CultureInfo]::InvariantCulture

$scriptDir = Split-Path -Parent $MyInvocation.MyCommand.Path
$rootDir = Split-Path -Parent $scriptDir
$outFile = Join-Path $rootDir "data\nsysu-world.js"
$tmpDir = Join-Path $rootDir "data\_tmp"
New-Item -ItemType Directory -Path $tmpDir -Force | Out-Null

# Bounding box & projection origin
$latMin = 22.6170
$latMax = 22.6375
$lonMin = 120.2565
$lonMax = 120.2715
$lat0 = 22.6265
$lon0 = 120.2655
$metersPerDegLon = 111320.0 * [Math]::Cos($lat0 * [Math]::PI / 180.0)
$metersPerDegLat = 110740.0

function To-LocalX([double]$lon) {
  return [Math]::Round(($lon - $lon0) * $metersPerDegLon, 1)
}
function To-LocalZ([double]$lat) {
  return [Math]::Round(-($lat - $lat0) * $metersPerDegLat, 1)
}

Write-Host "[1/4] Querying Overpass API for real NSYSU OSM data..."
$qFile = Join-Path $tmpDir "query.ql"
$overpassQuery = '[out:json][timeout:45];(way["building"](22.6170,120.2565,22.6375,120.2715);relation["building"](22.6170,120.2565,22.6375,120.2715);way["highway"](22.6170,120.2565,22.6375,120.2715);way["leisure"](22.6170,120.2565,22.6375,120.2715);way["natural"="coastline"](22.6150,120.2530,22.6400,120.2740);way["natural"="beach"](22.6150,120.2530,22.6400,120.2740);way["tunnel"="yes"](22.6170,120.2565,22.6375,120.2735););out body;>;out skel qt;'
[System.IO.File]::WriteAllText($qFile, $overpassQuery, (New-Object System.Text.UTF8Encoding $false))

$osmFile = Join-Path $tmpDir "osm.json"
$fetched = $false
if ((Test-Path $osmFile) -and (Get-Item $osmFile).Length -gt 50000) {
  $rawCheck = [System.IO.File]::ReadAllText($osmFile, [System.Text.Encoding]::UTF8)
  if ($rawCheck.TrimStart().StartsWith("{")) {
    Write-Host "  Reusing cached $osmFile"
    $fetched = $true
  }
}
$endpoints = @(
  "https://overpass-api.de/api/interpreter",
  "https://overpass.kumi.systems/api/interpreter"
)
if (-not $fetched) {
foreach ($ep in $endpoints) {
  for ($attempt = 1; $attempt -le 2; $attempt++) {
    Write-Host "  Trying $ep (attempt $attempt)..."
    & curl.exe -sS -L --max-time 60 -H "Accept: application/json" -A "NSYSU-Campus-Builder/1.0" --data-urlencode "data@$qFile" "$ep" -o "$osmFile"
    if ($LASTEXITCODE -eq 0 -and (Test-Path $osmFile) -and (Get-Item $osmFile).Length -gt 50000) {
      $raw = [System.IO.File]::ReadAllText($osmFile, [System.Text.Encoding]::UTF8)
      if ($raw.TrimStart().StartsWith("{")) {
        $fetched = $true
        break
      }
    }
    Start-Sleep -Seconds 2
  }
  if ($fetched) { break }
}
}
if (-not $fetched) {
  throw "Failed to fetch valid OSM JSON from Overpass API."
}

$osmRaw = [System.IO.File]::ReadAllText($osmFile, [System.Text.Encoding]::UTF8)
$osm = $osmRaw | ConvertFrom-Json
Write-Host ("  Loaded OSM elements: " + $osm.elements.Count)

Write-Host "[2/4] Processing nodes, buildings, relations, roads, leisure, coastline..."
$nodes = @{}
$ways = @{}
$rels = New-Object System.Collections.Generic.List[object]

foreach ($el in $osm.elements) {
  if ($el.type -eq "node") {
    $nodes[[string]$el.id] = @([double]$el.lat, [double]$el.lon)
  } elseif ($el.type -eq "way") {
    $ways[[string]$el.id] = $el
  } elseif ($el.type -eq "relation") {
    $rels.Add($el)
  }
}

function Convert-WayNodesToLocal($nodeIds) {
  $pts = New-Object System.Collections.Generic.List[object]
  foreach ($nid in $nodeIds) {
    $key = [string]$nid
    if ($nodes.ContainsKey($key)) {
      $ll = $nodes[$key]
      $x = To-LocalX $ll[1]
      $z = To-LocalZ $ll[0]
      $pts.Add(@($x, $z))
    }
  }
  return ,$pts
}

function Remove-ClosingDup($pts) {
  if ($pts.Count -ge 2) {
    $first = $pts[0]
    $last = $pts[$pts.Count - 1]
    if ([Math]::Abs($first[0] - $last[0]) -lt 0.05 -and [Math]::Abs($first[1] - $last[1]) -lt 0.05) {
      $pts.RemoveAt($pts.Count - 1)
    }
  }
  return ,$pts
}

function Stitch-OuterWays($outerWayIdList) {
  $chains = New-Object System.Collections.Generic.List[object]
  foreach ($wid in $outerWayIdList) {
    $k = [string]$wid
    if (-not $ways.ContainsKey($k)) { continue }
    $w = $ways[$k]
    if (-not $w.nodes -or $w.nodes.Count -lt 2) { continue }
    $arr = New-Object System.Collections.Generic.List[string]
    foreach ($n in $w.nodes) { $arr.Add([string]$n) }
    $chains.Add($arr)
  }
  if ($chains.Count -eq 0) { return @() }
  $rings = New-Object System.Collections.Generic.List[object]
  while ($chains.Count -gt 0) {
    $curr = $chains[0]
    $chains.RemoveAt(0)
    $progress = $true
    while ($progress -and $chains.Count -gt 0) {
      if ($curr[0] -eq $curr[$curr.Count - 1]) { break }
      $progress = $false
      $cStart = $curr[0]
      $cEnd = $curr[$curr.Count - 1]
      for ($i = 0; $i -lt $chains.Count; $i++) {
        $cand = $chains[$i]
        $s = $cand[0]
        $e = $cand[$cand.Count - 1]
        if ($cEnd -eq $s) {
          for ($j = 1; $j -lt $cand.Count; $j++) { $curr.Add($cand[$j]) }
          $chains.RemoveAt($i); $progress = $true; break
        } elseif ($cEnd -eq $e) {
          for ($j = $cand.Count - 2; $j -ge 0; $j--) { $curr.Add($cand[$j]) }
          $chains.RemoveAt($i); $progress = $true; break
        } elseif ($cStart -eq $e) {
          $merged = New-Object System.Collections.Generic.List[string]
          foreach ($n in $cand) { $merged.Add($n) }
          for ($j = 1; $j -lt $curr.Count; $j++) { $merged.Add($curr[$j]) }
          $curr = $merged
          $chains.RemoveAt($i); $progress = $true; break
        } elseif ($cStart -eq $s) {
          $merged = New-Object System.Collections.Generic.List[string]
          for ($j = $cand.Count - 1; $j -ge 0; $j--) { $merged.Add($cand[$j]) }
          for ($j = 1; $j -lt $curr.Count; $j++) { $merged.Add($curr[$j]) }
          $curr = $merged
          $chains.RemoveAt($i); $progress = $true; break
        }
      }
    }
    $localPts = Convert-WayNodesToLocal $curr
    $localPts = Remove-ClosingDup $localPts
    if ($localPts.Count -ge 3) {
      $rings.Add($localPts)
    }
  }
  return ,$rings
}

function Get-PolyArea($pts) {
  $sum = 0.0
  $n = $pts.Count
  for ($i = 0; $i -lt $n; $i++) {
    $j = ($i + 1) % $n
    $sum += ($pts[$i][0] * $pts[$j][1] - $pts[$j][0] * $pts[$i][1])
  }
  return [Math]::Abs($sum) * 0.5
}

$buildings = New-Object System.Collections.Generic.List[object]
$roads = New-Object System.Collections.Generic.List[object]
$leisure = New-Object System.Collections.Generic.List[object]
$coastline = New-Object System.Collections.Generic.List[object]
$beaches = New-Object System.Collections.Generic.List[object]
$seenRelOuterWays = @{}

# First process building relations (captures 文學院, 職員宿舍, etc.)
foreach ($rel in $rels) {
  $tags = $rel.tags
  if (-not $tags -or -not $tags.building) { continue }
  $outerIds = New-Object System.Collections.Generic.List[string]
  foreach ($m in $rel.members) {
    if ($m.type -eq "way" -and ($m.role -eq "outer" -or [string]::IsNullOrEmpty($m.role))) {
      $outerIds.Add([string]$m.ref)
      $seenRelOuterWays[[string]$m.ref] = $true
    }
  }
  $rings = Stitch-OuterWays $outerIds
  $ringIdx = 0
  foreach ($r in $rings) {
    $area = Get-PolyArea $r
    if ($area -lt 8) { continue }
    $lv = 0
    if ($tags.'building:levels') {
      $parsed = 0
      if ([int]::TryParse(($tags.'building:levels' -replace '[^\d]',''), [ref]$parsed)) { $lv = $parsed }
    }
    $name = ""
    if ($tags.name) { $name = [string]$tags.name }
    $btype = [string]$tags.building
    $buildings.Add([ordered]@{
      id = "r$($rel.id)_$ringIdx"
      name = $name
      type = $btype
      levels = $lv
      poly = $r.ToArray()
    })
    $ringIdx++
  }
}

# Process ways
foreach ($el in $osm.elements) {
  if ($el.type -ne "way" -or -not $el.tags -or -not $el.nodes -or $el.nodes.Count -lt 2) { continue }
  $t = $el.tags
  $wid = [string]$el.id

  # Buildings
  if ($t.building -and -not $seenRelOuterWays.ContainsKey($wid)) {
    $pts = Convert-WayNodesToLocal $el.nodes
    $pts = Remove-ClosingDup $pts
    if ($pts.Count -ge 3) {
      $area = Get-PolyArea $pts
      if ($area -ge 6) {
        $lv = 0
        if ($t.'building:levels') {
          $parsed = 0
          if ([int]::TryParse(($t.'building:levels' -replace '[^\d]',''), [ref]$parsed)) { $lv = $parsed }
        }
        $name = ""
        if ($t.name) { $name = [string]$t.name }
        $buildings.Add([ordered]@{
          id = "w$wid"
          name = $name
          type = [string]$t.building
          levels = $lv
          poly = $pts.ToArray()
        })
      }
    }
  }

  # Roads & Tunnel
  $isTunnel = ($t.tunnel -eq "yes")
  $roadName = ""
  if ($t.name) { $roadName = [string]$t.name }
  $isSubway = ($t.railway -eq "subway" -or $roadName -match "高雄捷運")

  if (($t.highway -or ($isTunnel -and -not $isSubway)) -and -not $isSubway) {
    $hwType = if ($t.highway) { [string]$t.highway } else { "tunnel" }
    if ($hwType -in @("bus_stop","platform","proposed","construction")) { continue }
    $pts = Convert-WayNodesToLocal $el.nodes
    if ($pts.Count -ge 2) {
      $width = switch ($hwType) {
        "primary" { 10 }
        "secondary" { 9 }
        "tertiary" { 8 }
        "unclassified" { 7.5 }
        "residential" { 6 }
        "living_street" { 5 }
        "service" { 4.8 }
        "pedestrian" { 5.5 }
        "cycleway" { 3.2 }
        "footway" { 2.6 }
        "path" { 2.6 }
        "steps" { 2.8 }
        "track" { 3.2 }
        "tunnel" { 7.5 }
        default { 4 }
      }
      if ($roadName -match "西子灣隧道") { $width = 7.5; $isTunnel = $true }
      $roads.Add([ordered]@{
        name = $roadName
        type = $hwType
        tunnel = $isTunnel
        roundabout = ($t.junction -eq "roundabout")
        width = $width
        pts = $pts.ToArray()
      })
    }
  }

  # Leisure
  if ($t.leisure -and $t.leisure -in @("pitch","swimming_pool","sports_centre","park","garden","ice_rink","playground","track","stadium")) {
    $pts = Convert-WayNodesToLocal $el.nodes
    $pts = Remove-ClosingDup $pts
    if ($pts.Count -ge 3) {
      $name = if ($t.name) { [string]$t.name } else { "" }
      $sport = if ($t.sport) { [string]$t.sport } else { "" }
      $leisure.Add([ordered]@{
        name = $name
        type = [string]$t.leisure
        sport = $sport
        poly = $pts.ToArray()
      })
    }
  }

  # Coastline & Beach
  if ($t.natural -eq "coastline") {
    $pts = Convert-WayNodesToLocal $el.nodes
    if ($pts.Count -ge 2) {
      $coastline.Add($pts.ToArray())
    }
  }
  if ($t.natural -eq "beach") {
    $pts = Convert-WayNodesToLocal $el.nodes
    $pts = Remove-ClosingDup $pts
    if ($pts.Count -ge 3) {
      $beaches.Add($pts.ToArray())
    }
  }
}

Write-Host ("  Buildings: " + $buildings.Count + " | Roads: " + $roads.Count + " | Leisure: " + $leisure.Count + " | Coast segs: " + $coastline.Count + " | Beaches: " + $beaches.Count)

# Fetch DEM elevation grid from Open-Meteo
Write-Host "[3/4] Fetching real 30m DEM elevation grid (45 x 35 = 1575 pts) from Open-Meteo..."
$nx = 45
$nz = 35
$lats = New-Object System.Collections.Generic.List[double]
$lons = New-Object System.Collections.Generic.List[double]

for ($iz = 0; $iz -lt $nz; $iz++) {
  # Row 0 = north (latMax, smallest z), Row nz-1 = south (latMin, largest z)
  $lat = $latMax - ($latMax - $latMin) * ($iz / [double]($nz - 1))
  for ($ix = 0; $ix -lt $nx; $ix++) {
    $lon = $lonMin + ($lonMax - $lonMin) * ($ix / [double]($nx - 1))
    $lats.Add($lat)
    $lons.Add($lon)
  }
}

$totalPts = $lats.Count
$heights = New-Object 'double[]' $totalPts
$batchSize = 100
$demCacheFile = Join-Path $tmpDir "dem-cache.json"
$demCache = @{}
if (Test-Path $demCacheFile) {
  try {
    $cObj = [System.IO.File]::ReadAllText($demCacheFile, [System.Text.Encoding]::UTF8) | ConvertFrom-Json
    foreach ($p in $cObj.PSObject.Properties) { $demCache[$p.Name] = $p.Value }
  } catch {}
}

for ($start = 0; $start -lt $totalPts; $start += $batchSize) {
  $end = [Math]::Min($start + $batchSize - 1, $totalPts - 1)
  $expected = $end - $start + 1
  $bKey = "$start-$end"
  if ($demCache.ContainsKey($bKey) -and $demCache[$bKey].Count -eq $expected) {
    $arr = $demCache[$bKey]
    for ($k = 0; $k -lt $expected; $k++) { $heights[$start + $k] = [Math]::Round([double]$arr[$k], 1) }
    continue
  }
  $latStr = ($lats[$start..$end] | ForEach-Object { $_.ToString("0.00000", $inv) }) -join ","
  $lonStr = ($lons[$start..$end] | ForEach-Object { $_.ToString("0.00000", $inv) }) -join ","
  $url = "https://api.open-meteo.com/v1/elevation?latitude=$latStr&longitude=$lonStr"
  $ok = $false
  for ($attempt = 1; $attempt -le 5; $attempt++) {
    $respRaw = & curl.exe -sS --max-time 25 "$url" 2>&1
    $respText = ($respRaw | Out-String).Trim()
    if ($respText.StartsWith("{")) {
      $respObj = $respText | ConvertFrom-Json
      if ($respObj.elevation -and $respObj.elevation.Count -eq $expected) {
        $vals = @()
        for ($k = 0; $k -lt $expected; $k++) {
          $v = [Math]::Round([double]$respObj.elevation[$k], 1)
          $heights[$start + $k] = $v
          $vals += $v
        }
        $demCache[$bKey] = $vals
        $ok = $true
        break
      }
    }
    $preview = $respText.Substring(0, [Math]::Min(180, $respText.Length))
    Write-Host ("  DEM retry $attempt for $bKey : $preview")
    if ($respText -match "Minutely") {
      Write-Host "  Rate-limited; waiting 62s for Open-Meteo window to reset..."
      Start-Sleep -Seconds 62
    } else {
      Start-Sleep -Milliseconds (1500 * $attempt)
    }
  }
  if (-not $ok) {
    [System.IO.File]::WriteAllText($demCacheFile, ($demCache | ConvertTo-Json -Compress), (New-Object System.Text.UTF8Encoding $false))
    throw "Failed Open-Meteo DEM batch $bKey"
  }
  [System.IO.File]::WriteAllText($demCacheFile, ($demCache | ConvertTo-Json -Compress), (New-Object System.Text.UTF8Encoding $false))
  if ($start % 300 -eq 0 -or $end -eq $totalPts - 1) {
    Write-Host ("  DEM progress: " + ($end + 1) + " / " + $totalPts)
  }
  Start-Sleep -Milliseconds 350
}
[System.IO.File]::WriteAllText($demCacheFile, ($demCache | ConvertTo-Json -Compress), (New-Object System.Text.UTF8Encoding $false))

$minH = ($heights | Measure-Object -Minimum).Minimum
$maxH = ($heights | Measure-Object -Maximum).Maximum
Write-Host ("  DEM elevation range: " + $minH + "m .. " + $maxH + "m")

$xMin = To-LocalX $lonMin
$xMax = To-LocalX $lonMax
$zMin = To-LocalZ $latMax
$zMax = To-LocalZ $latMin

Write-Host "[4/4] Writing data/nsysu-world.js (UTF-8 no BOM)..."
$world = [ordered]@{
  meta = [ordered]@{
    name = "國立中山大學 (NSYSU)"
    lat0 = $lat0
    lon0 = $lon0
    latMin = $latMin
    latMax = $latMax
    lonMin = $lonMin
    lonMax = $lonMax
    metersPerDegLon = [Math]::Round($metersPerDegLon, 3)
    metersPerDegLat = $metersPerDegLat
    xMin = $xMin
    xMax = $xMax
    zMin = $zMin
    zMax = $zMax
    generatedAt = (Get-Date).ToString("o")
  }
  dem = [ordered]@{
    xMin = $xMin
    xMax = $xMax
    zMin = $zMin
    zMax = $zMax
    nx = $nx
    nz = $nz
    minH = $minH
    maxH = $maxH
    heights = @($heights | ForEach-Object { $_ })
  }
  buildings = $buildings.ToArray()
  roads = $roads.ToArray()
  leisure = $leisure.ToArray()
  coastline = $coastline.ToArray()
  beaches = $beaches.ToArray()
}

$jsonOut = $world | ConvertTo-Json -Depth 6 -Compress
$jsContent = "window.NSYSU_WORLD = " + $jsonOut + ";`n"
[System.IO.File]::WriteAllText($outFile, $jsContent, (New-Object System.Text.UTF8Encoding $false))

$sizeKB = [Math]::Round((Get-Item $outFile).Length / 1024.0, 1)
Write-Host ("DONE! Wrote $outFile ($sizeKB KB)")

# Quick verification summary of key landmarks
$mustHave = @("行政大樓","圖資大樓","文學院","藝術大樓","海工館","海洋科學學院","學生活動中心","社會科學與管理學院","逸仙館","中山大學體育館","蔣介石行館","打狗英國領事館","武嶺","翠亨","西子灣隧道","中山大學海堤道路","蓮海路")
Write-Host "--- Key Landmarks Verification ---"
foreach ($m in $mustHave) {
  $hitB = ($buildings | Where-Object { $_.name -like "*$m*" }).Count
  $hitR = ($roads | Where-Object { $_.name -like "*$m*" }).Count
  $status = if (($hitB + $hitR) -gt 0) { "OK (b=$hitB r=$hitR)" } else { "MISSING" }
  Write-Host ("  {0}: {1}" -f $m, $status)
}
