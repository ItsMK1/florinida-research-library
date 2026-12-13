$ErrorActionPreference = 'Stop'
$base = [IO.Path]::GetFullPath((Join-Path $PSScriptRoot '../Lab/bench/ambient-modelsets'))
$manifest = Get-Content -LiteralPath (Join-Path $base 'sources.json') -Raw | ConvertFrom-Json
$settings = New-Object Xml.XmlReaderSettings
$settings.DtdProcessing = [Xml.DtdProcessing]::Prohibit
$settings.XmlResolver = $null
function Read-Fields($node) {
    $fields = @{}
    foreach ($child in $node.ChildNodes) {
        if ($child.NodeType -ne [Xml.XmlNodeType]::Element) { continue }
        if (-not $child.HasChildNodes -or ($child.ChildNodes.Count -eq 1 -and $child.FirstChild.NodeType -eq [Xml.XmlNodeType]::Text)) {
            $fields[$child.Name] = [pscustomobject]@{value=$child.InnerText; hex=$child.GetAttribute('hex'); null=$child.GetAttribute('null')}
        }
    }
    return $fields
}
$records = New-Object 'System.Collections.Generic.List[object]'
foreach ($source in $manifest.records) {
    $reader = [Xml.XmlReader]::Create((Join-Path $base $source.xml), $settings)
    $doc = New-Object Xml.XmlDocument
    $doc.XmlResolver = $null
    try { $doc.Load($reader) } finally { $reader.Dispose() }
    foreach ($array in $doc.SelectNodes('//*[@n]')) {
        if ([int]$array.GetAttribute('n') -ne $array.SelectNodes('./Item').Count) { throw "Array count mismatch: $($source.path) / $($array.Name)" }
    }
    $array = $doc.DocumentElement.SelectSingleNode('./_0x07A0526C')
    if (-not $array) { throw "Missing set array: $($source.path)" }
    $ordinal = 0
    foreach ($node in $array.SelectNodes('./Item')) {
        $members = New-Object 'System.Collections.Generic.List[object]'
        $memberOrdinal = 0
        foreach ($member in $node.SelectNodes('./_0xB6B16457/Item')) {
            $arrays = @{}
            foreach ($child in $member.SelectNodes('./*[@n]')) { $arrays[$child.Name] = @($child.SelectNodes('./Item') | ForEach-Object { $_.InnerText.Trim() }) }
            $detail = $member.SelectSingleNode('./_0x40B6E5B9')
            $members.Add([pscustomobject]@{ordinal=$memberOrdinal; type=$member.GetAttribute('type'); fields=(Read-Fields $member); arrays=$arrays; detail_type=$detail.GetAttribute('type'); detail_null=$detail.GetAttribute('null'); detail_fields=(Read-Fields $detail); xml=$member.OuterXml})
            $memberOrdinal++
        }
        $records.Add([pscustomobject]@{source=$source.path; kind=$(if ($source.path -like '*ambientped*') {'ped'} else {'weapon'}); ordinal=$ordinal; id=$node.SelectSingleNode('./_0xACEC22BE').InnerText.Trim(); type=$node.GetAttribute('type'); fields=(Read-Fields $node); members=@($members.ToArray()); xml=$node.OuterXml})
        $ordinal++
    }
}
$utf8 = New-Object Text.UTF8Encoding($false)
[IO.File]::WriteAllText((Join-Path $base 'records.json'), (ConvertTo-Json -InputObject @($records.ToArray()) -Depth 14 -Compress), $utf8)
Write-Output "Parsed $($records.Count) ambient model sets; all declared XML array counts match."
