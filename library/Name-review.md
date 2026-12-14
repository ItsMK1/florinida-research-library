# Script names and native label review

Series X 1.0.2.1 · December 14, 2026 · [Library](Library.html) · [Functions](Functions.html) · [Comparison CSV](Native-label-review.csv) · [Script matches](Script-name-matches.csv)

## Script identities

The latest search recovered [67 additional names](Script-name-followup.csv) from the 204 previously unnamed programs. The library now has 609 names across 746 scripts, leaving 137 unresolved. Search for `banklombankoceanbeachnorth` or `dirtracerconvoyrobbery` in the library or use **Called by script** in Functions.

The search used tokens from the local archive name scan, dictionary and clip names, OpenRage text hints and previously matched program names. We combined adjacent tokens, common mission prefixes and suffixes, and word pairs and triples. For triples we compared the running hash of the first two words with the target hash after undoing the final mixing and last word. This generated many 32-bit collisions. In the first pass only 73 of 233,948 distinct candidates with a matching JOAAT also matched the 64-bit file identifier. A follow-up using recovered names, including intro and aftermath variants, supplied another seven.

The new search expanded the vocabulary with words from local executable strings, clip names, OpenRage hints, numbered variants and common fragments of previously named scripts. The [Rust search tool](script-words.rs) checks both JOAAT and MurmurHash3 x64, using the low 64 bits of the latter. Its input is a UTF-8 text file with LF line endings. Supply lines of eight-digit program IDs and sixteen-digit file IDs separated by one space, followed by three lists of lowercase fragments, one per line. Separate all four sections by blank lines. Each list can contribute an empty fragment. The private search lists are excluded from the release.

Each CSV records the discovery hint. The plus signs show a search split and need not correspond to word boundaries. Each accepted lowercase name must reproduce both the program JOAAT and the name64 value of the same zscript record in Resources.sqlite. ViceRPF 0.3.3 computes both values, and an independent JavaScript implementation checks the 32-bit value. An identifier match establishes the script name. The name alone does not establish mission behavior.

## Native labels

The original NativeDB has 2,053 labels of varying confidence and 4,776 placeholders. All 4,776 placeholders now have a separate OpenRage comparison. The progress panel counts the original labels plus 2,480 provisional additions, or 4,533 of 6,829. The other 2,296 remain unresolved.

| Status | IDs | Meaning |
| --- | ---: | --- |
| Provisional | 2,480 | The original 2,343 provisional suggestions plus 137 from the follow-up. All have matching call and caller totals from both current readers. |
| Review | 241 | 202 alternate labels, 10 reused names, 14 signature warnings, 14 without a local call and one new interaction-label conflict. |
| Estimate | 2,055 | The merged file itself leaves the name blank or as a hash placeholder and offers a low-confidence guess. |

## Follow-up on the original 378 review cases

[Review decisions](Native-decisions.csv) records each original flag, the current status, both totals and an example location where available. [Program checks](Native-program-checks.csv) lists source digests and ordered instruction digests. [Current reader counts](Native-reader-counts.csv) covers all 6,829 IDs by RVA.

We read all 746 extracted program bodies with OpenRage 0.2.0 using `script compiled --natives`. Every offset, RVA, input count and result count agreed with the local SixNG 0.38.1 index. The raw instruction word and the correspondence between stored and decoded operand bytes were consistent at all sites. Neither reader determines which paths actually run.

Of 136 cases flagged only for count differences, 135 now have provisional labels. For these records both current readers agree. The original counts and warnings remain visible as historical evidence. We held the other case after finding contradictory uses. We also moved two competing labels to provisional status based on the following [285 call sites](Native-context-sites.csv) and additional source evidence.

- `bf3072e0cffae89e` stays open. The player-control label conflicts with the project’s use of this ID as an interaction validity check. At 154 local sites a zero branch follows the check and the same load instruction precedes the proposed interaction removal call. This is evidence for further review. Matching loads alone cannot prove object identity.
- `27af2b2cb362ac7b` provisionally favors the fuel-level label over damage scaling. [Kerosene fuel.cpp](https://github.com/ACDevkit/Kerosene/blob/e185d444912bb926d7f6a9d07d6467403c50535e/src/fuel.cpp) credits VISE and describes a refuel test. The local listings show an immediately preceding 1.0 float at 78 of 141 sites. That literal alone is ambiguous. Other sites use different values, so no input range is assumed.
- `6fd083ffcf8d1155` provisionally favors character temperament over time period. [Kerosene criminal.cpp](https://github.com/ACDevkit/Kerosene/blob/e185d444912bb926d7f6a9d07d6467403c50535e/src/criminal.cpp) associates this ID with the character profile. 53 of 104 local calls immediately follow a constant matching one of the two protagonist names. We make no claim about exact return values.

These references use the pinned Kerosene snapshot. Kerosene contributors’ tests have not been repeated locally. The original NativeDB table remains intact.

Search **Names and IDs** in [Functions](Functions.html) for `SET_HELI_WAYPOINT_SPEED_MULTIPLIER` or a status. The main library shows the primary proposal on the existing native entry. Functions and the CSV also show alternate suggestions. Use the original ID for joins. No extra catalog rows were counted for aliases.

The two OpenRage sources can differ. For instance, the merged estimate for `024b350665f335d4` and the standalone estimate disagree. Both remain visible. For a named row the alternate comes from the merged estimate field. For an estimate row it comes from the standalone TSV. Alternate spellings are retained. The name comparison ignores namespace, case and leading underscores. The namespace is a separate classification. Among the provisional names, 282 have a different namespace from a populated NativeDB namespace. For example, NativeDB groups `004eea922f2370bd` under TASK and OpenRage under VEHICLE. Functions displays both. Source confidence text belongs to OpenRage. Even a source label containing “verified” does not mean that this project tested it in game.

All 4,776 hashes, RVAs and input slot counts match the baseline. The saved SixNG instruction listings for 746 programs contain 1,310,990 native instructions. Of these, 400,605 target the comparison set. We checked each native instruction's encoded RVA, argument and result bytes against its program, routine and site in the local database. Observed output counts agree with OpenRage wherever a local call exists. 24 IDs have no local call. For 199 IDs the local listings contain more calls than the upstream totals, a difference of 711 sites. Both current decoders agree on the larger totals. The exact reason the bundled table differs remains unknown. Flags can overlap. Slot counts cannot confirm argument meanings, return types or runtime effects.

## Sources and verification

[OpenRage](https://github.com/openragee/openrage) 0.2.0 Windows x64, copyright 2026 OpenRage contributors, MIT. The comparison selects names, estimates, confidence and structural fields from `gta6_script_names/natives-gta6-merged.json`, `handlers.tsv` and `natives-gta6-labels.tsv`. [Input hashes and counts](Name-review.json) pin these files. The original ScriptHook VI NativeDB distributed through ViceHook retains its CC BY 4.0 credit. The release includes the OpenRage MIT notice. The comparisons add local statistics and flags. No upstream signature text or executable is included in the comparison.

With the private source caches and 746 extracted zscript bodies under `../Lab/bench/label-audit` available, run `node check-native-sites.cjs`, `node review-context.cjs`, `node name-review.cjs`, `node function-index.cjs`, `node browse.cjs` and `node verify-name-review.cjs`. Then run the normal library verification and audit. The full offline release supports `node tools/verify-release.cjs` without the private listings. This checks exported rows, joins, offline searches and the two databases. It cannot independently reconstruct the 64-bit hashes or repeat the raw instruction comparison without the local tools and files.
