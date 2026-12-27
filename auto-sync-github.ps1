<#
.SYNOPSIS
    Watches this project folder and automatically commits & pushes edits to GitHub.
.USAGE
    .\auto-sync-github.ps1
    .\auto-sync-github.ps1 -RepoUrl "https://github.com/USERNAME/REPO.git"
    .\auto-sync-github.ps1 -DebounceSeconds 8
.NOTES
    Press Ctrl+C to stop watching.
    Skips pushes if obvious secret patterns (e.g. ghp_, github_pat_) appear in staged diffs.
#>
param(
    [string]$RepoUrl = "",
    [int]$DebounceSeconds = 5,
    [string]$Branch = "main"
)

$ErrorActionPreference = "Continue"
$RepoPath = Split-Path -Parent $MyInvocation.MyCommand.Path
Set-Location $RepoPath

if (-not (Get-Command git -ErrorAction SilentlyContinue)) {
    Write-Host "[ERROR] git is not installed or not in PATH." -ForegroundColor Red
    exit 1
}

if (-not (Test-Path (Join-Path $RepoPath ".git"))) {
    Write-Host "[INIT] Initializing git repository on branch '$Branch'..." -ForegroundColor Cyan
    git init -b $Branch | Out-Host
}

if ($RepoUrl) {
    $existing = git remote get-url origin 2>$null
    if ($LASTEXITCODE -eq 0 -and $existing) {
        git remote set-url origin $RepoUrl
        Write-Host "[REMOTE] Updated origin -> $RepoUrl" -ForegroundColor Cyan
    } else {
        git remote add origin $RepoUrl
        Write-Host "[REMOTE] Added origin -> $RepoUrl" -ForegroundColor Cyan
    }
}

$SecretRegex = 'ghp_[A-Za-z0-9]{20,}|github_pat_[A-Za-z0-9_]{20,}|AKIA[0-9A-Z]{16}|-----BEGIN [A-Z ]*PRIVATE KEY-----'

function Invoke-GitSync {
    $status = git status --porcelain
    if (-not $status) { return }

    Write-Host "`n[SYNC] $(Get-Date -Format 'HH:mm:ss') Changes detected:" -ForegroundColor Yellow
    $status | ForEach-Object { Write-Host "  $_" -ForegroundColor DarkGray }

    git add -A

    $staged = git diff --cached --name-only
    if (-not $staged) { return }

    # Block obvious secrets before committing
    $diffText = (git diff --cached -U0) -join "`n"
    if ($diffText -match $SecretRegex) {
        Write-Host "[BLOCKED] Potential secret/token detected in staged changes! Auto-commit aborted." -ForegroundColor Red
        Write-Host "          Remove the secret, then run: git reset" -ForegroundColor Red
        git reset | Out-Null
        return
    }

    $fileCount = ($staged | Measure-Object).Count
    $sample = ($staged | Select-Object -First 3) -join ", "
    if ($fileCount -gt 3) { $sample += " (+$($fileCount - 3) more)" }
    $msg = "Auto-sync: update $sample ($(Get-Date -Format 'yyyy-MM-dd HH:mm'))"

    git commit -m $msg | Out-Host
    if ($LASTEXITCODE -ne 0) {
        Write-Host "[ERROR] git commit failed." -ForegroundColor Red
        return
    }

    $origin = git remote get-url origin 2>$null
    if ($LASTEXITCODE -ne 0 -or -not $origin) {
        Write-Host "[LOCAL ONLY] Committed locally. No 'origin' remote set yet." -ForegroundColor DarkYellow
        Write-Host "             Connect with: .\auto-sync-github.ps1 -RepoUrl 'https://github.com/USER/REPO.git'" -ForegroundColor DarkYellow
        return
    }

    Write-Host "[PUSH] Pushing to origin ($Branch)..." -ForegroundColor Cyan
    git push -u origin $Branch | Out-Host
    if ($LASTEXITCODE -eq 0) {
        Write-Host "[OK] Synced to GitHub at $(Get-Date -Format 'HH:mm:ss')." -ForegroundColor Green
    } else {
        Write-Host "[WARN] Push failed (check 'gh auth status' or internet connection). Commit kept locally." -ForegroundColor Red
    }
}

Write-Host "=====================================================" -ForegroundColor Cyan
Write-Host " Auto-Sync GitHub Watcher running" -ForegroundColor Cyan
Write-Host " Folder   : $RepoPath" -ForegroundColor Gray
Write-Host " Debounce : ${DebounceSeconds}s after last change" -ForegroundColor Gray
$curOrigin = git remote get-url origin 2>$null
Write-Host " Remote   : $(if ($curOrigin) { $curOrigin } else { '(not set yet)' })" -ForegroundColor Gray
Write-Host " Press Ctrl+C to stop." -ForegroundColor Gray
Write-Host "=====================================================" -ForegroundColor Cyan

# Run once on startup if there are already uncommitted edits
Invoke-GitSync

$lastSnapshot = ""
$pendingSince = $null

try {
    while ($true) {
        Start-Sleep -Seconds 2
        $snapshot = (git status --porcelain) -join "`n"
        if ($snapshot) {
            if ($snapshot -ne $lastSnapshot) {
                $lastSnapshot = $snapshot
                $pendingSince = Get-Date
            } elseif ($pendingSince -and ((Get-Date) - $pendingSince).TotalSeconds -ge $DebounceSeconds) {
                Invoke-GitSync
                $lastSnapshot = ""
                $pendingSince = $null
            }
        } else {
            $lastSnapshot = ""
            $pendingSince = $null
        }
    }
} finally {
    Write-Host "`n[STOPPED] Auto-sync watcher stopped." -ForegroundColor Gray
}
