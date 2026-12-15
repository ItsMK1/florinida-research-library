# Ambient point sources

[Browse files](Ambient-sources.html) · [File index](Ambient-sources.csv) · [Types by file](Ambient-source-types.csv) · [Points without definitions](Ambient-missing-points.csv)

Each of the 9,466 source keys in ambient_points now resolves to one file under one of 216 nested archives in levels.rpf. These are new links for 478,746 existing rows. The resource index gives names for 7,754 files and retains hashes for 1,712 files.

| Kind | Files | With names | With hashes only | Point records |
| --- | ---: | ---: | ---: | ---: |
| ZMT | 950 | 893 | 57 | 348,667 |
| ZMAP | 6,804 | 5,151 | 1,653 | 93,802 |
| ZTYP | 1,712 | 1,710 | 2 | 36,277 |

## Missing definitions

Of 1,955 point types, 47 have no match among the recorded scenario definitions, including one zero value. The 1,403 affected points span 115 files. [Three unnamed regions](Ambient-sources.html#109b608010) account for all 956 occurrences of e44a84e3, split across 396, 216 and 344 points. Search for e44a84e3 to see all three.

[The spr_ap_11.zmt file](Ambient-sources.html#109ad71010) contains d737badf397ea6f4, the only point with type 0c3f505a. A candidate argument at [billionairefun site 07a358](Scenario-calls.html#7937ee84.07a358) shares the type. The other candidate without a definition, e4aac581, has no match among these points. The match cannot establish which point a script uses.

The three type IDs traced in the two programs also occur in many files. The a98783f1 key in b1501266 appears in 620 files. The keys 240964f6 and 0e726ecf in ambientobjectiveflowtasks (eb70469c) appear in 724 and 73 files respectively. The counts alone cannot establish a script name.

## Verification and limits

The source key stores a hexadecimal payload offset. Add the parent archive offset, the relative entry offset and the 16-byte lead to reproduce it. The local check reads the ViceRPF directory listings, compares them with the earlier world index and checks the scoped file hash, kind, name hash and decoded size in Resources.sqlite. All paths are relative to the game archive.

For this batch, ViceRPF also decoded all 9,466 entries read-only. A separate scan located each little-endian eight-byte point GUID followed by its four-byte scenario type. Each match consumed a different byte position within its file, even when the same pair occurred more than once. All 478,746 rows passed. The private scan records file digests and matched offsets. The local verifier checks the pinned scan against every point. The portable verifier checks the pinned exports, offsets, resource identities, point counts, definition joins, call counts and browser filters.

For 150 files containing 2,425 recorded points, the earlier world index lists just the first of two chunks. [One example](Ambient-sources.html#41b869010) has 2,097,152 indexed bytes and 2,119,728 decoded bytes. Checking all known records against the full file cannot rule out additional records. The browser marks these files. Coordinates may use a local frame, and runtime placement remains unverified.
