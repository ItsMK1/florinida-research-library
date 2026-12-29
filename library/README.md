# Florinida FR research library

[Custody, transport and map evidence](Patrol.html) · [Methods](Patrol.md) · [Patrol records](Patrol.json)

[Agency and field research](Research.html) · [Methods and credits](Research.md) · [Research records](Research.json)

[Commercial businesses and venues](Business-locations.html) · [Sources and limits](Business-locations.md) · [910 locations and references](Business-locations.csv)

[Tuning and dispatch](Tuning.html) · [VISE credits and local checks](Tuning.md) · [828 fields](Tuning.csv)

[Native call explorer](Native-fieldwork.html) · [Checks and sources](Native-fieldwork.md) · [CSV](Native-fieldwork.csv)

[Weapon archive follow-up](Weapon-archive.html) · [Evidence and slot links](Weapon-archive.md)

## Animation coverage

[Speech streams](Speech-streams.html) compares 180,346 line references with 228,313 streams. [Evidence and unresolved matches](Speech-streams.md).

[Audio file names](Audio-names.html) covers 60,739 archive entries, including 44,059 newly matched files. [Verification and limits](Audio-names.md).

[Browse 180,346 conversation line references](Conversation-lines.html) with checks across 13 locales. [Method and limits](Conversation-lines.md).

[Conversation keys](Conversation-keys.html) covers 68,695 records and 68,452 candidate labels. [Verification and limits](Conversation-keys.md).

[Conversation files](Conversation-files.html) links 684 direct script keys to 132 named lists. [Evidence and limitations](Conversation-files.md).

[Names from animations](Motion-matches.html) matches 1,778 candidate spellings from animation vocabulary to 3,177 more files. [Method and limitations](Motion-matches.md).

[Search embedded animation names](Embedded-names.html) across 8,443 ZPM files and 25,608 ZAD files. The [method](Embedded-names.md) explains the 30,863 new matches and one unmatched ZAD stem shared by six files.

Search [primary clips](Clip-index.html), [story clips](Story-motion.html) or [world clips](World-motion.html). The [archive audit](World-motion.md) counts 62,384 ZCD files and explains why 37,054 clip occurrences have no verified timing. Search **World animations** in the main library for dictionary names and IDs. Use the dedicated browser for individual clip names.

## Script types

[Resolve type numbers](Script-types.html) against local and imported program ranges. Search for a spelling or either identifier. The [method and checks](Script-types.md) describe the 167,026 records and 5,617 imports. The main library count excludes this separate index.

## Walking styles and weapon modifications

[Walking styles](Walking-styles.html) indexes 189 human and 91 animal locomotion archetypes, with collection links and motion records. [Weapon options](Weapon-options.html) covers all 141 files in the identified base weapon metadata archive, plus model and surface catalogs: 59 weapon families, 1,557 declared slot choices, 737 unambiguous preset builds and 1,301 finish variants. All 825 raw preset definitions remain indexed, with 88 unresolved cases documented separately.

[Evidence and scope](Walk-weapon-notes.md) explains the complete 154-resource scan, raw metadata checks, undecoded walking fields, conflicting finishes and untested runtime compatibility. Search `node --no-warnings find.cjs walkingstyle jason`, `node --no-warnings find.cjs weaponoption suppressor` or `node --no-warnings find.cjs weaponpreset 145dbbfd`. Source option pools do not imply every combination can be fitted simultaneously.

## Ambient character and weapon sets

[Ambient model sets](Ambient-modelsets.html) indexes 5,392 character sets and 282 weapon sets, containing 10,291 member records. [World usage](Ambient-set-world-usage.csv) groups exact model-set ID matches across 351,325 existing world points. [Evidence notes](Ambient-modelsets-notes.md) describe the source fields, preserved zero character asset fields and unresolved reference semantics. Exact matches do not prove runtime spawn selection or probabilities.

Look up `node --no-warnings find.cjs ambientset e343854a` or `node --no-warnings find.cjs ambientmember prop_am_tool_hammer_01a`. Source resources, every member and field, byte order, symbolic hashes and world-point aggregates are checked by `verify-ambient-modelsets.cjs` and the full verifier.

