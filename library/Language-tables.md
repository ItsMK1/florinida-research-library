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

## Keys and scripts

The 3,078 differences involve 1,068 distinct keys. Each of the 12 extra entries has the same ID, b4d271a3 in [settings](Language-tables.html#5cc2b01908233324). The ID is absent from the English tables. A separate check of the 746 local script listings found no explicit single 32-bit constant with that ID.

Of the differing keys, 490 have a matching [English key and script literal](Text-keys.md). Forty-one of these occur at 51 sites across three unnamed programs. Search for 4fdf20e8 in the [global table](Language-tables.html#0691181643bace08). The key appears at [26 script sites](Text-keys.html#4fdf20e8), six in eb70469c. The French, Italian, Mexican Spanish, Polish and Russian copies of global lack that key. A matching number does not identify the script or establish a lookup.

Two candidates from the [text call analysis](Text-calls.md) remain open. Neither cb832294 in eb70469c nor 303860ab in f826e688 matches a file ID or row key in the 13 locales. The [discoscs3 table](Language-tables.html#9ab599d75296e446) has the same single row key in every locale.

## Verification and limits

ViceRPF read 39 nested language archives from the local build. For 48 files missing from the bulk extraction, a direct entry read supplied the bytes. The scan verifies all file names by hash and all byte sizes against Resources.sqlite. The local verifier checks the table structure, string block references, terminators, unique key counts and reference record counts. Each English file must match its earlier SHA-256 digest. The inventory stores both the file digest and a digest of sorted eight-digit lowercase keys joined with a single line feed between entries.

The portable check verifies the pinned tables and database records, the 13 files per hash, the byte counts, the digest comparisons, the number of key changes and the script links. The release contains metadata only. A missing key in one table does not show whether a translation is available through another table or a runtime fallback. Matching keys cannot verify the translation itself.
