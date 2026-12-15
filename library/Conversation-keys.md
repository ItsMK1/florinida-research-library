# Conversation keys and list IDs

[Search the keys](Conversation-keys.html) · [Key evidence](Conversation-keys.csv) · [List evidence](Conversation-lists.csv) · [File inventory](Conversation-files.md)

The four indexes contain 68,695 distinct conversation keys and 741 list IDs. Each key appears once in an index and once in a list. Every list ID maps to the archive's stored JOAAT for the corresponding file. All 738 nonempty lists also have a verified hash match between their ID and the part of the file name before `_convlist`. The remaining three lists are empty. The four index files and three empty lists still lack verified names.

## Candidate labels

| Evidence | Records | Direct script keys |
| --- | ---: | ---: |
| Whole internal label or complete segments | 68,012 | 673 |
| Shorter prefix within a segment | 351 | 8 |
| Single character edit to a prefix | 88 | 2 |
| Manual candidate | 1 | 1 |
| Unresolved | 243 | 0 |
| Total | 68,695 | 684 |

All 68,452 candidates reproduce their stored 32-bit keys in both the local scanner and an independent ViceRPF calculation. A 32-bit key can admit other spellings. The 88 single-edit proposals use an insertion, deletion or substitution. The [manual proposal](Conversation-keys.html#08db9547) combines vocabulary from the same bank list. The spelling carries less evidence than a direct prefix. No candidate establishes in-game playback.

The main catalog adds the 684 keys that also appear as direct script inputs. Use the [dedicated browser](Conversation-keys.html) for every record. Three other direct inputs, 030ebac6, 03636b17 and d271cf43, remain absent from both lists and indexes.

[Follow the conversation records to their line references](Conversation-lines.html) and [compare table rows in 13 locales](Conversation-lines.md).

## Following the evidence

[Key 4972406c](Conversation-keys.html#4972406c) has a candidate label of `ie_secdd_v2_ig2_intro`. The list entry starts at byte 33,536 and the index entry starts at byte 628,640 in a different file. Both point to list 303860ab, which matches the stem `ie_secdd`. The script [f826e688](Conversations.html#4972406c) uses the same list ID in [a request](Text-calls.html#f826e688.015aff) and [a deletion](Text-calls.html#f826e688.0161cc). This is additional evidence about the script's role. Its name remains unknown.

Another previously unexplained text-call input, cb832294, matches the list ID for [con_ptfr](Conversation-files.html#898cdda9808e831f). Neither input matched a language table or row key in the earlier comparison. In total, 106 text-call sites in 25 scripts match 29 list IDs. A match to a list does not identify the individual conversation selected by a call.

## Verification

The [local verifier](conversation-keys.cjs) checks the SHA-256 of each private file and reads the list and index structures independently. It checks 96-byte list entries, 12-byte index entries, 76,889 variants and 180,346 internal label references. Offsets are measured from the beginning of the respective extracted file. The 32-bit field at offset 60 in the list entry matches an English language table ID for 68,693 records. Two records have no match. The field at offset 64 and the third field in the index are retained without assuming their meaning.

The portable verifier checks pinned CSV digests, record counts, file and list links, offset bounds, label hashes, direct script sites, text-call comparisons, browser records and search filters. The package contains derived metadata and excludes raw conversation files and dialogue.
