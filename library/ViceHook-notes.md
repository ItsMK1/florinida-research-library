# ViceHook additions · Series X 1.0.2.1

[Search the imported reference](ViceHook.html) · [Library](Library.html) · [Imported records](ViceHook-records.csv) · [Independently matched names](ViceHook-model-matches.csv) · [Local native call checks](ViceHook-call-evidence.csv)

Imported December 13, 2026 from `0x000NULL/vicehook`, commit `39a09cc695c916ca10831816a7c93716db08ffd2`.
The snapshot targets executable timestamp `1794606036`. All 92 cached text files were checked against their Git blob hashes and SHA-256 digests. The manifest is [ViceHook-snapshot.json](ViceHook-snapshot.json); original files, licences and notices are under `../Lab/upstream/vicehook/<commit>/`.

## What was missing and is now searchable

The library previously used ViceHook 0.3.2's native table. The current upstream table has no metadata differences from that local native snapshot. Its newer research, SDK and generated catalogs still provide substantial additional context. They are indexed separately so provisional native names are not silently promoted.

| Addition | Coverage | Evidence status |
|---|---:|---|
| Documentation sections | 110 | Original wording and dates retained, including earlier caveats and later corrections. |
| C++ SDK exports | 37 | Declarations and neighboring comments; not game natives. |
| Model catalog | 14,863 | Upstream candidates; listing does not establish runtime availability. |
| Model names matching local placements | 1,461 | 1,201 props and 260 peds match local JOAAT and asset IDs; name64 independently recomputed with ViceRPF. |
| Newly verified names | 1,438 | Added to `verified_names` and identity searches; 23 matched records already existed. |
| Mission flow nodes | 182 | Upstream generated labels and flow identifiers. |
| Mission start positions | 149 | Upstream coordinates; no local safe-teleport test. |
| Weapon labels and keys | 117 | Upstream weapon catalog; weapon keys are not model keys. |
| Performance part membership | 115 | Engine 44, transmission 3, brakes 8, suspension 60; effects remain unverified. |
| Native/documentation links | 80 | References by exact native name or 64-bit native hash; not signature verification. |

Performance part IDs did not match the model/slot/part rows in the current `Vehicle-options.csv` export. That export is not the complete global part catalog. The absence does **not** establish incompatibility or missing assets. Keep the upstream membership and this negative cross-check together.

**Later local follow-up:** [Global part research](Global-parts-notes.md) decoded the base resource and corroborated all 115 part/slot pairs. Their absence from the earlier export is now documented as a coverage difference. This adds local identity evidence; performance effects remain untested.

## Findings worth using

Every statement below is attributed to the pinned ViceHook source. An upstream in-game result has not been repeated by this import.

