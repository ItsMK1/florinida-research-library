# Enumeration lookup · Series X 1.0.2.1

[Open the lookup](Enumerations.html) · [Member rows](Enum-members.csv) · [Definition sources](Enum-sources.csv) · [File checksums](Enum-inventory.csv) · [Call sites](Enum-calls.csv)

[Script enums](Script-enums.md) covers a separate collection embedded in script type records. Names and identifiers do not automatically carry over between formats.

## Compare a member

Choose **Compare versions** in the lookup. Member `54095694` appears under enumeration `ce566a0f` with hexadecimal value `37` in definition `1b533565` and `36` in definition `1c7c64a8`. Click the count in the Sources column to see which archive entries carry each definition. Use the archive name and ordinal together to look up the file in Resources.sqlite.

A definition ID combines the first two 32-bit words of the local LENM header, separated by a dot. The second word distinguishes definitions in this snapshot. It does not tell us which version is newer or which one would be used at runtime. The member IDs are numeric and original spellings remain unverified.

## Counts and scope

* The archive inventory contains 48,612 ZMT entries. The private scan checked 29,266 files, including the 6,993 levels entries listed without a virtual resource size. The other 19,346 levels entries remain outside this pass.
* 18,729 files use the PSIN layout with a LENM section. The inventory retains all of them, including 6,385 with no definitions. The scan excluded 62 legacy PMAP files, 1,493 RBF0 files and 8,982 entries with a zero first word. These exclusions say nothing about the presence of equivalent metadata in other layouts.
* 54,817 definition references across 12,344 files reproduce 827,790 member occurrences. Grouping only identical definitions leaves 1,913 definitions, each indexed once in the main catalog. Their 33,900 rows represent 30,054 distinct pairs of enumeration ID and member ID.
* Of 1,884 enumeration IDs, 25 have multiple versions. Across 11 of them, 1,889 members have different values in different versions. The other 14 have no observed disagreement for members present in both versions. A separate **Shared values** filter shows values with multiple member IDs in a single definition.
* The browser keeps both halves of each value. Searching for `ffffffffffffffff` returns 119 rows. Searching for `00000000ffffffff` returns one other row. Preserve leading zeros and import hexadecimal columns as text.

## Cross-references

Search for `action key` to find the 700 values in enumeration `e04a1d44` that match the 709 action keys from the [player action research](Interactions.md). Its source is a camera metadata file. The enumeration lists possible values. Its presence does not establish that the camera code uses every action.

Choose **Script leads** and search for `eb70469c` to inspect ambientobjectiveflowtasks. Across 434 scripts, 4,340 call sites have a preceding literal matching one enumeration ID in the scan. They include three calls in unnamed programs and 21 to a disputed native at publication. The call table includes 32 native functions and 13 enumeration IDs. Rows can overlap the player action study. No script name or native label changed from these numeric comparisons.

The scanner checks the immediate 32-bit constant before a native call with at least one argument. It skips direct jump targets, small values, powers of two, the top 65,536 unsigned values and literals seen in multiple enumeration families. It compares the low 32 bits only for this step. It cannot determine the argument type, selected definition or runtime value.

## Verification

The private scan reads decoded metadata from local caches. It verifies the PSIN section order and boundaries, 24-byte LENM headers, member counts and 16-byte member records. Copies with the same two header words must agree on ordered member IDs and full values. Archive paths, parent archive identities and sizes disambiguate repeated filenames.

The portable verifier checks the archive joins, member order, source slots, script sites, search titles, browser comparison and all four CSV exports against the two databases. Repeating the underlying file and instruction scans requires the private inputs. No raw metadata, scripts or game archives are included.
