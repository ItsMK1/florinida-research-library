# Florinida FR · Series X reference notes

12 December 2026 · Game build 1.0.2.1 · Offline comparison with the local Test 10 project

[Open the searchable library](Library.html) · [Patrol sticker mappings](Patrol-liveries.csv) · [Archive coverage](Archive-coverage.csv) · [Vehicle handling](Vehicle-handling.csv) · [Driving calls](Driving-calls.csv)

## What to use

| Tool tested | Best fit here | Local evidence |
|---|---|---|
| [ViceRPF 0.3.3](https://github.com/0x000NULL/vicerpf/releases/tag/v0.3.3) | First pass for archive names, paths, hashes and metadata | Listed all three sample archives. Supplied 443 motion file paths and readable vehicle model set arrays. Some nested PSO structures appeared only as references in XML. |
| [RageTools OpenRage 0.2.0](https://github.com/ragetools/openrage/releases/tag/v0.2.0) | Name dictionaries and preparing a separate texture pack | Its program list yielded 445 matches and the archive reader contributed nine more. Tested isolated replacements in BC1 and BC7. |
| [Two-Play OpenRAGE 0.8.0](https://github.com/Two-Play/openRAGE/releases/tag/v0.8.0) | Independent inspection of texture pack output | Read both synthetic changes back. Both sampled halves matched the expected colors in each format. |
| [SixNG 0.38.1](https://github.com/holdmysocks/SixNG) | Structured scene and service data | Decoded the internal tables of nine selected data resources including dispatch, towing and both scanner catalogs. The four vehicle model set files were absent from this PSO selection, so ViceRPF supplied those arrays. |

All three archive CLIs opened copies of script.rpf, story000_script.rpf and textures.rpf and agreed on all 745 nested story program hashes. ViceRPF verified both the JOAAT and name64 values of each of the first 462 recovered names. A [second pass](Name-review.md) verified 80 more names against both identifiers, followed by 67 more and then [73 matches from the expanded vocabulary](Script-name-text.csv). The [next 23 names](Script-name-families.csv) include both scripts in two mission and intro pairs. The [next 21 matches](Script-name-prefixes.csv) include eight names beginning with `americas.worldevents.` and six containing underscores. [Six more matches](Script-name-layouts.csv) include four bodybuilder scripts, `substationspuzzlelocation13` and `genericprojectcarcomplete`. Combining local text and program references identified [two more names](Script-name-references.csv), `keysgohomeandsleep` and `compoundbikerdrugfacility`. [Kerosene Research](https://kerosene.gg/research/database/) supplied [two more names](Script-name-kerosene.csv) verified against both identifiers. [Story animation clues](Script-name-recordings.csv) and [task and encounter clues](Script-name-tasks.csv) added four more verified names, leaving six of 746 unnamed. The original 12 have [searchable leads](Script-clues.csv) based on [116 constant matches](Script-clue-sites.csv). The program IDs are still searchable.

Eight of these names came from splitting story flow tags and testing matching intro variants. The validated candidates are in Lab/bench/targeted.txt for identify.cjs. A name must match both stored IDs before it enters program_names.

The texture experiment used a disposable copy of ttdb_vehicles.ttpf. Separate outputs replaced slot 70 in BC1 and slot 5 in BC7 with synthetic two-color patterns. Rechecking the four input copies against their baseline hashes passed. The copied texture pack also matched the installed original. No loader, asset replacement or game session was used. The tests establish offline editing and readback only. LARP loading, visual placement and retained mip details remain unverified.

## What changed after matching vehicle presets

In a second texture test, an isolated copy of ttdb_vehicles_loose_0_1.ttpf received a synthetic two-color replacement at Lowline slot 1394. This slot has one model and one part in the sticker mapping. Two-Play recovered the expected colors on both sides. The changed DDS retained seven mip levels. All 5,112 listing rows still matched. Ten other DDS exports were byte-identical, including slots 1393 and 1395 and all eight other mapped patrol slots in that pack. The copied input and installed file hashes both matched baseline. This test does not verify the contents of every mip or visual behavior in the game.

The archive scan checked 1,962 vehicle metadata files. The main table in packs.rpf@a934010 contains 3,879 distinct presets. Matching all default parts and the stored color tied every preset to one model. For 57 presets, more than one configuration index on that model matched. The database keeps every candidate. The separate Lowline and Montagne tables agree with all 35 of their main-table records on parts and color.

| Vehicle | Preset | Evidence for the motor pool |
|---|---|---|
| Lowline | 25a217e7 | Test 10 selects configuration 2 with the requested roof bar and livery. The black paint symptom requires a separate runtime check. |
| Lowline | f8c7de61 | Configuration 5 also includes both parts. |
| Montagne | b6213fb3 | Test 10 selects base configuration 13. It has neither of the requested police parts by default. The project attempts to add them separately. |
| Montagne police | 38332f67 | Configuration 2 has the requested livery 95751f71 and bar b7ec0dd7 together. This is the best candidate for an isolated test. |

The data establishes kit membership. It cannot establish whether LARP accepts a particular preset on spawn or which paint the renderer displays. The two functions called applyFactoryPreset and possiblePresets in the project are unnamed in the local native table.

## Custody

The [animation clip index](Animation-clips.csv) contains timings and IDs. All 52,928 named SixNG dictionaries matched the ViceRPF payload offsets, 32-bit names and 64-bit names. Of these, 45,155 were unnamed in the earlier listing. The selected 681 dictionaries contain 4,679 clips, with zero missing windows reported. All 4,679 clip IDs matched their names. Use the dictionary ID as well as the clip ID. Many unrelated dictionaries contain a clip named idle.

Search **Cuffed movement** for idle, walk, run, sprint and sit in gameplay@locomotion@male_generic@handcuffed. The 3.40 s walk and 1.67 s sit are candidates for transitions during prisoner collection. They do not prove that the vehicle entry task chooses them. Keep walking escort and downed carry separate in patrol/native-custody.inc.

Eleven configurations, including f381087c and 55ac3519, point to a shared bag ground pose via 898e8e19 → 85f0f585 → b4667c7d → idle_ground_duffle. Use the **Bag poses** filter. This is a prop reference for the robbery scene. For injured people use the separate e6e49fba path below.

| Candidate | Evidence | What to check in Test 10 |
|---|---|---|
| Surrender enter, d82f53fb | 13 directions lasting 3.50 to 5.47 seconds. The three forward variants each last 3.50 seconds. | The first retry can cancel and restart a low pose after 1.6 seconds. Check task status before clearing the actor. Full clip length is not the time to first raised hands. |
| Surrender idle, a1bf7c53 | Two 10-second clips. In billionairefinale, 17869 requests the dictionary and 17a76 releases it. | This confirms dictionary use. The freeze task's actual choice of dictionary is unknown. The one UPDATE_TASK_HANDS_UP_DURATION site passes zero. |
| Noncombat arrest | The arrest and arrest_pt2 sets contain 11 and 23 matched role pairs, respectively. Each pair has the same duration. | Some pairs exceed the 4.2-second fallback delay. The active-task check matters. The two sets do not prove a fixed playback order. |
| Cuffed get-up | In escapetime, 25991 references dictionary 1c2571b7 and its front clip 89f230a2 before an unnamed handler. | This is a transition to prone, separate from applying cuffs. |
| Injured carry | Matching role pairs for pickup (6.40 seconds), carried (7.03), set down on ground (5.23) and set down standing (4.93). Separate sets exist for deceased people. | These are carry candidates. No named dictionary containing drag was identified here. Dragging and walking escort still need their own evidence. |
| Robbery | 12 small-item robbery dictionaries mention a duffle. Several have matched actor and bag clip lengths. | Check grip, handedness, item height and object attachment. These are pickup candidates only. |

Of 418 dictionary ID constants in the direct 32-bit scan, 236 have a dictionary native nearby. The scan records the next native within 17 instructions and stops at calls, branches and returns. The proximity test alone cannot prove data flow. The library stores names, hashes, timings and references. No animation data is embedded.

Across 42 programs referencing the six custody functions, 26 arrest calls occur in 19 routines. Eleven of those routines also query task status. None directly invokes CUFF_PED. In 5a4d41dc, 25cde contains an arrest call and a cuff check, calls 1f2c1 with another arrest reference, and 1f2c1 calls 1818e with another cuff check. This supports checking actual state. It gives no timing guarantee.

In criminalfail, parent 23aca references both helper 20997 and helper 159f5. The hands-up subject in 20997 is 6007799c, facing c953349a. The arrest target in 159f5 is 6e8bef03. Both layouts 6019b9b1 and 9d43b476 contain the two distinct subjects with different models. Do not combine them into a single animation sequence. The player-targeted hands-up call that Test 10 uses is in 262c0. Two entity references occupy four script cells. The arrest wrapper agrees with all 26 recorded call sites on that count.

Test 10 checks both actors in arrestActive. Its normal standing path delays direct cuffing for 4.2 seconds and extends the delay while arrest activity is reported, with a 13.2-second overall deadline. It checks the cuff flag before the fallback. The next runtime question is whether both activity queries remain false during approach or positioning. The downed escort path uses attachment. A named drag graph alone does not establish the paired animation or how to start it.

| Search | Evidence | Application |
|---|---|---|
| criminalfail or ca6d261c | Both TASK_HANDS_UP and TASK_ARREST_PED occur | Compare the surrender request in patrol/native-custody.inc with the arrest transition in patrol.cpp. |
| coppatdown or 354022b2 | CUFF_PED and UNCUFF_PED occur | Reference for the restraint and release stages. |
| b4d0c0e0 | Routine 3629 references TASK_ARREST_PED and turning to face an entity. Routine 18fb references CUFF_PED and UNCUFF_PED. | Arrest and changing restraints have distinct call sites. Their execution order is unconfirmed. The verified program name is `duisobrietytestrichgirl`. |
| 1cf7f28f, 6b1c2547 and 16038b69 | Three two-person penthouse arrest scenes, two named takedowns and a push | Keep separate from routine cuffing. The two named cinematic player arrest variants each involve eight peds. |
| behaviordragged and taskplayerarrested | Verified graphs of 8 and 22 nodes respectively. The drag graph has a boolean and filter input. The arrested player graph has a clip input. | Actor roles and input bindings remain unknown. A player arrest graph alone cannot establish the officer role. |
| interaction_ped@carry | A movement asset appears in the interaction archive. Nine taskmotioncarriable graphs cover pickup, release and other states. | Compare these with the current downed-person attachment. Four indexed standalone entries under scenario@carry each have one ped. They provide no evidence for a paired drag. |

## Driving and robberies

- The five previously identified mission 8 escape examples came from **dirtracermallrobbery**, ID 3dbf3026. Test 10 uses an escape mission plus project-specific speed and traffic checks. That particular mission is weak evidence for a universal police pursuit policy.
- **freewaychallenge**, ID e27526d0, is the strongest match for the green Elegy. Routine 2526 references five layouts. Two of them, 004da8b3 and 43243fe1, each place the same entity f9a930dc across five stages with preset 620014af. That preset resolves to Elegy 0bba2261, configuration 5, stored RGB #061402. The other three layouts use different cars. This does not establish encounter probabilities.
- Routine 2dbb5 contains a vehicle wander reference and a call to 21c43. That second routine references waypoint recording availability, driving style, driver aggression and the racing modifier. The driver ability reference is in 85cd. A fixed event route would be a poor substitute for a pursuit that can go anywhere. The metadata does not tell us which branches executed.
- **streetracermeet**, ID ed912b03, has an Elegy with preset 94e86286 and stored RGB #020202. That meet and the freeway event reference shared module 9edaab12. The module contains five meet preset IDs in routine 65e9. Its name is unresolved.
- Compare **flashrobbery** for scenario points and driving style, **emergentrobbery** for a scenario and fleeing to a coordinate, and **smashandgrab** for a vehicle departure. The banana event remains a label-based identification. The project provides its own encounter.
- The audio listing includes alarms.awc, siren.awc and handcuffs.awc. These are container names. The store alarm event name, valid sound set and playback sequence are still open. Scanner label counts alone do not establish playable dialogue.

## World scenarios and carry tasks

### Injured person

The SixNG ClipSets summary stops at 32,767. The underlying runtime table has 8,192 buckets of 16 slots. ViceRPF's separate count field reports 65,673 entries. Ignoring empty slots gives 65,673 unique keys, each with a matching seven-bit tag. All 32,767 summary records match this walk exactly. Of the 65,673 entries, 58,865 link to 49,269 distinct named dictionaries. Search the clipset category for the 1,400 links to selected clips.

One configuration can be traced to an injured person. Carry configuration e6e49fba refers to a9fdb44d in field 30b9db63. The latter contains runtime set 14f1e66e and clip key 8649ab47. That set resolves to dictionary 8ec49363, whose clip idle_ped2 matches the second key. The static link establishes an injured idle pose. It does not establish the entire pickup or release animation.

The two programs referencing e6e49fba have three request sites, one load check and seven TASK_CARRIABLE sites. In ecogroupfracking (80b5a349), routine 1c449 checks the state of named ped 0a1eff77, then references that ped and PLAYER_PED_ID around the task if the state test allows it. The same ped appears at DETACH_ENTITY in 1d69d. The layout confirms it is a ped. This does not establish that detaching initiates a natural release. In stuntpromoterstadiumjump (0fa08ab5), the load check and one task in 10f73 use that configuration with an empty second entity on the task. Neither is evidence of dragging a conscious prisoner.

The 153 selected runtime set keys had no direct script constant matches. Their indirect relationship through the carry table is why searching only the scripts missed this connection.

SixNG counted 478,746 ambient point records of 1,955 distinct types, 3,404 chains and 73,042 clusters in levels.rpf. The first 23 scenario definition tables identify the families of 789 types covering 176,253 points. Locations in some resources use local coordinates. Treat proximity alone as a lead. The role tags include 13 Doctor and 41 Nurse points. They do not establish emergency treatment behavior.

The banana robbery candidate has nine layouts. Routine 12edd contains four standing-scenario IDs alongside a nearby-point query. Across all nine layouts their nearest match is always within 1.6 meters of actor fdc5eec6, model 5d1f91ff. Each of those ambient points has NoSpawn and NoAttraction. Use the shop_points table to investigate whether checking the interior and heading against these references improves placement. The actor's exact role remains unverified. Test 10 currently samples offsets from the runner or the player in tryStoreClerk.

Of 1,315 distinct object IDs placed by the layouts, 1,235 matched a levels archive path. In program 774bf99e, routine 8437 references both the inferred optimal-carry query and TASK_CARRIABLE. All ten linked layouts have only one distinct placed object, from am_fastfood.rpf. There is no demonstration here that the routine handles a person. Keep the body-handling investigation separate from generic object pickup. The 1,075 carry keys include 65 constants seen in scripts. Matches do not establish that the config was used on a given actor.

## Vehicles and dispatch

- Of 268 display names from the test project, 250 map unambiguously through the vehicle data. The remaining entries still have asset IDs. All 339 preset model IDs match individual handling records. Of 1,097 records, two share one ID outside this set. The CSV reports only explicit named fields. Blank values mean missing or ambiguous, and no base fields have been inherited.
- The stolen vehicle call uses fleet entry 2, the 2019 Buffalo 36f2d2cf. The raw mass, brake force and steering lock values are 2000, 0.45 and 0.745 respectively. The race Elegy has 1430, 0.46 and 0.735. These values do not define a safe corner speed. The five freeway layouts include two green Elegys, two Cavalcade XLs and one Sandking XT. The racer routine includes waypoint data. Treat it as a scripted route reference.
- The flatbed selection 37bbc46694970469 matches HVY Wastelander 8e08ec82. A distinct asset 3f0d910b190db6fc is named towtruck and has a towing subgroup. The test project displays the latter as an Interstate Yankee. The model name alone cannot establish a functioning winch.
- Ambulance preset d23ac207, configuration 3, has all seven parts requested by responders.inc plus lamp pattern cd8cb25b. Its sticker 02ac36d3 differs from the project's f2ab3402. Both occur on ambulance configurations. Vehicle set faaa15cd selects this preset explicitly. Dispatch set 4ddfa2f4 does not. These are candidates for an isolated comparison of visible lights.
- The native called setLights in staged-siren.inc has 380 references across 205 routines. The native table has no confirmed name. Ninety routines also mention at least one siren-related native. That supports investigating the role of this call. It cannot establish visible lamp behavior. REVIVE_INJURED_PED appears eight times across seven routines. Three routines also reference SET_ENTITY_HEALTH. These do not demonstrate a complete ambulance treatment routine.

- Every one of the 82 entries across 52 dispatch vehicle groups has a matching vehicle set. There are 54 distinct referenced set IDs. A set can resolve to several models. The dispatch enum includes police automobile, helicopter, fire department and ambulance entries. A dispatch category does not establish which task or input would send a crew to an incident.
- Ambulance set 4ddfa2f4 resolves to 3b0670bea7102573. Lowline and Montagne dispatch entries repeatedly have a8ce1ef9 and 9c9f68de in field F9639B06. Both are real presets. Neither includes the project's specific marked livery. Across the vehicle sets, 867 of 876 nonempty option lists match an individual preset ID directly.
- The 3f0d910b190db6fc tow truck has 124 entries in the recorded towing subgroup. Lowline and Elegy are present. The Montagne chassis is absent there. This is a useful test distinction and does not determine whether recovery will work by another method.
- The Lowline marked part occurs in configurations 2 and 5. The Montagne part occurs in configuration 2 of montagne_police. All indices start at zero. Stored colors and sticker texture data are separate. The 14 sticker links cover 13 unique textures. Eight are used on multiple model IDs. In particular, d3239dcf3a7111fc appears on 13 models across 24 parts. Replacing that texture globally could change unrelated cars.
- The findings describe archive contents and source code. Loading a model, its visible paint, NPC behavior and playing an animation require separate validation.

## Radio and emergency lights

The [radio event index](Radio-events.csv) covers 323 dispatch and 175 commentary entries. Their 650 rules contain 10,057 variants with 2,466 variable input occurrences. The database stores the required slot references by variant without the spoken lines. All 650 rule labels reproduce their 32-bit keys. Searching script constants found only four generic keys and no direct root event matches. Dispatch alarm report a0d176bf and EMT acknowledgment 7d6e578c are radio events. The former cannot substitute for a storefront alarm sound. No root label explicitly named a license or plate check.

Sixteen sites in nine bankheistfinale routines have a consistent sequence of eight vehicle operations and literal parameters on the same local. They include both a provisional entity-light enable and SET_VEHICLE_LIGHTS with value 2 before the unnamed setter. Test 10 signal() omits both and reverses the final two operations. These sites belong to one script. They justify comparing the native lamp sequence separately from the factory ambulance kit. They do not establish which controls headlights or emergency strobes.

The [layout review](Story-layouts.md) found 4,533 integer constants matching 2,303 of the 2,309 layout IDs. A constant match can be incidental. All 746 scripts were checked against their per-program native reference sets. Of these, 740 have direct native calls. The routine_calls table contains 1,310,990 sites for 6,800 distinct handlers. Every input cell count agrees with the native table. That does not establish a C++ signature, meaning or valid runtime state.

Use direct_calls for 720,410 script calls grouped into 377,163 rows across 572,590 procedures. All explicit destinations match a recorded procedure. The older routine_edges table only covers long local calls. Indirect and virtual invocations are outside this graph. Static links can occur across mutually exclusive branches.

## Driving comparison

The [task checks](Task-status.csv) include all 14 literal references found for IDs 12, 97 and 227 plus three selected checks for 55. Across 5,879 GET_SCRIPT_TASK_STATUS sites, the simple constant reader recognized 5,713 task arguments. The table keeps other arguments unknown. At twelve sites in five scripts, a checked branch skips the following task if the queried status is zero or one. Other sites can use different conditions.

| ID | Verified skip sites | Comparison with Test 10 |
|---|---|---|
| 97 | 3 before TASK_HANDS_UP | Check this on the subject before clearing tasks. Also verify that an unknown or stationary pose does not hide a failed request. |
| 12 | 2 before TASK_ARREST_PED | Both check an officer in a flow involving the player as target. Test 10 reverses the player role. Compare officer status with the current two arrest activity checks and the cuff flag. |
| 55 | 3 before TASK_FLEE_PED in dirtracermallrobbery | The alternate branch checks 227. Check current vehicle occupancy first. |
| 227 | 4 before vehicle mission calls in dirtracermallrobbery | Compare with vehicle mission type and actual speed. A separate helicopter context also checks 227. This is not a specific fleeing signal. |

These numeric task arguments differ from native hashes. Confirm status on the intended actor before using them to suppress retries. A static branch proves how that script handles a result, without proving global enum semantics.

The driving_args table has all 14 direct vehicle or ped target mission calls and 10 parking calls. Five mission calls use mode 8, speed 40 and style 00100014, all in dirtracermallrobbery. Four other calls there use mode 7 and speed 37 with the same style. Test 10 uses the mode 8 style with adaptive speed. The five observations do not establish a global speed rule. Coordinate-target tasks and ambient behavior fall outside this sample.

### Vehicle to foot handoff

- In dirtracermallrobbery (3dbf3026, routine 70fa), three branches use current vehicle occupancy, status 227 and mode 8 in a vehicle, or status 55 and TASK_FLEE_PED with trailing arguments 18, 0 on foot. Test 10 uses 0, -1 in patrol/vehicle-pursuit.inc and patrol/priority-scenes.inc. Of 1,074 calls across 249 programs, 943 have two readable trailing constants. None match 0, -1 and 15 use 18, 0. Argument semantics remain uncertain. Some fourth arguments exceed 32 bits.
- Test 10 can latch takingExit on a failed exit attempt and skip further vehicle updates. Check actual occupancy, time out a failed exit, then test the on-foot arguments separately. These are handoff changes. They do not address corner crashes.
- In freewaychallenge (e27526d0, routine 12fb2) the drivability branch separates TASK_FLEE_PED at 01332d from an unnamed task at 01338a with actor c91319c6, player and vehicle f9a930dc. A different routine 21c43 uses racing and waypoint settings. It is unsafe to assume that race settings belong in pursuit.
- The [encounter pairs](Encounter-pairs.csv) are candidates based on nearby references and placement matches. _0xEEA36FAE7FABEB0A occurs at 650 sites in 134 programs. Banana candidate 9d877d9e routine 17a90 includes both named and empty vehicle references. In all nine layouts 1f3808a2 is a '95 Impaler SZ (b27b43d5). Confirm the role of 03fa3581 separately from counter NPC fdc5eec6 before assigning gameplay behavior.

Test 10 uses parking mode 1, final float 1.4 and flag true. The ten game examples use 0.174533 eight times, 0.785398 once and 6.283185 once. Those values resemble 10, 45 and 360 degrees expressed in radians. The exact meaning is unverified. The only mode 1 example uses 0.174533 and false. Compare the float alone first, logging destination, heading, actual lateral error, task status and final position. A poor curb target would still need a separate correction.

### What the unnamed task can tell us

The [branch scan](Task-guards.csv) found 964 direct paths across 190 programs. It matches two specific status tests and stops at intervening control flow or the first TASK command. It recovered all 12 individually selected branches above. It cannot establish that the command uses the actor who was checked.

Status 55 precedes 30 TASK_FLEE_PED, nine TASK_FLEE_COORD and 20 _0xEEA36FAE7FABEB0A commands. Of the 20, twelve have a matching checked actor and first reference, two differ and six remain unresolved. A separate call in 79ee0444 checks 40 for actor 8a72d9c2, adjusts flee attributes, and references the same actor and player. This suggests a relationship to fleeing, without establishing the task's name or proving that it always uses a vehicle.

The [argument comparison](Escape-patterns.csv) preserves wide constants as decimal text in SQLite. Both middle values were readable at 443 of 650 sites with the recognized argument layout, and 23 use 18, 0. The three green Elegy combinations are 18, 0 at 01338a, 8, 256 at 020746 and 0207a7, and 5, 256 at 020a2b and 020efb. All reference f9a930dc. The middle two sites have different actors. Treat this as context-dependent selection. Do not interpret these pairs as speed and style.

## Recovery model comparison

The [model lookup](Recovery-models.csv) uses vehicle part slot d418625e and bone 00000000. It agrees with all 250 independent scenario model matches and resolves 18 additional named assets. The vehicle_roots table keeps 331 part records for 325 assets and 323 models. Of 234 unique assets in vehicletowinginfo, 233 match a root. Asset 95419d130db9cfc8 remains unresolved.

The recovery_links table covers all four branches (3,759 relations), including the 2,963 original tow_links. The recovery_vectors table preserves 4,235 triples. The reference frame and meaning of their variant indexes are unknown. Applying them as world offsets would be premature.

| Test 10 choice | Table evidence | Test implication |
| --- | --- | --- |
| Tow truck 3f0d910b190db6fc | 124 targets, including Lowline, Elegy, both Buffalo cars, Montagne XL and Montagne Pickup | Use Lowline or Buffalo as a positive control. Check that the requested truck actually loads the target. |
| Standard Montagne ab8a9425d879b1c4 | No entry in these four branches | Test separately from XL and Pickup. Keep a fallback path. |
| Wastelander 37bbc46694970469 | No entry as host or target | Test 10 uses a custom deck probe in patrol/recovery.inc. An absent record does not rule out that path. |

These tables do not verify truck visuals, working equipment or successful loading. A missing row is insufficient reason to reject a service request. In the browser use Recovery for an individual model or Connection for a pair.

## Shop and service audio

**Confirmed business alarm · 12 December 2026.** The project owner recognized stream 0f4ca07f from alarms.awc. This 2.25 second recording ranked first among 16 candidates in a spectral comparison against seconds 0–9 of the supplied recording and again in both 0–2 and 7–9. The audible pattern repeats roughly four times per second. The local playback reference stays outside the mod.

The [corrected audio routes](Audio-routes.csv) link the alarm to wave dedfbe04. Each of the following routes reaches exactly one locally mapped wave. The sound set in the first row appears in robbery element 29 field 00225e22 and element 42 field bdfb6662.SoundSet (zero-based). Neither field proves when it plays.

| Sound set | Event key | First object | Evidence |
| --- | --- | --- | --- |
| 80f7d327 | 11de9f6c | 267d4221 | Robbery configuration match. First candidate for a native playback check. |
| 42c5f1d8 | 191f9605 | a165c286 | Same wave. Context unverified. |
| d642928d | f9812e91 | a165c286 | Same wave. Context unverified. |

11de9f6c appears in 23 sets. Preserve the pair. The sound-index importer independently validated all 241,999 hash-to-offset entries and 363,162 reference positions. It indexed 340,575 internal type 2 references, 46,130 event rows and 32 selected service paths. Use audio_links, audio_events and audio_routes for lookups. The SixNG parent counts below are retained only for comparison because their parent links can resolve to unrelated sounds. Native start, location, volume attenuation and release still require verification.

Test 10 patrol/store-alarm.hpp synthesizes two tones at 880 and 680 Hz and writes them to Windows waveOut. The sound can play without the game raising any alarm. A bank name alone cannot replace this audio path.

SixNG indexed 7,160 banks and 241,999 sound objects in audio.rpf. ViceRPF's parent archive offsets plus file offsets match all 41,199 bank-linked objects. The [service sound table](Service-sounds.csv) separates a direct wave from a parent that can reach the wave. Some parents also reach hundreds of unrelated streams. Audio connections can contain cycles, so traverse sound_edges with a visited set.

| Bank | Direct | Original SixNG parent estimate including direct sounds |
| --- | ---: | ---: |
| alarms.awc at 277dbd000 | 16 | 72 |
| siren.awc at 10f1e6000 | 2 | 3 |
| handcuffs.awc at 19813c000 | 1 | 1 |

The other handcuffs bank at 27a980000, cash_register and zip_ties have no mapped waves in this schema. There were 561 literal matches to the full sound object list across 746 programs, but zero exact 32-bit matches to the selected sound, container or stream IDs. Indirect references, embedded events and other argument forms remain possible. An isolated byte match in a different metadata schema corresponded to a parent with 704 streams and provides insufficient evidence for a store alarm.

### Alarm playback comparison

The [audio usage scan](Audio-usage.csv) matched 62 possible set and event combinations in 18 programs. It requires a registered pair and a nearby earlier set reference in the same routine. It does not follow dynamic values or prove a particular runtime code path.

In airportheistdatahack (41a9f97b, routine 837e), set 8d6c6b56 precedes an AUDIO call at 0083d2. Four calls to native script wrapper 48391b87 routine 1a66a carry event key 11de9f6c. Each is followed by 8EC3AB43B3C128B2. The other branch calls 39C7B1995522E6E6 while clearing a stored entry. The wrapper calls EA8BDD2E7DA931BA. These unnamed calls are candidates for set handling, event creation, playback and cleanup. The parameter structures and behavior remain unverified. Do not pass a raw wave ID in place of an event.

The airport pair resolves to 0f0e3d63. It is a negative control because the shared key is also present in the business alarm sound set. Only the pair 80f7d327 and 11de9f6c has both the robbery configuration evidence and the recording the owner heard. The matched scripts provide a guide to lifecycle, without confirming this particular playback path.

### Surrender and walking escort comparison

The [custody call table](Custody-roles.csv) records 31 hands-up requests, 26 arrests and 9 follow tasks. Flags are in argument order. Empty actor fields mean the local instruction sequence did not resolve them.

* Surrender. Of 13 hands-up calls with a direct player target and duration -1, twelve end in 0 and criminalfail 0266d0 ends in 1. Test 10 uses that latter pattern. All three checked status 97 branches end in 0. First isolate the retry behavior with the original flag, then test the alternate flag separately. Do not infer its meaning from the counts.
* Arrest. In 13 directly identified calls the player is the second participant. Two more calls explicitly use two named actors. No direct player-first case was identified. Test 10 uses the player as the first participant, so check who initiates the action and whether the native accepts the player's role. Stop early if the wrong participant becomes restrained.
* Walking. Test 10 calls TASK_FOLLOW_TO_OFFSET_OF_ENTITY with 00000. All nine direct examples set the second trailing boolean. Six use 01000, two use 11000 and one uses 11010. Only three contain direct offset coordinates. None of these examples proves the follow behavior is specifically for custody. Compare 01000 with 00000 while holding speed, distance and offset fixed and check stopping, turning, releasing and seating.

### Pursuit and backup controls

The [driving control table](Driving-controls.csv) covers 352 sites in 76 programs across eleven task and driver commands. Integer codes are shown in hex. Values are decoded from the command signature when constant. Counts show how scripts use a control and say nothing about the safest speed for a given road.

* The 71 TASK_VEHICLE_CHASE and 12 TASK_VEHICLE_FOLLOW examples must be kept separate from the suspect's mode 8 escape task. The stock mall robbery has none of these eleven direct driver control commands, including the cruise updates. Test 10 combines mode 8 with adaptive speed updates. Compare the two approaches on the same vehicle and measure collision rate before changing acceleration.
* Test 10 backup uses follow with code 0008003c, gap argument 25 and final switch 0. Nine of the twelve follow examples pass 20. All twelve pass 0 last. Smashandgrab uses 90, 00100014, 4, 0 at routine 36144. That outlier alone is insufficient reason to give responding units a shorter gap.
* Seven routines use both maximum and requested cruise controls. Routine fe61 in 79ee0444 uses different values, 10 and 7. Test 10 updates both with the same value. Record the two separately during a corner approach before deciding if the maximum should change as frequently as the target.
* Thirty-eight of 42 direct aggression settings use 1.0 across mixed contexts. Test 10 uses 0.35 for a fleeing driver. The available sample includes racing. Do not treat its most frequent value as a pursuit recommendation.

## Shared routines

[Shared routines](Shared-routines.csv) covers 274,782 explicit cross-module calls from 743 scripts to 7,608 routines in 15 modules. Every destination matched a routine boundary. Search **Shared calls** for selected destinations and use the CSV for the full list. The module_links table preserves the caller and site for each reference.

364 sites in 138 scripts reference a routine containing TASK_FLEE_PED. The worldevents routine bab1b2fb@347a9 accounts for 156 sites, the wrapper 48391b87@261bf for 208. A branch inside the destination can skip a task. These are static references, not observed invocations or extra direct native sites.

### On-foot escape calls through shared routines

[Escape routes](Escape-routes.csv) distinguishes a wrapper forwarding all six slots unchanged from worldevents, which chooses its own inputs. Of the 208 forwarded sites, 204 expose both trailing constants. Three have 18, 0 including emergentrobbery at 02297f and vanloadrobbery at 01578b. None of the readable pairs matches Test 10's 0, -1. This strengthens the case for comparing 18, 0 on foot after leaving a vehicle. It says nothing about the vehicle's speed or steering.

The 156 callers of the conditional worldevents routine do not pass these constants directly. At 0348d7 the routine selects 4, 0. It changes to 0, 0 only if a helper returns true and the second argument differs from 8, 15 and 6. Earlier checks can bypass the task altogether. Blank CSV cells mean the literal was unavailable or selected inside the destination. No runtime behavior has been measured here.

## Script and layout coverage

Every procedure address matched a script header. 965 of 572,590 entries have no readable frame declaration. Their inputs and locals are null in procedure_frames. Input counts refer to slots and can exceed the number of parameters. The library maps 1,310,990 direct native calls. All argument slot counts matched the current native table. This leaves the meanings of parameters and return values open.

The [scenario cross-check](Scenario-cross-check.csv) found 255,414 uses of keys unique to one layout and role across 846 layouts. At 253,694 sites the same script also references the layout ID. Some layouts intentionally reuse actors. This test excludes keys shared across layouts or roles. The other six layouts without a direct reference still lack unique script matches. Their IDs are 442dc11f, b90da8d6, 902b43a0, 1d78614a, e13fe8d2 and d6fbd44a.

Use find.cjs layout_sites with a script ID and a type such as waypoints to locate the routine and instruction. A reference alone does not establish the order or path taken in game.

## Example queries

```sql
SELECT * FROM task_checks WHERE skipped_site IS NOT NULL;
SELECT s.id,d.name,c.name,c.seconds FROM clip_sets s
JOIN dictionaries d ON s.dictionary=d.id JOIN clips c USING(source)
WHERE s.id='14f1e66e';
SELECT * FROM carry_fields WHERE config IN ('e6e49fba','a9fdb44d');
```

```sql
SELECT DISTINCT p.name, c.program, n.name, n.confidence
FROM calls c JOIN natives n USING (rva)
LEFT JOIN program_names p ON p.id=c.program
WHERE c.program IN ('ca6d261c','354022b2','b4d0c0e0')
AND (n.name LIKE '%CUFF%' OR n.name LIKE '%ARREST%' OR n.name='TASK_HANDS_UP');

SELECT DISTINCT d.group_id, d.set_id, v.asset, v.options
FROM dispatch_vehicles d JOIN vehicle_sets v USING (set_id)
WHERE v.asset IN ('3b0670bea7102573','ab8a9425d879b1c4','e72c86983fef4c16');

SELECT a.path,s.key_hash,s.peds FROM scene_paths a JOIN scenes s USING (source)
WHERE s.peds=2 AND a.path LIKE '%arrest%';

SELECT DISTINCT l.program,l.layout,v.preset,v.model,v.rgb
FROM layout_refs l JOIN placed_presets v USING(layout)
WHERE l.program='e27526d0';

SELECT r.routine,r.site,n.name,n.confidence
FROM routine_calls r JOIN natives n USING(rva)
WHERE r.program='e27526d0' AND r.routine='21c43';
```

The comparison uses the local game metadata and the tools credited above. The native definition sources and license are listed in [README.md](README.md). No third-party loader or scripts were added to Florinida FR.
