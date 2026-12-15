# Slot paths to disputed calls

Series X 1.0.2.1 · [Browser](Slot-paths.html) · [Library](Library.html) · [Distinct sites](Slot-sites.csv) · [Paths](Slot-paths.csv) · [Helper instructions](Slot-bridges.csv)

## Trace a site

- [Two owners of one waypoint helper](Slot-paths.html#074c5c69.0c8cc2) shows types 1371 and 349 in storyhubs. Both use routine d5cb8 at slot 19. That routine calls c8a81 at 0d5d5c. The proposed waypoint operation occurs inside c8a81 at 0c8cc2. The two owners supply one shared route to that site.
- [Conditional update](Slot-paths.html#08d17348.7999f5) follows slot 7 of shared type 24626 through 7d5762. The [interaction check](Interaction-checks.html#08d17348.7999f5) is followed by a zero test at 7999fd. The interface name cannot establish which condition the native checks.
- [Both paths](Slot-paths.html#17ca1d94.2df8d8) shows a routine at slot 8 that also has a caller at slot 6 on the same type. [Recorded route](Slot-paths.html#074c5c69.098528) shows a direct link from IOnDynamicUpdate to a call with a route key.

## Counts and limits

The review has 3,901 call sites for 102 disputed IDs. Of these, 450 sites in 256 routines have a qualifying path to one of 40 IDs. This covers 154 of 1,923 calls to bf3072e0cffae89e and 87 of 573 calls to 24e30812cedc0559. The previous named interface search exposed 43 of the 450 sites. Allowing unnamed targets and one helper brings in 407 additional sites.

| How a site is reached | Distinct sites |
|---|---:|
| Direct only | 229 |
| Through one helper only | 218 |
| Both | 3 |
| No matching path in this search | 3,451 |

The [scanner](slot-paths.cjs) starts from every nonempty [interface range](Type-windows.md) that fits, including ranges followed by a gap. It ignores empty and external slots. A direct path places the native site in a slot routine. A helper path follows a direct call to a different routine, which contains the site. Self calls are excluded. The scanner stops after one helper. Indirect calls and longer paths remain outside these counts.

Each path identifies a site, owner, pair, slot and routine. The export contains 257 direct and 811 helper paths. Repeated calls between the same routines are listed together under via_sites. The 220 distinct routine pairs account for 296 helper instructions. The site export counts each program and native instruction once regardless of how many paths reach it.

Program IDs, routine addresses, call sites and hashes use hexadecimal. Type indices, pair numbers and slot positions use decimal. The portable verifier reproduces joins using the published slot ranges, routine calls and review records, then checks instruction counts and pinned exports. The private verifier also matches every reported helper instruction and native site to the local script listings. Original script bodies and listings stay private.

The browser shows the source label under review along with any recorded alternative and flags. These paths establish structural associations only. They do not demonstrate runtime execution, establish the original spelling or resolve the disputed labels.