## Local scenario and animation chains

[Scenario links](Scenario-links.html) connects 2,309 locally decoded definitions to conditional records, clip sets and dictionary-scoped clip candidates. [Evidence notes](Scenario-links-notes.md) explain the 50 source resources, 20 record types and checks that corroborate every one of the 1,424 menu scenario IDs. The separate [story clip export](Scenario-story-clips.csv) adds 255 dictionary records and 256 verified clip timings from the story archive without rewriting the primary animation inventory.

Use `node --no-warnings find.cjs animroute fishing`, `node --no-warnings find.cjs animcandidate watchtv` or `node --no-warnings find.cjs storydictionary tyrone`. Three unresolved conditional set IDs, zero references and three missing clip-ID matches remain explicit. File references and clip lengths do not establish runtime selection or playback.

## Global vehicle part metadata

[Global part research](Global-parts-notes.md) indexes 32,804 local base-resource part records across 699 slots and corroborates all 115 ViceMenu performance part/slot pairs. [Model links](Global-part-model-links.csv) contains 7,376 exact matches to existing model-attached options. Three decal-slot discrepancies and three repeated part IDs remain explicit instead of being merged. Effects and runtime acceptance remain untested.

Use `node --no-warnings find.cjs globalpart 13910c13`, `node --no-warnings find.cjs performancecheck engine` or `node --no-warnings find.cjs partmodel lowline`. Rebuild the cache-derived tables with `node global-parts.cjs`, then run `node browse.cjs`, `node verify-global-parts.cjs`, `node verify.cjs "Global part refresh"` and `node audit.cjs`.

## Menu animations and spawners

Open [Menu catalogs](Menu-catalogs.html) to search Kerosene's scenario animations, ped/animal and vehicle spawners, wardrobe, locations, weather and menu controls, alongside ViceMenu's spawner hierarchy and appearance options. [Comparison notes](Menu-notes.md) distinguish newly found records, existing IDs with new labels and untested menu candidates. Scenario IDs are separate from clip/dictionary IDs; unavailable menu rows remain marked unavailable.

Refresh the pinned installed-release source with `snapshot-kerosene.ps1`, then run `node menu-import.cjs`, `node named-placement-links.cjs`, `node browse.cjs`, `node verify-menus.cjs`, `node verify.cjs "Menu catalog refresh"` and `node audit.cjs`. Offline lookups include `node --no-warnings find.cjs menuanimation fishing`, `node --no-warnings find.cjs menuspawner alligator` and `node --no-warnings find.cjs menu_entries wardrobe`.

## ViceHook research additions

Open [ViceHook reference](ViceHook.html) for commit-pinned upstream research, SDK exports, model names, mission flow nodes, locations, weapons and performance part membership. [Import notes](ViceHook-notes.md) distinguish upstream reports from our independent model-name and script-instruction checks. Search `CHANGE_PLAYER_PED` in Library or run `node --no-warnings find.cjs upstreamcall CHANGE_PLAYER_PED`.

The original 0.3.2 NativeDB metadata remains unchanged. Newly corroborated model names are included in identity searches. Refresh with `snapshot-vicehook.ps1`, `node vicehook-import.cjs`, `node vicehook-crosscheck.cjs`, `node browse.cjs`, `node verify-vicehook.cjs` and `node verify.cjs "ViceHook reference refresh"`. The snapshot command needs GitHub access; imports and lookups use the local cache.

Run `node named-placement-links.cjs` after a model-name import, before rebuilding and verifying the browser. [Named placements](Named-placements.csv) links 2,029 verified model identities to 41,121 placements across 1,167 layouts. Use `node --no-warnings find.cjs named_placements cash_bundle` or the named-placement category in Library. Candidate script references do not prove that an encounter uses a model at runtime.

The [research queue](Research-queue.md) records the next evidence gaps and the checks needed to resolve them.

## Preview requirements

The searchable pages work offline. Clip previews require your own game installation and SixNG. Copy a dictionary/clip reference from Clip search and use it in your own viewer. The research viewer source requires local path configuration; game files and viewer executables are not bundled.

