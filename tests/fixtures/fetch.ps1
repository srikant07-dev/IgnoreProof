# Optional external source material. Fetch inert public ignore rules only.
param([string]$Destination = "$PSScriptRoot/../../.tmp/real-ignores")
$ErrorActionPreference = 'Stop'
$root = (New-Item -ItemType Directory -Force $Destination).FullName
$repos = Get-Content -LiteralPath "$PSScriptRoot/repos.txt"
$rows = $repos | ForEach-Object -ThrottleLimit 6 -Parallel {
    $repo = $_
    if ($repo -notmatch '^[a-zA-Z0-9_.-]+/[a-zA-Z0-9_.-]+$') { throw 'Invalid public fixture name' }
    $url = "https://raw.githubusercontent.com/$repo/HEAD/.gitignore"
    $file = "$($repo.Replace('/','_')).txt"
    $dst = Join-Path $using:root $file
    try {
        if (!(Test-Path -LiteralPath $dst)) {
            $response = Invoke-WebRequest $url -TimeoutSec 25 -MaximumRedirection 0 -ErrorAction Stop
            if ($response.StatusCode -ne 200 -or $response.RawContentLength -gt 262144) { return }
            [IO.File]::WriteAllBytes($dst, $response.RawContentStream.ToArray())
        }
        if ((Get-Item -LiteralPath $dst).Length) {
            [pscustomobject]@{ file=$file; sha256=(Get-FileHash -LiteralPath $dst).Hash; url=$url }
        }
    } catch { Write-Warning "$repo unavailable ($($_.Exception.Message))" }
}
$rows | Sort-Object file | Export-Csv "$root/sources.csv" -NoTypeInformation
Write-Output "$($rows.Count) downloaded configurations, $(($rows.sha256 | Sort-Object -Unique).Count) unique."
if (($rows.sha256 | Sort-Object -Unique).Count -lt 50) {throw 'Insufficient distinct .gitignore files.'}
