# Conversation paths

Series X 1.0.2.1 · [Browse paths](Conversations.html) · [All calls](Conversation-sites.csv) · [Stops](Conversation-stops.csv) · [Character choices](Conversation-choices.csv)

The scan covers 25,475 calls in 569 programs. It includes the 45 handlers whose current primary label contains CONVERSATION. A strict pattern identified 1,459 direct inputs with 687 distinct keys. Other inputs remain blank. Of these keys, 520 were present in the [audio index](Audio-keys.md) and 167 were absent. Main search adds 334 entries with additional evidence. The path browser includes all 687.

## Two conversation patterns

In f826e688, [4972406c](Conversations.html#4972406c) occurs in eight checks across routines e0df and 14031. Each zero result jumps over a stop call with that same key. The two flags are both zero at all eight stops. The program has five further stop calls outside this set.

In trunkcollisionpredatoralligator (97b68a88), eight different direct keys feed 4bf87e0. Two comparisons with character hash [072b3ff4](Persistent-characters.html#072b3ff4) lead to distinct inputs.

| Routine | Equal | Different |
| --- | --- | --- |
| 11165 | [da93840c](Conversations.html#da93840c) | [ff374d53](Conversations.html#ff374d53) |
| 137f6 | [1c859772](Conversations.html#1c859772) | [37024c6b](Conversations.html#37024c6b) |

The character profile lists player_jason as a candidate. A different hash does not identify a specific other character. Both labels for 4bf87e0 are estimates. The branch evidence does not establish whether this native sets a priority, a playback handle or something else. The script name comes from [separate hash checks](Name-review.md).

## Branch evidence

All 184 pairs across 30 programs and 114 keys have the same local sequence. IS_SCRIPTED_CONVERSATION_PLAYING is followed by a branch on zero. The fall-through reloads the same key, pushes two literal flags, calls STOP_SCRIPTED_CONVERSATION and discards the result. The table describes the instructions between that discard and the target of the branch on zero.

| Path | Pairs | Instructions in between |
| --- | ---: | --- |
| Rejoin | 148 | None |
| Jump | 18 | One unconditional jump |
| Return | 10 | One return |
| Extended | 8 | More than one instruction |

Instruction counts refer to listing order. A jump or return can change which instructions run. The seven character choices require a character hash call, equality comparison, branch on zero and two wrapped constants leading to the same handler. Repeated pairs remain separate observations.

## Reproduction

[The local scanner](conversations.cjs) checks the indexed calls against the SixNG listings. Direct inputs require an immediate 32-bit value, one-slot initialization, a store at offset zero and only simple scalar constants for remaining arguments. The scan checks the exact branch targets in the routine. A missing pattern leaves the input unknown. Native labels come from the existing database and OpenRage review.

The portable verifier checks the pinned tables, all site and routine joins, prior audio results, paired keys and offsets, character references and both choices. Full instruction replay uses private listings. The browser shows hexadecimal keys and offsets. The flags and skipped instruction counts are numeric. These observations describe static paths and cannot prove runtime behavior.