- **Player switching:** `CHANGE_PLAYER_PED` is upstream's functional player-switch lead for this build, hash `0ab768c90340657c`. Our native table still calls it `_0x0AB768C90340657C`. Upstream reports switching to another ped and back, and death/respawn tests, under VIctory and larp on December 12. Mission starts, cutscenes and saves while switched remain open. `SET_PLAYER_MODEL` is reported to queue an unconsumed request. See [player-model research](https://github.com/0x000NULL/vicehook/blob/39a09cc695c916ca10831816a7c93716db08ffd2/docs/research/player-model.md).
- **Vehicle part readback:** ViceHook 0.9.0 reads the component's actual part list with `getVehicleParts`; its `addVehiclePart` and `removeVehiclePart` handle parts that the plain natives reject. A preset expands into constituent parts, so the stored list can contain layers rather than the preset ID. Upstream reports part-list and appearance checks under VIctory and larp on December 11. See [vehicle parts](https://github.com/0x000NULL/vicehook/blob/39a09cc695c916ca10831816a7c93716db08ffd2/docs/research/vehicle-parts.md).
- **An earlier readback guess was wrong:** hash `5f92584040affa8b` is identified upstream among weapon-related handlers, not as a vehicle part query. An earlier return value of `-1` should not be used to infer a part slot's absence. The newer vehicle-parts note supersedes that interpretation.
- **Performance slots:** slot existence and menu application do not prove a speed, braking or suspension effect, or compatibility with every vehicle. Upstream explicitly leaves those questions open. See [performance parts](https://github.com/0x000NULL/vicehook/blob/39a09cc695c916ca10831816a7c93716db08ffd2/docs/research/performance-parts.md).
- **Spawning:** the creation natives return async task objects. Their requests depend on task types, script heaps and task lifetime. Model identifiers are 64-bit. Prefer the documented SDK helpers when using ViceHook; copying old RVAs omits current pattern lookup and task handling. See [spawning](https://github.com/0x000NULL/vicehook/blob/39a09cc695c916ca10831816a7c93716db08ffd2/docs/SPAWNING.md).
- **Weapons and cash:** `VI_GIVE_ITEM_TO_PED_ASYNC` is upstream's weapon-give path, not a cash-give recipe. Story cash is an inventory item; `SET_PED_MONEY` refers to a ped's dropped money. The cash cheat path is a script operation. The source contains dated observations and corrections; retain their chronology. See [money, looks and movement](https://github.com/0x000NULL/vicehook/blob/39a09cc695c916ca10831816a7c93716db08ffd2/docs/MONEY-LOOKS-MOVEMENT.md).
- **Garage restoration:** saving the actual part list supports recreating full vehicle trim rather than replaying only the parts set through a menu. Collision readiness around the player alone did not prevent a restored car falling through a nearby deck in upstream testing. See [Garage research](https://github.com/0x000NULL/vicehook/blob/39a09cc695c916ca10831816a7c93716db08ffd2/docs/research/garage.md).
- **Lua and SDK:** Lua 5.4 integer semantics preserve 64-bit model keys. API exports have thread and version requirements; `spawn*` helpers can yield. Copying a native's VM input-cell count into a C++ parameter count is unsafe. The imported SDK comments and [Lua API](https://github.com/0x000NULL/vicehook/blob/39a09cc695c916ca10831816a7c93716db08ffd2/docs/lua-api.md) preserve the details.
- **Research tools:** the reference now includes console and tracer instructions, hot reload, pattern lookup constraints and upstream self-test guidance. These provide ways to test library hypotheses; importing them does not itself execute a test.
- **Movement caveats:** the money/looks/movement note reports unresolved run-speed and jumping differences between earlier larp observations and ViceHook behavior. Treat those as competing dated observations, not a universal behavior claim.

## Independent local follow-up

`vicehook-crosscheck.cjs` follows eight upstream leads back to our 746-program SixNG snapshot: player switching, the old model setter, add/remove part, give-item, and three async creation natives. It checks every selected instruction's handler RVA and VM cell counts against the saved local listing. The CSV preserves upstream labels alongside the unchanged database names. These checks establish static script references, not upstream runtime behavior.

Our local `CHANGE_PLAYER_PED` count is nine sites across five programs; `SET_PLAYER_MODEL` has one direct site. This independently agrees with those counts in the upstream player-model note. Broader counts in upstream notes sometimes cover 745 story programs while our snapshot has 746 total programs; compare corpus scope before interpreting a difference.

The local add-part count is **83 sites in 26 programs**, whereas the older money/looks note reports **109 sites in 26 scripts**. We preserve that discrepancy. The cause has not been established; it must not be explained away as a corpus difference without further evidence. The remove-part count is 110 sites, and the give-item count is 231. See `ViceHook-call-summary.json` for all eight checked leads.

## Repeat the import and keep adding evidence

The next local batch connects all independently named models to placements: 1,779 model identities, 31,073 placement records and 4,291 layout/model pairs across 1,101 layouts. [Named-placements.csv](Named-placements.csv) includes the name, both model identifiers, layout and entity reference. The `named_placements` SQLite view joins both identifiers; the `namedplacement` search category includes candidate script/layout references. These counts include previously verified names as well as this import's additions.

1. Run `snapshot-vicehook.ps1` when an intentional upstream refresh is needed. It uses authenticated `gh` reads, stores a separate directory per commit and verifies each blob.
2. Run `node vicehook-import.cjs`. It verifies the cached files, rebuilds upstream tables and the offline reader, compares NativeDB metadata, and independently verifies matching model names. Existing local native names are retained.
3. Run `node vicehook-crosscheck.cjs` to refresh the local static call checks.
4. Run `node named-placement-links.cjs`, `node browse.cjs`, `node verify-vicehook.cjs`, then `node verify.cjs "ViceHook reference and independently checked model names"`.

Next useful research: resolve performance part membership against the global part catalog; connect newly named props to encounter layouts; check player-switch argument flow and entity roles; distinguish weapon request modes by call site. Runtime questions stay pending until an actual game test is recorded with its layer, build and observed result.

## Attribution

ViceHook's original code and documentation carry the MIT licence in the cached `LICENSE`. Preserve that licence and its `NOTICE.md` with copied material. NativeDB data is credited by ViceHook to ScriptHook VI under CC BY 4.0; the cached `data/LICENSE-nativedb` preserves those terms. The generated catalogs retain their generator comments and source provenance. This import creates search indexes, selected CSV exports and local cross-checks; cached upstream originals are unchanged. No game assets were imported or game session started.
