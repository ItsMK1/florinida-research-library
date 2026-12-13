# Ambient character and weapon model sets · December 13, 2026

[Browse sets and members](Ambient-modelsets.html) · [Sets CSV](Ambient-modelsets.csv) · [Members CSV](Ambient-model-members.csv) · [World usage CSV](Ambient-set-world-usage.csv) · [Source manifest](Ambient-modelsets-sources.json)

The library already had 7,039 vehicle-set member rows from four vehicle resources. This round adds the two previously unindexed ambient character/weapon resources, keeping the original vehicle table and world-point inventory intact.

| Source | Set records | Member records |
|---|---:|---:|
| `data.rpf/data/ai/ambientpedmodelsets.zmt` | 5,392 | 9,983 |
| `data.rpf/data/ai/ambientweaponmodelsets.zmt` | 282 | 308 |

Every declared XML array size matches its direct Item count. All root record types and members are retained. The SQLite tables contain each complete metadata record XML plus scalar values, raw attributes, member arrays and detail fields. CSV exports include parsed fields and arrays. Unknown fields keep their numeric identifiers rather than invented descriptions.

The direct member `_0xACEC22BE` field stores eight bytes. The indexed `asset_u64_le` is their unsigned little-endian integer, padded to 16 hexadecimal digits; `stored_hex` retains the original bytes. All 9,983 character member records store **zero** here. Their nonzero `_0xCAD4FAD7` values are kept separately. They are not asserted to be model IDs, preset IDs, or links to another set simply because numbers coincide. Eight weapon members match previously verified prop names by their exact 64-bit identity, including `prop_am_tool_hammer_01a`. Other asset names remain unknown.

`_0x18514390` is retained as a raw numeric token. The importer does not convert it into a spawn probability. Detail record types, null markers, empty arrays, zero references and duplicate asset choices are preserved. Symbols emitted by the converter, such as `kAi`, are normalized with lowercase UTF-8 JOAAT and independently checked with ViceRPF; their original spelling remains in the raw fields.

## World-point associations

An exact equality between the existing `ambient_points.model_set` value and a new set ID yields:

| Set source | Matching world-point records | Distinct matching sets |
|---|---:|---:|
| Character | 350,693 | 2,841 |
| Weapon | 632 | 157 |
| Total | 351,325 | 2,998 |

The 42,696 aggregate rows group by set kind, set ID and point scenario ID, retaining point counts and distinct source counts. These are identifier associations; they do not establish that a point will spawn, which member the engine selects, selection conditions, or member probabilities. The remaining 79,585 points with non-null model-set IDs have no match in these two resources; they are not declared invalid. Vehicle resources and other namespaces require separate checks.

For example, character set `e343854a` contains a member with a zero direct asset and `_0xCAD4FAD7 = 5dbc2d3e`. Both values remain separate. Resolving the latter reference is a future task, not a guessed character name.

## Validation and refresh

The local executable PE timestamp is checked as **1794606036**, build **1.0.2.1**. ViceRPF 0.3.3 independently extracts the raw resources for size and SHA-256 checks and converts them to XML. Source paths, archive hashes, raw digests and XML digests are retained. XML parsing disables DTDs and external entity resolution.

The verifier compares every imported field/member against the hashed parsed cache, independently checks symbolic hashes, recomputes world-point aggregates in both directions, confirms full-identity name joins, and tests offline search, negative results, pagination and links. No game session or spawning test was performed.

```text
node --no-warnings ambient-modelsets-cache.cjs
powershell -File ambient-modelsets-parse.ps1
node --no-warnings ambient-modelsets.cjs
node --no-warnings verify-ambient-modelsets.cjs
node --no-warnings browse.cjs
node --no-warnings verify.cjs "Ambient character and weapon model sets"
node --no-warnings audit.cjs
```

These records come from local build metadata, not copied menu rows. Existing verified prop names retain their original upstream attribution. ViceRPF supplies conversion and independent hash checks; the pre-existing world points were decoded with SixNG. Credits and tool versions remain in the library's attribution and findings.
