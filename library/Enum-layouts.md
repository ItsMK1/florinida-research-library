# Enum layout matches

Series X 1.0.2.1 · [Browser](Enum-layouts.html) · [Library](Library.html) · [Matches](Enum-layout-hits.csv) · [Comparison pairs](Enum-layout-controls.csv) · [Per-list counts](Enum-layout-totals.csv)

## From a list to a call

[ambientobjectiveflowtasks (eb70469c), type 55](Enum-layouts.html#eb70469c.55) has 39 positions. All 39 match volume keys in layout ca1dae2d, named bankheistsetuppolicedistraction. Each matches just one of the 16 linked layouts and none of the comparison layouts. The same program uses 12 of these keys at 27 lookup sites. Follow [key 07fc59a4](Script-lookups.html#eb70469c.4466560.07fc59a4) to see its area calls. The other 27 positions have no recorded same-program lookup key.

These observations associate the list with a layout. The program also refers to other layouts, so the layout name cannot identify the program. A literal lookup may use the same number independently of the list.

[Program 28497506, type 38](Enum-layouts.html#28497506.38) illustrates a key that appears in twelve linked layouts with candidate suffixes from _location0 to _location11. [Program eb70469c, type 102](Enum-layouts.html#eb70469c.102) illustrates a shared stage key that also appears in comparison layouts.

## Coverage

The browser groups 40,281 matching positions into 5,825 lists from 644 programs. Four unnamed programs account for 69 positions. Of all matching positions, 15,535 have a same-program lookup key and 24,746 do not. A total of 35,345 positions have one linked layout and 4,936 have several. The export keeps all 69,233 position and layout pairs.

| Four-byte positions tested | Count |
|---|---:|
| Linked layout only | 39,719 |
| Both linked and comparison layouts | 562 |
| Comparison only | 18 |
| Neither | 482,203 |

Repeated keys keep their original zero-based positions. Multiple layouts or lookup functions do not increase the position count. Filter categories can overlap. The totals file includes all 24,521 nonempty four-byte lists with program and layout pairs, even those with no matches.

## Comparison method

The [builder](enum-layouts.cjs) uses the original [script enum values](Script-enums.md) and [layout pairs](Layout-pairs.md). For each position, it checks stage and group hashes and the entity keys of pedestrian, vehicle, object, waypoint, volume and sphere records. The evidence column describes the original program and layout pairing. The lookup links require an identical program and 32-bit key in the [lookup table](Script-lookups.md). Each link retains its own function address.

For a comparison set of the same size per program, the builder processes linked IDs in ascending order. Each takes the next ID in the sorted layout inventory, wrapping and skipping both linked IDs and those already selected for that program. This deterministic check reveals shared keys. It does not estimate the probability of a coincidental match. Related layouts may reuse keys and comparison files can differ in size.

The portable verifier reconstructs every pairing and checks the three pinned exports and browser. Local verification also replays all 27 calls and their literal input sites in the type 55 example against the private listing. The original files remain private.
