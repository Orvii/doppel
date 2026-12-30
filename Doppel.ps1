$ErrorActionPreference = "Stop"
Push-Location (Join-Path $PSScriptRoot "src-tauri")
try {
    & cargo run --quiet -- @args
    exit $LASTEXITCODE
} finally {
    Pop-Location
}
