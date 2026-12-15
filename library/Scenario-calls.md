# Scenario calls

[Browse all calls](Scenario-calls.html) · [Inputs](Scenario-call-sites.csv) · [Switch paths](Scenario-call-switches.csv) · [Metadata matches](Scenario-call-matches.csv)

The scan covers 2,307 sites in 299 programs. At 1,622 sites the instruction pattern supplies a candidate scenario argument. Those candidates represent 242 distinct IDs. Of the 1,622 sites, 1,556 already have a matching literal in ambient_refs, keyed by program, literal address and ID. This pass adds 66 candidates outside that earlier literal index and associates the matched literals with specific native calls. The 685 calls without a recognized pattern retain empty input columns.

| Native RVA | Proposed function | Calls | Candidate inputs |
| --- | --- | ---: | ---: |
| 445d190 | Create point | 176 | 94 |
| 445d0d0 | Create attached point | 60 | 33 |
| 445d790 | Find by type | 71 | 60 |
| 445fcb0 | Check current scenario | 159 | 134 |
| 44c8540 | Start at position | 725 | 327 |
| 44c85f0 | Start in place | 1,116 | 974 |

## Two script examples

[Site 001222](Scenario-calls.html#b1501266.001222) and [site 00128c](Scenario-calls.html#b1501266.00128c) in b1501266 use a98783f1 before the same XYZ vector, rounded here to 1343.4421, 502.1827, 3.2418. The menu describes a standing cellphone scenario. Repetition alone cannot identify the program.

In ambientobjectiveflowtasks (eb70469c) the [standing scenario](Scenario-calls.html#eb70469c.01d27f) appears before a six-case switch. Cases 0 and 2 read component +0x8, cases 1 and 3 read +0x4 and cases 4 and 5 read +0x0. The default reads +0x8. All paths rejoin at 01d268 before 01d27f. A [second call](Scenario-calls.html#eb70469c.035d09) has a kneeling scenario key before field loads.

## Missing definitions

[Ambient sources](Ambient-sources.html#109ad71010) links the matching point below to spr_ap_11.zmt and lists the other point types in that file.

Two candidates are absent from the current 2,309 scenario definitions. [0c3f505a in billionairefun](Scenario-calls.html#7937ee84.07a358) matches one world point, d737badf397ea6f4. [e4aac581 in separatedcouple](Scenario-calls.html#f37467e0.0431c4) has no match in the current world-point index. Both use the first word of a four-word literal followed by a float encoded as a 32-bit constant and a zero. Neither received a guessed label.

## Verification and interpretation

The local replay checks routine, address, native RVA and input and result counts against the SixNG listings. It recognizes ordered instruction sequences for scalar and packed literals, vectors, field loads, a four-input helper returning one value, and the six-case switch. It chooses the pattern before looking up the key in the definition table. A separate check reads each of 25 switch tables from a SHA-256 verified body, compares all 150 case targets with the listing and checks each default jump and join. Calls through unrelated helpers before a switch are excluded from that pattern.

The portable verifier compares all six handlers against the call index, checks the pinned exports and database records, rebuilds joins to the local world, layout, route and clip tables, and exercises filters and links. Coordinate columns contain only immediate vectors at 192 sites. Attached points may have a local coordinate frame. Labels use the existing Kerosene comparison where available. These are static candidates. Runtime selection, execution order and placement identity remain unverified.
