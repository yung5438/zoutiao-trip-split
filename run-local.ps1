param(
  [ValidateSet("dev", "build", "test", "preview")]
  [string]$Mode = "dev"
)

$ErrorActionPreference = "Stop"
$srcDir = $PSScriptRoot
$buildDir = Join-Path $env:LOCALAPPDATA "tripsplit-aa-build"

New-Item -ItemType Directory -Force -Path $buildDir | Out-Null

# Sync project files (excluding dist and node_modules)
$filesToCopy = @("package.json", "tsconfig.json", "tsconfig.app.json", "tsconfig.node.json", "vite.config.ts", "index.html")
foreach ($f in $filesToCopy) {
  Copy-Item -Force (Join-Path $srcDir $f) (Join-Path $buildDir $f)
}
robocopy (Join-Path $srcDir "src") (Join-Path $buildDir "src") /MIR /NFL /NDL /NJH /NJS | Out-Null
robocopy (Join-Path $srcDir "public") (Join-Path $buildDir "public") /MIR /NFL /NDL /NJH /NJS | Out-Null

Push-Location $buildDir
try {
  if (-not (Test-Path (Join-Path $buildDir "node_modules"))) {
    Write-Host "Installing dependencies in local cache..." -ForegroundColor Cyan
    npm install
  }

  switch ($Mode) {
    "test" { npm test }
    "dev" { npm run dev }
    "preview" { npm run preview }
    "build" {
      npm run build
      robocopy (Join-Path $buildDir "dist") (Join-Path $srcDir "dist") /MIR /NFL /NDL /NJH /NJS | Out-Null
      Write-Host "Build synced to $srcDir\dist" -ForegroundColor Green
    }
  }
} finally {
  Pop-Location
}
