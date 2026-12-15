# Interaction checks and follow-up calls

Series X 1.0.2.1 · [Browse the evidence](Interaction-checks.html) · [Library](Library.html) · [Earlier branch results](Native-branch-sites.csv) · [Action definitions](Interactions.md)

**The name of native bf3072e0cffae89e remains disputed.** OpenRage proposes PLAYER::IS_PLAYER_CONTROL_ON. Repeated reads, callback bindings and modifier keys support an interaction-related input. They do not establish the exact condition, the identity of a runtime object, or the original spelling.

[Interaction fields](Interaction-fields.html) compares 721 first-argument field reads with 301 writes. A direct call connects two routines in [ambientobjectiveflowtasks (eb70469c)](Interaction-fields.html#eb70469c.0388a5).

[Interaction arrays](Interaction-arrays.html) compares indexed reads before 842 checks with 751 stores of interaction results. Each read links back to its branch evidence here.

[Interaction inputs](Interaction-inputs.html) covers the remaining 360 checks. Two sites can receive either a stored value or a lookup result.

## Follow a call in the browser

- **Paired callback** opens program **0e8e47d1** at **03bf51**. The nonzero path reads field **+0x2f8** again, constructs a callback to **3b8a8** and calls the proposed trigger removal at **03bf6f**. Another read precedes the proposed standalone removal at **03bf7d**. In the same program, registration **22de90** uses the same offset and callback target. The earlier [callback index](Interaction-callbacks.md) links it to action **fa7cd27f**. Different objects can have the same offset.
- Search **074c5c69 10170b**. In storyhubs, a nonzero result leads to a callback removal, a standalone removal, then a write of zero to field **+0x754**. The zero branch skips these instructions.
- **Shared continuation** shows why the first instruction on one branch can also run on the other. At **0c74be**, the zero path jumps directly to **0c74d7**. The nonzero path passes through **0c74cf** and continues to the same instruction. Both paths can reach the call at **0c74df**.
- **Ambient task action** opens two uses of action **e7298c29** in routine **2ce31** of program **eb70469c**. The action references text key **4aa41c5d**. Three actions share that text key. It cannot identify the program by itself.

## Branch comparison

The [tests](Interaction-tests.csv) cover 1,923 calls in 158 programs. Of these, 963 branch on zero, 951 branch on nonzero and nine have neither immediate branch. The [reader](interaction-checks.cjs) reconstructs signed branch displacements from the encoded operands and checks addresses against the listing. The same matching rules apply on each side.

| Immediate path | Earlier matches | Additional | Total |
|---|---:|---:|---:|
| Nonzero | 1,184 | 187 | 1,371 |
| Zero | 6 | 1 | 7 |

Five tests have matches on both paths. The [paths](Interaction-paths.csv) contain 1,378 observations at 1,373 different tests. The remaining 550 have no qualifying match. The earlier column retains the original match type, with a blank for new observations. The six earlier zero matches repeat the disputed check itself. The new zero match is the shared continuation described above.

Of the 187 additional nonzero matches in 29 programs, 171 involve a two-input function and 16 extend the one-input comparison. A repeated instruction sequence or saved local supplies the first input. For a second input the reader recognizes a literal, a small constant, a variable, a field read or a callback construction. It examines up to eight preceding instructions and only the first native within fifteen instructions of the branch successor. It cannot follow arbitrary code or skip unrelated calls.

- **Listed** applies to 180 new nonzero matches with no detected internal branch target or truncated switch listing.
- **Partial** marks three cases where a switch listing can hide other targets.
- **Join** marks four cases where a branch can enter the sequence. Treat the input as uncertain.

The shared column marks a straight fall-through from the opposite successor. Other control flow can also converge. The reader checks native addresses and cell counts against routine_calls. A matching sequence identifies a possible data path. It cannot establish which branch ran.

Of 89 additional matches to the proposed trigger removal, 79 immediately repeat the read before standalone removal and 33 also store zero at the same offset. The [pair export](Interaction-pairs.csv) includes 29 possible registration links at 27 different tests with the same program, callback target and first-argument field offset. Seventeen tests have at least one registration with a linked action ID. A pair alone cannot prove the same instance was used.

## Seven additional functions

The [input table](Interaction-arguments.csv) records 425 sites in 80 programs. A match requires a 32-bit literal immediately before the native and an exact key in the indicated metadata category. The 419 matches cover 72 distinct keys. The other six sites retain empty inputs.

| RVA | Matched category | Matched calls | All calls | Distinct keys |
|---|---|---:|---:|---:|
| 45058c0 | Option modifier | 264 | 264 | 37 |
| 4505870 | Group modifier | 58 | 59 | 8 |
| 4502490 | Action | 47 | 47 | 17 |
| 4505820 | Action | 31 | 33 | 6 |
| 44fd040 | Action | 10 | 10 | 2 |
| 44ffd20 | Action | 6 | 9 | 4 |
| 4505f60 | Action | 3 | 3 | 2 |

The proposal for **45058c0** mentions priority. Every direct input matches an option modifier. That supports the input category while leaving its effect open. The labels for **44fd040** and **4505f60** mention verbs, but the literals here are action IDs. The original proposals and their confidence levels are preserved.

Use program and site as text keys across the four tables in events.sqlite. The path table adds side. Argument sites refer to the call itself, so join them to program and next_site on a path. Paths and argument rows can describe the same follow-up call. Count distinct sites for any usage total. Local checks replay the private listings. Portable checks verify pinned exports, calls, action keys, callback entries, search records and browser behavior.
