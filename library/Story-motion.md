# Story animation dictionaries

[Search story clips](Story-motion.html) · [Dictionary files](Story-motion-files.csv) · [Clip rows](Story-motion-clips.csv) · [Primary clip index](Clip-index.html)

The story000.rpf inventory contains 9,189 ZCD files. The earlier [scenario search](Scenario-links-notes.md) covered 255 of them. We decoded the remaining 8,934 and combined them with the original 255 in this browser. The underlying scenario tables and the primary animation inventory remain separate. Only the 8,934 additional dictionaries contribute new catalog entries.

| Coverage | Count |
| --- | ---: |
| Clip occurrences, including 256 earlier rows | 181,472 |
| Distinct clip IDs | 110,499 |
| Rows passing name, duration and window checks | 144,843 |
| Rows with missing windows | 36,629 |
| Dictionaries with checked and flagged rows | 2,147 |
| Dictionaries with only flagged rows | 417 |
| Dictionaries with only checked rows | 6,625 |

Every clip name reproduces its stored 32-bit ID and every duration field contains a finite nonnegative number. SixNG reports 143,374 missing windows across the flagged rows. The [mixed example](Story-motion.html#000e96b7) has ten checked and ten flagged clips. Flagged rows retain reported values in the CSV for review. The browser withholds their timing. The cause of the missing windows remains open. Neither a successful metadata check nor a missing window establishes whether a clip plays in game.

## Evidence for smallcamperspotsmithridatismguy (e15a8196)

The [recording](Story-motion.html#e428b918) at file ordinal 99680 contains the path segment discoscs3. That name hashes to 0450da8b, the literal at the [table request candidate](Text-calls.html#e15a8196.000342). The [language table](Language-tables.html#9ab599d75296e446) has one key in each locale.

The recording has a single clip, ex_discoscmg_m_00^0. Removing the occurrence suffix gives ex_discoscmg_m_00. That spelling reproduces both the asset ID 10328931058ed165 and model key 6e28fb17 in [a placement](Asset-list.html#10328931058ed165) in layout e15a8196. These two matches suggest an encounter association. The [name review](Name-review.md) confirms the program and layout spellings against their stored identifiers. The runtime path and playback remain unverified.

## Verification

We read story files through ViceRPF and checked uncompressed sizes against the physical archive index. The cache records a SHA-256 digest of each independent file read. SixNG returned dictionary and clip metadata by payload ID. The [scanner](story-motion.cjs) checks the two inventories by file hash, JOAAT, size and parent path. The more complete inventory supplies 547 additional original names. All 9,189 internal dictionary names reproduce both stored identifiers.

Of the 9,189 entries, Resources.sqlite already named 1,738 and the [file name search](File-names.md) matched another 14. The inventory gains 7,437 names after excluding both groups. That includes 234 names previously present in the scenario detail tables but absent from the archive count.

Local verification reads the private cached metadata, checks the physical index and reproduces both exports. Portable verification uses the pinned exports and packaged inventories to check both name hashes, clip IDs, occurrence numbers, timing flags, earlier scenario records, and the script and placement evidence. The reported raw digests require the original files for independent confirmation. The release includes metadata only.
