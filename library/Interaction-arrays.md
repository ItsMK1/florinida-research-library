# Interaction arrays

Series X 1.0.2.1 · [Browse reads](Interaction-arrays.html) · [Reads](Option-array-reads.csv) · [Writes](Option-array-writes.csv) · [Matches](Option-array-links.csv) · [Follow-up calls](Interaction-checks.md)

The native bf3072e0cffae89e remains disputed. OpenRage proposes IS_PLAYER_CONTROL_ON. At 842 of 1,923 checks in the local listings the input follows an array read, including 452 with a saved local copy. This comparison tests whether the same program writes an interaction result at a matching field offset and numeric index.

## What the index changes

Of 842 reads across 67 scripts, 628 have both an identified field offset and a numeric index. Of those 628, using just the program and offset leaves 475 with multiple distinct candidate actions. Adding the index yields the following counts.

| Result | Reads |
| --- | ---: |
| One candidate action | 342 |
| Multiple candidate actions | 4 |
| No matching indexed write in the sample | 282 |
| Field or numeric index unknown | 214 |

For 339 reads the index narrows multiple candidate actions to one. The 346 matched reads connect to 228 distinct writes and 47 action IDs across 46 scripts. There are 356 read and write combinations because several writes can match a read. Only three combinations are in the same routine. A match describes a possible relationship. It cannot prove execution order, object identity or which action reached the check.

## Examples

In [clubdeal](Interaction-arrays.html#098c0329.0492c1), field +0x3f8 has seven candidate actions across indexed writes. Index 4 matches only 7c4e820a. The result at 031577 is stored at 03157f, in a different routine from the read at 0492bc. The caller at 0492c1 stores a local copy before the check. Its [nonzero path](Interaction-checks.html#098c0329.0492c1) uses that local at the next call.

In [billionairepickupintro](Interaction-arrays.html#a16abc5e.00918a), field +0x198 and index 1 match writes for both 1aaa7c4e and dcd2acdb. The browser keeps both. [A separate read](Interaction-arrays.html#a16abc5e.001871) uses a variable index and has no numeric comparison.

## Method

[The local scan](interaction-arrays.cjs) replays the SixNG listings in the 158 programs containing this native. It checks for ldelem.u32 immediately before the call or before an intervening stloc.peek. A field base can be the first argument, a nested field or a variable. The browser distinguishes these as this, a hexadecimal offset or variable. The comparison uses the final field offset, so differing bases can coincide.

The scanner checks for 4500eb0, 4500f10 or 44fbfc0 followed immediately by stelem.u32. Of 882 such stores, 751 have the indexed source, destination field and action literal pattern. Each joins to an [interaction record](Interactions.md). The other 131 remain outside the write sample. Of the 751 writes, 718 have a constant destination index, either direct or assigned to a local immediately before loading the destination. The remaining 33 cannot supply a numeric match.

The portable verifier checks the pinned read and write tables against the interaction tests, calls and action keys. It reproduces all links and compares the browser data and search records. Instruction replay requires the local listings. Script and site IDs, field offsets and action keys use hexadecimal. Indices are decimal, and zero is a valid index.
