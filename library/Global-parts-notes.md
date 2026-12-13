# Global vehicle part metadata · December 13, 2026

[Library](Library.html) · [Part records](Global-vehicle-parts.csv) · [Slots](Global-part-slots.csv) · [Model links](Global-part-model-links.csv) · [Comparison results](Global-part-comparisons.csv) · [Performance evidence](Performance-part-evidence.csv)

## What the new local scan establishes

The base resource `data.rpf/4709429e5ea758d5.zmt` contains **32,804** part records (`0caef606`), **32,801** distinct part IDs and **699** slot IDs. The resource has 971 label records; **651** of the observed slots have nonempty text labels. Null strings remain null. These are resource-scope counts, not the number of parts a vehicle accepts or an inventory of every archive.

The local executable's PE timestamp was checked as `1794606036`. ViceRPF independently extracted and decompressed the named entry to a temporary memory buffer: 14,876,672 bytes, SHA-256 `fc00b7674d3418f1ebab8576c20646c5e24954a930103cffdbb67d9b6ceea2c9`. The buffer was hashed and discarded. SixNG 0.38.1 decoded the corresponding indexed payload `data.rpf@1c396010`. The archive entry starts at `1c396000`; its payload follows the 16-byte header. [Source metadata](Global-parts-source.json) also records the decoded JSON hash and the compared vehicle export's hash.

## The 115 performance references now have local corroboration

All **115** part/slot pairs from ViceMenu's generated performance list match this local resource exactly:

| Slot | Local label | Part records matched |
|---|---|---:|
| `1324c9da` | Engine | 44 |
| `03bc4fb4` | Transmission | 3 |
| `3a25339a` | Brakes | 8 |
| `e6de018f` | Suspension | 60 |

There are no mismatched slot assignments among those 115 references. For example, part `13910c13` has slot `1324c9da` in the local `0caef606` records. The resource's label record for that slot says **Engine**.

This resolves where those IDs appear in local data. Their absence from the earlier `Vehicle-options.csv` export was a coverage difference: that export collects model-attached visual parts, decal references and selected factory links. It does not enumerate this entire base resource. The local corroboration does **not** establish acceleration, braking or suspension effects, upgrade levels or cross-model acceptance.

The earlier attributed ViceHook note remains historical. Use `performance_part_evidence` and this page for the additional local verification.

## Model-attached options and base parts: compare both identifiers

The 21,278 rows of `Vehicle-options.csv` were compared by **part ID plus slot ID**, retaining the model and source method:

| Comparison | Rows | Interpretation |
|---|---:|---|
| Exact part and slot | 7,376 | Safe static identity links between the two exports. |
| Part ID absent from this base resource | 13,899 | No match in this resource; not a claim that the part is missing from the installation. |
| Part ID present under a different slot | 3 | Both observations retained; no slot was silently overwritten. |

The three differing-slot rows come from decal records, not model-part definitions:

| Model | Part | Decal export's slot | Base resource's slot / label |
|---|---|---|---|
| `7a61b330` · '97 Benson | `8aee22ee` | `573f2ff0` | `655afdae` · Truckback Stickers |
| `7a61b330` · '97 Benson | `40d98ec2` | `573f2ff0` | `655afdae` · Truckback Stickers |
| `b12314e0` · '80 Yankee | `650b88a7` | `573f2ff0` | `655afdae` · Truckback Stickers |

The context or transformation between these slot fields is not established. This is a research discrepancy, not sufficient evidence to change the source decal records or declare either export wrong. `global_part_comparisons` explicitly marks them, and `global_part_model_links` contains only exact pairs.

## Three part IDs occur under two slots

IDs `9a3e147d`, `ac7038e1` and `76994d34` each occur once under `dc126c27` (**Exterior Roof Accessory Base**) and once under `b9c3d96f` (**Exterior Skidplates**). Their feature arrays differ. All six original records are retained by ordinal. Looking up a part ID alone must not collapse them into a single slot or feature set.

The table preserves `itemId`, brand, feature IDs and the complete decoded record. These fields are stored as metadata; no unverified item-label lookup or behavior has been assigned to them. Display strings are retained separately with their label groups.

## Use and refresh

Queries:

```
node --no-warnings find.cjs globalpart 13910c13
node --no-warnings find.cjs performancecheck brakes
node --no-warnings find.cjs partmodel lowline
node --no-warnings find.cjs global_part_comparisons "other slot"
```

The initial read-only decode used the installed SixNG executable, the existing `Lab/bench/md-index` index and `meta data --id data.rpf@1c396010 --dump --instances --out Lab/bench/global-parts` with the local game path. Keep caches separate for other game builds.

Run `node global-parts.cjs` to rebuild tables and CSVs from that cache. Run `node browse.cjs`, `node verify-global-parts.cjs`, `node verify.cjs "Global vehicle part metadata and performance corroboration"`, then `node audit.cjs`. Verification checks every stored part record against the decoded source, both fields of every model link, all 115 performance pairs and the deliberately retained discrepancies.

No game session was started, and no parts were fitted, removed or performance-tested. The original NativeDB definitions, factory presets and decal/model exports were not rewritten by this import.
