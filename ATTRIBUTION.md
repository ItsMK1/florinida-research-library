# Attribution and entry-count methodology

Snapshot: December 29, 2026. Denominator: **860,343 searchable catalog entries** in events.sqlite.

| Direct source category | Entries | Share |
|---|---:|---:|
| ViceHook/ViceMenu reference records | 31,004 | 3.6% |
| ScriptHook VI NativeDB, distributed through ViceHook | 6,829 | 0.8% |
| ViceHook picture links | 1,135 | 0.1% |
| Additional ViceHook SDK exports | 12 | <0.1% |
| ViceHook/ViceMenu plus NativeDB supplied through ViceHook | 38,980 | **4.5%** |
| Kerosene menu catalogs (0.11.0-alpha) | 19,742 | 2.3% |
| Kerosene Research additions (0.12.0-alpha) | 22,023 | 2.6% |
| Kerosene inventory additions | 1,391 | 0.2% |
| Kerosene part and wardrobe additions | 2 | <0.1% |
| Kerosene combined subtotal | 43,158 | **5.0%** |

The ViceHook subtotal combines three rows and the Kerosene subtotal combines four. Values are rounded independently. This measures this snapshot's search entry composition. It is not a percentage of authorship, original discoveries, source-code lines, bytes, input files or development effort.

The ViceHook reference subtotal counts catalog kinds upstream, upstreamapi, upstreammodel, upstreampart, upstreamplace, upstreammission and upstreamweapon, plus the ViceMenu rows in menu_entries and picturelink, hookapi and hookkey catalog records. The NativeDB subtotal counts catalog kind native. Kerosene counts its own menu_entries rows plus catalog rows with kinds kerosene, inventoryitem, communitypart and communitywardrobe. The full snapshot is available separately in kerosene_research and contributes no further entries to the denominator. The two verified names update existing script records. The 58,346 archive-name matches are locally computed joins and variants. Their first matching source is recorded in [Archive-name-matches.csv](library/Archive-name-matches.csv). ViceMenu supplied the first match for 13,095 distinct keys and Kerosene supplied 1,831. These links are excluded from the direct-import subtotals. The JSON breakdown is in attribution.json. The portable verification script recomputes the counts from the database.

Model names and menu membership records can reference the same model but are separate search entries. Locally checked calls, independently recomputed names and locally decoded game metadata are not counted as direct imports. They can still depend on upstream tools or terminology, so the remainder must not be described as entirely original work.

## Community sources

The [December 29 evidence guide](library/Patrol.md) credits letilav0 / VISE for 17 HUD records and marker observations, and Ethan Aldrich / ViceHook for four keyboard exports, scene documentation and ViceMenu observations. The 14 marker comparisons combine community reports with local name checks. Only the four direct SDK additions enter the ViceHook subtotal for this batch.

The [December 28 research notes](library/Research.md) credit ViceHook and NativeDB, ACDevkit and Kerosene contributors, letilav0 / VISE and skicarver522 / VI-Emotes. The notes include the VISE license. Revisions to existing records count as annotations. The eight new ViceHook SDK records are counted once. See [source hashes](library/Research.json).

The [business and venue dataset](library/Business-locations.md) adds 910 searchable records from local Series X metadata read using ViceRPF. Categories include inferred labels.

The [December 25 tuning supplement](library/Tuning.md) credits letilav0’s VISE and includes its MIT license. See [the source manifest](library/Tuning.json) for pinned revisions and input checksums.

The [December 23 call explorer](library/Native-fieldwork.md) credits ViceHook, OpenRage and VISE for the label comparisons. Its 464 local call observations add context to 15 existing records. The [input manifest](library/Native-fieldwork.json) pins file digests and the five upstream revisions.

The [December 22 source comparison](library/Community-merge.md) lists ViceHook, Kerosene and VISE updates. The [evidence file](library/Community-merge.json) includes pinned inputs and per-record credits. We excluded annotations on existing records from the direct totals.

[Credits, licenses and methods](library/Community-credits.md) and [pinned revisions](library/Community-sources.json) cover the December 21 update. DurtyFree and Pleb Masters supplied 143,553 first matches, OpenRage 135,806 and ViceHook 11,830. Those 291,189 locally matched archive names are separate from the direct import percentages. Kerosene supplied 1,391 additional inventory entries. VISE contributed comparison data and names for explosion profiles. The 560 additional game records use DurtyFree data.

## Authors and sources

