# Persistent characters in story layouts

Series X 1.0.2.1 · [Character browser](Persistent-characters.html) · [Script lookups](Script-lookups.html) · [Main library](Library.html)

## Things to try

- Choose **Ambient task link**. Two calls in routine **bc98** of **eb70469c** use the key **4bdc9720**. Layout **4928d7aa** associates this entity with **072b3ff4**, a candidate for **player_jason**. The profile links to **d058819f**, a candidate for **player_lucia**. The second profile points back. These are the only two records with a nonempty **66E8D0A0** list. The [script hash checks](Name-review.md) confirm the name ambientobjectiveflowtasks.
- Choose **Five possible characters**. Key **2132217d** in **a29b7e66** has 18 calls and five profiles across five layouts. Follow a script link to compare them. Two more groups in **fe9e9cd7** vary by layout. The data cannot select a runtime profile.
- Filter by **Unmatched model set**. Two profiles reference **67b1649b** and one references **102203e6**. Another 37 profiles carry a zero value. The other 3,649 map to known pedestrian model sets.

## Evidence

The [reader](persistent-characters.cjs) checks the raw profile table in **data.rpf/data/ai/persistentcharacters.zmt** against a separate ViceRPF XML conversion. Each 408-byte record of type **691F01D2** has a distinct **ACEC22BE** ID. The [profile export](Persistent-characters.csv) retains the zero-based row, the probable pedestrian set **456205F8**, additional fields under their converter tags, linked IDs and any converter symbol. Wide values use numeric little-endian interpretation. The export covers selected fields. Meaning remains open for the numbered fields.

The [position export](Persistent-placements.csv) covers 6,861 records in 462 of 2,309 indexed layouts. Array **4FA0F5EB** at root offset 0xe8 holds stages. Each 64-byte entry under **063FA3F2** repeats its entity key at offsets 0 and 48. Field **E0DEF2BC** at offset 52 gives the profile ID. All 211 distinct referenced profiles exist and have pedestrian sets. The export retains field **3B325F58** without guessing its meaning. Columns x, y, z and rx, ry, rz preserve the first three components of the two stored vectors. The scanner checks both full vectors against the XML. Stages and possible positions can repeat. Counts do not imply simultaneous spawns.

The [name evidence](Persistent-candidates.csv) records 261 distinct spelling matches across profile IDs, set IDs and member keys. The reader rehashes ViceRPF symbols and terms from the Kerosene pedestrian snapshot by ACDevkit and the Kerosene contributors. For story player labels it tries the given name with and without the player_ prefix. For cs_ model keys it tests the stem, joined stem and first token of at least three characters. **160 profile IDs** have a candidate spelling, including 106 used in the layout records. A single 32-bit hash can collide. The names remain suggestions even when a linked model member also has a plausible name.

## Joining the data

Use the [script links](Persistent-links.csv) with [lookup keys](Lookup-keys.csv) on program, rva and entity = key_id. Each of 1,095 links represents a group and layout. The links involve 282 programs and 162 profiles. Count each group once when totaling sites.

| Lookup type | Groups | Sites |
|---|---:|---:|
| PERSCHAR | 521 | 21,694 |
| ENTITY | 475 | 19,332 |
| VEHICLE, role differs | 3 | 3 |
| Total | 999 | 41,029 |

The first two rows give 996 compatible groups. The last three calls remain flagged. [Program and layout pairs](Layout-pairs.md) and [literal call sites](Script-lookups.md) provide static evidence only. Preserve the IDs as text, including leading zeros. In events.sqlite use persistent_characters, persistent_placements, persistent_candidates and persistent_links. The portable verifier checks source identity, pinned export digests, model links, candidates, browser data and filters. Local verification also rereads both private representations. No archive edits are required.
