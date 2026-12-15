# Audio keys

Series X 1.0.2.1 · [Browse keys](Audio-keys.html) · [All sites](Audio-key-sites.csv) · [Counts](Audio-key-totals.csv) · [Label review](Name-review.md)

Two handlers share the label IS_AUDIO_SCENE_ACTIVE. Both take one cell and return one. The direct keys in the local scripts separate into two groups.

| ID | Calls | Direct inputs | Distinct keys | Related calls using those keys |
| --- | ---: | ---: | ---: | --- |
| [be5c23272279a9d1](Native-paths.html#be5c23272279a9d1) | 23 | 14 | 14 | All 14 appear at 4bfaa00 and 12 also at 4bf7c00 |
| [5bfcb7262f8cf3e0](Native-paths.html#5bfcb7262f8cf3e0) | 16 | 5 | 3 | All three appear at IS_SCRIPTED_CONVERSATION_PLAYING and two at RESTART_SCRIPTED_CONVERSATION |

The two sets have no direct keys in common. This suggests different uses. Twenty calls lack a direct key under this test, so the remaining inputs could still overlap.

[Conversation paths](Conversations.html) includes 520 of these keys. Follow [4972406c](Conversations.html#4972406c) to see the stop calls guarded by all eight checks in one unnamed program.

## What the branch shows

In program 9edaab12, routine 89613, [e9d9fff3](Audio-keys.html#e9d9fff3) feeds the check at 089623. A zero result skips the call at 08963b. The other path reloads the same key and passes it to 4bfaa00. All 14 pairs have this structure in the same routine. They represent one repeated pattern. The registration and removal names for 4bf7c00 and 4bfaa00 are estimates. Their use cannot settle the original name.

By comparison, [55b250fc](Audio-keys.html#55b250fc) appears in two routines of 098c0329 at 4bf68b0. Its other uses include conversation checks and restart. This evidence leaves both published records intact.

## Scope and reproduction

[The scanner](audio-keys.cjs) examines 9,834 calls in 462 scripts across 11 selected handlers, including three proposed scene operations as comparisons. It requires an immediate 32-bit value, a one-slot initialization and a store at offset zero, followed only by immediate scalar arguments where required. It matches 1,159 sites with 589 distinct keys. Of these keys, 52 occur at multiple handlers. Empty keys in the CSV mean that the pattern did not match. No inference is made from proximity alone.

The local verifier replays the instruction listings. Each guarded pair must reload the same value and branch to the instruction immediately after the second call. The portable verifier checks pinned rows, program and routine membership, handler IDs, site offsets, corresponding second calls and recomputed key intersections. Keys and offsets are hexadecimal. Matching values do not establish unique names, runtime effects or identifier types.
