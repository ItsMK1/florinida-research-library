# Script names and native label review

Series X 1.0.2.1 · December 21, 2026 · [Library](Library.html) · [Functions](Functions.html) · [Comparison CSV](Native-label-review.csv) · [Script matches](Script-name-matches.csv)

## Storage unit puzzle script

The OpenRage archive vocabulary supplied `utilitymarkingspuzzlestorageunit`. The script ID `b1501266` and archive key `d179106051a0e445` both match entry 2838 in the story script archive. ViceRPF confirmed the long key. The linked layout includes `prop_am_notes_markings_puzzle_01a`.

**741 of 746** scripts have names. The five remaining IDs are `28497506`, `3696363d`, `57612abc`, `6d980871` and `f826e688`. Earlier investigations below refer to the set open at the time.

## Two script names from task and encounter clues

The [task matches](Script-name-tasks.csv) brought script coverage to **740 of 746**. Each spelling matches both the stored 32-bit JOAAT and 64-bit script archive hash. ViceRPF and the independent JavaScript implementation agree.

- **ambientobjectiveflowtasks** (`eb70469c`) links to 16 layouts, including [grocery delivery](Stage-records.html#4928d7aa.544.96d0ef1f), motel haircut and mechanic intro. This mix suggested the search terms. Layout `9736d046` still has no verified spelling.
- **trunkcollisionpredatoralligator** (`97b68a88`) shares a name with its layout. The [gator and driver recording](Story-motion.html#48bc100c) and model `crr_alligator_american_m_02` in the layout provided clues. The basename matches the layout ID. The path with the `scriptlayout/` prefix matches archive key `74146ed6` and file hash `e39643faae54d79b`.

The [remaining overlap](Script-review-overlap.csv) contains two calls to `24e30812cedc0559`. Naming the first program moved 37 calls out of the unnamed group. The 102 disputed native labels and all original call sites are unchanged. These checks establish names only. Gameplay remains untested.

## Two names from story animations

The [two script spellings](Script-name-recordings.csv) brought the earlier total to 738 of 746 programs. The [layout records](Story-name-matches.csv) supply a separate check. Each script name reproduces the stored JOAAT and 64-bit archive hash. Each layout basename reproduces the internal layout ID, and adding `scriptlayout/` reproduces both archive identifiers. Both layout keys occur in the same routine in each corresponding program.

| Program | Verified name | Layout basename |
| --- | --- | --- |
| e15a8196 | smallcamperspotsmithridatismguy | smallcamperspotsmithridatismguy |
| c4b4af16 | smallcamperspotsperineumsunningguys | perineumsunningguys |

The [sunning guys dictionary](Story-motion.html#210b6720) provided a search phrase for c4b4af16. The model stem `ex_discoscpsg_m_00` matches asset 6a67a1ed8e0cddd5 and model ee14eafd in layout 8193cbb1. The animation and model clues led to candidates. Only the hash checks established the spellings. Actual playback remains untested.

### Story recording in e15a8196

The [recording dictionary](Story-motion.html#e428b918) includes the same table name used at [call 000342](Text-calls.html#e15a8196.000342). Its only clip shares a model name with [a placement](Asset-list.html#10328931058ed165) in the corresponding layout. [Both comparisons](Story-motion.md) support a connection to the encounter. The recording path contains the phrase `mithridatism_guy`.

## Text calls in unnamed scripts

[Text calls](Text-calls.md) traces 17 inputs in three unnamed scripts. In a newly named program, one [proposed table request](Text-calls.html#e15a8196.000342) in e15a8196 identifies a table with just one row. The same program uses that row key before a proposed prompt call.

## English text keys in unnamed scripts

[Text keys](Text-keys.md) compares 72 occurrences in the six unnamed scripts with local table indexes. The [Ocean Beach key](Text-keys.html#2b180578) occurs in four scripts. A [different key in murderisland](Text-keys.html#f9cbfff2) precedes a disputed call. Both questions remain open.

## Scenario constants in b1501266 and eb70469c

[Two calls in b1501266](Scenario-calls.html#b1501266.001222) share the same scenario key and coordinates. In [eb70469c](Scenario-calls.html#eb70469c.01d27f) all six switch cases and the default branch rejoin before the scenario call. Program b1501266 remains unnamed.

The [layout comparison](Scenario-layouts.md) includes two sites in b1501266 matching a standing cellphone scenario. In eb70469c, two other sites match a [standing scenario](Scenario-layouts.html#17dde815.7) and a kneeling scenario. The constants cannot establish a particular layout, action or script name.

## Other input paths at bf3072e0cffae89e

[Interaction inputs](Interaction-inputs.md) accounts for the remaining 360 sites, including two alternate lookup paths and a possible action in [eb70469c](Interaction-inputs.html#eb70469c.03cfe4). The native label remains disputed.

## First-argument fields at bf3072e0cffae89e

[Interaction fields](Interaction-fields.md) adds 721 checks outside the array sample. Of these, 267 share an offset with writes in the same program. All 30 checks in the field sample for eb70469c have a candidate action. The first argument is passed directly between the two routines for one of those checks. The exact predicate remains unknown.

## Bison and fe34bda9fcf6b6b6

[Two routines in fc5335b8](Route-matches.html#fefd644f) contain the Bison ID and calls to 4a85500. The recording shares its two identifiers with a vehicle model. Occurrence in a routine establishes neither argument flow nor a native label.

## Waypoint field reads

[Route fields](Route-fields.md) finds 21 possible matches among 38 vehicle task calls using a field. One of these calls has a matching write on a path within its own routine. The task label and the name of 28497506 remain open.

## Route switches in 28497506

[Route endpoints](Route-endpoints.md) compares the two twelve-case switches with numbered layouts and route starts. Eleven recordings align with the corresponding layouts. Case zero has no matching recording in the local index. Neither the script name nor the task label is established by distance.

## Indexed inputs for bf3072e0cffae89e

[Interaction arrays](Interaction-arrays.md) links 346 checks to possible writes of interaction results. Four checks retain multiple action IDs. The matches do not identify the exact condition tested.

## Conversation evidence in two scripts

[Conversation paths](Conversations.md) records eight guarded stops in f826e688 and two character checks in 97b68a88. The latter now has the verified name trunkcollisionpredatoralligator.

## Reused audio label

[Audio keys](Audio-keys.md) compares the 14 direct keys of be5c23272279a9d1 and the three of 5bfcb7262f8cf3e0. They have different uses in the observed calls. The label remains disputed.

## Native call counts

[Native call paths](Native-paths.md) compares all local sites to the OpenRage summary. The four IDs with disputed labels and extra sites have paths to every call from their routine entries.

## Direct and helper paths

[Slot paths](Slot-paths.md) finds 450 disputed call sites across 40 IDs, including 154 checks for bf3072e0cffae89e and 87 calls to 24e30812cedc0559. The slot relationships document possible callers. They leave the native names open.

## Interface calls

[Interface slots](Type-windows.md) connects candidate routines to 43 call sites for nine disputed IDs. Fifteen types in 57612abc and eb70469c have ranges for both dynamic update interfaces. Shared routines and local routines are distinguished. The associations leave the labels open.

## Shared types in the six unnamed programs

[Type families](Type-families.md) finds six imported links to three target types. Program `57612abc` shares a target with five Cuban robbery scripts. The evidence narrows possible names without establishing the exact spelling. All six remain open.

## Vehicle speed and clearance

[Vehicle speed](Vehicle-speed.md) compares 44 calls to `5a75ddc1186c4668` with 42 to `097595d7b800f25d`. Five receive a measured speed. Four immediately use the same target local in a waypoint speed call. The first label stays under review and the second retains its inferred source name.

## Investigation context and emotion fields

[Investigation presets](Investigation.md) connects `1787362c8e3dd9d5` to context keys at +0x48 in 28 calls across 18 scripts. The investigation proposal is provisional. The source alternate and original placeholder remain available.

## Reused vehicle task name

[Vehicle tasks](Vehicle-tasks.md) compares all 72 calls to `6c140cf048131153` with 719 calls to the guide and secondary IDs. A copied input reaches both competing IDs in two places. A repeated guide call shows why repetition alone cannot identify their effects. Keep the label under review.

## Vehicle input flag

[Vehicle inputs](Vehicle-inputs.md) traces all 81 calls to `ce8d72ffbb04e340`. Of these, 34 pass zero, 32 pass one and 15 compute the flag. Both directions remain possible. The 128 related calls supply additional evidence for input identifiers.

## Layout identifiers in unnamed scripts

[Layout pairs](Layout-pairs.md) cover 19 pairs across the six unnamed programs. Four programs share their internal ID with a layout. The Fleeca comparison now includes a local label and five related virtual tables. Twelve layouts in `28497506` fit a shared prefix and numbered suffixes. Neither pattern establishes a script spelling.

## Interaction callback evidence

[Callback and field checks](Interaction-callbacks.md) link 54 bindings to 34 distinct calls to `bf3072e0cffae89e`. The same first-argument field is used in a registration and a callback equality test in `e15a8196`. The source proposal remains under review.

## Three provisional signature decisions

[Native signature checks](Native-signatures.md) compare the VISE v0.6.0 reports by letilav0 and contributors with 4,367 local calls. The goal context, text block and scene ownership proposals are now provisional. The [site export](Native-signature-sites.csv) includes 186 comparison calls. Original labels and warnings are preserved.

## Waypoint evidence

[Route metadata and call checks](Waypoints.md) support a vehicle waypoint task for native 24e30812cedc0559. The source signature warning remains open. The analysis also connects unnamed programs 3696363d and 28497506 with recorded routes at different evidence levels.

## Script identities

[Kerosene Research](https://kerosene.gg/research/database/) by ACDevkit and contributors supplied [two script names](Script-name-kerosene.csv), `atvspeedersstunt4x4` and `iecarcrashtrappedinfire`. Both matched the local JOAAT and 64-bit archive keys. At that stage 736 of 746 programs had names. The two later pairs of matches brought the total to 740.

The [preceding two matches](Script-name-references.csv) brought the library to 734. Search for `keysgohomeandsleep` or `compoundbikerdrugfacility` in the library or use **Called by script** in Functions.

The search used tokens from the local archive name scan, dictionary and clip names, OpenRage text hints and previously matched program names. We combined adjacent tokens, common mission prefixes and suffixes, and word pairs and triples. For triples we compared the running hash of the first two words with the target hash after undoing the final mixing and last word. This generated many 32-bit collisions. In the first pass only 73 of 233,948 distinct candidates with a matching JOAAT also matched the 64-bit file identifier. A follow-up using recovered names, including intro and aftermath variants, supplied another seven.

The [67-name search](Script-name-followup.csv) expanded the vocabulary with words from local executable strings, clip names, OpenRage hints, numbered variants and common fragments of previously named scripts. The [Rust search tool](script-words.rs) checks both JOAAT and MurmurHash3 x64, using the low 64 bits of the latter. Its input is a UTF-8 text file with LF line endings. Supply lines of eight-digit program IDs and sixteen-digit file IDs separated by one space, followed by three lists of lowercase fragments, one per line. Separate all four sections by blank lines. Each list can contribute an empty fragment. The private search lists are excluded from the release.

For the [73-name pass](Script-name-text.csv) we expanded the search with words from 2,347 local English text tables, adjacent pairs and script family variants. Reversing the final hash steps for six candidate suffixes pointed to one shared prefix. The full spelling `multilevelmarketing` produced matches for `initiation`, `warehouse`, `leaderjob2` and `delivery1` through `delivery3`. All six full names passed both checks. The private text and word lists are excluded.

The [23-name search](Script-name-families.csv) used local text keys, script references and shared name fragments. Reversing the JOAAT steps for `waningsands`, `shorelinemarket` and `decordistrict` gave the same intermediate value, `c670e212`. All three complete names matched with the prefix `cubanjewelstorespree`. Two other pairs matched with and without `intro`, for `luciasmomm7` and `dirtdiggerdatatheft`. The dot in `animscript.game` is part of the hashed name.

The [21-name pass](Script-name-prefixes.csv) reversed candidate endings to look for shared prefixes. Removing `activities`, `openworld` and six other endings gave the same intermediate JOAAT state, `ebde35db`. All eight full names matched with `americas.worldevents.`. The search included periods and underscores between fragments. Two location labels in local text tables helped identify `cubanpaydayloanrobberyrockridge` and `cubanpaydayloanrobberysouthside`. Only full names matching both identifiers were accepted.

Four of the [six layout search matches](Script-name-layouts.csv) have positions within one layout unit of `bodybuilderleaderdeadlift`. A local text hint for `henchman` helped narrow the search. The [layout comparison](Script-layout-checks.csv) lists the three closest previously named programs for each of the 20 targets where positions were available. We compared distinct XYZ points per layout, excluded positions within 100 horizontal units of the origin to reduce local offsets, and excluded layouts shared with the target. Distances are the shortest 3D distances in layout units, rounded to two decimals. Shared locations and large layouts can give misleading matches. No eligible points were found for `e0ba051e`. Run `node library/script-layout-checks.cjs` in the extracted pack to reproduce this table.

The next pass combined local text and references for the remaining 14 IDs. For `27d41d9c` the Keys location and a sleep prompt suggested `keysgohomeandsleep`. For `e0ba051e` a constant in `compoundfinalchaptermethfacility` and a dependency on the enterprise module helped narrow the vocabulary to `compoundbikerdrugfacility`. The second script had no eligible layout points. Both complete names passed the two identifier checks.

The [script comparison](Script-call-checks.csv) lists the three previously named scripts with the strongest overlap in external routine calls for each of the 14 targets. We count each destination program and routine pair once per calling program. A shared destination contributes one divided by its number of distinct external calling programs. Higher scores favor uncommon destinations. Ties use shared target count and then program ID. Large scripts may score highly simply because they call many routines. Use the table for search ideas only. Run `node library/script-call-checks.cjs` in the extracted pack to repeat the comparison.

Each script match CSV records the discovery hint. The plus signs show a search split and need not correspond to word boundaries. Each accepted lowercase name must reproduce both the program JOAAT and the name64 value of the same zscript record in Resources.sqlite. ViceRPF 0.3.3 computes both values, and the release verifier independently computes both values in JavaScript. An identifier match establishes the script name. The name alone does not establish mission behavior.

## Original leads for 12 scripts before the Kerosene comparison

All 12 have [searchable clues](Script-clues.csv) with [116 constant occurrences](Script-clue-sites.csv). Search the script category for `ie_atss`, `ie_tcanm`, `ie_trapf` or `discoscs3`. Each clue word hashes to a constant at the listed site. Common terms such as `main` carry little identifying information. The research leads also draw on local text and layouts. They describe possible topics, and none of these candidates supplied a new dual-hash script name.

### Shared constants for the unnamed scripts

Search the script category by an eight-digit hexadecimal value, such as `d8c2c581`. The [first occurrence table](Script-shared-constants.csv) lists 1,333 program and literal pairs. It covers 420 distinct values from the 12 scripts then unnamed and 268 named programs. Across all 746 listings we took only explicit `const.u32` instructions with values from `00010000` through `fffeffff`, shared by two to six programs. Each row gives the first occurrence in listing order within that program. High and low values outside that range include many small integers and masks. A matching constant can represent an unrelated value.

| Search | Script at time of comparison | Where to compare |
| --- | --- | --- |
| `5da34baa` | `57612abc` | The script returns this value. cubancontact compares it in a branch and story000 also contains it. |
| `d8c2c581` | `6d980871` | This value occurs only here and in clubpromoter. The unnamed script uses it near an audio mix call. |
| `530a87aa` | `b1501266` | Compare discoverables, bigwarsecrethatch and bigwarpresidentialbunker. They also share `6318303b` and `537a5c2e` with this script. |
| `f018c8ea` | `e15a8196` | The only other occurrence by program is in swampwitchpreacher. The existing toad clue provides a separate search term. |

The shared values are research leads. A script title still requires both archive identifiers.

## Native labels

The original NativeDB has 2,053 labels of varying confidence and 4,776 placeholders. All 4,776 placeholders now have a separate OpenRage comparison. The progress panel counts the original labels plus 2,619 provisional additions, or 4,672 of 6,829. The other 2,157 remain unresolved.

| Status | IDs | Meaning |
| --- | ---: | --- |
| Provisional | 2,619 | The original 2,343 provisional suggestions plus 276 from successive reviews. All have matching call and caller totals from both current readers. |
| Review | 102 | 70 alternate labels, 10 reused names, 7 signature warnings, 14 without a local call and one interaction-label conflict. |
| Estimate | 2,055 | The merged file itself leaves the name blank or as a hash placeholder and offers a low-confidence guess. |

### Comparing type numbers across programs

The [script type browser](Script-types.html) resolves per-program type numbers through 5,617 module ranges. At all 129 calls to `abadde9e489fcd2a` the nearest allocation resolves to type 624 of the native module. Byte writes and separate robbery operations in the same routines support the provisional robbery flags label. The [type comparison](Script-types.md) explains the limits and the matching virtual slots at 5,770 goal-context sites. The [new checks](Native-signatures.md) support the provisional activation label. The [event, vehicle and task checks](Native-call-patterns.md) support four more provisional labels at 401 sites. After the preset comparison, 102 reviews cover 3,901 sites.

### What feeds the disputed check

The [input comparison](Native-input-sites.csv) examines 11,225 calls to nine functions. At 607 sites, a native returning one slot immediately precedes the one-input function, sometimes with a single intervening `stloc.peek` that saves the result while leaving it on the stack. We excluded cases where a decoded branch or jump explicitly targeted the intervening instruction or the call. A blank producer means the pattern did not establish an input. This limited test does not trace arbitrary stores, switches or cross-routine assignments.

| Function or group | Sites checked | Matched inputs | Source of the matched inputs |
| --- | ---: | ---: | --- |
| `bf3072e0cffae89e` | 1,923 | 47 | 31 proposed interaction options by verb, 14 by name and 2 additions |
| GET_PLAYER_PED and IS_PLAYER_PLAYING | 187 | 90 | All 90 come from GET_PLAYER_INDEX |
| Proposed interaction group validity check | 3,026 | 2 | Both come from proposed group registration |
| The five interaction operations in the branch scan | 6,089 | 468 | 414 option lookups by verb, 45 by name and 9 by index |

The 47 matches span 12 programs. In 24 of them the earlier branch scan also found the saved input reused by one of the five operations on the nonzero path. These are overlapping observations. They favor an interaction option check over the player-control label, but leave the exact condition unresolved. Several peer names are themselves provisional. The [scanner](scan-native-inputs.cjs) and [portable checks](native-inputs.cjs) also cover the shared script constants.

## Character requests, control keys and ped tags

[Three decisions](Native-request-notes.csv) brought the open list to 111 IDs spanning 8,858 call sites. The [site table](Native-request-sites.csv) includes all 1,456 calls for these three IDs, even when the scanner found no matching operation. Search the hash in [Library](Library.html) to see the alternate label.

| Native hash | Evidence from scripts | What remains uncertain |
| --- | --- | --- |
| `ccfb5b184d9361ea` | Of 689 calls, 425 use an inline slot and reason key. At 306 of them across 49 programs, both values recur at a proposed SET_PLAYER_CONTROL call. In 61 cases that call is in the same routine. Another 137 sites read a field, call this native and zero the same field on argument zero. | The cleanup pattern favors clearing a character request. It cannot establish what each slot controls. |
| `fcf521abe199e7ef` | Of 529 calls, 434 have a literal key, value 2 and a two-byte initialized block. [Nine candidate keys](Native-control-keys.csv) match 51 sites, including 29 for disablephone. All 456 direct instance field stores have a matching field offset read at a proposed deactivation in the same program, 248 in the same routine. | A control request may use a gameplay preset. Identical offsets can belong to different objects. Both readers count 529 calls, while the upstream table counts 526. |
| `71f7d7bc499601a7` | Of 238 calls, 31 have two literals and a seven-byte initialized block. The first literal also feeds a named entity lookup in two programs. One result feeds IS_PED_FALLING and the other SET_PED_CAN_BE_KNOCKED_OFF_VEHICLE. The record type in the OpenRage analysis matches JOAAT of ped. | Ped-specific use has support. These examples alone cannot exclude a generic scope operation. |

The [scanner](scan-native-requests.cjs) picks the first matching peer in the same routine when possible, otherwise the first in the same program. A peer can appear before or after the site. The field column stores a hexadecimal offset. The slot column holds a slot number, the value 2 or a scope literal according to the pattern. Blank entries mean a match was unavailable. The [portable checks](native-requests.cjs) verify the site export digest, script and routine membership, counts and candidate hashes. A 32-bit hash match alone does not recover a unique spelling. No runtime test was performed.

A separate spelling search tried insertions, deletions, substitutions and neighboring letter swaps on candidate script names. It recovered a deliberately altered known name as a control. No additional name passed both archive identifiers.

## Branch and result checks for the two busiest open cases

The follow-up covers [1,923 interaction queries](Native-branch-sites.csv) and [3,973 goal context results](Native-goal-results.csv). The [earlier decisions](Native-branch-notes.csv) left both cases open. The activation label is now provisional. The interaction query remains open.

### What does `bf3072e0cffae89e` check?

The [expanded comparison](Interaction-checks.md) reproduced the original branch records below. It found 187 additional matches on the nonzero path by including two-input operations and additional load patterns. One new zero-path match is a shared continuation. The [browser](Interaction-checks.html) keeps the earlier and additional observations separate.

Interaction handle validation is a stronger lead than the proposed player control check. A matching input reaches one of five interaction operations on the nonzero path at 1,088 sites in 104 programs. This includes all 175 matches from the earlier immediate-load check. We found zero such matches on the zero path with the same rules.

| Next operation, using provisional peer labels | Nonzero path | Zero path |
| --- | ---: | ---: |
| Unregister standalone interaction | 456 | 0 |
| Check completion | 267 | 0 |
| Check whether disabled | 142 | 0 |
| Halt | 124 | 0 |
| Grant | 99 | 0 |

We took the branch destination and the following instruction as separate paths at 963 zero branches and 951 nonzero branches. Nine sites had no immediate branch of either kind. We checked only the first native reached through up to eight consecutive load or constant instructions in the same routine. A second branch, jump or unrelated operation ends the comparison. The export records every qualifying single-input peer, including peers outside the five above. Blank matches mean the test did not find a qualifying path.

Among the 1,088 sites, 217 repeat one load, 264 repeat a field access chain, 191 repeat indexed loads and 416 read a local saved just before the query. A repeated instruction sequence is static evidence. The same object, exact predicate and execution path still require confirmation.

### Where does the result of `a2bd4f18e965537b` go?

Of 3,973 calls, 3,721 immediately discard the result, 234 write instance fields, six write static fields, eight use indirect stores, three store locals and one feeds a virtual call. At 225 of the 240 field stores, the same program contains a proposed deactivation using a matching field category and offset. These 225 stores span 71 programs. The comparison accepts direct field reads and a field address followed by a zero-offset read. The count in each row is the number of matching deactivation sites. Different objects can share offsets. We have no proof that the stored value reaches that call, and the [subsequent signature checks](Native-signatures.md) retain that limitation.

The [local scanner](scan-native-branches.cjs) needs private SixNG listings. The [portable checks](native-branches.cjs) verify the two reports against hashed exports, routine membership, peer identifiers and input slot counts.

## Operand review for 123 cases

The [operand comparison](Native-operand-checks.csv) covers 15,709 sites for 109 IDs and 14 IDs without local calls. The four most frequent IDs account for 11,155 sites. [Nine provisional decisions and two holds](Native-operand-notes.csv) left 114 open cases covering 10,314 sites. The other 112 IDs retain their prior status. We checked the following four first.

| ID | Calls | Finding |
| --- | ---: | --- |
| `a2bd4f18e965537b` | 3,973 | **Provisional after [signature checks](Native-signatures.md).** At 3,491 sites a nearby literal also occurs before proposed deactivation in the same script. The result is discarded at 3,721 sites. The original warning is retained. |
| `395269f19e3f424e` | 3,174 | **Provisional.** All sites load three 32-bit fields at offsets 0, 4 and 8. At 3,118 the three loads use the same preceding instruction. A door lookup appears nearby before 2,156. Both names describe a flag request. We kept the primary spelling for search. |
| `8077c1877e7f2923` | 2,085 | **Provisional.** At 86 sites a literal recurs before nearby registration of an entity trigger. At 237 sites a proposed clear call in the same program has a matching literal. The operation may also serve as a tag. |
| `bf3072e0cffae89e` | 1,923 | **Open.** At 1,914 sites a zero or nonzero branch immediately follows. At 175 sites a repeated load follows the branch and feeds an interaction operation. These include the 154 earlier conditional removals. Player control remains a disputed label. |

[Site observations](Native-operand-sites.csv) identify the target script, routine and offset for each matched pattern. Tags can overlap. For each site we examined up to 22 decoded listing lines per side within the routine, capped at 2,200 characters. The next native is the first in this window, including repeated calls to the target. The literal check accepts a preceding 32-bit constant followed only by local loads, local stores, one-slot construction or a store at offset zero. The same-program comparisons count target sites with at least one match, regardless of the number of matching peers. The interaction check considers removal, completion, halting, granting and the disabled check.

Matching operands can be coincidental. A repeated load does not establish object identity across a branch, and supporting labels can themselves be provisional. The [local scanner](scan-operands.cjs) needs private listings. The [portable verifier](native-operands.cjs) checks export digests, database references, counts and the observations cited by each decision. Neither check establishes behavior in game.

## Nearby calls for 142 cases

The [window comparison](Native-window-checks.csv) covers 16,096 sites for 128 IDs plus 14 IDs without local calls. [Decision notes](Native-window-notes.csv) give 19 primary labels provisional support. The 123 cases left at that stage accounted for 15,709 sites. A frequent call can be hard to name. For example, nearby door operations support the door context for `395269f19e3f424e` but leave the distinction between the two proposed flag requests unresolved.

For each target site we looked up to 128 bytes in each direction in the same program and routine. We counted each different native ID at most once per direction per target site. The highest count wins each ranking with ties broken by RVA. A selected peer is the operation used to evaluate the two proposals. It can differ from the most frequent peer. The [109 site pairs](Native-window-sites.csv) identify the nearest occurrence of each selected peer in each direction. A target can have a match on both sides. Addresses are hexadecimal. Earlier and later refer to positions in the listing. A branch can skip the nearby call.

- At `59b3347d71b7fbf2`, 50 of 94 sites precede an exclusive junction entrance priority call. This supports a junction lookup over a generic route lookup.
- At `5575cdeb38c8b5a0`, a story gamemode routine reads interior dirt, compares it with 0.4 and supplies the same value to the disputed setter.
- At `c7ae675388554ff1`, all three sites precede a joint unlatch operation. The condition and branch polarity still need runtime confirmation.

The original flags and alternatives are retained. Other labels used for context may themselves be provisional. Run `node library/native-windows.cjs` in the extracted pack to reconstruct both comparisons. We also independently checked the counts and site pairs against saved SixNG instruction bytes locally.

## Caller and instruction checks for 161 cases

The [caller comparison](Native-parent-checks.csv) covers 16,664 call sites across 147 native IDs plus 14 with no observed calls. [Decision notes](Native-parent-notes.csv) explain why 19 primary labels gained provisional support. The next pass examined the other 142. The original proposals, alternatives and flags remain in [the comparison](Native-label-review.csv).

For each native, we followed explicit calls one level back from every routine using it. Incoming calls count individual sites. Parent routines count distinct program and routine pairs. To measure independent context we excluded parents that also called the target directly, then counted each other native once per remaining parent. The most frequent peer breaks ties by RVA. The selected peer is the one cited in the decision and can differ from the most frequent one. Blank peers mean no peer was selected or available.

The [230 matching sites](Native-pattern-sites.csv) record where specific instruction patterns supported 14 of the decisions. Some decisions also use caller evidence. Examples include the following.

- Nine of ten calls to `b925ded879b99e58` have a chapter hash in the preceding eight instructions. The tenth uses zero.
- Both calls to `d3772573bb676ddd` have a dirt adjustment or reset within the next eight instructions, favoring dirt intensity over model scale.
- The parent routines for `8355b9036b837360` and `b385be27cfc70b7a` include movie timing and audio operations. This supports a movie-related interpretation. Exact effects remain untested.

Run `node library/native-parents.cjs` in the extracted pack to reproduce the caller table. The release verifier checks the parent counts, site IDs and recorded totals. Repeating the [instruction checks](check-pattern-sites.cjs) requires the local SixNG listings. Nearby instructions need not execute on the same path or operate on the same object.

## Routine comparisons for 180 cases

The [routine comparison](Native-routine-checks.csv) covers 19,766 sites across 166 IDs and includes 14 more with zero observed calls. The [19 provisional decisions](Native-routine-notes.csv) document the interpretation and one supporting native per decision. The next pass examined the other 161 cases.

Each routine is identified by its program and routine offsets. We counted each native once per routine even if it appears repeatedly. For each target, the three ranked columns show the closest other labeled natives by cosine similarity of their routine sets. The score uses the number of shared routines divided by the square root of the product of the two routine totals. Equal scores use RVA order. The comparison excludes the entire 180-ID group and low-confidence estimates as supporting peers. Some peers are themselves provisional. The selected peer records a specific comparison from the notes and can differ from the highest-ranked result. The labels are judgments based on context. The ranking alone cannot establish behavior.

- The proposed inventory cleanup function, `9bd7612f1564857b`, appears in 60 routines. All 60 also check inventory collection state and 46 apply a collection.
- The two proposed gamemode content operations share 159 calling scripts. The labels do not establish when memory is allocated or released.
- The two proposed roof controls share routines with convertible checks and roof-state queries. Their direction follows the primary source and still needs an in-game test.
- In the private listings, all 115 calls to the proposed float parameter setter and all 17 to its Boolean counterpart have the same literal within the preceding 16 listing lines. The single integer setter and getter share a different pair of literals. These observations support the associations but do not determine parameter types.

Run `node library/native-routines.cjs` from the full offline pack to regenerate the comparison. The release verifier checks every row against the database, including the selected peers and counts. The original suggestions and all source flags remain in [the comparison](Native-label-review.csv).

## Earlier call comparisons for 217 cases

[Native neighbors](Native-neighbors.csv) covers all 217 IDs left after the prior pass. We found 26,731 calls across 203 IDs. The 14 IDs without direct calls remain in the file with zero counts. [Decision notes](Native-neighbor-notes.csv) list the 37 newly provisional labels and the supporting peer RVA and count for each. The next pass examined the other 180. The original proposals and flags remain in [the comparison](Native-label-review.csv).

- Prior and next refer to the nearest native on either side in the same routine, in listing order. Adjacent means the native instructions are exactly eight bytes apart, with no intervening instruction.
- The three ranked neighbors are other native IDs among the three preceding and three following native calls in that routine. Each neighbor counts at most once per target site. All columns rank by site count with ties broken by the hexadecimal RVA string.
- Use the target hash to join the notes and counts. Look up a peer RVA in [Functions](Functions.html). Peer names can themselves be provisional. The counts establish proximity. They cannot prove data flow, execution order, parameter meaning or runtime behavior.
- For example, 512 of 1,160 calls to `375442f85cead890` immediately follow the script-area lookup. The two proposals both describe area removal. For `395269f19e3f424e`, a door lookup appears nearby at 2,718 of 3,174 sites, but that does not settle whether the operation sets flags. That label stays open.

The full offline pack can reproduce the counts with `node library/native-neighbors.cjs`. The verifier recomputes every row and checks each selected peer and count. The label decisions are human-readable assessments of the two names, the call signatures, prior [instruction observations](Native-conflict-checks.csv) and surrounding calls.

## Earlier review of 241 conflicts

[Call context](Native-conflict-checks.csv) covers 31,725 sites. Of the 241 IDs, 227 appear in the local scripts. The other 14 have zero observed sites. The counts show how often the most common instruction occurs immediately before or after the call in listing order. The preceding native is the last native listed earlier in the same routine. Ties use lexicographic order. These are static neighbors. A branch can skip them.

We compared the last ten single u32 constants within 32 encoded bytes before each call in the same routine against 2,347 table identifiers and 579,458 distinct English text keys. Each site counts at most once per column. The final column also requires a u32 store at offset zero immediately before the call. A matching literal could be unrelated to the call or shared by different resources.

The [24 provisional decisions](Native-alias-notes.csv) retain the primary OpenRage label as a search aid when two proposals describe the same apparent operation and the calling pattern fits, or when local evidence favors one proposal. Both spellings and source flags remain available. These are individual judgments. The counts alone do not establish intent, argument types or the official wording.

- `6377bda09140ef83` favors a prompt label over a generic interaction preset. Of 3,600 calls, 2,808 have a nearby text key. Of those, 2,568 also immediately follow the pointer store.
- `c05ac6e32bfbac7f` has two credits-related proposals. Its only callers are `finalecredits` and `introprologue`.
- `0aefbbf666eba88c` had 169 of 227 calls near a text table ID. The later [construction check](Native-signatures.md) retained 165 matches and supports provisional status.

## Follow-up on the original 378 review cases

[Review decisions](Native-decisions.csv) records each original flag, the current status, both totals and an example location where available. [Program checks](Native-program-checks.csv) lists source digests and ordered instruction digests. [Current reader counts](Native-reader-counts.csv) covers all 6,829 IDs by RVA.

We read all 746 extracted program bodies with OpenRage 0.2.0 using `script compiled --natives`. Every offset, RVA, input count and result count agreed with the local SixNG 0.38.1 index. The raw instruction word and the correspondence between stored and decoded operand bytes were consistent at all sites. Neither reader determines which paths actually run.

Of 136 cases flagged only for count differences, 135 now have provisional labels. For these records both current readers agree. The original counts and warnings remain visible as historical evidence. We held the other case after finding contradictory uses. We also moved two competing labels to provisional status based on the following [285 call sites](Native-context-sites.csv) and additional source evidence.

- `bf3072e0cffae89e` stays open. The player-control label conflicts with the project’s use of this ID as an interaction validity check. At 154 local sites a zero branch follows the check and the same load instruction precedes the proposed interaction removal call. This is evidence for further review. Matching loads alone cannot prove object identity.
- `27af2b2cb362ac7b` provisionally favors the fuel-level label over damage scaling. [Kerosene fuel.cpp](https://github.com/ACDevkit/Kerosene/blob/e185d444912bb926d7f6a9d07d6467403c50535e/src/fuel.cpp) credits VISE and describes a refuel test. The local listings show an immediately preceding 1.0 float at 78 of 141 sites. That literal alone is ambiguous. Other sites use different values, so no input range is assumed.
- `6fd083ffcf8d1155` provisionally favors character temperament over time period. [Kerosene criminal.cpp](https://github.com/ACDevkit/Kerosene/blob/e185d444912bb926d7f6a9d07d6467403c50535e/src/criminal.cpp) associates this ID with the character profile. 53 of 104 local calls immediately follow a constant matching one of the two protagonist names. We make no claim about exact return values.

These references use the pinned Kerosene snapshot. Kerosene contributors’ tests have not been repeated locally. The original NativeDB table remains intact.

Search **Names and IDs** in [Functions](Functions.html) for `SET_HELI_WAYPOINT_SPEED_MULTIPLIER` or a status. The main library shows the primary proposal on the existing native entry. Functions and the CSV also show alternate suggestions. Use the original ID for joins. No extra catalog rows were counted for aliases.

The two OpenRage sources can differ. For instance, the merged estimate for `024b350665f335d4` and the standalone estimate disagree. Both remain visible. For a named row the alternate comes from the merged estimate field. For an estimate row it comes from the standalone TSV. Alternate spellings are retained. The name comparison ignores namespace, case and leading underscores. The namespace is a separate classification. Among the provisional names, 304 have a different namespace from a populated NativeDB namespace. For example, NativeDB groups `004eea922f2370bd` under TASK and OpenRage under VEHICLE. Functions displays both. Source confidence text belongs to OpenRage. Even a source label containing “verified” does not mean that this project tested it in game.

All 4,776 hashes, RVAs and input slot counts match the baseline. The saved SixNG instruction listings for 746 programs contain 1,310,990 native instructions. Of these, 400,605 target the comparison set. We checked each native instruction's encoded RVA, argument and result bytes against its program, routine and site in the local database. Observed output counts agree with OpenRage wherever a local call exists. 24 IDs have no local call. For 199 IDs the local listings contain more calls than the upstream totals, a difference of 711 sites. Both current decoders agree on the larger totals. The exact reason the bundled table differs remains unknown. Flags can overlap. Slot counts cannot confirm argument meanings, return types or runtime effects.

## Sources and verification

[OpenRage](https://github.com/openragee/openrage) 0.2.0 Windows x64, copyright 2026 OpenRage contributors, MIT. The comparison selects names, estimates, confidence and structural fields from `gta6_script_names/natives-gta6-merged.json`, `handlers.tsv` and `natives-gta6-labels.tsv`. [Input hashes and counts](Name-review.json) pin these files. The original ScriptHook VI NativeDB distributed through ViceHook retains its CC BY 4.0 credit. The release includes the OpenRage MIT notice. The comparisons add local statistics and flags. No upstream signature text or executable is included in the comparison.

With the private source caches and 746 extracted zscript bodies under `../Lab/bench/label-audit` available, run `node check-native-sites.cjs`, `node review-context.cjs`, `node conflict-evidence.cjs` (requires the private English tables under `../Lab/bench/text-identity` and the existing review database), `node native-neighbors.cjs`, `node native-routines.cjs`, `node check-pattern-sites.cjs`, `node native-parents.cjs`, `node native-windows.cjs`, `node scan-operands.cjs`, `node scan-native-branches.cjs`, `node scan-native-requests.cjs`, `node scan-native-inputs.cjs`, `node scan-script-types.cjs`, `node scan-native-types.cjs`, `node name-review.cjs`, `node script-layout-checks.cjs`, `node script-call-checks.cjs`, `node function-index.cjs`, `node browse.cjs` and `node verify-name-review.cjs`. Then run the normal library verification and audit. The full offline release supports `node tools/verify-release.cjs` without the private listings. This checks exported rows, joins, offline searches and the two databases. It recalculates both script hashes from the exported names. Repeating the raw instruction comparison requires the local tools and files.
