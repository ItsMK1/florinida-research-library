# Conversation files

[Browse files](Conversation-files.html) · [Source inventory](Conversation-files.csv) · [Key offsets](Conversation-occurrences.csv) · [Language table matches](Conversation-table-names.csv)

The Series X 1.0.2.1 inventory contains 745 ZMT files under the four conversation archives. Candidate names are available for 738 lists, including 736 additions and two names present in the original inventory. The same scan supplied 45 new table names across 13 locales, covering another 585 files.

The [structural comparison](Conversation-keys.md) identifies the seven unnamed files as four indexes and three empty lists. [Search 68,695 conversation records](Conversation-keys.html).

## Following a script key

[Script f826e688](Conversations.html#4972406c) supplies the key 4972406c at 16 call sites. The value occurs at offsets 16,240, 33,536 and 33,592 in [ie_secdd_convlist](Conversation-files.html#c4c70031b43a84f0). The code ie_secdd also appears in [a story dictionary](Story-motion.html#36e44ebc). The script name remains unresolved.

Of 687 distinct direct keys from 1,459 sites, 684 match one named list each. Those matches span 1,451 sites in 136 scripts and 132 named lists. Three keys have no file match, [030ebac6](Conversations.html#030ebac6), [03636b17](Conversations.html#03636b17) and [d271cf43](Conversations.html#d271cf43). Searches in the file browser include script IDs, keys, file hashes and language table names.

## Verification and limitations

ViceRPF read each file from the local build. The [scanner](conversation-files.cjs) checks sizes and section boundaries. It derives candidate prefixes from internal labels at underscore boundaries, also testing forms without a trailing `au`. Each list name must match its own file's stored JOAAT and 64-bit identifier after appending `_convlist`. The language table candidates also match both stored identifiers. A second calculation using ViceRPF checked all 783 distinct names. The original records remain intact.

All 738 named files have a 1,208-byte LSCH section. The four files with a 440-byte section and three with a 504-byte section remain unnamed. The scanner compares the script keys with aligned, little-endian 32-bit values inside the PSIN section. The evidence table records absolute byte offsets within the extracted files. It includes 1,970 occurrences in named lists and 684 additional occurrences in two unnamed files. These matches alone cannot establish field semantics or in-game playback.

The local verifier replays the scan from private files. The portable verifier checks the pinned metadata, file identities, sizes, stored keys, offset ranges, script links and browser results. The package excludes source files and dialogue.
