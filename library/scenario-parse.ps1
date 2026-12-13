$ErrorActionPreference = 'Stop'
$base = [IO.Path]::GetFullPath((Join-Path $PSScriptRoot '../Lab/bench/scenario-chain'))
$manifest = Get-Content -LiteralPath (Join-Path $base 'sources.json') -Raw | ConvertFrom-Json
$settings = New-Object Xml.XmlReaderSettings
$settings.DtdProcessing = [Xml.DtdProcessing]::Prohibit
$settings.XmlResolver = $null
$records = @()
foreach ($source in $manifest.records) {
    $reader = [Xml.XmlReader]::Create((Join-Path $base $source.xml), $settings)
    $doc = New-Object Xml.XmlDocument
    $doc.XmlResolver = $null
    try { $doc.Load($reader) } finally { $reader.Dispose() }
    $arrayName = if ($source.kind -eq 'info') { '_0xE1024072' } else { '_0x61E6069A' }
    $array = $doc.DocumentElement.SelectSingleNode('./' + $arrayName)
    if (-not $array) { throw "Missing root record array: $($source.path)" }
    $nodes = $array.SelectNodes('./Item')
    if ($array.HasAttribute('n') -and [int]$array.GetAttribute('n') -ne $nodes.Count) { throw "Root array count differs: $($source.path)" }
    $ordinal = 0
    foreach ($node in $nodes) {
        $name = $node.SelectSingleNode('./_0xACEC22BE')
        if (-not $name) { throw "Missing ID: $($source.path)" }
        $referenceNodes = if ($source.kind -eq 'info') { $node.SelectNodes('./_0x61E6069A/_0x61E6069A/Item') } else { $node.SelectNodes('./_0xB896F253/Item') }
        $references = @($referenceNodes | ForEach-Object { $_.InnerText.Trim() })
        $fields = @{}
        foreach ($child in $node.ChildNodes) {
            if ($child.NodeType -ne [Xml.XmlNodeType]::Element) { continue }
            if (-not $child.HasChildNodes -or ($child.ChildNodes.Count -eq 1 -and $child.FirstChild.NodeType -eq [Xml.XmlNodeType]::Text)) { $fields[$child.Name] = $child.InnerText }
        }
        $records += [pscustomobject]@{kind=$source.kind; source=$source.path; family=$source.family; ordinal=$ordinal; type=$node.GetAttribute('type'); id=$name.InnerText.Trim(); references=$references; scalar_fields=$fields; xml=$node.OuterXml}
        $ordinal++
    }
    if ($nodes.Count -eq 0) { Write-Output "Empty root record array: $($source.path)" }
}
$utf8 = New-Object Text.UTF8Encoding($false)
[IO.File]::WriteAllText((Join-Path $base 'records.json'), ($records | ConvertTo-Json -Depth 10 -Compress), $utf8)
Write-Output "Parsed $($records.Count) typed scenario/conditional records with XML external entities disabled."
