# Script lookups across story layouts

Series X 1.0.2.1 · [Open the lookup browser](Script-lookups.html) · [Main library](Library.html) · [Lookup keys](Lookup-keys.csv) · [Call sites](Lookup-sites.csv) · [Layout matches](Lookup-matches.csv)

The browser groups a **program, lookup function and literal key**. These three values identify a result. The main library links to its layout records, stage IDs and call sites. Search by script name, key, layout, vehicle name, preset, asset, routine or site. A function and an area can use the same key for different purposes.

[Enum layout matches](Enum-layouts.html) links list positions to the lookup groups in this browser when both the program and key agree.

## Examples

- Choose **12 locations**. Unnamed script **28497506** uses two pedestrian keys and two vehicle keys at 483 calls. Each key keeps the same stored model value across the twelve linked layouts. Vehicle key **3cc9ea0d** has 94 calls and resolves through preset **16e031c4** to the Pegassi Tempesta. Key **a4d2dfbe** has 90 calls and resolves through **ffba5e01** to the Interstate '80 Yankee. Each vehicle has five placement records per layout. The two pedestrian keys are **32782ce0** and **2093475c**. See also the [event result written to field 278](Native-call-patterns.md).
- Search **hopoutambush da8c78d3**. The 55 vehicle lookups have 18 linked layouts with three different presets. Their base models are the Gallivanter Baller, Declasse '86 Rancher and Vapid Sandking XL.
- Choose **Same base vehicle**. Two groups with 200 calls have multiple preset IDs and just one underlying vehicle model per group. For example, **2ce757b1** maps to two Vapid Lowline presets in six layouts.
- Search **eb70469c 8d74347d**. The vehicle key occurs in layout **5d6c72c6**, where the preset resolves to a Vapid Shifter. This layout is outside the sixteen linked to the unnamed caller. The browser shows the record for comparison only.

## Coverage

The nine VI_GET_SCRIPT functions ending in BY_NAME have **226,552 calls** in 703 programs. A direct 32-bit key was readable at 213,795 sites. The other 12,757 remain in the site export without an assigned key. The 27,131 groups cover 25,539 distinct keys in 675 programs.

| Comparison | Groups | Calls |
|---|---:|---:|
| One linked layout with the usual record type | 22,626 | 112,052 |
| Several layouts with one stored model key | 658 | 47,503 |
| Several layouts with different stored model keys | 101 | 6,581 |
| Several layouts with a shared volume or group key | 1,951 | 5,567 |
| One persistent character ID across linked layouts | 993 | 40,998 |
| Several persistent character IDs | 3 | 28 |
| Role differs from the usual combination | 51 | 67 |
| Key found only outside caller layouts | 533 | 534 |
| No match in the original lookup fields | 215 | 465 |
| **Total with a literal** | **27,131** | **213,795** |

Choose **Additional comparisons** for 43 groups from the last row with separate supporting evidence. In 19 groups (30 calls), the entity key appears in one of the [additional stage fields](Stage-records.md). Another 24 groups (36 calls) use a character profile ID as the literal. Neither comparison proves the expected role. This leaves 172 groups (399 calls) without either lead. The original lookup tables retain the baseline classification. See [comparison rows](Lookup-comparisons.csv) for the additional evidence.

The first six rows represent 26,332 candidate groups and 212,729 sites. The [earlier layout index](Story-layouts.md) required a globally unique layout and role. Of the candidate groups here, 3,715 covering 100,696 calls lack that earlier program and key combination. The earlier index and its ambiguity records remain unchanged.

Seven of the eight unnamed programs have direct keys in this set. Their 79 groups cover 1,097 calls. Of these, 77 groups covering 1,095 calls have a matching layout and usual role. Another 45 calls from unnamed programs have no direct key under this scan. A recurring vehicle or location can narrow a search for a script name. It cannot prove its spelling.

## Evidence and limits

The [scanner](script-lookups.cjs) reads the saved SixNG listings. It checks encoded handler IDs, cell counts and site addresses against the local script index. The scalar lookup requires a four-byte constant immediately before the native call. For the two-input array-element lookup, a single scalar constant or local or argument load must supply the index after the key. All 318 literal array-element sites match a group key. This supports the argument order.

The **flow** column flags 174 literal sites with a visible branch into the call or index load as **join**. A different path can supply another value. **Partial** marks truncated switch lists, and **listed** means neither condition was detected. No status proves a path executed. This comparison does not follow variable assignments or select a runtime stage.

The search uses [program and layout pairs](Layout-pairs.md) based on internal ID literals. The records preserve whether the archive key also appears in the same routine, elsewhere in the same program or only in a different caller. Matching the program to a layout never requires that the lookup and layout ID occur in the same routine. The 32-bit keys are compared to the group, stage and entity fields of all 2,309 decoded layouts, including secondary records. A collision or incidental constant remains possible.

The expected types are volumes for area and index, groups for the three array functions, pedestrian or [persistent character records](Persistent-characters.md) for entity and persistent character, objects for prop and vehicles for vehicle. These are working comparisons. A generic entity can have another type. Of 21,768 literal persistent character calls, 21,694 match the character array at root offset 0xe8 and 22 match pedestrian records in the caller's layouts. Choose **Character variants** to inspect three groups where choosing a single ID would hide alternatives.

For pedestrians and objects, a displayed name requires both the model and 64-bit asset ID in the named placement index. For vehicles, the stored model field can be a preset key. The browser follows that preset to the underlying model and then to a vehicle name when available. The same stored model key does not establish identical appearance, stage, position or behavior.

## Using the exports

The portable SQLite tables are **lookup_sites**, **lookup_keys** and **lookup_matches**. Join on program, rva and key_id. Each key row already counts the calls. A match row groups layout records by layout ID, role, model, asset and character ID. It includes the record count and distinct stage IDs. Summing calls after joining one group to several layouts would multiply the reported usage. The 44,600 match rows include 534 comparisons from outside the caller's layouts. The **prior_unique** field checks for the program and key in the older layout_sites table.

Treat program IDs, keys, addresses, asset IDs and stages as text when importing the CSV files to preserve leading zeros. Counts use decimal. The offline verifier reconstructs the matches, names, search titles and browser data, checks the original site export digest and exercises the browser filters. Local checks also rescan the private instruction listings. The underlying game files remain unchanged.
