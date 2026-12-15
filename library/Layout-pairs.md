# Story layout identifiers

Series X 1.0.2.1 · [Search](Library.html) · [Layout pairs](Story-layout-pairs.csv) · [Archive references](Story-archive-literals.csv) · [Internal references](Story-inputs.csv) · [Additional names](Story-name-matches.csv)

Choose **Layout identifiers** to search by program, layout, archive key or full file hash. Search for `57612abc` to see the Fleeca lead or choose **Numbered locations** to see twelve related layouts. Read identifier columns as hexadecimal text, retaining leading zeroes.

[Enum layout matches](Enum-layouts.md) compares the values in script type records to layout keys using these program and layout pairs.

## Which program has both keys?

Each file has a 64-bit archive hash and a 32-bit archive key. The layout inside has a separate 32-bit ID. For all 1,634 named layouts the basename reproduces the internal ID through lowercase JOAAT. Adding `scriptlayout/` before the basename reproduces the archive key through JOAAT and the stored file hash through the low 64 bits of MurmurHash3 x64_128 with seed zero.

The 2,309 internal IDs and 2,309 archive keys are each unique within their set and the two sets do not overlap. The scanner found 2,464 archive-key literals and 4,533 internal-ID literals. Every archive key found in scripts occurs in exactly one program. That program also contains the corresponding internal ID. Several other programs can reference the internal ID by itself.

| Evidence in a program | Distinct program and layout pairs |
|---|---:|
| Both keys in at least one common routine | 1,194 |
| Both keys, always in different routines | 1,109 |
| Internal ID only | 294 |
| Total | 2,597 |

The first two groups cover 2,303 layouts in 709 programs. The six [remaining layouts](Story-layouts.md) have neither literal. The paired evidence helps distinguish direct references from shared IDs. It cannot establish ownership or whether a layout loads at runtime.

## Name evidence

The [new matches](Story-name-matches.csv) include 38 existing program names and 144 names assembled from recurring prefixes, location words and variants. The search vocabulary included local resource and script names, English text fragments, Kerosene research names and place-name hints from the [VISE v0.6.0 location catalog](https://github.com/letilav0/VISE/blob/v0.6.0/plugins/vise-menu/src/world_poi_catalog.hpp) by letilav0 and contributors, which credits shyncf-source. These are search inputs. Only candidates matching all three local identifiers were accepted. The earlier 1,452 credited Kerosene layout rows retain their source.

Among 531 programs that reference a layout with the same ID as the program, all 525 named programs also match the corresponding layout basename. The six unnamed ones are `3696363d`, `57612abc`, `6d980871`, `97b68a88`, `b1501266` and `e15a8196`. Matching a script name requires its own 32-bit and 64-bit identifiers. A layout association does not supply a spelling.

## Two unnamed programs

**57612abc** has archive literal `80604a65` at site 186 and internal ID `57612abc` at 1a0 in routine 179. Its [local type 3](Script-types.html) has 77 slots. Of the 60 imported slot targets, 59 match at the same positions in each of five named scripts. Three are Cuban bank robbery programs and two are Cuban payday loan robbery programs. Slot 71 returns a position near the Ocean Beach bank. Slot 72 returns key `2b180578`, which the local English text table resolves to Fleeca - Ocean Beach. These findings support the location and program family. The exact script name remains unverified.

**28497506** has twelve distinct layouts. Reversing lowercase JOAAT finalization and removing the candidate suffixes `_location0` through `_location11` gives the same intermediate value `c5186c47` for every internal ID. This also equals the unfinalized program ID. Applying the same suffixes to the archive keys gives a second shared intermediate value `2106c706`. The candidate suffixes do not establish the common prefix spelling. These rows are excluded from named-layout and named-script totals.

## Verification

The [scanner](layout-pairs.cjs) reads the little-endian integer operands of single and four-cell constants in all 746 saved SixNG script listings. All archive-key matches use single-cell constants. Local checks repeat the scan and verify the two Fleeca return sites and English label against private inputs. Portable checks join the pinned archive literal table to the resources, procedures, internal references and type slots, recompute the suffixes, and compare the CSV exports and search entries. The [archive-name verifier](archive-names.cjs) separately recalculates the three name checks. No game files or private word lists are included.
