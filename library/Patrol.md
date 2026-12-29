# Custody, transport and map evidence

29 December 2026 · Series X 1.0.2.1 · [Search](Patrol.html) · [CSV](Patrol.csv) · [JSON](Patrol.json)

## What the scripts establish

850 new routine profiles connect 4,058 existing call sites in 194 game scripts. Each profile contains at least one seat or custody operation and at least two distinct operations in the selected set. The JSON lists both operation sets and SHA-256 digests of the local disassembly listings. These are new cross-references, counted once per program and routine. No new native IDs are claimed.

Offsets and native IDs are hex strings. Argument and result counts measure VM cells. Literal suffixes describe adjacent instructions. Branches are recorded only for immediate conditional jumps. Address order alone does not establish control flow, actor identity or game behavior.

### [Driver recovery · exit detection, occupancy and reseating](Patrol.html#patrolguide-driver)

At 2bf90b an exit in progress branches to 2bf937. Otherwise the vehicle membership check at 2bf92c can skip recovery. The recovery path clears player tasks at 2bf94b and places the player at 2bf969 with seat literal 0xffffffff. This does not establish a safe task clear for restrained NPCs, a required flag combination or permanent retention. Record the same actor, vehicle, seat occupant, exit predicate and subsequent occupancy across a driver change. Distinguish exit while seated from seat loss without an exit signal.

[08d17348-2bf88f](Patrol.html#patroltrace-08d17348-2bf88f) · [08d17348-8ff538](Patrol.html#patroltrace-08d17348-8ff538) · [08d17348-8ff659](Patrol.html#patroltrace-08d17348-8ff659)

### [Passenger seat 0 · placement precedes the exit check in address order](Patrol.html#patrolguide-passenger)

Two seat-zero literals. These offsets alone cannot link the actors, prove a recovery branch or establish runtime order.

[9bb3a5aa-244d8](Patrol.html#patroltrace-9bb3a5aa-244d8) · [9bb3a5aa-2b85e](Patrol.html#patroltrace-9bb3a5aa-2b85e)

### [Map marker lifecycle · pause map, minimap and removal](Patrol.html#patrolguide-marker)

Create a coordinate marker with BLIP_ADD_FOR_COORDS (09692ffdaab262ac, style and position). Move it with SET_BLIP_COORDS (1dc2b631b0098b0a). Apply a text hash with ddbb343e2839e45e. REMOVE_BLIP (b8555ab50d3c3625) takes the address of the handle. Check for a zeroed handle and use DOES_BLIP_EXIST (bf7f4c4e327d05e8) on the saved ID. Compare friendly and objective at equal distance on both maps. A valid handle does not prove visibility.

For less HUD clutter, VISE reports that [pause map only](Patrol.html#mapcheck-b170e8af) can be toggled without recreating the marker. Compare against the [player marker](Patrol.html#mapcheck-25ed0947) near and beyond 300 m to separate distance culling from the modifier.

**Same-build script evidence.** In airportheistdrone (16966c32), 01595e loads objective style 1857a152. The array at 015964–015982 contains b170e8af and c48ce84f. The call at 015996 passes it to shared (08d17348) routine 26e9c6. That helper checks entity existence (26e9ee), rejects a player ped (26ea0d and 26ea31) and requires a nonzero style. It creates an entity marker with BLIP_ADD_FOR_ENTITY (2591839edc08b3d0, 26ea67), checks DOES_BLIP_EXIST (26ea7b) if given modifiers, then applies each nonzero entry with BLIP_ADD_MODIFIER (40e921d099d2c9b5, 26eab6). It discards the modifier result and returns the marker ID at 26eae4.

**Limit.** The script establishes the call path for an entity marker with two modifiers. It cannot isolate the visual effect of b170e8af on a coordinate marker. That observation comes from [VISE](https://github.com/letilav0/VISE/blob/eb3991de3c08a5c76374113cb79ac1ba35ed3c96/docs/re-deep/blips-and-cash-1.0.2.1.md#L72-L73). To test it, toggle only b170e8af on one visible marker within 100 m and compare both maps before, during and after removal.

### [Animation scene · readiness before role entry](Patrol.html#patrolguide-scene)

Use an authored .zas scene. Create, start, wait for playing, assign the ped to a role and release the scene when done. The recorded squat example covers one player. It cannot validate synchronized loose clips or both roles of a paired arrest.

## Sources and limits

14 map observations, 17 HUD elements, four SDK exports and four guides accompany the 850 profiles. All gameplay observations are attributed to the respective projects. No new game sessions were run. The friendly marker reports disagree. Use objective as a visible control. The pause-map-only modifier is a separate display setting.

Credit to letilav0 and VISE (MIT) for [markers](https://github.com/letilav0/VISE/blob/eb3991de3c08a5c76374113cb79ac1ba35ed3c96/docs/re-deep/blips-and-cash-1.0.2.1.md) and [HUD measurements](https://github.com/letilav0/VISE/blob/eb3991de3c08a5c76374113cb79ac1ba35ed3c96/docs/re-deep/hud-visibility-tree-1.0.2.1.md), Ethan Aldrich and ViceHook (MIT) for the [SDK](https://github.com/0x000NULL/vicehook/blob/c975e42767b852e2459774e117ab2423672fc8ab/sdk/inc/main.h), [scene implementation](https://github.com/0x000NULL/vicehook/blob/c975e42767b852e2459774e117ab2423672fc8ab/src/animscene.cpp) and [ViceMenu observations](https://github.com/0x000NULL/vicehook/blob/c975e42767b852e2459774e117ab2423672fc8ab/docs/research/peds-blips-mission-flag.md). Native labels follow the existing Library attribution, including ScriptHook VI NativeDB (CC BY 4.0). The scene observation is from a [different runtime](https://github.com/0x000NULL/vicehook/blob/c975e42767b852e2459774e117ab2423672fc8ab/docs/compat/larp-20261221-w8-scenes.txt).

The [ViceHook native table](https://github.com/0x000NULL/vicehook/tree/c975e42767b852e2459774e117ab2423672fc8ab) retains the same 2,016 identifiers and names. The additional door description is excluded from the count. All 22 Kerosene data tables matched the preceding snapshot. No unchanged rows were added again.
