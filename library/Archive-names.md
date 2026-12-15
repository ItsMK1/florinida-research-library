# Archive name matches and script review

Series X 1.0.2.1 · 15 December 2026 · [Library](Library.html) · [File matches](Archive-name-matches.csv) · [Unresolved script call sites](Script-review-overlap.csv)

[Asset identifiers](Asset-list.md) checks a 64-bit script list against the archive inventory and records where model names and placements agree.

## File coverage

The original Resources.sqlite listing contains 1,255,039 entries across 22 archives. It supplies 643,935 names. This pass proposes names for 72,768 additional entries, bringing coverage including candidates to 716,703 entries (57.1%). That search left 538,336 entries without a name candidate. The [current inventory](Inventory.md) also counts [route names](Waypoint-names.csv) and [language file matches](Language-tables.md), [supplemental names](File-names.md) and [story dictionary names](Story-motion.md) separately after checking for overlap by archive and ordinal. Separate files can share a single name key.

| Evidence | File entries |
|---|---:|
| Stored 64-bit hash and stored 32-bit JOAAT both agree | 44,684 |
| Stored 64-bit hash agrees, no JOAAT available | 28,084 |
| Total matches | 72,768 |

Select **Archive names** in Library to search 58,346 distinct name keys. Search for `carbonrs_hi` or `71b02bcb59ceff0a`. The CSV preserves each archive and ordinal so matches can be joined to the original files table. The SQL table archive_name_matches in events.sqlite records the same rows. The original archive listing stays unchanged.

[The scanner](archive-names.cjs) compares lowercase names against the low 64 bits of MurmurHash3 x64_128. It requires a second match where the file stores JOAAT and rejects collisions between candidate spellings. A single stored hash supplies less evidence. Neither check establishes what a file does in game.

Candidates include local animation dictionary names, verified program and model names, ViceHook/ViceMenu models, ACDevkit and contributors' [Kerosene Research](https://kerosene.gg/research/database/) and menu lists, and simple numbered, lettered and suffix variants. The source column records the first matching vocabulary. A total of 688 distinct keys were found by varying names. The [latest layout pass](Layout-pairs.md) found 40 matches from the script catalog and 145 from naming patterns. All 185 passed both archive checks and reproduced the internal layout ID. An earlier search tried numbered variants of archive names and matched 11 additional keys across 13 files. Each of those entries has only a 64-bit match. The remaining results link existing names to previously unnamed files. The same key can identify different file formats.

## Script and native overlap

Six programs remain unnamed. The [call-site export](Script-review-overlap.csv) joins their local calls with the 102 native labels still under review. Two unnamed programs each call the same disputed function once. Rank uses total local calls across all programs, breaking ties by hash.

| Native ID | Sites across the build | Sites in unnamed programs |
|---|---:|---:|
| 24e30812cedc0559 | 573 | 2 |

The two remaining sites are 005daa in 28497506 and 006812 in 3696363d. Both involve the [proposed waypoint task](Waypoints.md), ranked second by usage among disputed labels. The [event comparison](Native-call-patterns.md) moved the call at 00e529 in 28497506 into the provisional group. The [signature checks](Native-signatures.md) moved three labels covering 71 earlier sites into the provisional group. Use the program, routine and site columns to look up individual calls. Counts provide leads for review. No label or script name was promoted from these connections. A vocabulary search including the December 14 Kerosene names reproduced the two recently confirmed names but found no further dual-hash matches.

The portable verifier in the release pack recomputes the archive matches, file export, grouped search titles and script review sites using only the two packaged databases. No archive writes or game launch are required.