- **Ethan Aldrich / 0x000NULL and ViceHook contributors:** [ViceHook](https://github.com/0x000NULL/vicehook), pinned commit 39a09cc695c916ca10831816a7c93716db08ffd2; earlier native table v0.3.2. Original research, SDK references, ViceMenu model memberships, appearance options and generated catalogs. MIT notices are preserved.
- **modpapi and ScriptHook VI NativeDB contributors:** [ScriptHook VI](https://github.com/modpapi/scripthook-vi), NativeDB supplied through ViceHook, **CC BY 4.0**. Attribution is not assigned solely to ViceHook. Original data notices and licence text are included.
- **ACDevkit and the Kerosene contributors** supplied the [public research database](https://kerosene.gg/research/database/) dated December 14, 2026, corresponding to [v0.12.0-alpha](https://github.com/ACDevkit/Kerosene/tree/b7ab6d319d63040d505060cc14e0655363188218). The library retains all original fields and table credits, indexes the 22,023 additional records, and links two [verified script names](library/Script-name-kerosene.csv). See the [source manifest](library/Kerosene-research-source.json), [credits](LICENSES/Kerosene-0.12-README.md) and [third-party notices](LICENSES/Kerosene-0.12-THIRD-PARTY.txt). The MIT license matches the earlier version.
- **ACDevkit and the Kerosene contributors:** [Kerosene](https://github.com/ACDevkit/Kerosene), v0.11.0-alpha, commit e185d444912bb926d7f6a9d07d6467403c50535e. Scenario labels/groups, spawners, wardrobe, body metadata, controls, locations, weather, presets and research context. Its README credits and third-party notice are included in LICENSES.
- **KLVS and Z-ROX:** acknowledged research and body-shape source lineage described in Kerosene's notices. Preserve this visible credit in documentation and credits interfaces. GPL-derived mappings retain GPL-3.0-or-later coverage.
- **holdmysocks / SixNG and contributors; TheoBIET / OpenVI:** [SixNG](https://github.com/holdmysocks/SixNG), notably 0.38.1, for local decoding, model/animation inspection, motion-format documentation and the body-control naming lineage. The raw walking/weapon reader is pinned to commit fc396114928b9ba925a7e0dae4bd19fa7f37f580. The adapted library/walk-weapon-data.cjs resolver retains GPL-3.0-only; its credit and change notes are in library/Walk-weapon-notes.md. GPL-3.0 licence text is included.
- **DurtyFree and contributors:** [GTA VI data dumps](https://github.com/DurtyFree/gta-vi-data-dumps), credited by Kerosene for ped body metadata.
- **GTADB.ORG and contributors:** copyright 2025–2026, [GTA VI Landmarks Data](https://map.gtadb.org), **CC BY 4.0**. Kerosene reformatted positions and added groups/regions; this library further converts them to searchable database/CSV records. Positions remain community estimates.
- **ViceViewerVI / OpenVI-CE name-list contributors:** model-name lineage credited by Kerosene and retained here.
- **letilav0 and VISE contributors** supplied [v0.6.0 signature research](https://github.com/letilav0/VISE/tree/e3be05ee3bf494edc08623b4a35f9392225013b2) used in [three provisional native decisions](library/Native-signatures.md) across 4,367 local calls. These annotations add no separate catalog entries.
- **OpenRage contributors** supplied the [OpenRage](https://github.com/openragee/openrage) 0.2.0 proposed labels and estimates used in [4,776 native annotations](library/Name-review.md), under MIT. The [script type index](library/Script-types.md) also uses 1,386 OpenRage names checked against both identifiers. The annotations and separate type browser add no entries to the main catalog. The two OpenRage text inventories provided 279 additional searchable spellings for 540 file entries. Each spelling contributes one entry to the catalog. See LICENSES/OpenRage-MIT.txt.
- **RageTools OpenRage, Two-Play OpenRAGE and ViceRPF authors:** tools used for archive-name recovery, independent hash checks and format comparisons. Findings.md records the tested versions and observations. Their executables are not bundled.
- Additional research contributors, including **letilav0/VISE**, **KillianG/gta6-mod-sdk**, **worldsmith/worldsmithh**, **Modmee**, **nvianin**, **dschmidt10**, **xuanwoa** and the contributors named upstream, retain their original attribution through the included Kerosene notices and source links.

Changes made here: indexing and grouping, typed CSV/SQLite exports, offline search interfaces, normalized identifiers, explicit confidence/source labels, independent hash and metadata checks, and local relationship analysis. Copied labels are not presented as new discoveries. The public package omits the private lab, tools, game files and temporary outputs.
