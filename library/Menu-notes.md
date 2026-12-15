# Menu catalog comparison · December 13, 2026

[Search both menus](Menu-catalogs.html) · [Scenario animations](Menu-animations.csv) · [Spawners](Menu-spawners.csv) · [Appearance](Menu-appearance.csv) · [Wardrobe](Menu-wardrobe.csv) · [All records](Menu-catalogs.csv)

Compared Kerosene **v0.11.0-alpha**, commit `e185d444912bb926d7f6a9d07d6467403c50535e`, with ViceMenu in ViceHook commit `39a09cc695c916ca10831816a7c93716db08ffd2`. All five installed Kerosene catalog files in VODKA 0.7.0 match the pinned release byte for byte. The source snapshot and its licences are cached under `Lab/upstream/kerosene/<commit>`; [Kerosene-snapshot.json](Kerosene-snapshot.json) records the hashes and original URLs.

The previous ViceHook import captured raw model names, research and SDK exports. It did not capture Kerosene's scenario browser, wardrobe catalog, detailed spawner lists or ViceMenu's model hierarchy and appearance labels. Those are now separately typed records in `menu_entries` and searchable categories in Library.

## Animations: what was actually missing

Kerosene's animation browser contains **1,424 scenario animation references**. Of these, **1,011** match IDs already present in our `scenario_families` table; their descriptive labels and menu groups were missing. The other **413** are additional scenario references absent from that family table. We preserve their source and leave their local family unresolved.

These are **scenario info IDs**, not clip IDs or animation dictionary IDs. They must not be joined to clips merely because both use eight hexadecimal digits. The library's existing verified clip timings remain a separate dataset.

Examples: `9bd450a8`, **Fishing (Male)**, matches local family `stand` and 118 indexed ambient points. `48b57901`, **Armchair Fishing (Male)**, matches family `sit` and nine points. These counts establish indexed references, not that a scenario can safely start anywhere or on every actor. Ambient point positions can be relative.

The browser organizes entries into Stand, Sit, Lean, Lying Down, Dance, Smoke & Drink, Phone & Camera, Workout, Work & Chores, Jason, Lucia, Buddies, Kneel & Squat, Cower, Props & Items, Vehicles, Swim and Animals. The source declares an Other group with no entries in this snapshot.

**Later local follow-up:** [Scenario links](Scenario-links-notes.md) now corroborates all 1,424 IDs against 2,309 local definitions, including those 413 references absent from the earlier narrow family table. It traces conditional and clip-set references and adds independently checked metadata for 255 story dictionaries. The original menu-import comparison remains a record of the earlier scope.

