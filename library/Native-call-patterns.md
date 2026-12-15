# Event, vehicle and task calls

Series X 1.0.2.1 · [Library](Library.html) · [Call evidence](Native-call-patterns.csv) · [Name review](Name-review.md) · [Verifier](native-call-patterns.cjs)

Choose **Native call patterns** to search by program, native ID, entity key or site. **Event removal pairs** selects the 23 event results with a related removal. All four proposed names move to provisional. The [original warnings](Native-label-review.csv) and [decision history](Native-decisions.csv) remain available.

| OpenRage proposal | ID | Calls | Programs | Input and output cells |
|---|---|---:|---:|---:|
| EVENT::ADD_SHOCKING_EVENT_FOR_ENTITY | 89076bdd80270c41 | 156 | 76 | 17 in, 1 out |
| VEHICLE::SET_VEHICLE_SEARCHLIGHT | 656f4e4d7bf52db0 | 111 | 29 | 5 in, 0 out |
| TASK::TASK_LEAD_AND_CONVERSE | cc398f7355e68ee2 | 89 | 44 | 26 in, 0 out |
| VEHICLE::ADD_VEHICLE_STUCK_CHECK_WITH_WARP | f68c07bb40b1a8e9 | 45 | 26 | 8 in, 0 out |

## Event creation and removal

Search **32782ce0**. Unnamed program **28497506** reads field 0x278 through local 3 for REMOVE_SHOCKING_EVENT at 00e4b3. The branch can skip that removal. At 00e529 a call with code 223 and a two-cell entity lookup writes its result back through the same local and field. The entity key occurs in 60 pedestrian placements across all twelve linked layouts, each with model ID 7c95dc8f. These repeated placements give a model association. The program and model spellings remain unknown.

Across the 156 sites, 139 copy a two-cell block inline, 14 use one of two equivalent helpers and three load a block. The input at 118 sites comes from a named script entity, persistent character, vehicle or player lookup. Of 87 literal entity keys counted by site, 75 occur in a layout linked to the caller. The final arguments share a zero-initialized 16-byte vector, four packed constants and a final integer of minus one.

The result goes into a 32-bit field at 75 sites, a local at ten and is discarded at 71. The 23 removal pairs require the same program, field offset and receiver evidence. Nine pairs use the first argument and share a [virtual type](Script-types.md). The other 14 use the same receiver slot within a routine. The export records one comparison per matching write. A match does not establish runtime object identity or the order of calls.

At **03fd29b7** site **0008cb** and **c02e9873** site **004163**, the preceding IS_SHOCKING_EVENT_IN_SPHERE check uses code 128 and the coordinates of the same named character as the proposed event call. NativeDB places the original unnamed handler in GRAPHICS. OpenRage proposes EVENT. The sphere and removal references belong to EVENT in NativeDB. The combined checks support the event role while leaving that namespace disagreement visible. The 17-cell parameter list remains partly understood.

## Vehicle calls

For the searchlight label, 109 calls end with three zero or one literals. Two compute or load the first flag. All three local IS_VEHICLE_SEARCHLIGHT_ON checks precede a conditional setting on the same two-cell local. The single proposed capability check precedes another setting with the same named vehicle lookup. Search **21734ac6** to see opposite conditions and settings. Both local readers count 111 calls across 29 programs. OpenRage recorded 110 across those same 29 callers. The missing site in that comparison remains unexplained.

For the stuck check, all 45 calls have six scalar cells after a two-cell input. Their values fit a float, an integer, three flags and an integer. At three sites a conditional branch after the proposed existence check guards registration on the same vehicle slot. See **274a038c** and **359b4f78**. The specific flag effects and the proposed warp behavior remain untested.

## Conversation task

The 89 calls contain 75 local loads of 16 cells, 12 field loads of 128 bytes and two combined loads of 20 cells. Both combined loads follow a store of 16 cells into their final 16 positions. Of the 89 sites, 64 have a literal flag and five literal float values following the block. The two proposed task updates supply a comparison. All 32 data updates show a 16-cell block and another argument. All 54 speed updates end in five float constants. The field names and runtime purpose of each component remain uncertain.

## Reading the export

The CSV contains 401 target calls and 560 comparison sites. Join on program and site. Addresses, keys and field offsets are hexadecimal. Event codes, local slots and type indices are decimal. The values column uses vertical bars for selected trailing inputs. A question mark marks an input left undecoded, and an empty value means that column does not apply or no link passed the test. Float displays use seven significant digits. A control site is a nearby conditional check. Placement counts use distinct layouts from [the program and layout index](Layout-pairs.md) with an exact 32-bit entity key. Other script links and branch paths may exist.

[OpenRage](https://github.com/openragee/openrage) 0.2.0 supplied all four proposed names. [VISE v0.6.0 research by letilav0 and contributors](https://github.com/letilav0/VISE/blob/e3be05ee3bf494edc08623b4a35f9392225013b2/docs/ragetools-pr-patches.json) supplied the two vehicle signatures and the conversation task block interpretation. These sources share upstream research. The event comparison uses the local listings and existing native references. The private verification checks the VISE report digest and entries, instruction bytes, helper bodies, script slots and layout joins. The portable verifier checks the pinned export against the packaged databases. Neither the game nor VISE was run.
