# ==========================================================
# Gestor de Gastos — Servidor Local en PowerShell (Puerto 8081)
# Guarda todos los datos fisicamente en data\state.json
# ==========================================================

$Port = 8081
$RootDir = Split-Path -Parent $MyInvocation.MyCommand.Path
$DataDir = Join-Path $RootDir "data"
$StateFile = Join-Path $DataDir "state.json"

if (-not (Test-Path $DataDir)) {
  New-Item -ItemType Directory -Path $DataDir -Force | Out-Null
}

$MimeTypes = @{
  ".html" = "text/html; charset=utf-8"
  ".css"  = "text/css; charset=utf-8"
  ".js"   = "application/javascript; charset=utf-8"
  ".json" = "application/json; charset=utf-8"
  ".svg"  = "image/svg+xml"
  ".png"  = "image/png"
  ".ico"  = "image/x-icon"
}

$listener = New-Object System.Net.HttpListener
$listener.Prefixes.Add("http://localhost:$Port/")
$listener.Start()

Write-Host "============================================================" -ForegroundColor Green
Write-Host "  Gestor de Gastos activo en: http://localhost:$Port" -ForegroundColor Green
Write-Host "  Datos guardados en: $StateFile" -ForegroundColor Gray
Write-Host "  No cierres esta ventana mientras uses la app." -ForegroundColor Yellow
Write-Host "============================================================" -ForegroundColor Green

try {
  while ($listener.IsListening) {
    $ctx = $listener.GetContext()
    $req = $ctx.Request
    $res = $ctx.Response

    try {
      $path = $req.Url.AbsolutePath

      # API: Leer estado guardado en el PC
      if ($path -eq "/api/state" -and $req.HttpMethod -eq "GET") {
        $res.ContentType = "application/json; charset=utf-8"
        $res.Headers.Add("Cache-Control", "no-store")
        if (Test-Path $StateFile) {
          $bytes = [System.IO.File]::ReadAllBytes($StateFile)
        } else {
          $bytes = [System.Text.Encoding]::UTF8.GetBytes("{}")
        }
        $res.ContentLength64 = $bytes.Length
        $res.OutputStream.Write($bytes, 0, $bytes.Length)
        $res.Close()
        continue
      }

      # API: Guardar estado en el PC
      if ($path -eq "/api/state" -and $req.HttpMethod -eq "POST") {
        $reader = New-Object System.IO.StreamReader($req.InputStream, [System.Text.Encoding]::UTF8)
        $body = $reader.ReadToEnd()
        $reader.Close()

        # Escribir de forma atomica para evitar corrupcion
        $tmpFile = "$StateFile.tmp"
        [System.IO.File]::WriteAllText($tmpFile, $body, [System.Text.Encoding]::UTF8)
        Move-Item -Path $tmpFile -Destination $StateFile -Force

        $okBytes = [System.Text.Encoding]::UTF8.GetBytes('{"ok":true}')
        $res.ContentType = "application/json; charset=utf-8"
        $res.StatusCode = 200
        $res.ContentLength64 = $okBytes.Length
        $res.OutputStream.Write($okBytes, 0, $okBytes.Length)
        $res.Close()
        continue
      }

      # Archivos estaticos
      if ($path -eq "/" -or [string]::IsNullOrWhiteSpace($path)) {
        $relPath = "index.html"
      } else {
        $relPath = $path.TrimStart("/") -replace "/", "\"
      }

      # Seguridad: impedir salir de la carpeta raiz
      $fullPath = [System.IO.Path]::GetFullPath((Join-Path $RootDir $relPath))
      if (-not $fullPath.StartsWith($RootDir, [System.StringComparison]::OrdinalIgnoreCase) -or -not (Test-Path $fullPath -PathType Leaf)) {
        $res.StatusCode = 404
        $notFound = [System.Text.Encoding]::UTF8.GetBytes("404 Not Found")
        $res.OutputStream.Write($notFound, 0, $notFound.Length)
        $res.Close()
        continue
      }

      $ext = [System.IO.Path]::GetExtension($fullPath).ToLower()
      $res.ContentType = if ($MimeTypes.ContainsKey($ext)) { $MimeTypes[$ext] } else { "application/octet-stream" }
      if ($ext -in @(".html", ".js", ".css", ".json")) {
        $res.Headers.Add("Cache-Control", "no-cache")
      }

      $fileBytes = [System.IO.File]::ReadAllBytes($fullPath)
      $res.StatusCode = 200
      $res.ContentLength64 = $fileBytes.Length
      $res.OutputStream.Write($fileBytes, 0, $fileBytes.Length)
      $res.Close()
    } catch {
      try {
        $res.StatusCode = 500
        $res.Close()
      } catch {}
    }
  }
} finally {
  $listener.Stop()
  $listener.Close()
}
