# Audio file names · Series X 1.0.2.1

[Search all matches](Audio-names.html) · [Download the evidence](Audio-names.csv) · [Archive inventory](Inventory.md)

60,731 distinct candidate names match 60,739 archive entries. Of those entries, 16,680 already have the same name in the archive index and 44,059 acquire a candidate here. The latter represent 44,054 distinct hashes. Original records stay intact.

| Source used first | Matched entries | Previously unnamed |
| --- | ---: | ---: |
| Conversation key labels | 60,395 | 44,008 |
| Prefixes of line labels | 56 | 3 |
| Animation dictionaries | 288 | 48 |
| Total | 60,739 | 44,059 |

## Reproducing the comparison

[The verifier](audio-names.cjs) tests conversation labels first, then full line labels and shorter prefixes cut at underscores. Finally it tries the last segment after @ in each animation dictionary name and shortens that segment at underscores. It records the first source that produced a name. Full line labels added no further matches. The source label identifies the derivation and does not imply playback.

Each lowercase candidate with the .awc extension must match both the stored 64-bit file hash and the stored JOAAT. For a conversation label, the stem must also hash to the conversation key. A separate check with ViceRPF reproduced both file identifiers for all 60,731 names. The portable verifier reconstructs the table from the library databases and compares the CSV, browser data and catalog. Archive and ordinal together identify each entry. Bank is the containing group. The source ID is a dictionary ID for animation matches and a conversation key otherwise.

All 60,213 files across the nine scripted speech banks now have matching names, including 44,000 new matches. The 3,270 files in the separate story000.speech.player.rpf bank still have no names. File matches do not establish the speaker, audio contents or behavior in game. No recordings are included.

## Examples

- [Trace key 4972406c](Audio-names.html#237441230b070bef) to a file name and direct script inputs. The associated script f826e688 remains unnamed.
- [Compare two entries](Audio-names.html#1281552100614879) with the same name and different sizes. One has 451,440 bytes and the other has 16,944.
- [Inspect a line prefix](Audio-names.html#f349710cf5cea1ab) or [follow an animation dictionary](Audio-names.html#ec405d9e9ea0b4d0).

The main library indexes 564 names linked to direct script keys and 51 other newly matched names from line prefixes or dictionaries. The [audio browser](Audio-names.html) and the audio_name_evidence table retain all 60,739 entries.
