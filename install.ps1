# Tennis101 on your own computer (Windows PowerShell):
#     irm https://imryanli.com/Tennis101/install.ps1 | iex
# Downloads the game (~5 MB) into your Tennis101 folder and starts it. No admin rights, nothing else is changed.
# Play again: Tennis101\play.cmd     Update: run the line above again     Remove: delete the Tennis101 folder
& {
  $ErrorActionPreference = 'Stop'; $ProgressPreference = 'SilentlyContinue'
  [Net.ServicePointManager]::SecurityProtocol = [Net.ServicePointManager]::SecurityProtocol -bor [Net.SecurityProtocolType]::Tls12
  $site = if ($env:TENNIS101_SITE) { $env:TENNIS101_SITE } else { 'https://imryanli.com/Tennis101' }
  if ($site -notmatch '^(https://|http://(127\.0\.0\.1|localhost):)') { throw 'Tennis101 only downloads over https.' }
  $dir = if ($env:TENNIS101_DIR) { $env:TENNIS101_DIR } else { Join-Path $HOME 'Tennis101' }
  if ((Test-Path $dir) -and -not (Test-Path (Join-Path $dir '.tennis101'))) {
    throw "$dir already exists and is not a Tennis101 install, so nothing was touched. Set `$env:TENNIS101_DIR to another folder and try again."
  }
  $tmp = Join-Path ([IO.Path]::GetTempPath()) ('tennis101-' + [Guid]::NewGuid().ToString('N'))
  New-Item -ItemType Directory $tmp | Out-Null
  try {
    Write-Host 'Downloading Tennis101...'
    $web = New-Object Net.WebClient
    $web.DownloadFile("$site/index.html", (Join-Path $tmp 'index.html'))
    $page = [IO.File]::ReadAllText((Join-Path $tmp 'index.html'))
    New-Item -ItemType Directory -Force (Join-Path $tmp 'assets/sprites') | Out-Null
    $web.DownloadFile("$site/assets/sprites/manifest.json", (Join-Path $tmp 'assets/sprites/manifest.json'))
    $man = [IO.File]::ReadAllText((Join-Path $tmp 'assets/sprites/manifest.json'))
    $files = New-Object System.Collections.Generic.List[string]
    foreach ($m in [regex]::Matches($page, '<script src="(src/[A-Za-z0-9_./-]+\.js)')) { [void]$files.Add($m.Groups[1].Value) }
    [void]$files.Add('datasets/anatomy/joints.json')
    [void]$files.Add('assets/sprites/manifest.json')
    foreach ($m in [regex]::Matches($man, 'assets/sprites/[A-Za-z0-9_./-]+')) { [void]$files.Add($m.Value) }
    $files = $files | Sort-Object -Unique
    if ($files.Count -le 10 -or ($files -match '\.\.')) { throw 'The game page did not list its scripts. Try again later.' }
    foreach ($f in $files) {
      $out = Join-Path $tmp $f
      New-Item -ItemType Directory -Force (Split-Path $out) | Out-Null
      $web.DownloadFile("$site/$f", $out)
    }
    # pages that are only on the website open there
    $flow = Join-Path $tmp 'src/start/flow.js'; $t = [IO.File]::ReadAllText($flow)
    foreach ($h in 'presentation/', 'agents/dashboard.html', 'src/serve/motion/viewer.html') { $t = $t.Replace("href=`"$h`"", "href=`"https://imryanli.com/Tennis101/$h`"") }
    [IO.File]::WriteAllText($flow, $t)
    [IO.File]::WriteAllText((Join-Path $tmp 'play.cmd'), "@echo off`r`npowershell -NoProfile -ExecutionPolicy Bypass -File `"%~dp0serve.ps1`"`r`n")
    [IO.File]::WriteAllText((Join-Path $tmp 'serve.ps1'), @'
# A tiny web server for this folder, only reachable from this computer. Ctrl+C or closing the window stops it.
$root = [IO.Path]::GetFullPath($PSScriptRoot)
$port = if ($env:PORT) { [int]$env:PORT } else { 8101 }
for ($tries = 0; ; $tries++) {
  $l = New-Object Net.HttpListener; $l.Prefixes.Add("http://localhost:$port/")
  try { $l.Start(); break } catch { if ($tries -ge 20) { throw }; $port++ }
}
$types = @{ '.html' = 'text/html; charset=utf-8'; '.js' = 'text/javascript; charset=utf-8'; '.json' = 'application/json' }
Write-Host "Tennis101 is running at http://localhost:$port/   (Ctrl+C to stop)"
if (-not $env:NO_OPEN) { Start-Process "http://localhost:$port/" }
try {
  while ($l.IsListening) {
    $wait = $l.GetContextAsync(); while (-not $wait.AsyncWaitHandle.WaitOne(200)) { }
    $c = $wait.GetAwaiter().GetResult()
    try {
      $p = [Uri]::UnescapeDataString($c.Request.Url.AbsolutePath).TrimStart('/'); if (-not $p) { $p = 'index.html' }
      $f = [IO.Path]::GetFullPath((Join-Path $root $p))
      if ($f.StartsWith($root + [IO.Path]::DirectorySeparatorChar) -and (Test-Path $f -PathType Leaf)) {
        $b = [IO.File]::ReadAllBytes($f); $ct = $types[[IO.Path]::GetExtension($f)]
        $c.Response.ContentType = if ($ct) { $ct } else { 'application/octet-stream' }
        $c.Response.ContentLength64 = $b.Length; $c.Response.OutputStream.Write($b, 0, $b.Length)
      } else { $c.Response.StatusCode = 404 }
    } catch { } finally { try { $c.Response.Close() } catch { } }   # the browser closed the connection early
  }
} finally { $l.Close() }
'@)
    New-Item -ItemType File (Join-Path $tmp '.tennis101') | Out-Null
    if (Test-Path $dir) { Remove-Item -Recurse -Force $dir }
    Move-Item $tmp $dir
  } finally { if (Test-Path $tmp) { Remove-Item -Recurse -Force $tmp } }
  Write-Host "Installed in $dir ($($files.Count + 1) files)."
  Write-Host "Play again any time:  $(Join-Path $dir 'play.cmd')"
  if (-not $env:NO_START) { & (Join-Path $dir 'play.cmd') }
}
