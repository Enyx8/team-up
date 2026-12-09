# Запуск сайта одной командой: PostgreSQL (если есть Docker) + API + Vite.
# Использование из корня репозитория:  .\dev.ps1   или   .\dev.cmd

$ErrorActionPreference = "Stop"
$root = $PSScriptRoot
$python = Join-Path $root "backend\.venv\Scripts\python.exe"
$frontendDir = Join-Path $root "frontend"
$backendDir = Join-Path $root "backend"

if (-not (Test-Path $python)) {
    Write-Error @"
Нет backend\.venv. Один раз создай окружение (uvloop из requirements.txt на Windows не ставится):
  cd backend
  python -m venv .venv
  Get-Content requirements.txt | Where-Object { $_ -notmatch '^uvloop' } | Set-Content "$env:TEMP\requirements-win.txt"
  .\.venv\Scripts\python -m pip install -r "$env:TEMP\requirements-win.txt"
"@
}

Push-Location $root
try {
    # Docker пишет статус в stderr; в PowerShell это выглядит как ошибка и рвёт скрипт.
    cmd /c "docker compose up -d"
    if ($LASTEXITCODE -ne 0) {
        Write-Host "Docker недоступен или БД не поднялась — API всё равно стартует. Если каталог пустой, включи Docker и повтори." -ForegroundColor Yellow
    }
} finally {
    Pop-Location
}

if (-not (Test-Path (Join-Path $frontendDir "node_modules"))) {
    Write-Host "Ставлю npm-зависимости фронтенда..."
    Push-Location $frontendDir
    try {
        npm install
    } finally {
        Pop-Location
    }
}

$backend = Start-Process `
    -FilePath $python `
    -ArgumentList @("-m", "uvicorn", "main:app", "--host", "127.0.0.1", "--port", "8000") `
    -WorkingDirectory $backendDir `
    -NoNewWindow `
    -PassThru

Write-Host "API: http://127.0.0.1:8000/docs"
Write-Host "Сайт: http://localhost:5173/"
Write-Host "Ctrl+C остановит и фронт, и бэк."

try {
    Push-Location $frontendDir
    npm run dev
} finally {
    Pop-Location
    if ($backend -and -not $backend.HasExited) {
        Stop-Process -Id $backend.Id -Force -ErrorAction SilentlyContinue
        Get-CimInstance Win32_Process -Filter "ParentProcessId=$($backend.Id)" -ErrorAction SilentlyContinue |
            ForEach-Object { Stop-Process -Id $_.ProcessId -Force -ErrorAction SilentlyContinue }
    }
}
