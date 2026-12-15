# Story layouts · Series X 1.0.2.1

[Main search](Library.html) · [Layout inventory](Layouts.csv) · [Source records](Story-files.csv) · [Named placements](Named-placements.csv) · [Script lookup browser](Script-lookups.html)

Choose **Recovered layouts** to see the 34 new entries. Search for `clubheli` to find layout `21734ac6`, with 126 character, 129 vehicle and 48 object placements. The main catalog shows candidate script and preset links. Layouts record possible placements. They do not establish which entities appear in a particular playthrough.

## What changed

All 2,309 ZMT files under the final story layout archive now have an entry. The initial import contained 2,275. The 34 absent files all have a final uncompressed chunk after compressed data. No file in the original set has that pattern. This separates the two sets exactly, although the original reader's failure mechanism remains unconfirmed.

| Recovered data | Count |
| --- | ---: |
| Stages | 464 |
| Character placements | 6,818 |
| Vehicle placements | 4,874 |
| Object placements | 1,593 |
| Secondary entities | 59 |
| Waypoints | 9,645 |
| Volumes | 8,085 |
| Spheres | 887 |

The full archive contributes 92,031 character, vehicle and object placements. Of those, 41,121 join to verified character and prop names by both model and asset ID, and 13,941 vehicles join to factory presets. A separate set of 1,452 layout names comes from the credited Kerosene comparison. Their file identities match both stored hashes, and the name following the scriptlayout prefix reproduces the internal layout ID. Thirty of these names apply to recovered records.

[A further 184 layout names](Story-name-matches.csv) bring the named count to 1,636. The other 673 remain unnamed. Search **Layout identifiers** in the library for the [new comparisons](Layout-pairs.md) using both the archive key and internal ID.

## Script evidence

* [Direct candidates](Story-inputs.csv) cover 2,303 layouts. They include 4,518 scalar integer constants and 15 vector components. The lane is zero-based. The 34 newly decoded layouts contribute 200 sites in 31 scripts.
* [Excluded matches](Story-excluded.csv) preserve 22 object type operands and four floating-point bit patterns that matched `0000836a`. They are excluded from the direct counts. The original script sites are retained so readers can check that decision.
* [Placement cross-check](Scenario-cross-check.csv) groups 255,414 constant sites across 846 layouts. The referenced stage, group or entity key must be unique to one layout and role. Of these sites, 253,694 occur in programs that also contain a direct layout ID candidate.
* [Ambiguous sites](Story-ambiguous.csv) preserve 2,883 earlier assignments involving 191 keys that lost uniqueness when the missing layouts were added. The table shows the previous assignment for review. These sites are no longer counted as unique links.

Six layouts lack either kind of script match. They are `442dc11f`, `b90da8d6`, `902b43a0`, `1d78614a`, `e13fe8d2` and `d6fbd44a`. Five of the eight unnamed programs share an ID with a layout. These are different sets. None of those five programs gains a verified spelling from the match.

## Verification

The local scan follows each PSIN root through LRSC and decodes the stage and group lists, six placement classes and two secondary entity slots. It compares the root ID, stage and entity order and positions with separate ViceRPF XML conversions. Every existing layout field agrees at the stored 32-bit floating-point precision. Original records retain their original representation.

The source table includes per-file SHA-256 checksums for decoded files and XML, plus the relative offset and chunk count. A layout source offset is relative to the outer story script archive. The inner archive starts at byte 51,539,968. The portable verifier checks references, source offsets, counts, placement identities, excluded matches, uniqueness and search results. Repeating the binary and XML comparisons requires local files. Game archives, XML and script listings remain private.
