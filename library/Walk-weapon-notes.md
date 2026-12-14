# Walking styles and weapon modifications · December 14, 2026

[Walking-style browser](Walking-styles.html) · [Weapon options browser](Weapon-options.html) · [Source manifest](Walk-weapon-sources.json) · [Coverage report](Walk-weapon-report.json)

This batch reads **all 11 identified locomotion collection resources**, **all 141 files in the identified base weapon metadata archive**, the weapon model-definition resource, and the weapon surface-preset resource: **154 files** from Series X **1.0.2.1**, executable PE timestamp **1794606036**. It preserves their declared catalogs, including unresolved and non-playable records. This is a complete scan of those identified resources, not a claim that every possible gameplay configuration or unidentified resource is understood.

## Walking styles

| Catalog | Records |
|---|---:|
| Human locomotion archetypes | 189 |
| Animal locomotion archetypes | 91 |
| Locomotion collections | 3,541 |
| Subordinate and archetype support records | 16,953 |
| Archetype reference tuples with exact collection/record matches | 1,727 |
| Zero archetype reference tuples preserved | 278 |
| Field `0dbd7ccf` clip-set lookup candidates | 2,142 |

[Walking-styles.csv](Walking-styles.csv) retains IDs, species, hash-matched label candidates and fallback IDs. Full archetype fields are in `walking_styles.metadata` in SQLite. [Style links](Walking-style-links.csv) retain the exact collection/record tuple and the matching target category; a tuple match does not prove selection order or runtime behavior. [Collections](Locomotion-collections.csv), [records](Locomotion-records.csv) and [clip-set references](Locomotion-clip-references.csv) are separate exports.

Names remain unknown unless a candidate recomputes to the exact identifier. Candidates come from the local executable's ASCII identifiers and the previously used RageTools/OpenRage archive vocabulary. Original candidate strings and sources are retained in [Walking-style-names.json](Walking-style-names.json). They are identifier evidence, not runtime-tested style descriptions. The browser includes Jason and Lucia archetypes. No GTA V walking-style list was assumed to apply to VI.

The `0dbd7ccf` field is kept under its numeric identifier. Of its 2,142 lookup candidates, 1,851 resolve through an existing clip-set record to primary dictionary details; 290 have a set/dictionary identity but lack primary dictionary detail; one set ID is unresolved. These are typed file associations, not proof that the field selects a clip for a particular actor. Archetypes also contain opaque **type `0x5a`** fields which the pinned decoder does not interpret; their exact bytes and type markers remain in metadata. Enter/exit rules, inheritance, animation timing, model suitability and runtime walking-style selection remain untested.

## Every declared weapon option in the scanned files

| Catalog | Records |
|---|---:|
| Weapon metadata and model-definition records | 13,372 |
| Metadata weapon families with part sets | 59 |
| Declared weapon/slot/model choices | 1,557 |
| Raw unique preset definitions retained | 825 |
| Unambiguous statically resolved preset builds | 737 |
| Parts in those resolved builds | 8,472 |
| Modification records (`a5791c62`) | 3,338 |
| Finish variants | 1,301 |
| Weapon surface presets | 2,634 |
| Supporting tile presets, tiles and transmission profiles | 689 |
| Independently identified model names | 863 |

[Slot options](Weapon-slot-options.csv) include shared attachments and cross-family parts: receivers, barrels, magazines, stocks, grips, muzzle devices/suppressors, optics/sights, rails and accessories, alongside ammo and other declared slots. Every source part-set option is preserved in [raw definitions](Weapon-definitions.csv), with its condition and source ordering. The slot export lists distinct offered model choices, not every simultaneous cross-product. Fitting one option can require or replace another; the presence of an asset or a common filename prefix does not establish compatibility.

[Preset builds](Weapon-presets.csv) and [their ordered parts](Weapon-preset-parts.csv) are derived from specs/types, part sets, modification features, nested mod bundles and condition expressions. A separate JavaScript implementation agrees with SixNG's Rust catalog on every published unambiguous build and every declared slot/model choice.

