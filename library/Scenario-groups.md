# Scenario groups and vehicle matches

[Compare links](Scenario-groups.html) · [Point references](Scenario-point-refs.csv) · [Group records](Scenario-point-groups.csv) · [Members](Scenario-group-members.csv) · [Pair counts](Scenario-group-pairs.csv) · [Layout keys](Scenario-layout-keys.csv) · [Vehicle matches](Scenario-vehicle-matches.csv)

The browser covers all 3,240 [scenario layouts](Scenario-layouts.html). The catalog indexes the 3,218 with additional records. Twenty-two have no entries in the arrays compared here.

## How the two directions compare

The 10,837 points have 18,959 references to 18 record types. For 7,051 references the target is type a01d410f, whose field 75a61ad3 holds a 64-bit key. The same files have 3,105 records of type cddaba88. The key in D8CBE729 identifies a group, and its 86E65CE6 array lists 7,255 member keys.

Matching requires the same layout ID, group key and point key. The two directions agree on 7,012 occurrences across 7,010 distinct triples. The other 282 triples occur in just one direction. Discrepancies affect 97 layouts.

| Evidence | Point references | Member entries |
| --- | ---: | ---: |
| Both directions | 7,012 | 7,012 |
| Point refers to a missing group | 34 | 0 |
| Group exists but omits the point | 5 | 0 |
| Group lists a missing point | 0 | 107 |
| Point exists but lacks this group reference | 0 | 136 |

[Boat layout 25e937f0](Scenario-groups.html#25e937f0) has a reference to group 7b518e8de572abeb with no corresponding record in the layout. [Custom layout 72ace60a](Scenario-groups.html#72ace60a) has two points with key 5c9e54426034877b. Both appear in the group count. The two occurrences cannot be distinguished from the key alone.

## Vehicle associations

The 4D48411D field contains 19,339 values across 303 distinct keys. Of those, 6,141 values match 149 vehicle handling IDs. Within this set, 5,280 occurrences across 2,368 layouts match 127 named vehicle models. [Layout 8682f04b](Scenario-groups.html#8682f04b) includes a Bravado Bison match. The comparison exposes root, configuration and handling counts separately. The 974 values in field 2735F65D are retained separately. A matching number does not establish runtime use or compatibility.

## Verification

The private replay reads each of the 25 sources through ViceRPF, checks the stored SHA-256, then validates layout keys, point ordinals, array lengths, target strides and pointer bounds. Each reference in the CSV identifies its type and target row within the source block. Only the specified group key field is decoded from the 18 target types here. Other target meanings remain open. The portable check repeats the joins with the exported tables, verifies database and CSV contents, and exercises the browser examples and filters.
