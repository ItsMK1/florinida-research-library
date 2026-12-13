# Research queue · December 13, 2026

[Library](Library.html) · [ViceHook additions](ViceHook-notes.md) · [Verified progress](Progress.md)

The current batch imported pinned ViceHook references and independently checked model names, native instruction sites and placement joins. This queue records unanswered questions; entries are not claims of game behavior.

| Priority | Question | Existing evidence | Next useful check |
|---|---|---|---|
| 1 | Why does the add-part site count differ? | Our full saved listing scan finds 83 sites in 26 programs; the older upstream money/looks note reports 109 in 26. | Compare the exact upstream scan inputs and match rules. Preserve both counts until the difference is explained. |
| 2 | How do base-resource parts relate to model/decal slots? | All 115 performance pairs now match local base metadata. The new scan links 7,376 model-option rows exactly and retains three decal-slot discrepancies. | Follow the three decal mappings and preserve both slot contexts until the transformation is understood. Performance effects and acceptance still need their own evidence. See Global-parts-notes.md. |
| 3 | Which newly named props belong to which encounter roles? | Named placements now connect 2,029 model identities to 37,790 records across 1,146 layouts. | Start with cash bundles, bags, security and fire personnel; follow exact entity references into the relevant routine and distinguish candidate layout links from direct use. |
| 4 | What do player-switch flags control? | Nine direct sites in five programs match the upstream CHANGE_PLAYER_PED lead; local NativeDB remains unnamed. | Compare caller argument flow and actor roles at all nine sites. Runtime semantics remain an upstream claim until tested locally. |
| 5 | How are weapon request modes used? | 231 VI_GIVE_ITEM_TO_PED_ASYNC sites locally checked; upstream documents request fields and cheat examples. | Separate constant and forwarded request construction, keeping mode, amount, preset and equip fields distinct. |
| 6 | What claims need runtime confirmation? | Vehicle performance effects, changed-model missions/saves, prisoner entry, paired custody playback and cross-model part compatibility remain unresolved. | Record a specific layer/build, inputs, observed state and result when an authorized game test is performed. |
| 7 | What do the unresolved scenario references mean? | The 50-resource scan adds 2,309 definitions, traces every info-to-conditional link and decodes 255 story dictionaries. Three conditional set IDs and three dictionary-scoped clip matches remain unresolved; zero references are preserved. | Inspect those exact source records and selection fields. Keep dictionary identity, clip identity and runtime conditions separate. See Scenario-links-notes.md. |

Refresh upstream references intentionally with `snapshot-vicehook.ps1`, then run the import, local cross-check, named-placement join and verification commands in README. Cached upstream code is reference material; it is not executed by the import. Continue to preserve the original NativeDB confidence labels and source/licence notices.