Open [Library.html](Library.html) locally. Type a topic such as **surrender**, a native such as **TASK_ARREST_PED**, or a program ID such as **3dbf3026**. Expand a native result to see programs referencing it. No server, network connection or game session is needed.

[Name review](Name-review.md) covers 278 additional script names including [two from story animations](Script-name-recordings.csv), [two from task and encounter clues](Script-name-tasks.csv) and OpenRage proposals for 4,776 NativeDB placeholders. Search either browser by label or ID. The original NativeDB identifiers remain available. Read the status before relying on any label.

Open [Functions](Functions.html) for direct names and IDs. Try **surrender** and expand the callers for TASK_HANDS_UP. Switch to adjacent unnamed functions to find other operations next to the named calls in that routine. The robbery shortcut searches by calling script. Use the script ID, routine and site together when you compare a call with the mod. An adjacent function is a lead only. The generated [inventory](Inventory.md) links every program, layout and native entry and lists any gaps. [Progress](Progress.md) is the most recent verified batch.

To rebuild the offline lookup after the initial imports, run cross-check.cjs, function-index.cjs, resources.cjs, browse.cjs and verify.cjs. Then run audit.cjs --preview. Use clip-batches.cjs 2000 1 for another batch. It reuses verified rows, records incomplete dictionaries in Clip-review.json and runs verification after each batch. The initial CSV remains a curated selection while Clip-index.html includes the full verified inventory. Run audit.cjs without --preview for a final check. No Node script shuts down the computer.

Open [Fleet and uniforms](Fleet-and-uniforms.html) to compare emergency configurations, markings, installed equipment, outfits and accessories. See [Service notes](Service-notes.md) for evidence and compatibility limits.

## Search the whole build

For development use this folder as the working directory. Ask Codex to look up a topic in this library or use Node 24 directly. No game launch is needed. The first 40 matches are printed. Add terms to narrow results. Topic suggestions are search terms only.

    node --no-warnings find.cjs topic surrender
    node --no-warnings find.cjs native TASK_HANDS_UP
    node --no-warnings find.cjs call TASK_HANDS_UP criminalfail
    node --no-warnings find.cjs routine 3dbf3026 70fa
    node --no-warnings find.cjs edge 3dbf3026 70fa
    node --no-warnings find.cjs clip handcuffed walk
    node --no-warnings find.cjs scene e2911ac1
    node --no-warnings find.cjs file 0043448f
    node --no-warnings find.cjs tables

Other filters include script, graph, layout, point, search and any table name from tables. Resources.sqlite covers the 22 archive file listings including nested entries by ordinal. Run resources.cjs with the same offline vocabulary and installation to check counts, types and all archive paths. The detailed clip view uses Clip-index.html and Clip-data.js. Repeated IDs within one dictionary retain their occurrence number because timings can differ. Clip-review.json records excluded dictionaries and reasons.

### Worked examples for Florinida FR

* **How do NPCs surrender?** Open Functions, select surrender and expand TASK_HANDS_UP. The criminalfail script (ca6d261c) has direct calls in routines 20997 and 262c0 at 020d90 and 0266d0 respectively. Search the custody category for the corresponding settings. Then inspect the surrender animation candidates. The function and animation records answer different questions.
* **What do the green street racers do?** Search freewaychallenge. That program references five layouts and six waypoint references link to 89d1ca03. Check the flight and pattern categories before borrowing settings. On-foot escape, waypoint racing and vehicle escape have separate evidence.
* **How does a robbery driver flee?** Find dirtracermallrobbery, routine 70fa. It has 43 direct native sites. Use find.cjs call with the native name and script name to narrow the list. Check the status and flight categories for the branch conditions.
* **Where is the confirmed shop alarm?** Search 0f4ca07f in Library. The stream was confirmed by listening. Live playback from a fixture still needs an in-game test.

For future lookups, record the build, source ID, routine, site, confidence, conditions and observed result. When labels are missing, keep the ID and document which related calls support a hypothesis. Do not present an inferred label as a verified game function.

