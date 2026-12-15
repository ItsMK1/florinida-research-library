# Route choices and waypoint inputs

Series X 1.0.2.1 · [Route choices](Route-choices.html) · [Route plots](Waypoints.html) · [Earlier methods](Waypoints.md) · [Library](Library.html)

**1,890 of 3,855 recordings** have some evidence in the script scans. The earlier indexes link 1,842 to script calls or field choices. Equality comparisons reference another 48, leaving 1,965 without a match under these tests. A script can contain a route ID without using it in a waypoint call.

## Trace a choice

1. Choose **Dealership example** in the browser. In **moneycardealership**, routine **12991** tests the literal **82e4f764** at branch **0129ec**. Its equality destination **0134e6** loads route **5c318812**. The same key appears on a pedestrian placement in layout **2e193303**. This identifies a layout match. The comparison alone cannot establish who drives.
2. Open the route ID to inspect the 313-node plot. Choose **Inspect route choices** to return to all records referencing this route.
3. Choose **46 possible routes** for vehicle task site **01fd40**. The trace reaches 112 literal locations with 46 distinct route IDs. Multiple keys lead to the same route. The local at slot zero is initialized at **012997**, so a zero result remains possible. A partial switch listing limits the analysis.
4. Choose **48 additional recordings** for 66 comparisons. For example, branch **007437** in **1e17f5a3** leads to **0bbe8f9e**. The eight-node recording is present in the archive. No route-to-call trace from that literal was found.
5. **Unnamed script choices** preserves eleven separately recorded field alternatives for site **005daa** of **28497506**. These still count as field evidence only.

## Why the route counts differ

The [first input scan](Waypoint-inputs.csv) rejected a local if its address appeared on any incoming path. The [extended scan](waypoint-inputs.cjs) recognizes one specific case. A short address load for the same slot is followed immediately by a four-byte block initialization. The initialization must have only that instruction as its predecessor. The reader checks both opcodes, operands and addresses. It stops that path at initialization while retaining other assignments. An exposed address, ambiguous predecessor or overlapping bulk store still prevents the match.

The new [initialization records](Waypoint-initializers.csv) cover 139 observations across 64 inputs. The [additional paths](Waypoint-extensions.csv) contain 1,477 literal paths across 61 of those inputs, forming 672 distinct call and route pairs. Three more inputs had an initialization but no new literal. Five vehicle sites already had candidates and now have more. The other 56 sites had no literal in the earlier scan.

| Operation | Earlier inputs without a literal | First match in this pass | Still without a traced literal |
|---|---:|---:|---:|
| Request | 122 | 0 | 122 |
| Loaded check | 164 | 1 | 163 |
| Remove | 42 | 0 | 42 |
| Vehicle task candidate | 141 | 55 | 86 |
| Total | 469 | 56 | 413 |

Of the 55 newly linked vehicle sites, 28 have a single candidate ID and 27 have multiple candidates. All 55 have at least one candidate also seen as a direct literal in a named waypoint operation in the same script. Together with 358 direct and 74 earlier indirect matches, 487 of 573 vehicle calls have a recording candidate under the input tracing rules. The name and signature for **24e30812cedc0559** remain under review. All 118 distinct IDs in the additional paths were already known from other sites. More call links therefore do not increase the number of distinct recordings with script evidence.

## Reading the equality evidence

The [comparison table](Waypoint-selectors.csv) contains 2,430 branches in 445 routines across 113 programs. The [reader](route-choices.cjs) checks that a 32-bit constant immediately precedes an equality branch, reconstructs the signed displacement and checks that the target starts with another 32-bit constant matching a recording. It verifies both constants against the instruction bytes. The next instruction is a construction at 2,322 sites, a return at 70, a local store at 33, a jump at four or a conversion call at one. The flow column flags 55 comparisons in routines with partial switch listings.

- 2,277 comparisons have at least one matching [layout record](Waypoint-selector-layouts.csv). Multiple layouts or record types can share a key. The export retains all 2,466 alternatives from the tested fields.
- 466 comparisons reach literal addresses also present in earlier or extended paths for 97 calls. The match requires the same program, routine, literal address and route ID. The other 1,964 comparisons do not have such a link.
- The 66 references to 48 additional recordings appear only in the comparison evidence. They cannot settle which values reach a call at runtime.

## Reproducing the joins

Use program and site for waypoint_initializers, waypoint_extensions, waypoint_inputs, waypoint_paths and waypoint_calls. Use program and comparison_site for waypoint_selectors and waypoint_selector_layouts. Preserve hexadecimal identifiers, including leading zeros. Slot numbers are decimal. The via column lists return and store instructions followed backward from the call. Some helpers have several possible results. No attempt is made to prove that every combination of branch choices is reachable.

Local verification rescans private SixNG listings, checks native and literal locations and replays the archived input results. Portable checks verify pinned CSV digests, reconstruct the joins from SQLite, exercise both browsers, and test address handling with synthetic positive and negative cases. Original game files and private listings are excluded.
