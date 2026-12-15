# Script enum candidates

Series X 1.0.2.1 · [Browser](Script-enums.html) · [Library](Library.html) · [Lists](Script-enum-lists.csv) · [Member keys](Script-enum-keys.csv) · [Programs](Script-enum-programs.csv)

Explore [matches to story layouts](Enum-layouts.html) including the keys that also occur in script lookup calls. See the [comparison method](Enum-layouts.md).

[Asset identifiers](Asset-list.html) compares all 36,510 values from type 2225 to file hashes and placements. See the [evidence guide](Asset-list.md).

## Comparing lists

The [three-position list](Script-enums.html#48391b87.638) and [four-position list](Script-enums.html#48391b87.1557) share the same three keys in the same order. Their assigned values differ.

| Member key | Candidate | Type 638 | Type 1557 |
|---|---|---:|---:|
| 1d632ba1 | none | absent | 0 |
| c859ef98 | activation | 0 | 1 |
| 7576b16b | maintenance | 1 | 2 |
| 489e8d97 | join | 2 | 4 |

Each spelling reproduces the key with lowercase JOAAT. Single hashes cannot establish original spelling or case. These four candidates cover seven positions. The three other keys occur in [type 3377](Script-enums.html#48391b87.3377) and stay unnamed. The first two type hashes are consistent with adding a Flags suffix to a common base name, but the base name is unknown.

## Search and scope

Search the exact hexadecimal value 80054033 to compare several large tables, or 8000df75e55c8e96 to inspect an eight-byte value. The browser uses integer arithmetic for both signed and unsigned readings. A match alone cannot establish a model, asset or runtime meaning. The two decimal columns give alternative readings of the stored bits.

The main library indexes 722 program summaries. Within them, 27,570 nonempty lists contain 605,352 positions and 93 records have no list. The 27,663 records include 233 lists with repeated values and six types with existing names. Seven unnamed programs account for 153 lists and 1,617 positions. [Program eb70469c](Script-enums.html#eb70469c) alone has 72 lists and 741 positions. Program 57612abc has no record with this marker.

These are script records. The [archive enum browser](Enumerations.html) reads a different format. No automatic name or identity transfer was made.

## Extraction and checks

The [scanner](script-enums.cjs) checks the program ID and SHA-256 of all 746 private script inputs. In each 136-byte record, the 32-bit value at byte 32 selects marker 80000029. Six known types, including [NetworkOwnershipBehaviour](Script-enums.html#48391b87.2795) and [EntityTypeFlags](Script-enums.html#48391b87.3777), provide examples. The interpretation of the remaining records as enums is structural.

The count is at byte 48. The unsigned 16-bit field at byte 112 gives a width of one, two, four or eight bytes. For each nonempty list the pointer at 40 leads to two offsets just before the map referenced at 96. Offsets use the data base at header byte 240. The first offset locates the ordered values. The second is ffffffff for 27,567 lists. In the other three it points immediately after the values to one 32-bit key per position. Every array ends exactly at the two offsets. Empty records have a null pointer.

The compact list export uses space-separated hexadecimal values padded to the stored width. Positions start at zero. Preserve leading zeros and repeated values. Field 108 remains an uninterpreted word. The portable verifier checks pinned exports, program totals, type widths, candidate hashes and browser results. Only the local verifier repeats extraction from private inputs.
