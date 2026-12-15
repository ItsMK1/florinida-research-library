# Interface slots

Series X 1.0.2.1 · [Browser](Type-windows.html) · [Library](Library.html) · [Raw pairs](Type-maps.csv) · [Slot ranges](Type-windows.csv) · [Call sites](Type-window-sites.csv)

[Slot paths](Slot-paths.html) extends the native review to unnamed targets and one level of direct helper calls.

## Follow an update

Open [57612abc, type 3](Type-windows.html#57612abc.3.5). The sixth pair points to IOnDynamicUpdate. Its one slot begins at 62 and resolves to routine 13fa in program 28810676. The [next named interface](Type-windows.html#57612abc.3.7) covers slots 63 through 65. Compare [eb70469c, type 123](Type-windows.html#eb70469c.123.4), which supplies a local routine at 53ee1 for the first interface. Across these two unnamed programs, 15 types reference both interfaces. A shared routine gives little evidence for an exact script spelling.

In [storyhubs](Type-windows.html#074c5c69.633.2), the referenced routine contains a call with a disputed waypoint label. Across all named references, 8,080 distinct routines include 2,029 direct sites in the native annotation table. There are 43 sites for nine disputed IDs. Search the browser by routine or native hash to see where the same evidence repeats. Each site appears once in the call export even if several ranges reuse it. A site's presence does not establish runtime dispatch or settle a label.

## Recovering ranges

The [scanner](type-windows.cjs) checks all 746 private input digests and program IDs. It reads a pointer at byte 96 and a count at byte 128 of each 136-byte type record. Each pair contains a little-endian 32-bit type number followed by a 32-bit offset. All 167,026 lists have nondecreasing offsets, distinct type numbers within each list and a trailing ffffffff word. The compact export separates the hexadecimal type number from the decimal offset with a colon. Pair indices and slots start at zero.

Of 490,568 pairs, 333,970 have high-bit type codes whose meanings are left open. Another 62,984 resolve through [module ranges](Script-types.md) at offset zero. These include all 31,392 direct and transitive [base references](Type-families.md), including the 25,244 direct links. The remaining 31,592 zero-offset entries stay unclassified.

The 93,614 positive offsets with ordinary type numbers form the ranges export. Start at the recorded offset and take the referenced type's slot count as width. The next strictly greater offset in the complete list, or the owner's slot count at the end, supplies a boundary. Multiple entries can begin at the same slot.

| Status | References | Interpretation |
|---|---:|---|
| exact | 86,071 | The calculated end reaches the boundary exactly. |
| gap | 764 | The end falls short. The unused space remains unassigned. |
| zero | 6,542 | The target has no declared slots. |
| empty | 237 | The owner has no slots to inspect. |

All 86,835 ranges with slots on both sides fit. Of their targets, counted per reference, 85,405 contain only empty slots. These observations support an interface interpretation. The 230,656 positions on the owners contain 219,276 script routine references, 9,333 empty slots and 2,047 external codes. Routine identifiers use an eight-digit program ID followed by a hexadecimal routine address. The slots export retains the original flag on flagged local methods.

The browser covers 5,176 references to 756 named targets. Of these references 5,169 fit exactly and seven have [empty owners](Type-windows.html#08d17348.9909.3). Names come from the existing type catalog. The portable verifier repeats the resolution, ranges, call joins and searches from the published tables. Only the local verifier repeats the private input scan.
