# Vehicle tasks

[Offline browser](Vehicle-tasks.html) · [Call sites](Vehicle-task-calls.csv) · [Paired inputs](Vehicle-task-pairs.csv) · [Vehicle lookups](Script-lookups.md) · [Name review](Name-review.md)

## Why the name is disputed

OpenRage proposes TASK::CLEAR_VEHICLE_TASKS for `6c140cf048131153`. The existing guide already gives `7283aad6ebe439b3` the same name, apart from a leading underscore. A third ID has a related name. All three take two input cells and return none. The local Series X 1.0.2.1 listings cover 140 programs in total.

| Reference | Native ID | RVA | Calls | Programs |
| --- | --- | --- | ---: | ---: |
| Guide | 7283aad6ebe439b3 | 44bd7d0 | 667 | 129 |
| Secondary | f5a0b2e8145df7e1 | 44bd830 | 52 | 19 |
| Disputed | 6c140cf048131153 | 44bd890 | 72 | 24 |

## Three comparisons

- [Dodo](Vehicle-tasks.html#778a1d70.0028ce) shows the same lookup result copied on the stack. The disputed call at 0028c6 consumes one copy. The guide call at 0028ce consumes the other. This pattern occurs twice for those two IDs.
- [Airgator](Vehicle-tasks.html#2daa3de8.013d54) repeats the lookup for dd945a8c in nighttimeunloading. The guide ID comes first. The three linked layouts share model 32e37f93. A second read can return a different vehicle.
- [Repeated guide call](Vehicle-tasks.html#e27526d0.0267a4) uses the guide ID twice with the same literal lookup. This is a counterexample to treating every repeated input as proof of two distinct effects.

The 48 pairs span 95 call sites. Four use a stack copy and 44 repeat a short instruction sequence. Of the 31 pairs involving the disputed ID, 25 go from guide to disputed, five go in the reverse direction and one goes from disputed to secondary. Four pairs occur in routines with incomplete switch lists. The observations support a shared vehicle input. Resolving the label still requires independent evidence of what each call changes.

## How to read the tables

Import identifiers as text. Addresses and hashes are hexadecimal. Source records the immediate input pattern. A vehicle lookup identifies the script lookup function. Vehicle in use refers to the existing GET_VEHICLE_PED_IS_USING label. Pairs of locals or arguments and block reads describe storage only. An earlier lookup marks two cases where a second vehicle stays on the stack while a saved vehicle is consumed first. Eight sites have a zero-result predecessor without an identified stack source.

The scanner matches native bytes, addresses, argument and result counts against the call index. It compares repeated loads by opcode and operands within one routine, or checks a two-cell duplicate followed by consecutive calls. Flow marks 21 calls with a visible branch into the span, 170 with incomplete switch lists, and 600 with neither warning. A join takes precedence. Pair flow covers both calls. Other paths can exist.

Of 286 links to lookup sites, 272 have a literal key. The browser joins those keys by program and lookup function to the existing vehicle layout records. There are 189 calls with one candidate model and 12 with several. The remaining 71 lack a resolved model. Multiple calls can point at the same records. Model labels are present at 183 calls. A layout is a possible source of a vehicle, and no runtime selection was measured.

Local verification replays private SixNG listings. Portable checks compare pinned tables, the call and lookup indexes, the saved source labels, links, search results and offline browser filters. No executable or game archive is included.
