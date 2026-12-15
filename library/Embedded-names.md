# Embedded animation names

[Browse the groups](Embedded-names.html) · [Inspect every file](Embedded-names.csv) · [Coverage](Progress.md)

All 34,051 ZPM and ZAD files in the Series X 1.0.2.1 inventory have an embedded name that matches both stored keys. This pass adds 30,863 previously unnamed archive entries. The other 3,188 keep their existing source classification.

| File type | Original | Prior research | Newly recovered | Total |
| --- | ---: | ---: | ---: | ---: |
| ZPM | 2,699 | 488 | 5,256 | 8,443 |
| ZAD | 0 | 1 | 25,607 | 25,608 |
| Total | 2,699 | 489 | 30,863 | 34,051 |

## Reproduction

The private scan used ViceRPF to read the files from anim, story000 and story000_restofworld. It checked ASCII name candidates against the 32-bit JOAAT and 64-bit file hash. Each file yielded one distinct matching name after lowercasing. Every selected string starts on a 16-byte boundary and ends with a zero byte. A separate ViceRPF calculation confirmed both keys for each name.

The [CSV](Embedded-names.csv) and the `embedded_names` table use archive and ordinal to identify a physical entry. The offset is in bytes from the beginning of the extracted file. The length and SHA-256 describe that file. Original spelling and prior records remain in the source inventories. The local verifier checks the string, terminator, size and digest against the private files. The portable verifier checks the pinned CSV, archive keys, original and prior names, database, groups and browser data. Raw files are excluded.

## Using the groups

The main catalog indexes 8,443 ZPM names and 2,598 ZAD stems. Open a group to inspect individual suffixes and both keys. The dedicated browser also accepts any member's full file hash, including [this unmatched name](Embedded-names.html#b692e408045c6f03).

- 25,602 ZAD files have a stem that exactly matches a story or world dictionary name after removing the final hyphen and digits. Six share the stem `cin@mtl_mont_int_p0l_t01fixme`, which has no exact match in those tables.
- For 22,872 of the matched files, the numeric suffix is at least as large as the dictionary's animation count. The browser preserves the suffix without assigning it to an animation.
- 727 ZPM names also occur in the primary dictionary list. Two occur in the additional story and world lists. These are text matches. Ownership, file semantics and playback remain unverified.