The Rust catalog initially yielded 739 candidate builds. Independent checking found **two conflicting finish choices for a single slot**: preset `8cbd9970` / slot `0da06ab6`, and preset `3f29e6d3` / slot `da748070`. The upstream resolver overwrites finish choices while iterating a hash set; choosing an arbitrary last value would make these results unreliable. These two builds are excluded from the verified build table. Their complete raw definitions remain available. Another 85 presets lack a resolved root component and one lacks a resolved part set. All **88 unresolved presets** and reasons are in [Weapon-unresolved-presets.csv](Weapon-unresolved-presets.csv); none are silently dropped from the raw catalog.

[Finish variants](Weapon-finish-variants.csv) retain slot, surface, livery and original fields. [Surfaces](Weapon-surfaces.csv) retain all declared layered-material parameters, including color values and indices; these are not presented as verified rendered colors. Surface `65b28071`, referenced by one finish record, is absent from this surface library and remains unresolved. A missing mapping is not interpreted as a valid default finish.

[Material support](Weapon-material-support.csv) retains the remaining 555 tile presets, 128 tiles and six transmission profiles. In addition to the searchable tables, `walk_weapon_documents` preserves all **154 complete decoded documents**, including root records, every decoded block instance and wire schema, as `deflate-raw-json` blobs with SHA-256 digests. Inflate a row's `data` with Node's `zlib.inflateRawSync` and parse it as JSON. This keeps supporting fields outside the summary tables available for further research. Floating-point signed zero is preserved in metadata JSON.

The tool's named model listing contains 95 entries, including ammo, attachment models and tools as well as weapons. Its [file part candidates](Weapon-file-parts.csv) distinguish metadata-declared choices from filename grouping candidates. Those grouping candidates are not promoted to confirmed compatibility. Full 32-bit model-name identifiers and 64-bit archive identities were checked for 863 named models. Unknown model identities remain IDs.

## How this was decoded and checked

The initial SixNG archive-scanner cache had no weapon families and missed chunked metadata, producing empty preset lists. The new reader extracts each complete resource with ViceRPF 0.3.3 and decodes the raw PSIN/LSCH stream with **SixNG 0.38.1**, pinned commit [`fc396114928b9ba925a7e0dae4bd19fa7f37f580`](https://github.com/holdmysocks/SixNG/tree/fc396114928b9ba925a7e0dae4bd19fa7f37f580). The small [Rust adapter](walk-weapon-decoder.rs) adds independently hash-checked schema-field aliases used by the catalog builder, retaining original numeric fields in the raw records. Cache emptiness was not accepted as evidence of absent options.

Verification re-reads all 154 raw files, checks sizes and SHA-256 digests, parses their wire schemas and block tables independently, and compares scalar fields directly with raw bytes. It checks imported metadata against the hashed decoder output, exact counts, model identities, both weapon resolvers, style references, clip-set joins, offline search, negative searches, pagination and page links. Full library verification and database audits are also required before publication. No game archives were changed, and no game session, spawning, attachment-fitting, rendered finish or performance test was performed.

Credit: **holdmysocks and SixNG contributors** for the raw decoder, weapon schema, condition and preset resolver; **Ethan Aldrich / ViceRPF** for independent archive reads/XML conversion; and **RageTools/OpenRage contributors** for the retained name vocabulary lineage. `walk-weapon-data.cjs` is adapted from SixNG's GPL-3.0-only weapon resolver and retains **GPL-3.0-only** coverage. Existing ViceHook, Kerosene, NativeDB and other source credits remain applicable to the older catalogs. These new rows describe local file metadata; entry-count percentages are not code-authorship percentages.

## Refresh

```text
node --no-warnings walk-weapon-cache.cjs
# Build the pinned SixNG source with walk-weapon-decoder.rs copied to
# crates/sixng-core/examples/frlib_batch.rs, then run that adapter on
# Lab/bench/walk-weapons/sources.json and its decoded output directory.
node --no-warnings walk-weapon-import.cjs
node --no-warnings walk-weapon-pages.cjs
node --no-warnings browse.cjs
node --no-warnings verify.cjs "Walking styles and weapon modifications"
node --no-warnings audit.cjs
```

The importer additionally uses the private tool indexes, model-detail cache and hash-matched name cache; these are build inputs, not included game assets. The adapter and import scripts are provided for review and adaptation. Offline pages and exported tables work without the game or decoder tools.
