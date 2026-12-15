# Investigation presets

[Offline browser](Investigation.html) · [Calls](Investigation-calls.csv) · [Assignments](Investigation-writes.csv) · [Preset index](Investigation-presets.csv) · [Native review](Name-review.md)

## Label decision

The Series X 1.0.2.1 scripts support OpenRage's **TASK::_TASK_INVESTIGATION_ADVANCED** proposal for `1787362c8e3dd9d5` at RVA `44c6e00`. Its status is provisional. The original placeholder and the alternate proposal TASK::_TASK_ITEM_INTERACTION_WITH_ENTITY remain recorded. The evidence identifies the kind of data a task receives. It does not establish an official function name or a runtime effect.

At 28 calls across 18 scripts, a direct path leads from a context key written to +0x48 to the input address. These paths use ten distinct keys from the game's investigation context table. Eleven pass the local directly and 17 copy the block first. Eleven calls across eight scripts have comparable evidence for an emotional preset at +0x4c. The two groups overlap. The key sets are disjoint and no recognized key appears in the opposite field.

## Examples

- [Both fields](Investigation.html#08d17348.39df4c) shows context 6605a5c2 and emotion c6b2d84f in local 14. The script copies ten slots to local 4 at 39df3f, then passes its address.
- [Overwritten context](Investigation.html#28173bc2.000336) first assigns ea1283ef and then a7a93e98 to the same field. Only the latter counts.
- [Branch alternatives](Investigation.html#2fc90815.01c39d) shows two possible emotional presets. Neither is counted as a definite selection.
- [First copy](Investigation.html#71bd9cf7.00863f) and [second copy](Investigation.html#71bd9cf7.00864a) illustrate why the source local alone is insufficient. Local 26 is reused to prepare separate blocks in locals 6 and 16.

## Counting rules

The index covers 60 calls in 28 programs, each with three input cells and no result. The last instruction supplies a local address at 59 sites and a field address at one. For 39 sites a matching ten-slot load and store precedes the final address. The scanner looks back up to 115 instructions in the same routine, stopping at the most recent recognized 80-byte initialization when present. It checks literal bytes, local indexes, copy sizes and instruction positions. A shared constructor at 48391b87 / a293 also writes the last two arguments to +0x40 and +0x48. Other indirect assignments can remain unrecognized.

The 142 rows in the assignment table link calls to individual field writes or constructor inputs. Repeated calls can refer to the same assignment. There are 52 calls with traced assignments and 43 with at least one recognized preset. Including uncertain paths, 39 calls refer to 12 context keys and 18 refer to seven emotional keys. Only listed assignments support the decision.

| Flow | Interpretation |
| --- | --- |
| listed | A visible path from this write to the call with none of the exclusions below. |
| overwritten | A later direct assignment replaces this value on the visible path. |
| branch | A control transfer interrupts the span. |
| join | Another visible path enters the span. |
| reused | A preceding call already received the same local. |
| partial | A switch target list is incomplete. |

Flow is evaluated separately for the whole span and each assignment. A later write can have a clear path even when an earlier write does not. This static scan cannot exclude every alias or side effect.

## Preset sources

The context index comes from `data.rpf/data/ai/investigationcontextpresets.zmt`. Its root points to 50 sorted 16-byte entries, each with a key and an in-bounds pointer. Key f89ffa6f also appears at the root. The emotion index comes from `data.rpf/data/emotional_presets.zmt`. Each of 16 groups has 16 control bytes and 16 records of 64 bytes. The 165 occupied slots have distinct keys whose low seven bits match the corresponding control byte. Empty slots have zero keys.

Load identifiers as text. Script addresses, field offsets, block types and keys are hexadecimal. Metadata byte positions are decimal. Block indexes start at one. The preset table records source digests and locations. Local verification repeats the extraction. Portable checks compare pinned exports with the database, call index, source inventory and browser. Private source files are omitted.