## Snapshot and scope

Series X 1.0.2.1, executable timestamp 1794606036, SHA-256 e95020b2fa4a721db3df59fdecf75621730ac559d8835252f6c3b658d5a08993. This copy is separate from the project repositories and test output. The databases are available in the full offline release pack.

- 746 compiled program records. One in script.rpf and 745 in pack/story000/story000_script.rpf. These are metadata and references. They do not include executable script bodies.
- 2,309 [layouts in the story script archive](Story-layouts.md). The layout table includes all indexed stages, waypoints and trigger placements. Only a subset of programs match a layout ID directly.
- [Waypoint recordings](Waypoints.html) plots 3,855 recordings and links 6,213 script calls. See [evidence and field checks](Waypoints.md).
- [Kerosene Research](https://kerosene.gg/research/database/) by ACDevkit and contributors supplied 22,023 new searchable records and two [verified script names](Script-name-kerosene.csv). Choose **Kerosene full snapshot** in [Library](Library.html) to search all 80,961 source rows. See [comparison details](Kerosene-research.html).
- 740 program names match both 32-bit and 64-bit identifiers. Other names need evidence. A descriptive event lead can exist without a verified program name.
- 516,183 scene entries across anim.rpf and story000.rpf include 48,082 tagged with exactly two peds. The scene_paths view maps 42,784 indexed files to ViceRPF paths using the archive offset plus the 16-byte scene header. Repeated scene keys are possible. Use the source file alongside the key.
- 443 motion network files map to 443 verified graphs with 18,934 nodes. SixNG grouped them into 190 ranges. Query motion_graphs for the individual graph and motion_symbols for its references. In motion_inventory the original decoded column indicates a range start. It is not the current graph count.
- 3,879 factory preset IDs resolve to models by their complete default parts and stored color. The placed_presets view links 13,941 vehicle placements. The layout_refs table links 2,303 layouts through constants. A constant match alone is tentative.
- Additional data, common and audio archive listings cover 30,776 records. See [Findings.md](Findings.md) for dispatch, vehicle sets, scanner metadata and the archive tool comparison.
- [Archive coverage](Archive-coverage.csv) includes recursive listings of all 22 RPF archives found in this installation. All 746 program IDs matched their respective archive and 443 motion files were counted. Of 1,255,039 listing entries, 643,935 had names. Listing an archive does not decode all of its contents. Engine-managed behavior and progress saves fall outside this index.
- The verified_names table contains 740 program names, 147 motion names, 828 ped names and 1,201 prop names checked against both identifiers. The ViceHook addition supplied 1,438 newly verified names, and the menu comparison supplied another 250. Unresolved entries are still available by ID.
- The 6,829 native records include inferred and unnamed entries. Function names have confidence labels. A handler reference does not establish its arguments, branch conditions, or whether the game called it.

## Useful checks

The SQLite database is self-contained. Use a read-only SQLite viewer or run `node --no-warnings catalog.cjs banana` in this directory using Node 24. The HTML index searches topics, scripts, layouts and native calls. The database also supports scene keys and model lookups.

```sql
SELECT DISTINCT program, name FROM calls JOIN natives USING(rva)
WHERE name IN ('TASK_ARREST_PED','CUFF_PED','TASK_CARRIABLE');
SELECT DISTINCT layout, model, asset FROM placements WHERE entity='e26a849f';
SELECT * FROM scenes WHERE peds=2 AND key_hash='your_hash';
```

All nine direct prop keys observed in the banana encounter program 9d877d9e occur together in nine layouts. In each, e26a849f maps to the model hash 7e2afdb7 and asset ID 97007209bc5b542b. The lowercase JOAAT of prop_am_banana_01a matches. This is stronger evidence than matching a label alone. Test 10c uses a separate original interaction and the installed model.

## Maintenance and sources
After every import, run node browse.cjs and then node verify.cjs "Short description of the addition" in this folder. Verification refreshes the landing page, [progress log](Progress.md) and Progress.json with the current dataset counts and Riyadh timestamp. Repeating the same successful refresh with unchanged search data and counts does not add a duplicate. A failed check leaves the previous progress log intact.


The snapshot was built with SixNG 0.38.1 indexes and the [ViceHook 0.3.2 table](https://github.com/0x000NULL/vicehook/blob/v0.3.2/data/natives-1794606036.json) derived from [ScriptHook VI NativeDB](https://github.com/modpapi/scripthook-vi) under [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/). Native addresses were normalized and linked to program metadata. Event descriptions are project notes.

Use `node browse.cjs` to regenerate the page from events.sqlite. Run `node verify.cjs` to check joins, coverage and offline search. The optional importer `node catalog.cjs build <absolute-event-index-directory>` builds the initial snapshot in a fresh folder with the same natives.json, index structure and build. The working Library keeps a temporary database backup during imports and retires it after verification and confirmed GitHub publication. Keep other builds separate and verify the counts again.

With the local Lab and vehicle research directories in their original locations, run the Node importers in order.

1. Run expand.cjs once, then evidence.cjs, presets.cjs, graphs.cjs, identify.cjs and links.cjs.
2. Run objects.cjs, world.cjs, shops.cjs, fleet-audit.cjs, archive-inventory.cjs and handling.cjs.
3. Run all-calls.cjs, graph-links.cjs and driving.cjs. These expand the initial sample to every program using the SixNG script-code --all output under Lab/bench/all-routines. The local database retains metadata only.
4. Run radio.cjs and comparison.cjs. They read the saved radio and test input metadata from Lab.
5. The original clip observations remain in Lab/bench. To refresh them from the same build, run index-animations.cjs after the SixNG dictionary cache and script listings are ready. Run animation.cjs, sets.cjs, task-index.cjs and task-checks.cjs.
   Before animation.cjs, run service-clips.cjs with GAME and SIX pointing to the local build and SixNG. The command caches selected clip metadata under Lab/bench/service-clip-cache. Use a separate cache per game version.
   Run flight-index.cjs followed by flight.cjs for vehicle and foot transitions. The encounter CSV includes multiple layouts per site.
   Next run task-guards.cjs and escape-patterns.cjs. Both read the existing SixNG listings directly.
   Run custody-roles.cjs after task-guards.cjs to compare player roles and follow flags.
   Run driving-controls.cjs to compare chase, follow and driver settings.
   Run module-links.cjs to link script calls to their destinations across modules.
   Run escape-routes.cjs next to analyze forwarded and conditional escape calls.
   Run recovery.cjs after fleet-audit.cjs and evidence.cjs to generate the complete towing links and model lookup.
   From Lab/bench, run SixNG audio for the audio archive with --work md-index, followed by audio-meta using the same work directory and --out sound-links. Then run sound-banks.cjs and sound-refs.cjs. The metadata reader expects SixNG 0.38.1's indented object format and checks the final object count.
   Run sound-index.cjs for the corrected reference links, then audio-usage.cjs for script comparisons. The indexer uses the private local metadata copy in Lab/bench/sound-links/relations, extracted by ViceRPF from the unencrypted audio metadata entry eea904bacae41bbe. Retain sound_edges only for comparisons with SixNG.
6. Run browse.cjs and verify.cjs.

For call graph queries use direct_calls. Match the pair (program, caller) to (callee_program, callee) and sum sites to count individual calls. Only explicit destinations are included. For script-to-native references use routine_calls, joined to natives by rva. The number of input cells does not equal the number of C++ arguments. Both Entity and Vector3 take two cells.

The initial full offline name scan exited before saving. A directory pass with asset scanning disabled and the RageTools vocabulary produced 563,306 unique local names. The archive importer reads the resulting recursive ViceRPF inventory in Lab/bench/archive-inventory.json. Names assigned by a listing have a lower confidence level than the entries checked against both identifiers.

The independent motion reader in motion-probe.cjs follows the [SixNG motion format documentation](https://github.com/holdmysocks/SixNG/blob/v0.38.1/crates/sixng-core/src/movenet.rs). Its saved observations live under Lab/bench/motion-verified.jsonl. The original indexing outputs and the temporary tool experiments stay outside the project repos.
