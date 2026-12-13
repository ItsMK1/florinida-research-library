$ErrorActionPreference = 'Stop'
$repo = 'ACDevkit/Kerosene'
$ref = 'v0.11.0-alpha'
$rawTree = & gh api "repos/$repo/git/trees/$($ref)?recursive=1"
if ($LASTEXITCODE -ne 0) { throw 'Cannot read Kerosene tree' }
$tree = ($rawTree -join "`n") | ConvertFrom-Json
$root = Join-Path $PSScriptRoot ("../Lab/upstream/kerosene/" + $tree.sha)
[IO.Directory]::CreateDirectory($root) | Out-Null
$selected = @($tree.tree | Where-Object { $_.type -eq 'blob' -and ($_.path -match '^src/.*\.(cpp|h|inc|md)$' -or $_.path -match '^research/.*/NOTES\.md$' -or $_.path -match '^(LICENSE|README\.md|release/THIRD-PARTY\.txt|sdk/vicehook/LICENSE|data/(locations|peds|scenarios|vehicles|weapons)\.txt|data/locales/en-US\.ini|tools/animal_models\.txt)$' -or $_.path -match '(LICENSE|NOTICE).*\.(md|txt)$') })
$records = @()
foreach ($entry in $selected) {
    $target = Join-Path $root $entry.path
    if (Test-Path -LiteralPath $target) { $bytes = [IO.File]::ReadAllBytes($target) }
    else {
        $raw = & gh api "repos/$repo/git/blobs/$($entry.sha)"
        if ($LASTEXITCODE -ne 0) { throw "Cannot fetch $($entry.path)" }
        $blob = ($raw -join "`n") | ConvertFrom-Json
        $bytes = [Convert]::FromBase64String($blob.content)
    }
    $header = [Text.Encoding]::UTF8.GetBytes("blob $($bytes.Length)`0")
    $sha1 = [Security.Cryptography.SHA1]::Create()
    $actual = [BitConverter]::ToString($sha1.ComputeHash([byte[]]($header + $bytes))).Replace('-', '').ToLowerInvariant()
    $sha1.Dispose()
    if ($actual -ne $entry.sha) { throw "Blob mismatch: $($entry.path)" }
    [IO.Directory]::CreateDirectory([IO.Path]::GetDirectoryName($target)) | Out-Null
    [IO.File]::WriteAllBytes($target, $bytes)
    $sha256 = [Security.Cryptography.SHA256]::Create()
    $digest = [BitConverter]::ToString($sha256.ComputeHash($bytes)).Replace('-', '').ToLowerInvariant()
    $sha256.Dispose()
    $records += [pscustomobject]@{path=$entry.path; blob=$entry.sha; sha256=$digest; bytes=$bytes.Length; url="https://github.com/$repo/blob/$($tree.sha)/$($entry.path)"}
}
$utf8 = New-Object Text.UTF8Encoding($false)
$manifest = [pscustomobject]@{repository=$repo; ref=$ref; commit=$tree.sha; fetched_utc=[DateTime]::UtcNow.ToString('o'); files=$records; scope='Source catalogs, menu implementations, English labels, research and licences. No compiled plugin, artwork, personal settings or saved state.'}
$json = $manifest | ConvertTo-Json -Depth 8
[IO.File]::WriteAllText((Join-Path $root 'snapshot.json'), $json, $utf8)
[IO.File]::WriteAllText((Join-Path $PSScriptRoot 'Kerosene-snapshot.json'), $json, $utf8)
Write-Output "Verified $($records.Count) Kerosene text files at $($tree.sha)"
