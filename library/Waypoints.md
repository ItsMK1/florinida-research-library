# Waypoint recordings

Series X 1.0.2.1 · [Browse routes](Waypoints.html) · [Library](Library.html) · [Routes](Waypoint-routes.csv) · [Nodes](Waypoint-nodes.csv) · [Call sites](Waypoint-calls.csv) · [Branch choices](Waypoint-choices.csv)

The route browser plots the primary nodes of **3,855 recordings** in the XY plane. Move the node selector to read individual XYZ coordinates. Positive Y is up. Distance is the sum of straight segments in three dimensions between consecutive primary nodes, in game units. No loop-closing segment is added.

## A route in an unnamed program

Search for **3696363d**. It makes two requests and two loaded checks for route **51d8e65c**. Its call at site **006812** uses the same literal in a vehicle task candidate after a named vehicle lookup. The archive record contains 25 nodes and spans 179.788 units along the recorded path. Neither the recording nor the program has a verified spelling.

Program **28497506** demonstrates a different case. Routine 5add contains eleven distinct route IDs in branches that converge at 005cd6. The result is written to field 270, reloaded for a request at 005cea and read again before candidate site 005daa. Routine a259 independently returns the same eleven literal choices. The branches include a zero fallback. The browser identifies these as possible choices and excludes them from the count of direct links. Static analysis cannot establish the selected branch or whether the field changed.

## Coverage

| Local source | Routes |
|---|---:|
| data.rpf | 1,247 |
| pack/story000/story000.rpf | 2,608 |
| With an existing archive name | 214 |
| Unnamed | 3,641 |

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

For **24e30812cedc0559**, the scanner requires a one-cell recording construction followed by exactly 19 trailing argument cells within a straight-line sequence, ending in the observed negative-one float constant. Of 358 matched calls, 345 use a route also seen by a named waypoint operation in the same program. At 161 sites VI_GET_SCRIPT_VEHICLE_BY_NAME immediately precedes the recording literal. This supports a vehicle waypoint task. OpenRage's proposed spelling and signature remain under review because the source signature warning remains unresolved. The 215 unmatched calls are excluded from that inference.

## Verification and provenance

The local scan used ViceRPF 0.3.3 in read-only conversion mode. The original archives, converted XML and private program listings stay outside the release. Native names follow ScriptHook VI NativeDB via ViceHook and the separately identified OpenRage 0.2.0 proposals. The full offline verifier checks the normalized exports, file joins, node order, distances, script sites, related lookup sites, grouped catalog, browser data, filters and node selection. Local verification additionally reconstructs the exports from the converted XML. The game was not launched.
