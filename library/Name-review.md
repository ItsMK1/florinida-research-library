# Script names and native label review

Series X 1.0.2.1 · December 14, 2026 · [Library](Library.html) · [Functions](Functions.html) · [Comparison CSV](Native-label-review.csv) · [Script matches](Script-name-matches.csv)

## Script identities

80 additional program names match both archive identifiers. The library now has 542 names across 746 scripts, leaving 204 unresolved. Search for `clubgetevidence` or `airportheisttrainingmontage` in the library or use **Called by script** in Functions.

The search used tokens from the local archive name scan, dictionary and clip names, OpenRage text hints and previously matched program names. We combined adjacent tokens, common mission prefixes and suffixes, and word pairs and triples. For triples we compared the running hash of the first two words with the target hash after undoing the final mixing and last word. This generated many 32-bit collisions. In the first pass only 73 of 233,948 distinct candidates with a matching JOAAT also matched the 64-bit file identifier. A follow-up using recovered names, including intro and aftermath variants, supplied another seven.

The CSV records the discovery hint. Each accepted lowercase name must reproduce both the program JOAAT and the name64 value of the same zscript record in Resources.sqlite. ViceRPF 0.3.3 computes both values, and an independent JavaScript implementation checks the 32-bit value. An identifier match establishes the script name. The name alone does not establish mission behavior.

## Native labels

The original NativeDB has 2,053 labels of varying confidence and 4,776 placeholders. All 4,776 placeholders now have a separate OpenRage comparison. The progress panel counts the original labels plus 2,343 provisional additions, or 4,396 of 6,829. The other 2,433 remain unresolved.

| Status | IDs | Meaning |
| --- | ---: | --- |
| Provisional | 2,343 | Named in the merged file with matching local site and caller totals, at least one local site and no review flags. |
| Review | 378 | A proposed name has a count discrepancy, missing local evidence, a signature warning, a competing estimate or a name reused on another ID. |
| Estimate | 2,055 | The merged file itself leaves the name blank or as a hash placeholder and offers a low-confidence guess. |

Search **Names and IDs** in [Functions](Functions.html) for `SET_HELI_WAYPOINT_SPEED_MULTIPLIER` or a status. The main library shows the primary proposal on the existing native entry. Functions and the CSV also show alternate suggestions. Use the original ID for joins. No extra catalog rows were counted for aliases.

The two OpenRage sources can differ. For instance, the merged estimate for `024b350665f335d4` and the standalone estimate disagree. Both remain visible. For a named row the alternate comes from the merged estimate field. For an estimate row it comes from the standalone TSV. Alternate spellings are retained. The name comparison ignores namespace, case and leading underscores. The namespace is a separate classification. Among the provisional names, 270 have a different namespace from a populated NativeDB namespace. For example, NativeDB groups `004eea922f2370bd` under TASK and OpenRage under VEHICLE. Functions displays both. Source confidence text belongs to OpenRage. Even a source label containing “verified” does not mean that this project tested it in game.

All 4,776 hashes, RVAs and input slot counts match the baseline. The saved SixNG instruction listings for 746 programs contain 1,310,990 native instructions. Of these, 400,605 target the comparison set. We checked each native instruction's encoded RVA, argument and result bytes against its program, routine and site in the local database. Observed output counts agree with OpenRage wherever a local call exists. 24 IDs have no local call. For 199 IDs the local listings contain more calls than the upstream totals, a difference of 711 sites. The cause is unresolved. Flags can overlap. Slot counts cannot confirm argument meanings, return types or runtime effects.

## Sources and verification

[OpenRage](https://github.com/openragee/openrage) 0.2.0 Windows x64, copyright 2026 OpenRage contributors, MIT. The comparison selects names, estimates, confidence and structural fields from `gta6_script_names/natives-gta6-merged.json`, `handlers.tsv` and `natives-gta6-labels.tsv`. [Input hashes and counts](Name-review.json) pin these files. The original ScriptHook VI NativeDB distributed through ViceHook retains its CC BY 4.0 credit. The release includes the OpenRage MIT notice. The comparisons add local statistics and flags. No upstream signature text or executable is included in the comparison.

With the private source caches available, run `node name-review.cjs`, `node function-index.cjs`, `node browse.cjs` and `node verify-name-review.cjs`. Then run the normal library verification and audit. The full offline release supports `node tools/verify-release.cjs` without the private listings. This checks exported rows, joins, offline searches and the two databases. It cannot independently reconstruct the 64-bit hashes or repeat the raw instruction comparison without the local tools and files.
