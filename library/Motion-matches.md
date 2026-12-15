# Archive names from animations

[Search the matches](Motion-matches.html) · [Download the evidence](Motion-matches.csv) · [Inventory](Inventory.md)

The animation vocabulary supplies 1,778 candidate names for 3,177 previously unnamed files. The largest group consists of complete names reused across file types. For example, the [cruise ship](Motion-matches.html#a6507be62749aef7) clip name also matches archive records. A [language table name](Motion-matches.html#6fa7db3853936904) appears across 13 locales.

| Source spelling | Distinct names | Files |
| --- | ---: | ---: |
| Complete name | 1,075 | 2,397 |
| Segment between @ separators | 610 | 646 |
| Segment shortened at an underscore | 93 | 134 |
| Total | 1,778 | 3,177 |

## Evidence and limits

The [scanner](motion-matches.cjs) excludes the original names and earlier file matches by archive and ordinal. It tests lowercase candidates against the remaining 64-bit archive identifiers. All 1,208 files with a stored 32-bit JOAAT also agree on that key. For 1,969 files the 64-bit key is the only available check. A separate ViceRPF pass reproduced both computed hashes for every candidate.

The CSV and `motion_name_evidence` table retain the source table, source string, extraction method, file identifiers and archive position. A blank stored JOAAT indicates that the second key was unavailable. The browser groups by the 64-bit identifier. Seven names have files with different levels of evidence, including [this plant name](Motion-matches.html#bc6c503ac5af58f7). They appear in both relevant filters and count once in the name total.

A hash match supports a spelling. It cannot confirm runtime use, a link between a clip and a particular object, or the meaning of a script. Original archive records and earlier name classifications are preserved.
