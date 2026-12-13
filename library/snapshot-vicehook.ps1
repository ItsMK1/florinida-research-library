$ErrorActionPreference = 'Stop'
$repo = '0x000NULL/vicehook'
$treeText = & gh api "repos/$repo/git/trees/main?recursive=1"
if ($LASTEXITCODE -ne 0) { throw 'Could not read ViceHook tree' }
$tree = ($treeText -join "`n") | ConvertFrom-Json
$root = Join-Path $PSScriptRoot ("../Lab/upstream/vicehook/" + $tree.sha)
[IO.Directory]::CreateDirectory($root) | Out-Null
$utf8 = New-Object Text.UTF8Encoding($false)
$records = @()
$selected = @($tree.tree | Where-Object { $_.type -eq 'blob' -and $_.path -notmatch '^(assets/|template/SDK/|template-lua/tools/|examples/garage/tools/|README.zh-CN.md$)' -and $_.path -notmatch '\.(png|lib)$' })
foreach ($entry in $selected) {
    $target = Join-Path $root $entry.path
    if (Test-Path -LiteralPath $target) {
        $bytes = [IO.File]::ReadAllBytes($target)
    } else {
        $response = & gh api "repos/$repo/git/blobs/$($entry.sha)"
        if ($LASTEXITCODE -ne 0) { throw "Could not read $($entry.path)" }
        $blob = ($response -join "`n") | ConvertFrom-Json
        $bytes = [Convert]::FromBase64String($blob.content)
    }
    $header = [Text.Encoding]::UTF8.GetBytes("blob $($bytes.Length)`0")
    $sha1 = [Security.Cryptography.SHA1]::Create()
    $gitHash = [BitConverter]::ToString($sha1.ComputeHash([byte[]]($header + $bytes))).Replace('-', '').ToLowerInvariant()
    $sha1.Dispose()
    if ($gitHash -ne $entry.sha) { throw "Git blob mismatch: $($entry.path)" }
    [IO.Directory]::CreateDirectory([IO.Path]::GetDirectoryName($target)) | Out-Null
    [IO.File]::WriteAllBytes($target, $bytes)
    $sha256 = [Security.Cryptography.SHA256]::Create()
    $digest = [BitConverter]::ToString($sha256.ComputeHash($bytes)).Replace('-', '').ToLowerInvariant()
    $sha256.Dispose()
    $records += [pscustomobject]@{path=$entry.path; blob=$entry.sha; sha256=$digest; bytes=$bytes.Length; url="https://github.com/$repo/blob/$($tree.sha)/$($entry.path)"}
}
$manifest = [pscustomobject]@{repository=$repo; commit=$tree.sha; fetched_utc=[DateTime]::UtcNow.ToString('o'); files=$records; excluded='Binary artwork and compiled libraries; duplicate template SDK and Lua tool copies; Chinese README. Original upstream code is cached for reference, not executed.'}
[IO.File]::WriteAllText((Join-Path $root 'snapshot.json'), ($manifest | ConvertTo-Json -Depth 8), $utf8)
[IO.File]::WriteAllText((Join-Path $PSScriptRoot 'ViceHook-snapshot.json'), ($manifest | ConvertTo-Json -Depth 8), $utf8)
Write-Output "Verified $($records.Count) ViceHook text files at $($tree.sha)"
