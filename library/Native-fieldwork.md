# Native call explorer · December 23, 2026

[Explore the calls](Native-fieldwork.html) · [Main Library](Library.html) · [CSV](Native-fieldwork.csv) · [JSON and source hashes](Native-fieldwork.json)

For Series X 1.0.2.1, 15 existing native records now link to 464 call sites in 100 scripts. The explorer identifies 82 calls immediately followed by a floating-point constant and a comparison branch. Each site was checked against the local routine listing and the existing call index. The catalog still contains 857,994 entries. This batch contains no gameplay validation.

## Four names corroborated by ViceHook

The [ViceHook names file](https://github.com/0x000NULL/vicehook/blob/d36138a8c31ee5f8bd31d08be7590c94ad9d4d18/data/native-names.json) and [SDK list](https://github.com/0x000NULL/vicehook/blob/d36138a8c31ee5f8bd31d08be7590c94ad9d4d18/sdk/abi/natives.txt) agree on the four IDs. The proposed names agree with earlier [OpenRage](https://github.com/openragee/openrage/tree/5f5c0d5dd4e38c6938434a289377b9694ededafc) labels. ViceHook rates these names inferred-medium. We kept the original names and confidence levels.

| Proposed name | Local sites | ViceHook reports |
| --- | ---: | ---: |
| [GET_VEHICLE_DOOR_ANGLE_RATIO](Native-fieldwork.html#098a5d55219febd4) | 152 | 150 |
| [GET_VEHICLE_DIRT_LEVEL](Native-fieldwork.html#08dec77710f86aaa) | 6 | 7 |
| [TASK_GOTO_ENTITY_OFFSET_XY](Native-fieldwork.html#d49f6a56cc71810a) | 23 | 25 |
| [SET_CINEMATIC_CAM_SHAKE_AMPLITUDE](Native-fieldwork.html#353680c7eff988be) | 3 | 3 |

Only the local counts are used for the table of calls. The reason for the differences remains unknown. The last alias uses the unnamed namespace in the ViceHook SDK and CAMERA in the earlier comparison.

## Reading the evidence

- Search for `carjackingadvancedai` to see door indices 0 and 2 compared with 0.2. At 001f72 the branch tests greater than 0.2. At 001f90 it tests less than or equal to 0.2. An angle alone cannot establish whether the vehicle seat is occupied.
- Search for `hammerladyvehicleattack` to see a vehicle used as the target of an offset task. Its numeric tail is an example under the proposed types. The axes, units and final spacing need a live check.
- Search for `gamemodes` and filter to Indicators. Script 17ca1d94 constructs separate right and left group records at 0f5212 and 0f52e4. It reads a flag and state separately. Routine 0a221f checks whether a record was touched. One branch writes its saved state at 0a2261. The other invokes a different native at 0a2278. The exact effect of clearing the group requires runtime verification.
- The [VISE light-group notes](https://github.com/letilav0/VISE/blob/a31973687a63313a3f30f4f26adac453df136f35/site/data/world-systems.json) associate 0x330984446DA4D737 with both indicator groups. The older inferred homing-lock label conflicts. A matching state bit cannot establish a visible flash. See also [VISE native index](https://github.com/letilav0/VISE/blob/a31973687a63313a3f30f4f26adac453df136f35/site/data/natives-index.json).
- Program IDs, routine addresses and offsets are hexadecimal. Slot counts describe the script interface. An entity takes two slots. Literal means a single immediate instruction immediately before the call. The comparison field covers a following 32-bit floating constant and branch. A blank means this pattern was absent. A neighboring instruction is contextual evidence and may be skipped by control flow.

## Source review and credits

All 22 [Kerosene database](https://kerosene.gg/research/database/) tables and the manifest matched the prior local snapshot byte for byte. Kerosene 0.14.5-alpha generated it on December 21. [Kerosene](https://github.com/ACDevkit/Kerosene/tree/aabebecc18709a9af2806f5972e1ed8faa83bd23) changed its README and funding file. [DurtyFree](https://github.com/DurtyFree/gta-vi-data-dumps/tree/0c7751eb0e3a77bf7210c0adc2ef0124833d6d8b) and OpenRage retained their earlier revisions. VISE changed its [wardrobe and store documentation](https://github.com/letilav0/VISE/blob/a31973687a63313a3f30f4f26adac453df136f35/docs/native-wardrobe-store.md). Its verified native notes and the two data files cited above matched previous snapshots. Plugin APIs are kept separate from game native IDs.

Thanks to Ethan Aldrich and ViceHook contributors, OpenRage, letilav0 and VISE, ACDevkit and Kerosene, DurtyFree and the contributors named in [the source notices](Community-merge.md). The JSON contains the exact revisions and file checks. The local analysis exports call metadata only.
