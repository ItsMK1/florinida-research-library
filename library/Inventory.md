# Florinida FR · Series X 1.0.2.1 research inventory

Offline inventory and consistency checks complete. Runtime behavior still needs testing.

2026-12-25 01:00:41 · Riyadh · [Library](Library.html) · [Functions](Functions.html) · [Clip search](Clip-index.html) · [Findings](Findings.md) · [Usage](README.md)

| Coverage | Indexed | Unresolved or qualified |
| --- | ---: | --- |
| Files in 22 archives | 1,255,039 | 643,935 original names and 72,768 [archive matches](Archive-names.md), 428,909 [community archive links](Community.html) plus 4,212 [language file matches](Language-tables.md) from 324 candidate names, 233 [route names](Waypoint-names.csv), 5,641 [additional file matches](File-names.md), 7,437 [story dictionary names](Story-motion.md), 266 [world dictionary names](World-motion.md), 30,863 [embedded names](Embedded-names.md), 3,177 [matches from animations](Motion-matches.md), 1,321 [matches from conversation files](Conversation-files.md) and 44,059 [audio file matches](Audio-names.md). 12,218 unnamed entries across 11,759 distinct hashes. |
| [Enumerations](Enumerations.html) | 33,900 member rows | 1,884 IDs across 1,913 definitions. 11 IDs have conflicting member values. [Scope and exclusions](Enumerations.md). |
| [Player actions](Interactions.md) | 1,053 records | 17,812 of 18,366 calls have literal matches. 554 remain unlinked. 19 verb prompts match, three candidates are unverified and nine verbs are unnamed. |
| [Goal context inputs](Contexts.html) | 10,109 calls | 8,285 have a literal input. 1,824 remain unresolved. All 16 hash candidates are unverified. [Methods](Contexts.md). |
| [Waypoint recordings](Waypoints.html) | 3,855 routes | 270,335 primary nodes, 102 secondary records and 6,213 linked calls. [Methods](Waypoints.md). |
| [Speech streams](Speech-streams.html) | 228,313 streams | 180,346 line references. 159,353 have one candidate and 20,993 remain unresolved. 3,709 measured intervals differ by at least 1 ms. [Evidence](Speech-streams.md). |
| [Audio file names](Audio-names.html) | 60,739 files | 60,731 distinct names. 44,059 newly named entries include 44,000 in scripted speech banks. 3,270 player speech files remain unnamed. [Evidence](Audio-names.md). |
| [Conversation lines](Conversation-lines.html) | 180,346 references | 153,095 distinct labels. 36 rows are missing from one locale, 347 from all locales and two have no table. [Evidence](Conversation-lines.md). |
| [Conversation keys](Conversation-keys.html) | 68,695 keys | 741 lists and four indexes. 68,452 candidate labels and 243 unresolved keys. 684 keys match direct script inputs. [Evidence](Conversation-keys.md). |
| [Conversation files](Conversation-files.html) | 745 files | 738 named lists, seven unresolved files and 585 language files with new names. 684 of 687 direct keys match named lists. [Method](Conversation-files.md). |
| [Names from animations](Motion-matches.html) | 3,177 files | 1,778 candidate names from clip and dictionary text. 1,208 files have two stored identifiers. [Evidence](Motion-matches.md). |
| [Embedded animation names](Embedded-names.html) | 34,051 files | 8,443 ZPM and 25,608 ZAD files checked against both archive keys. 3,188 were already named. [Evidence](Embedded-names.md). |
| [World animation dictionaries](World-motion.html) | 272 dictionaries | 2,979 clips in five archives. 418 have missing windows. [All seven archives](World-motion.md). |
| [Animation file coverage](World-motion.md) | 62,384 ZCD files | 479,287 clip occurrences. 442,233 passed metadata checks and 37,054 have timing withheld. The primary scan also encountered five files of other types. |
| [Story animation dictionaries](Story-motion.html) | 9,189 dictionaries | 181,472 clips, including the 256 earlier scenario clips. 36,629 have missing windows. [Evidence](Story-motion.md). |
| [Programs](Programs.csv) | 746 | 5 unnamed. All decoded to end. |
| Procedures | 572,590 | 965 without a readable frame declaration. |
| [Native functions](Native-reference.csv) | 6,829 | 4,776 unnamed in NativeDB. Original confidence retained. 29 lack a direct call. |
| [Native label comparison](Name-review.md) | 2,619 provisional additions | 102 review cases and 2,055 estimates remain unresolved. |
| Native call sites | 1,310,990 | Recorded slot counts and references. Static order does not prove execution. |
| [Story layouts](Story-layouts.md) | 2,309 | 6 without a candidate layout ID in scripts. |
| Scenes | 516,183 | 48,082 two-person entries. The role of each person needs context. |
| Ambient points | 478,746 | Location and scenario IDs. Some positions are relative. |
| Motion graphs | 443 | 18,934 nodes. |
| [Fleet](Fleet-and-uniforms.html) | 373 models, 3,879 factory configurations | 81 service or utility candidates. Equipment and livery records require compatibility checks. |
| [Uniforms](Service-notes.md) | 22 kits, 493 outfit records | 429 kit-specific item variants. Includes additional outfit variations. |
| Primary animation scan inputs | 52,922 with verified detail | 0 pending, 6 excluded after validation. Story and world dictionaries are reported separately. |
| [Unverified clip IDs](Unverified-clip-IDs.csv) | 3,905 records | 3,898 records are from five non-ZCD files and seven are from the excluded ZCD. All remain outside timing and preview results. |
| Clip occurrences | 294,829 | 7,514 repeat a clip ID within a dictionary. |

