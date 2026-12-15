# Waypoint recordings

Series X 1.0.2.1 · [Browse routes](Waypoints.html) · [Library](Library.html) · [Routes](Waypoint-routes.csv) · [Nodes](Waypoint-nodes.csv) · [Call sites](Waypoint-calls.csv) · [Branch choices](Waypoint-choices.csv)

The route browser plots the primary nodes of **3,855 recordings** in the XY plane. Move the node selector to read individual XYZ coordinates. Positive Y is up. Distance is the sum of straight segments in three dimensions between consecutive primary nodes, in game units. No loop-closing segment is added.

[Route ID matches](Route-matches.html) tracks 258 leads outside the five waypoint tables. These matches are separate from the links used for distance comparisons.

[Route endpoints](Route-endpoints.html) compares all starts and ends with story vehicle positions. [Case 1](Route-endpoints.html#69e06f3d) shows both script references and the position comparison.

## A route in an unnamed program

Search for **3696363d**. It makes two requests and two loaded checks for route **51d8e65c**. Its call at site **006812** uses the same literal in a vehicle task candidate after a named vehicle lookup. The archive record contains 25 nodes and spans 179.788 units along the recorded path. Neither the recording nor the program has a verified spelling.

Program **28497506** demonstrates a different case. Routine 5add contains eleven distinct route IDs in branches that converge at 005cd6. The result is written to field 270, reloaded for a request at 005cea and read again before candidate site 005daa. Routine a259 independently returns the same eleven literal choices. The branches include a zero fallback. The browser identifies these as possible choices and excludes them from the count of direct links. Static analysis cannot establish the selected branch or whether the field changed.

## Coverage

| Local source | Routes |
|---|---:|
| data.rpf | 1,247 |
| pack/story000/story000.rpf | 2,608 |
| With an existing archive name | 214 |
| [Recovered spellings](Waypoint-names.csv) | 233 |
| Total with names | 447 |
| Unnamed | 3,408 |

## Recovered spellings

The route browser combines 214 original names and 233 recovered ones. Use **Recovered names** to see only the new matches. The route and resource tables retain the original file records. A separate waypoint_names table supplies the additions. In the [traffic example](Waypoints.html#5c318812), mny_car_traffic_a_03 reproduces route ID 5c318812 and file hash 7a0f7f7de0afb7d4. Its 313 primary nodes are unchanged.

Candidate spellings combine mission and script abbreviations, local vehicle and character names, route terms, separators and numbered variants. The search compared both the lowercase JOAAT and 64-bit file name hash. A second implementation recomputed both for every addition and all 214 known names. This supports the lowercase spelling. Original capitalization is unknown.

The 233 additions include 18 recordings from data.rpf and 215 from the story archive. Of these, 185 have 655 matching script calls in the direct call table. They comprise 228 requests, 222 loaded checks, 182 removals and 23 calls to 4a95de0. The remaining 48 lack direct call matches. Matching a file name cannot prove the in-game role of a route or resolve the disputed task label.

Both archives contain the nested key def54bf3d89232a1. All 3,855 ZMT files there have distinct 32-bit and 64-bit file keys within this collection. The [parser](waypoints.cjs) verifies the root and node arrays and compares every count. The route table records source ordinal and SHA-256 of the converted XML. It preserves the original file keys. A call-site match uses the 32-bit identifier and can only be attributed within the tested archive scope.

There are **270,335 primary nodes**. Another 102 records in 30 files use a different item type, 580638b6, in array 3f921999. They are recorded separately in the node table and excluded from route plots and distances. The original four-lane position repeats X in the fourth lane for every point. Only XYZ are exported. CSV indices are zero-based. The browser presents one-based positions.

| Case-sensitive JOAAT spelling | Field or type ID |
|---|---|
| WaypointRecordingRoute | c90d1c34 |
| RouteNodes | f0609b59 |
| WaypointRecordingNode | fc3dbc38 |
| vNodePos | 32302f9a |
| fNodeHeading | 3822a63d |
| fNodeSpeed | 1dcf3afe |
| fNodeVehicleSpeed | e63580e5 |
| fStopHeading | 3c983499 |
| fNodeRadius | fa1fd94e |
| iFlags | 58dc0971 |

These candidate spellings reproduce the stored identifiers and fit their observed structures. Scalar values retain source units. Flag bytes and unresolved field keys are preserved. No driving speed units or runtime semantics are assumed.

## What the calls establish

The [call scanner](scan-waypoint-calls.cjs) checks the original program, routine, instruction site and native signature. It accepts a literal wrapped by a direct store, consecutive temporary locals, a saved temporary or one of two verified short conversion routines. Unmatched sites remain in the CSV with empty operand fields.

| Operation | All calls | Matched literal |
|---|---:|---:|
| Request | 2,580 | 2,408 |
| Loaded check | 2,225 | 2,002 |
| Remove | 1,500 | 1,445 |
| Vehicle task candidate | 573 | 358 |
| Total | 6,878 | 6,213 |

These patterns link 1,652 distinct routes across 185 programs. Another 11 appear in the separate branch analysis. The remaining 2,192 have no match under these rules. Indirect calls may use further recordings.

For **24e30812cedc0559**, the scanner requires a one-cell recording construction followed by exactly 19 trailing argument cells within a straight-line sequence, ending in the observed negative-one float constant. Of 358 matched calls, 345 use a route also seen by a named waypoint operation in the same program. At 161 sites VI_GET_SCRIPT_VEHICLE_BY_NAME immediately precedes the recording literal. This supports a vehicle waypoint task. OpenRage's proposed spelling and signature remain under review because the source signature warning remains unresolved. The 215 calls without a direct match are examined separately below.

## Field assignments

[Route fields](Route-fields.md) compares 186 field inputs with recording assignments. Its 1,308 possible pairs do not change the direct or indirect trace counts.

## Additional paths and equality comparisons

The [route choices browser](Route-choices.html) adds 56 previously unmatched inputs and alternatives at five more sites to the earlier scan documented below. A separate branch comparison found references to 48 more recordings. The combined searches identify 1,890 distinct recordings with some script evidence, leaving 1,965 without a match. The [comparison guide](Route-choices.md) separates branch-only references and traced calls.

## Tracing recording inputs in the earlier scan

Choose **Waypoint inputs** in [Library](Library.html) or open the [input index](Waypoint-inputs.csv) and [literal paths](Waypoint-paths.csv). Both tables join to [call sites](Waypoint-calls.csv) on program and site. The original literal counts above stay intact.

| Operation | Previously without a direct literal | One candidate | Several candidates | No literal traced |
|---|---:|---:|---:|---:|
| Request | 172 | 14 | 36 | 122 |
| Loaded check | 223 | 39 | 20 | 164 |
| Remove | 55 | 3 | 10 | 42 |
| Vehicle task candidate | 215 | 33 | 41 | 141 |
| Total | 665 | 89 | 107 | 469 |

Seven additional sites in the original direct count have a branch join. Each previous literal is valid on one path. For example, search for **02c89d** in program **6bf9fb5b**. Both that vehicle call and request **01ca9e** have the same ten distinct recording choices. The original table recorded only ad8ace2e for each. A jump directly to a call can make the join site equal to the call site.

The 672 input records yield 996 paths from literal sites, or **961 distinct call and route pairs** across 203 calls. Of 375 different routes, 179 were absent from the direct and field-choice tables. Together these methods cover 1,842 recordings, leaving 2,013 without a script link under these tests. The new links are static candidates. A single candidate can still have other possible inputs, including zero. A helper may return different values depending on its arguments.

Of the 74 additional vehicle sites with a candidate, 66 share a route with a named operation's direct literal in the same script. Including candidates on the named side raises that overlap to 73. This supports the role of argument cell five. The exact native signature remains disputed.

### Reading the evidence

The [scanner](waypoint-inputs.cjs) follows the recording cell through packed loads, local stores, branches and same-program helpers. It reproduces the literal and instruction site for each of the original 6,213 matches. Local verification checks the literal bytes independently. Paths list the store and return sites from the call back toward the literal. The scanner retains one path per distinct literal site per call. It stops at unrecognized operations, overlapping bulk writes or exposed local addresses on the walk. It does not model runtime values, pointer aliases or branch feasibility.

The source column identifies the operation supplying the value or the join. Detail gives the decimal slot, number of incoming edges, hexadecimal helper ID or field offset where available. Flow marked **limited** means a routine has omitted switch entries or an unlisted destination. Even a fully listed routine may have unexplored paths. In **28497506** the two field 270 reads at **005cea** and **005daa** still refer to the separate eleven [field choices](Waypoint-choices.csv). Their values are excluded from the new literal counts.

## Verification and provenance

The local scan used ViceRPF 0.3.3 in read-only conversion mode. The original archives, converted XML and private program listings stay outside the release. Native names follow ScriptHook VI NativeDB via ViceHook and the separately identified OpenRage 0.2.0 proposals. The full offline verifier checks the normalized exports, file joins, node order, distances, script sites, related lookup sites, grouped catalog, browser data, filters and node selection. Local verification additionally reconstructs the exports from the converted XML. The game was not launched.