The implementation in [animations.cpp](https://github.com/ACDevkit/Kerosene/blob/e185d444912bb926d7f6a9d07d6467403c50535e/src/animations.cpp) starts scenarios through TASK_START_SCENARIO_IN_PLACE_HASH or TASK_START_SCENARIO_AT_POSITION. It exposes player/nearby-ped targets, repeat, random and stop controls. It does not provide a verified general-purpose clip/dictionary playback path. The separate NPC Inspector **Play Animation** row is explicitly marked unavailable in `npc.cpp`; a visible label alone is not an implemented feature. The bundled `scenarios.txt` contains instructions and a commented, made-up example hash, so **no scenario was imported from that placeholder**.

## Spawner and catalog comparison

| Catalog | Imported references | What differs from the earlier library |
|---|---:|---|
| Kerosene ped/animal spawner | 2,535 rows | 1,505 model keys were absent from the earlier ViceHook model catalog. Categories, display names and setup strings retained. |
| Kerosene vehicle spawner | 352 rows | Three model keys were absent from that catalog. Multiple categories and configured variants are preserved; row count is not a base-model count. |
| ViceMenu spawner hierarchy | 14,863 memberships | Raw model identities already existed; shelf/group membership is newly indexed. |
| ViceMenu appearance | 568 options | Five paint slots, tint, neon, wheel-position recipes and 475 named rims. Part/recipe IDs and slot IDs remain distinct. |
| Kerosene wardrobe | 6,311 inventory items | Names, variants, gender and progress flags, displayed category and actual replacement category. |
| Kerosene wardrobe extras | 1,378 | Story outfit pieces, kit pieces and phone cases; item plus pack retained. |
| Ped body metadata | 2,208 | Upstream body class and scale; not a dressing compatibility test. |
| Body-shape controls | 36 | Upstream more/less control hashes and grouping; model support untested locally. |
| Bodyguard model presets | 8 | Ordered fallback models retained. |
| Literal menu controls | 313 | Static rows from 19 implementation files, with source excerpts; disabled rows retain that status. Dynamically constructed rows are represented by their data catalogs instead. |
| Locations | 1,410 | Community labels, regions, flags and approximate coordinates. `z=0` asks the menu to find ground. |
| Weapon candidates | 289 | 176 keys were absent from the earlier 117-entry ViceHook weapon export. The running menu filters with IS_WEAPON_VALID; this import did not repeat that check. |
| Weather selections | 166 | Exact parsed selection rows. The file header mentions 168 underlying weather types and excluded/remapped names; do not equate the selection count with the underlying resource count. |
| Tracker classifications | 3,285 presets | 584 tracker-fitted and 2,701 plain tracker-free references; every preset ID matches our local preset table. |
| Research and workflow references | 27 | Original author context for animations, spawning, wardrobe, carry, weather and other systems; not local runtime confirmation. |

Kerosene explicitly checks whether spawner candidates are valid models while the game runs and hides rejected entries. Kit names and animal candidates are not automatically confirmed spawnable. Optional model-key overrides can intentionally differ from a name's computed key; the import retains both, plus setup/preset strings, instead of silently treating an alias as a verified canonical name.

Wardrobe inventory items are a different namespace from the kit/drawable references in `Uniform-items.csv`. The item ID, body restrictions, flags and pack must be kept together. A descriptive match is not proof that clothing fits another rig.

## Independent additions

Candidate names from the spawner and ped-body data were hashed with the local ViceRPF `name64` implementation. **822** match both local placement identifiers. Of these, **250** were newly identified ped models; they were added to `verified_names` and identity search without changing existing NativeDB names or confidence.

After refreshing placement joins, the library connects **2,029** verified ped/prop identities to **41,121** placements across **1,167** layouts. The [named-placement export](Named-placements.csv) retains layout and entity references. Candidate script/layout links still do not prove execution.

## Refresh and validation

1. Run `snapshot-kerosene.ps1` for an intentional refresh of the pinned installed-release source. It requires GitHub access, downloads public reference text and verifies each Git blob.
2. Run `node menu-import.cjs`. It verifies both snapshots and the installed catalog files, decodes typed catalogs, records source lines, checks candidate names independently and writes the offline reader and CSVs. Cached upstream code is not executed.
3. Run `node named-placement-links.cjs`, then `node browse.cjs`.
4. Run `node verify-menus.cjs`, `node verify.cjs "Menu catalog comparison and independently checked names"`, then `node audit.cjs`.

Counts and comparisons are recorded in [Menu-import.json](Menu-import.json). Source hashes, joins, exact source positions, disabled animation controls, offline searches and pagination are checked. No game session, spawn, animation playback or weather change was performed during this import.

## Attribution

Kerosene is MIT-licensed, copyright 2026 ACDevkit and the Kerosene contributors. Preserve the cached `LICENSE`, `README.md` credits and `release/THIRD-PARTY.txt`. Its body metadata identifies [DurtyFree/gta-vi-data-dumps](https://github.com/DurtyFree/gta-vi-data-dumps) as its source. Its model-name credits include ViceViewerVI/OpenVI-CE. Location data is **GTA VI Landmarks Data** by **gtadb.org and contributors**, [map.gtadb.org](https://map.gtadb.org), **CC BY 4.0**, reformatted and grouped by Kerosene; this import further converts it to typed database/CSV records and a search interface. No location is newly claimed as surveyed or game-tested.

ViceMenu's source and generated lists retain ViceHook's MIT licence and existing NativeDB notices in the earlier cached snapshot. Derived records preserve original labels and IDs, with our comparisons and independent identity checks clearly identified. No game assets are included in these imports.
