# Goal context inputs · Series X 1.0.2.1

[Explore the calls](Contexts.html) · [Input totals](Context-inputs.csv) · [Call sites](Context-sites.csv) · [Main search](Library.html)

The seven proposed names come from the OpenRage annotations. Their relationships can be checked against the local scripts even while the names remain provisional. The [signature checks](Native-signatures.md) now support a provisional activation label for `a2bd4f18e965537b`. The original record remains unchanged.

## What the scripts show

* All eight distinct inputs to the proposed set-current operation also occur at 3,129 activation sites. One value, `6bf475d4`, accounts for 2,888 of those sites. The concentration matters when judging the strength of the overlap.
* Of 132 distinct literal inputs at activation sites, 82 also occur at deactivation sites. Those 82 account for 3,535 activation calls across the build. This comparison permits matches across programs.
* Seven unnamed scripts contribute 147 sites. Search for `eb70469c` to see 30 calls and four pairs of callbacks. Its three uses of `5c082c27` share the value with seven calls in `americas.worldevents.ambient` and no other script in this set. A shared key does not establish a script's name.
* Search for `d96f2b85` to see 187 activation and 241 deactivation sites. The proposed spelling PhoneUnavailable is a generated candidate. Use the numeric ID for comparisons.

| Proposed role | All sites | At least one literal input |
| --- | ---: | ---: |
| Activate | 3,973 | 3,627 |
| Deactivate | 4,385 | 3,770 |
| Register callbacks | 235 | 129 |
| Set current | 8 | 8 |
| Remove child | 133 | 73 |
| Delete callbacks | 195 | 119 |
| Add child | 1,180 | 559 |
| **Total** | **10,109** | **8,285** |

## How to read the evidence

The scan covers 507 programs and 314 distinct 32-bit values. In the site table, A and B follow argument order. Add and remove may have a value only in B. Both values are available at 87 sites. Mode is a separate trailing constant at add sites. Blank cells indicate an unresolved or inapplicable field. A total of 1,824 calls have no recovered input ID.

The scanner reads the instruction sequence immediately before each call. Direct means a 32-bit constant. Wrapped means a constant followed by two consecutive five-instruction constructions with matched local slots and stores. For add calls the trailing mode must be 0, 1 or 2. The scan does not infer a value from an earlier unrelated constant, an object field, or a computed expression. These are static patterns. Branches, actual runtime values and execution frequency have not been tested.

For registration, 231 sites have two direct function references checked against the procedure index. Three more have at least one virtual reference, reported by type and slot without guessing a target. One registration remains unresolved. Callback order follows argument order. No behavior is inferred from the order.

Five candidate spellings match entries in the local script vocabulary. Eleven more come from combining local word fragments. All sixteen reproduce the respective lowercase JOAAT value. A 32-bit match can collide, especially in a large search, and cannot recover original capitalization. The question mark in the browser denotes an unverified candidate. No candidate is promoted to a primary name.

## Reproduce the checks

The local build uses `scan-contexts.cjs` and `contexts.cjs` with private decoded listings. The portable verifier checks the exported rows against the procedure and native call indexes in events.sqlite, recomputes the hash matches, and compares the generated tables, search titles and browser data. Repeating the original instruction scan requires local inputs. The release contains derived references only.
