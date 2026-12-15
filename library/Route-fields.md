# Route fields

[Browse calls](Route-fields.html) · [Reads](Route-field-reads.csv) · [Writes](Route-field-writes.csv) · [Pairs](Route-field-pairs.csv)

The previous [direct and indirect tracing](Route-choices.md) left 413 calls without a traced literal. This comparison examines the 186 that read a field. It identifies possible assignments using the same program and field offset. The earlier trace counts remain unchanged.

| Operation | Field reads | Possible writes at one or more sites | At least one path in the same routine |
| --- | ---: | ---: | ---: |
| Request | 57 | 39 | 30 |
| Loaded check | 79 | 59 | 0 |
| Remove | 12 | 4 | 0 |
| Vehicle task candidate | 38 | 21 | 1 |
| Total | 186 | 123 | 31 |

Of the 38 vehicle task candidates, 27 have ordinary listings and 11 have partial control flow. The scan found possible writes for 13 and eight of those respectively. The label for 24e30812cedc0559 remains under review. Across all four operations, 43 reads have multiple distinct recording candidates and 63 have no matching straight-line assignment.

The 98 writes contain 72 different recording IDs. Eighteen already appeared in earlier waypoint call, branch or selector tables. Another 54 previously had only [numeric evidence](Route-matches.md). For 46 of those 54 the listing contains a path from at least one write to a field read in the same routine. This adds evidence for existing IDs. It does not verify a recording selection in game.

## Same offset, different paths

In farmmonstermanchemicalwarehouse, [032772](Route-fields.html#a4f96955.032772) and [032967](Route-fields.html#a4f96955.032967) use +0x38 in routine 323a4. At 032698, the routine stores c36f21ca. The listing connects this store to the read at 032723. The read at 032918 is in a different arm of the seven-case switch at 0323b0. We found no path from that store to the second read within this invocation. A separate routine also writes 10559a8a at the same offset. The listing cannot establish which value either call receives.

In [unnamed script 28497506](Route-fields.html#28497506.005daa) the +0x270 assignment follows a branch join. The browser keeps the eleven earlier switch alternatives separate from the straight-line assignments here.

## Verification and limits

The local pass uses the SixNG instruction listings and the route IDs from the existing archive inventory. It checks each input instruction and routine, then accepts a known recording literal written to a scalar field directly or through a recognized construction with a single predecessor at each intervening instruction. The owner column records the preceding instruction, with this for an implicit receiver. Identical offsets can belong to unrelated objects.

The 1,308 pairs include 1,229 in different routines. Of 79 same-routine pairs, 72 have a path in the listing and seven lack one. A backward traversal follows explicit predecessors including listed branch and switch targets. It can cross another assignment to the field. This checks reachability only. A partial listing can omit edges, and earlier calls to the routine can affect persistent fields.

The portable check verifies the pinned tables, rebuilds the pairs from the program and offset, compares the original input sites, preserves the recorded path results and checks the browser and catalog. All addresses are hexadecimal.
