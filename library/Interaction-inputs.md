# Interaction inputs

[Browse inputs](Interaction-inputs.html) · [All 360 inputs](Option-remaining-inputs.csv) · [Alternative paths](Option-input-branches.csv) · [Field matches](Option-input-candidates.csv)

The [array reads](Interaction-arrays.md) and [first-argument fields](Interaction-fields.md) account for 842 and 721 distinct checks. The remaining 360 checks in 68 scripts bring the total to 1,923 sites. This completes a classification of the immediate input patterns for bf3072e0cffae89e. The proposed IS_PLAYER_CONTROL_ON label remains disputed. The patterns cannot establish the exact condition being tested.

| Input pattern | Sites |
| --- | ---: |
| Other field reads | 207 |
| Previously linked lookups | 47 |
| Pointer with offset | 39 |
| Indirect read | 37 |
| Local | 8 |
| Helper result | 7 |
| Static load | 7 |
| Argument | 6 |
| Two input paths | 2 |

Fifty sites save a copy of the input before checking it. They are counted within the rows above. The [example in shared](Interaction-inputs.html#08d17348.3acd41) uses a lookup for action 476efece at 3acd36, saves a copy at 3acd3e and checks at 3acd41.

## Two alternative paths in americas.worldevents.openworld

At [031356](Interaction-inputs.html#0206057f.031356) and [03169a](Interaction-inputs.html#0206057f.03169a), the program tests +0xc in local 7. A nonzero value leads to another read of +0xc and a jump directly to the check. A zero value selects a lookup through 4500f10 using +0x4 and +0x8. The previous 47 direct links remain unchanged. These two sites would be misleading if attributed exclusively to the lookup immediately preceding the check.

## A second matching offset in eb70469c

The [ambient task script](Interaction-inputs.html#eb70469c.03cfe4) reads +0x1b0 from local 52 at 03cfe0. The check at 03cfe4 leads to another read on the nonzero branch. At 03d001 the listing reads +0x1ac from local 52. In a separate routine, setup 047a33 reads +0x1ac and uses action 86466347 before writing the result to +0x1b0 at 047a3b. Both field offsets agree. The connection remains a candidate because the two routines may act on different objects.

## Verification and limits

The local replay compares the SixNG instruction listings with the remaining sites after excluding the two earlier sets. It records the preceding operation and any intervening saved copy. For the two alternative paths it checks both jump destinations, the repeated field offset and the local number. Other rows describe the immediate listing only. The portable verifier checks the three disjoint samples, the existing interaction lookup links, the exports and the browser.

The comparison pairs the 207 field loads with earlier setup writes by program and destination offset. There are 32 matches across ten programs and nine action IDs. At 18 sites the same local number also precedes a read matching the setup source offset within the next 24 listed instructions. The scan stops at a recognized overwrite of that local. The window describes proximity in the listing. Execution order, object identity and original names remain unverified.
