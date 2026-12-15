# Seven additional story layout fields

Series X 1.0.2.1 · [Stage browser](Stage-records.html) · [Script lookups](Script-lookups.html) · [Library](Library.html)

**15,487 records** in 775 layouts form 5,254 groups. A group has a layout ID, a decimal field offset and an entity key. The browser retains stage and item order within each group. One script can mention several layouts. A matching key alone cannot identify the active stage.

## Follow a task script

- Choose **Grocery delivery**. In routine **bc98** of **ambientobjectiveflowtasks** (eb70469c), site **00bcc7** supplies a literal equal to entity **96d0ef1f** in field 544 of layout **4928d7aa** (keysgroceriesdeliver). The next instruction at **00bccd** calls native **3e87dbfd88373c07**. Another key, **17693b73**, occurs at **00bcf7** in the same routine, which also contains the [persistent character lookup](Persistent-characters.md). The program has 27 matches across 21 keys in four routines.
- Clear the filter and search **e15a8196** (smallcamperspotsmithridatismguy). Its routine **17b6** compares the values **b3959cbc** and **e4f12a8e**. Both keys occur in field 544 of layout **e15a8196**. There are three literal occurrences and six stage records. The name comes from [independent hash checks](Name-review.md).
- Choose **Placed entity calls**. All 1,687 matched sites followed by native **3e87dbfd88373c07** involve field 544. These calls span 175 programs, out of 1,993 total call sites in 235 programs for this native. Its existing placed-entity label remains provisional.
- Choose **77 points** for a group with several point lists. The stage and item columns distinguish lists. Each index starts at zero. The browser rounds coordinates to three decimals and the CSV preserves the source float values.

## Source fields

The [reader](stage-records.cjs) reopens the 2,309 pinned binary layouts and the corresponding ViceRPF XML conversions. It checks array lengths, keys, vectors, selected scalar fields and the order of nested points. The first three vector components are exported. Hexadecimal identifiers should be imported as text. The root offsets and record sizes below are decimal bytes.

| Offset | XML field | Bytes | Records | Selected values |
|---:|---|---:|---:|---|
| 376 | AC540A7D | 208 | 1,530 | Position, BB6AF9A2 |
| 400 | 8D959746 | 64 | 6,164 | Position, FB90EB83 asset, BB6AF9A2, three flags |
| 424 | 920043B6 | 96 | 134 | Position, rotation, 0AEB2D86 and 15B4F860 |
| 448 | 67D3633B | 96 | 1,034 | Position, rotation, 0AEB2D86 and 15B4F860 |
| 520 | 766B7764 | 16 | 79 | CA5CB60F, B442A806 and flag 8AE1C993 |
| 544 | 9E77E524 | 48 | 5,566 | D8CBE729 in stored byte order, position |
| 592 | FEFE4DED | 40 | 980 | 7,085 points through list 8E8BB28D |

In [stage_records](Stage-records.csv), tagged_value and second_value follow the order of the numbered fields for 424, 448 and 520. Field 544 uses tagged_value for the 16-byte value. Field 400 flags are 43488777, 188DA581 and B420D9B3 in order. Numeric asset IDs are read as little-endian integers. Meanings of the numbered fields remain open. The [stage_points](Stage-points.csv) export joins by layout, slot, stage_index and item_index. Each point was read through its own pointer to type **09F64FBC**.

Of 969 distinct field 400 assets, 967 occur in the archive inventory. The [stage_assets](Stage-assets.csv) export has 885 candidate prop names covering 5,845 records. Each comes from [archive name research](Archive-names.md) and passes a fresh 64-bit hash comparison. Another 319 records lack a name, including 27 records with no asset match. No spelling is inferred from coordinates.

## Script evidence and counting

The [stage_literals](Stage-literals.csv) export checks scalar **02e** and four-lane **032** constants in SixNG listings against the entity keys of [linked layouts](Layout-pairs.md). Count program, routine, literal_site and lane once to get 3,119 distinct occurrences from 4,580 layout links. In 2,124 cases the following instruction is a native call. The reader checks encoded addresses and cell counts against routine_calls. Only 2,105 are scalar literals before a single-input native. Ten two-input and nine zero-input calls show adjacency only. No explicit incoming branch was found at the following instruction. A partial switch listing can hide additional paths. The scan cannot prove runtime behavior.

The [lookup_comparisons](Lookup-comparisons.csv) export supplements the original [lookup index](Script-lookups.md). Of 215 groups without a match there, 19 keys match these new fields and 24 match a [profile ID](Persistent-characters.md) directly. Seven of the latter groups have placements of that profile under **different** entity keys in linked layouts. Count each program, rva and key_id once. The original statuses remain intact.

Local verification repeats both decoders and the listing scan. Portable verification checks pinned exports and reconstructs the asset, native, profile and browser links from the shipped tables. Private inputs stay outside the release.
