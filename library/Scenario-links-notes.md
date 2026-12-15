# Scenario definitions and animation references · December 13, 2026

[Browse scenario links](Scenario-links.html) · [Definitions](Scenario-definitions.csv) · [Conditionals](Scenario-conditionals.csv) · [Dictionary routes](Scenario-dictionary-routes.csv) · [Clip candidates](Scenario-clip-candidates.csv) · [New story clips](Scenario-story-clips.csv)

[Scenario layouts](Scenario-layouts.html) compares the scenario IDs in a further 25 files with this definition inventory. The [comparison](Scenario-layouts.md) keeps three unmatched IDs visible.

## What the local files added

The earlier family index covered 23 selected scenario-info files and recognized only the base record type `_0x4D378A77`. The new scan reads the declared root arrays of **29 identified info files and 21 conditional-animation files** in the archive inventory, including animals and specialized record types.

| Dataset | Local coverage |
|---|---:|
| Scenario definitions | 2,309 distinct IDs, 20 record types |
| Additional definition IDs beyond the old family table | 1,292 |
| Conditional-animation records | 2,611 |
| Scenario → conditional references | 2,935; every target exists |
| Menu scenario IDs corroborated by local definitions | All 1,424 |
| Definitions absent from the menu list | 885 |
| Scenario → dictionary routes | 2,887 resolved; 48 zero references retained |
| Exact clip-ID matches in the resolved dictionaries | 2,884 candidate rows across 1,390 scenarios |
| Additional story dictionaries decoded | 255, containing 256 verified clip metadata records |

All 1,017 old family IDs remain present with the same source family. The 413 menu references previously absent from that narrow table now have local definition records in `scenario_definitions`. Original family and menu-import tables are retained as historical views of their earlier scope; they were not silently relabeled or overwritten.

Menu labels remain credited to Kerosene. The local ID match corroborates the definition's identity, not every English description, actor restriction or behavior implied by the label. The 885 non-menu definitions are not automatically 885 additional playable animations; specialized definitions can have no conditional group in this array.

## The chain and its namespaces

1. An info definition's `_0x61E6069A/_0x61E6069A/Item` array references conditional IDs. All 2,935 references match a record in the 21 conditional files.
2. A conditional's `_0x53EEC045` value is looked up in the existing `clip_sets` table. Its dictionary ID is then resolved against the primary animation inventory or the newly decoded story dictionary table. The set variant/flags are retained separately.
3. The `_0xCACFB128` reference token is normalized from explicit hexadecimal or a symbol such as `Base` using JOAAT. A candidate is created only when that clip ID exists **inside the resolved dictionary**. Clip ID alone is not a global identity.
4. Each candidate retains the actual clip name, dictionary source, occurrence number and measured metadata duration. Its source table is recorded as `clip_inventory` or `scenario_story_clips`.

The conditional `_0xB896F253` array is preserved as ancillary references. It is **not** assumed to contain dictionary IDs. Scalar fields, raw flags and the full record XML remain available for further work. Runtime conditions, selection order, enter/exit rules and actor/prop alignment have not been evaluated.

Example: scenario `9bd450a8`, labeled **Fishing (Male)**, resolves to `ambient@scenarios@stand@fishing@male_a@average@base@lod`, with a matching `base` clip of **4.000 s**. This is a file-backed candidate and duration, not proof that it plays for every actor or at every location.

## Recovering the story references

The primary clip inventory indexed `anim.rpf`. The 299 conditional records whose dictionaries were absent from it referred to **255 distinct dictionaries in the story archive**. Their files were already listed in the archive inventory; their clip details were not yet indexed.

All 255 were decoded from `pack/story000/story000.rpf` using SixNG 0.38.1. For each dictionary:

- its internal name matches the stored JOAAT;
- ViceRPF independently recomputes the 64-bit name hash, which matches its archive entry;
- the physical index entry's uncompressed size matches the archive metadata;
- a separate ViceRPF extraction is hashed, with its raw SHA-256 retained;
- every returned clip is retained, with name-hash, finite duration and missing-window checks.

All **256 clips passed**; none were excluded or fabricated. They are stored separately in `scenario_story_dictionaries` and `scenario_story_clips`, leaving the original `dictionaries` and `clip_inventory` snapshot intact.

Nested archive offsets must be resolved to the physical outer archive. For the Tyrone TV example, a child offset of 220,950,528 plus the parent archive's 2,281,050,112 and the 16-byte entry header gives `pack/story000/story000.rpf@95218010`. The existing `archive_entries.payload` mapping already handles this; the new reader uses that mapping instead of treating the child offset as physical.

Scenario `988ba86e`, labeled **Tyrone Lite Sit Sofa Rightside Watch TV (Male)**, resolves to that dictionary and its `base` clip, **4.000 s**. The internal dictionary name, both identifiers and the clip metadata independently agree.

## What remains unresolved

Three conditional set IDs are absent from `clip_sets`: `a47fe308`, `67c27ce7` and `40aea183`, in conditional records `00449b5c`, `97313739` and `70b6b08f`. None is referenced by the 2,935 direct info-array links in this scan. They remain recorded; no dictionary was guessed.

Forty-three conditional records have a zero reference, used by 48 info links. These remain zero, not treated as extraction failures or silently replaced with a default.

Three resolved dictionary routes have no matching indexed clip ID: two boar eating-carcass routes and the XXL seated item-use route listed in `Scenario-links-report.json`. Their dictionary identities are known; the requested clip match remains unresolved. No nearby clip was substituted.

This scan covers 50 identified resources and their declared arrays. It does not establish every engine-generated state, every unidentified metadata resource, or successful runtime playback. A clip duration is not necessarily the time until an actor reaches a pose.

## Sources, validation and refresh

[Scenario-source-manifest.json](Scenario-source-manifest.json) records archive paths, entry hashes, sizes and raw/XML SHA-256 values. [Scenario-story-report.json](Scenario-story-report.json) records the 255 story dictionary sources, hashes and cache digests. The local executable's PE timestamp is checked as **1794606036**, build **1.0.2.1**.

ViceRPF 0.3.3 converts the metadata to XML. `scenario-parse.ps1` parses it with external entities disabled, retains every direct root record regardless of subtype, and checks declared array counts. Unknown fields are preserved. The original library's archive-offset and clip-set work is reused and cross-checked; Kerosene supplies the attributed menu labels.

Refresh from this same local build:

```
node scenario-cache.cjs
powershell -File scenario-parse.ps1
node --no-warnings scenario-links.cjs
node --no-warnings scenario-story-clips.cjs
node --no-warnings scenario-links.cjs
node --no-warnings verify-scenarios.cjs
node --no-warnings browse.cjs
node --no-warnings verify.cjs "Scenario definitions, animation chains and story clip metadata"
node --no-warnings audit.cjs
```

The initial links pass allows the story-reader to identify references missing from the primary inventory; the second incorporates their independently checked dictionaries and clips. The story reader is repeatable and retains a per-build cache.

Lookups:

```
node --no-warnings find.cjs scenariodef 9bd450a8
node --no-warnings find.cjs animroute fishing
node --no-warnings find.cjs animcandidate watchtv
node --no-warnings find.cjs storydictionary tyrone
```

No game session, animation playback, modification of the installation or runtime behavior test was performed.
