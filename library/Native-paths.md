# Native call paths

Series X 1.0.2.1 · [Compare IDs](Native-paths.html) · [Totals](Native-path-totals.csv) · [Sites](Native-path-sites.csv) · [Label review](Name-review.md)

The 746 local listings have 1,310,990 calls, compared with 1,308,074 in the OpenRage 0.2.0 handlers summary. Of 6,829 IDs, 483 have higher local call counts and 195 have more distinct local callers. No ID has a lower local count. Six programs have no native calls.

## Disputed labels with count differences

Every one of the 3,901 sites for all 102 disputed labels has a path from its routine entry under this test. The four differences remain unexplained. Counts alone cannot identify which individual calls are absent from a summary.

| Native ID | Local calls | Summary calls | Local scripts | Summary scripts |
| --- | ---: | ---: | ---: | ---: |
| [bf3072e0cffae89e](Native-paths.html#bf3072e0cffae89e) | 1,923 | 1,919 | 158 | 158 |
| [24e30812cedc0559](Native-paths.html#24e30812cedc0559) | 573 | 570 | 125 | 124 |
| [7dc679bc88d6d0f1](Native-paths.html#7dc679bc88d6d0f1) | 27 | 25 | 11 | 10 |
| [b7cabc5805cb43f8](Native-paths.html#b7cabc5805cb43f8) | 16 | 15 | 11 | 11 |

Omitting whole programs alone cannot explain the counts. Each of the 740 calling programs contains at least one ID for which removing that program would put either the site or caller count below the summary. This test assumes the same starting set of sites and no additions.

## Calls outside entry paths

The scan found 351 such calls across 54 native IDs in 119 routines and 52 programs. For 34 IDs removing those sites reproduces both published totals. For nine IDs it would break an existing site count agreement. All original calls remain indexed.

For [ace77abda781f87a](Native-paths.html#ace77abda781f87a), the site at 0b51b5 in e435bf6c follows a return at 0b51b3 and has no path from the listed entry b5193. Excluding it changes 13 calls in three scripts to 12 in two. The summary gives no site list to identify its reason for the difference.

## Verification

The local scan in [native-paths.cjs](native-paths.cjs) checks each input body against [the program digests](Native-program-checks.csv) and each SixNG native site against the indexed program, routine, offset and handler. It starts at each of 124,407 routines containing calls. It follows both conditional paths, follows unconditional jumps only to their targets, ends paths at returns and assumes calls return normally. For 28,847 switches visited, the scan reads all 178,629 case offsets from the local bodies and retains fall-through. It checks displayed targets individually, including the visible parts of 4,378 abbreviated tables. No routine with native calls was skipped.

The site CSV uses hexadecimal offsets. Each row gives the first instruction in a consecutive run outside entry paths and the preceding instruction on an entry path. The portable verifier checks the pinned evidence, rejoins the sites to the call index and recalculates local counts, filtered counts, script totals and the whole-program test. Replaying the branch walk requires private inputs.

The model allows branches even when an input might make one arm impossible. It cannot rule out alternate entries or special runtime transfers. It measures static paths only. Actual execution and native meanings remain separate questions.
