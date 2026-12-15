# Asset identifiers in script type 2225

Series X 1.0.2.1 · [Browser](Asset-list.html) · [Script list](Script-enums.html#48391b87.2225) · [Entries](Asset-list-entries.csv) · [Names](Asset-list-names.csv) · [Files](Asset-list-files.csv) · [Placements](Asset-list-placements.csv)

[File name evidence](File-names.md) identifies 117 additional values from OpenRage. Sixteen of those values also match placement model keys. The source column distinguishes the two OpenRage lists. The 32-bit list provides the second hash for three of the 117 assets. The archive stores only the 64-bit ID on these files.

## Find an asset

[Position 5510](Asset-list.html#a6e33afd43bec537) carries the 64-bit identifier a6e33afd43bec537. The name prop_am_notes_markings_puzzle_01a reproduces it and also gives the placement model key 63119be6. In the layout linked to unnamed script b1501266, the object has entity key b2c5bb33. The matching file records are levels.rpf ordinal 20504 and pack/core_bvh4/core_bvh4.rpf ordinal 179411. These observations identify a clue about the script. Its exact name remains unknown.

The main library has 2,472 cards for identifiers with placement records. **Unnamed script assets** selects four whose layouts have links to unnamed scripts. The dedicated browser includes every position, even [one with placements but no file match](Asset-list.html#962a4ab7009f98a7). Search by asset hash, name, archive, model key or layout. Position numbers start at zero.

## Coverage and exceptions

The native program 48391b87 stores 36,510 distinct eight-byte values in local type 2225. Exactly 31,900 occur as file hashes in the archive inventory, with 59,119 matching file records. No match was found for 4,610 values. The evidence supports an asset list interpretation. It does not establish the original type name or runtime availability.

| Distinct non-null placement IDs | Present in list | Total |
|---|---:|---:|
| Pedestrians | 951 | 951 |
| Objects | 1,401 | 1,401 |
| Vehicles | 120 | 121 |

Vehicle identifier 01459c7a01b7f751 occurs in three rows of layout 41671dd4 (trunkopenpython), with entity 20e92324 and model de0e74c5. It is absent from the list. The placement export preserves the record with a blank position. Placement totals exclude rows without an asset ID. Matching IDs can occur at multiple locations or in repeated records. Identical placement tuples retain a record count.

## How names were checked

The [builder](asset-list.cjs) uses the indexed program values, archive file inventory, existing verified name table, ViceMenu spawner records and the Kerosene menu and research tables. Every displayed spelling reproduces the stored asset ID using the low 64 bits of MurmurHash3 x64_128 with seed zero on the lowercase name. Of 16,859 matching names, 8,230 also have a matching source JOAAT. The other names have a computed JOAAT for comparison. Multiple sources can share underlying data.

The check mark on a placement means the computed JOAAT also matches its model key. This holds for 2,319 identifiers. An absent file record or name is an open question. No values were inferred for missing rows.

Both verifiers reconstruct the joins from the packaged tables and check all four exports against their pinned digests. The local pipeline also checks the original script records. The name comparisons credit ViceHook and ViceMenu, ACDevkit and the Kerosene contributors. See the library attribution for additional source details.