| [ViceHook reference](ViceHook.html) | 92 source files | Commit-pinned upstream research, SDK and catalogs; runtime claims not repeated locally. |
| [Menu catalogs](Menu-catalogs.html) | 35,173 records | Kerosene scenario animations, spawners and other catalogs plus ViceMenu hierarchy and appearance labels. Menu candidates are not runtime confirmations. |
| [Global vehicle part metadata](Global-parts-notes.md) | 32,804 records | 115 performance part/slot pairs corroborated; duplicate IDs and three decal-slot discrepancies retained. Effects untested. |
| [Local scenario definitions](Scenario-links.html) | 2,309 | 50 info/conditional resources; all 1,424 menu IDs corroborated. Conditions and playback untested. |
| [Additional story clips](Scenario-story-clips.csv) | 256 clips in 255 dictionaries | Dictionary identifiers, clip-name hashes, durations and missing-window checks passed. |
| [Ambient character/weapon sets](Ambient-modelsets.html) | 5,674 sets, 10,291 members | Exact model-set associations with 351,325 world-point records. Character direct asset fields are zero; other references and runtime selection remain unresolved. |
| [Walking styles](Walking-styles.html) | 280 human/animal archetypes | 3,541 collections; unnamed IDs, zero references and opaque fields retained. Runtime selection untested. |
| [Weapon options and modifications](Weapon-options.html) | 1,557 declared choices, 737 unambiguous builds | All 141 identified base metadata files scanned. All 825 raw presets retained; 88 unresolved builds, including two conflicting finish cases, documented separately. |
| [Weapon finish variants](Weapon-finish-variants.csv) | 1,301 | 2,634 surface records; one referenced surface unresolved. Rendered appearance untested. |
| [Named placements](Named-placements.csv) | 41,121 | Names match both identifiers; script/layout links remain candidates. |

The inventory describes the files available to these tools for this exact build. A hash is not a verified behavior. See Progress.md for the complete dataset list. No assets were bundled and no game session was started.

## Dictionary exceptions

- canonical@legacy · anim.rpf@105af8010 · name mismatch
- canonical@source · anim.rpf@105b03010 · name mismatch
- gameplay@ai_combat@gang_m@longarm@base@standing@aim_intro@high_int@holstered@idle_turn@stance_lw@rh_2h · anim.rpf@6cf11010 · missing windows
- generated@source · anim.rpf@105b45010 · name mismatch
- pipelined@source · anim.rpf@10608b010 · name mismatch
- standard_poses@male · anim.rpf@105af5010 · name mismatch
