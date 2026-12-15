# Route endpoints and vehicle placements

Series X 1.0.2.1 · [Browser](Route-endpoints.html) · [Endpoint measurements](Route-distances.csv) · [Nearest records](Route-neighbors.csv) · [Vehicle positions](Route-vehicles.csv) · [Switch cases](Route-switches.csv)

## Eleven numbered matches and a missing recording

Two switches in unnamed script 28497506 contain the same twelve keys in the same order. The first table at 005bf1 supplies the field used by a request and a proposed vehicle task. The second, at 00a265, supplies return values. The [layout analysis](Layout-pairs.md) separately identified suffixes _location0 through _location11. Both tables use zero-based case numbers.

For cases 1 through 11, the nearest vehicle to each route start across the entire placement inventory belongs to the layout with the matching number. The nearest records all have entity 3cc9ea0d and model key 16e031c4. Distances range from 1.3306 to 4.1191 game units. Repeated stages account for multiple records at some points. All ties are retained.

[Case 1](Route-endpoints.html#69e06f3d) uses key 69e06f3d. Its start is 4.0359 units from a vehicle in layout 98f3f2f0, compared with 4.6638 units to the nearest placement outside this script’s layouts. The end is closer to a different layout. Proximity supports the association at the start but cannot identify the actual vehicle used.

Case 0 gives 4d009530 at 005c01 and 00a275. The layout for _location0 exists. No recording with that ID occurs in the 3,855 indexed routes. No nearby route has been substituted.

## How often is the associated layout closer?

Script evidence connects 1,890 recordings to programs. For 1,823 of them at least one associated layout has vehicle records. Each comparison uses the nearest position among all layouts linked to the program and the nearest position among every other layout.

| Nearest distance | Start | End |
| --- | ---: | ---: |
| Script-linked layout closer | 1,369 | 1,196 |
| Other layout closer | 429 | 606 |
| Equal to four decimal places | 25 | 21 |

[Route 51d8e65c](Route-endpoints.html#51d8e65c) is a useful counterexample. Program 3696363d references the recording. The nearest placement in its layout is 8.5321 units from the start, but another layout has one only 4.2223 units away. [Route 01dc0faf](Route-endpoints.html#01dc0faf) shows a tie across the two groups.

Another 67 routes have script evidence without vehicle placements in the corresponding layouts. For 1,965 routes there is no script link in these tables. Both groups retain the overall nearest measurements.

## Reproduction and limits

The [scanner](route-endpoints.cjs) checks the local script digest and decodes both complete case tables. It checks every target printed in the abbreviated listings, resolves all remaining targets in the local body and verifies the literal at each target. It also checks 2,309 layout digests and reads 28,124 vehicle placements in 1,269 layouts through the existing layout decoder. Row numbers are zero-based within the vehicle list for a layout.

Start and end use the first and last primary XYZ nodes. Distance is Euclidean in three dimensions, without a road network or runtime adjustments. The measurement table gives one representative for each minimum. The neighbor table retains all tied rows by exact squared distance before rounding, including stage repetitions. The same placement can appear in both the overall and group results. The browser compares distances displayed to four decimal places.

The call, choice, path, extension and selector labels identify the contributing waypoint tables. Branches and selectors can represent alternatives. A script reference does not show that a route played, and a shorter distance does not establish a script name.

The portable verifier checks the vehicle rows against the placement inventory, joins the switch evidence to the layout and route tables, and recomputes every distance and tie. Full byte and instruction checks require private local inputs.
