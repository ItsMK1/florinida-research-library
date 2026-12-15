# Text keys in scripts

[Browse the keys](Text-keys.html) · [Constant sites](Text-key-sites.csv) · [File matches](Text-key-files.csv) · [Source tables](Text-key-sources.csv)

Of 1,554,728 scalar constants in 746 programs, 57,846 have the same 32-bit value as an English text key. These matches cover 19,817 keys in 680 programs, drawn from 542 of the 2,347 text tables. A key may also be used as another kind of identifier. The browser shows where each number occurs and the next listed operation. The release contains metadata only.

[Text calls](Text-calls.md) follows constructed keys through eleven selected functions, with separate columns for table and row matches.

## Unnamed scripts

All eight unnamed scripts have matches. Together they account for 629 sites and 360 distinct keys. The three largest groups belong to eb70469c (432 sites), 97b68a88 (125) and 28497506 (52).

- [2b180578](Text-keys.html#2b180578) occurs at 00023c in 57612abc. The earlier [layout comparison](Layout-pairs.md) linked it to Fleeca at Ocean Beach. It also occurs in airportheistdrone, story000 and robberbankjob. A single key cannot establish the program name.
- [2c3e4deb](Text-keys.html#2c3e4deb) in 28497506 matches a row in ie_dlsup. [2de61fa9](Text-keys.html#2de61fa9) in 97b68a88 matches a row in ie_tcanm. These are row keys within the tables referenced in the earlier [script clues](Script-clues.csv).

[Language tables](Language-tables.md) compares key sets across 13 locales. Of the differing keys, 490 match script constants in this index.

## Ambiguity and native calls

There are 19,821 key-to-file matches. Four keys occur in two tables each. Both sources are retained for [22216576](Text-keys.html#22216576), [10bb1e17](Text-keys.html#10bb1e17), [2a74597b](Text-keys.html#2a74597b) and [8885c892](Text-keys.html#8885c892). In the scalar scan, 18,119 keys occur in one program and 1,698 occur in several.

A native immediately follows 759 matching sites across 120 keys. [f9cbfff2](Text-keys.html#f9cbfff2) is the only such key with a disputed native among its next instructions. At 01fc19 in murderisland the constant precedes [81f5674876e7fb8d](Native-paths.html#81f5674876e7fb8d) at 01fc1f. The handler takes 15 input cells and returns two. In gamemodes the same key appears at 15e32d before a different native. Adjacency does not prove what either handler does with the value. The signature warning remains open.

## Verification

The local replay validates the source file sizes against Resources.sqlite and records a SHA-256 digest for each table. The reader follows the table index and checks the referenced string blocks and terminators. It finds 579,495 indexed entries with 579,458 distinct keys. It checks all 746 script body digests, constant instruction positions, byte mappings, and the following instruction addresses in the SixNG listings. Only explicit single 32-bit constants enter this scan. Packed values, computed IDs and runtime text selection are outside its scope.

The portable checks compare pinned exports and database rows, reconstruct all key-to-file and program associations, and check adjacent native calls against routine_calls. The browser shows all matching programs and paginates sites within a key. Search by script, key, file hash, table name, address or native ID. Addresses are hexadecimal.
