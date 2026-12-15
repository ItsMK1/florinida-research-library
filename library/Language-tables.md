# Language tables

[Browse language tables](Language-tables.html) · [Table inventory](Language-tables.csv) · [Key differences](Language-differences.csv) · [Script matches](Language-key-links.csv)

Each of 13 locales contains 2,347 table files. The scan pairs them by file hash and compares each set of row keys with its American English counterpart. It covers 30,511 files and 7,530,381 indexed rows. Across the 28,164 comparisons with English, 89 files have a different key set. Those differences affect 35 of the 2,347 table identities.

| Locale | Tables with differences | English keys absent | Extra keys |
| --- | ---: | ---: | ---: |
| Brazilian Portuguese | 4 | 61 | 1 |
| Simplified Chinese | 1 | 0 | 1 |
| Traditional Chinese | 8 | 272 | 1 |
| French | 22 | 373 | 1 |
| German | 7 | 236 | 1 |
| Italian | 12 | 722 | 1 |
| Japanese | 2 | 60 | 1 |
| Korean | 7 | 125 | 1 |
| Mexican Spanish | 6 | 117 | 1 |
| Polish | 9 | 232 | 1 |
| Russian | 8 | 690 | 1 |
| Spanish | 3 | 178 | 1 |
| Total | 89 | 3,066 | 12 |

## Candidate table names

[324 new names](Language-names.csv) account for [4,212 files](Language-name-matches.csv). Each name covers 13 localized copies. The 2,347 distinct tables now have 1,126 original names, one earlier [archive match](Archive-names.md), 324 pattern matches, [eight OpenRage matches](File-names.md) and 888 unknown names. Original file records remain unchanged.

The 1,126 original lowercase names reproduce the 32-bit JOAAT table ID and the first 64 bits of MurmurHash3 x64_128 stored for the file. The same comparison holds for every proposed spelling and every copy. Each file must match the archive, ordinal, locale, hash, table ID and size in the inventory. We exclude earlier matches before counting new ones. These checks support the spellings. They cannot recover original capitalization or confirm what the game does with a table.

| Candidate source | Names |
| --- | ---: |
| Append au to a known name | 130 |
| Remove a trailing au | 3 |
| Short stems of up to five characters | 66 |
| Six-character stems | 66 |
| Selected seven-character stems | 3 |
| Fragments from local archive, program and model names | 36 |
| Prefix and name fragment combinations | 20 |

We used recurring prefixes and an optional au ending with [the local name search](script-words.rs), then recalculated both hashes in JavaScript. The suffix meaning is unknown. The name fragments include local evidence and earlier model research credited to Kerosene. Only successful spellings are included.

[Snapmatic](Language-tables.html#5a40a3009664d604) has 17,230 English keys. [Trackid](Language-tables.html#b45c3b6ff744ce46) includes [a key found in scripts](Text-keys.html#00339f40). Across 48 newly identified tables, 407 keys in the script index gained a candidate table name. The eight OpenRage matches identify sources for another 17 keys at 23 script sites. One example is [317d48db](Text-keys.html#317d48db) in [collehunttut](Language-tables.html#27dd738f5d3893d2). There are still 502 keys with an unnamed source. The [call browser](Text-calls.html#0784d728.0757c9) shows candidate names at 65 sites. Neither comparison resolves any of the six unnamed programs.

## Keys and scripts

The 3,078 differences involve 1,068 distinct keys. Each of the 12 extra entries has the same ID, b4d271a3 in [settings](Language-tables.html#5cc2b01908233324). The ID is absent from the English tables. A separate check of the 746 local script listings found no explicit single 32-bit constant with that ID.

Of the differing keys, 490 have a matching [English key and script literal](Text-keys.md). One of these, [a0f6d6a7](Text-keys.html#a0f6d6a7), occurs twice in unnamed program 3696363d. Search for 4fdf20e8 in the [global table](Language-tables.html#0691181643bace08). The key appears at [26 script sites](Text-keys.html#4fdf20e8), six in eb70469c. The French, Italian, Mexican Spanish, Polish and Russian copies of global lack that key. A matching number does not identify the script or establish a lookup.

Two candidates from the [text call analysis](Text-calls.md) remain open. Neither cb832294 in eb70469c nor 303860ab in f826e688 matches a file ID or row key in the 13 locales. The [discoscs3 table](Language-tables.html#9ab599d75296e446) has the same single row key in every locale.

## Verification and limits

ViceRPF read 39 nested language archives from the local build. For 48 files missing from the bulk extraction, a direct entry read supplied the bytes. The scan verifies all file names by hash and all byte sizes against Resources.sqlite. The local verifier checks the table structure, string block references, terminators, unique key counts and reference record counts. Each English file must match its earlier SHA-256 digest. The inventory stores both the file digest and a digest of sorted eight-digit lowercase keys joined with a single line feed between entries.

The portable check verifies the pinned tables and database records, the 13 files per hash, the byte counts, the digest comparisons, the number of key changes and the script links. The release contains metadata only. A missing key in one table does not show whether a translation is available through another table or a runtime fallback. Matching keys cannot verify the translation itself.
