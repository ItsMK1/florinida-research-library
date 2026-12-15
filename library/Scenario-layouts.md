# Scenario layouts

[Point browser](Scenario-layouts.html) · [Source hashes](Scenario-layout-files.csv) · [Layouts](Scenario-layouts.csv) · [Points](Scenario-layout-points.csv) · [Matches](Scenario-layout-matches.csv) · [Script sites](Scenario-layout-sites.csv)

The 25 layout files in data.rpf/data/scenario/layouts contain 3,240 layouts and 10,837 points. A point is addressed by layout ID and zero-based ordinal. The 64-bit point key repeats in the same layout in 197 cases beyond the first occurrence. There are 4,663 different keys overall. The point list lets you select overlapping dots separately.

## Definition checks

The field at byte 8 contains 382 distinct IDs, of which 379 have [local definitions](Scenario-links.html). Of 10,837 points, 10,834 match a definition and 10,086 have at least one dictionary-scoped clip candidate for that scenario. The following three have no matching definition in the current sample.

| Scenario ID | File | Layout and point |
| --- | --- | --- |
| b5a60b27 | custom | [649d5182 · 3](Scenario-layouts.html#649d5182.3) |
| 4841de5f | custom | [56d43885 · 0](Scenario-layouts.html#56d43885.0) |
| 3d7ae70c | services_human | [5ae10876 · 9](Scenario-layouts.html#5ae10876.9) |

The adjacent field at byte 12 is checked separately against the character sets in ambient_model_sets. It matches 302 sets across 5,012 points. A further 354 values are zero. Key 0a7548a2 accounts for 5,462 unmatched points. In 3,091 cases the scenario and nonzero second key also occur together in ambient_points. This is a count of layout points with a matching pair, independent of how many world records contain it.

## Scripts and labels

[Scenario calls](Scenario-calls.md) traces candidates at six handlers and includes four call sites in the two scripts below.

The 746 program listings have 40 scalar constants matching layout IDs and 2,086 matching scenario IDs. The matching layout IDs span 21 layouts. At 0011fc and 001266, unnamed script b1501266 contains a98783f1, a standing cellphone scenario. At 01d211 and 035cd7, ambientobjectiveflowtasks (eb70469c) contains [240964f6](Scenario-layouts.html#17dde815.7) and 0e726ecf. These are scenario matches. They do not establish which layout, if any, the program uses. Labels come from the existing Kerosene comparison where available.

## Reproduction and limits

The local verifier uses ViceRPF in read-only mode and checks each source against the local inventory and pinned SHA-256 records. It checks the PSIN root 005bfcb6, the declared 1,808-byte groups, occupied 112-byte entries and the repeated layout key. Each 12b53255 record occupies 80 bytes. The declared scenario and second key fields are 0b675857 and 5a7d0063. Counts and pointers must stay within the point block and every point must appear once. Empty sources retain their own inventory entries.

The plot shows components one and two of EF33AEF9, with increasing Y upward. Each layout has its own scale. All four components are retained. The library does not establish a world transform, a unit for the fourth value or a runtime actor choice. The reference count is from the array at offset 64. [Scenario groups](Scenario-groups.md) follows all 18,959 references and compares the group keys with member lists.

Portable verification checks the exported tables and database, recomputes the definition, character, world and clip joins, and exercises filters, point selection and script lookups. Private replay also reads the original layout files and SixNG scalar constant listings.
