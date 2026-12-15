# Type families

Series X 1.0.2.1 · [Browser](Type-families.html) · [Library](Library.html) · [Fields](Type-fields.csv) · [Links](Type-links.csv) · [Comparisons](Type-controls.csv)

The [interface map](Type-windows.md) at offset 96 also lists every direct and transitive base reference at offset zero.

## Four leads across eight unnamed scripts

The eight programs have 84 outgoing type links. Seventeen cross into another module. Choose **Unnamed script families** in the library to see those four targets. The browser places unnamed children first. An identifier after a dot is a decimal type index within that program.

| Target | Unnamed program IDs | Evidence |
|---|---|---|
| [Ambient 78](Type-families.html#28810676.78) | 57612abc | Type 3 matches 60 of 71 methods. All five other children belong to named Cuban robbery scripts. |
| [Ambient 22](Type-families.html#28810676.22) | eb70469c | Ten children match 41 to 52 of 60 methods. This broader group includes tip programs and Ambient 78 itself. |
| [Explorable content 4](Type-families.html#b95f45c9.4) | 3696363d, b1501266 | These two children match 79 and 83 of 91 methods. The other two, c4b4af16 and e15a8196, now have [verified script names](Name-review.md). |
| [Open world 358](Type-families.html#0206057f.358) | 28497506, 6d980871, 97b68a88, f826e688 | Four children match 74 to 80 of 89 methods. The target has 310 children, so this connection alone says little about location or activity. |

Shared structure helps narrow possible names. Exact script names still need to reproduce the stored 32-bit and 64-bit identifiers. This comparison alone established no names.

## Reading the field

The [scanner](type-families.cjs) checks the SHA-256 and program ID of all 746 private decoded inputs. It locates each 136-byte type record using the count at header offset 40 and pointer at 48, then checks the ordinal at record offset 28. In the fields CSV, offsets 32 and 52 are little-endian unsigned words printed as eight hex digits. Offset 112 and the slot count at 126 are unsigned 16-bit decimal values.

Of 167,026 records, 141,782 have one of eight high-bit values at offset 32. Their meaning remains open. Each remaining value resolves in the caller's [type ranges](Script-types.md). There are 22,823 local references and 2,421 imports across 737 callers. Imported indices subtract the start of the matching half-open range. Following references produces no cycles and reaches at most six links. A root is the last resolved record.

All 25,125 children with nonempty slot lists have at least as many slots as the target and at least as large a value at offset 112. The other 119 have zero at offset 112 and their own ordinal at 52. Those records provide no positive method evidence. Treat the base relationship as a structural inference.

## Testing the interpretation

The links table records zero-based method positions. Each slot resolves to its program and routine using the calling program's module list. A flagged local routine compares by its local address. Empty slots and external codes do not count as script routines. For 23,045 links the target has comparable script methods. Of these, 20,564 share at least one routine. Across 202,300 target method positions, 154,386 match, 47,747 contain a different routine and 167 lack a child routine.

For a comparison, take the next type by local index in the target program with the same slot count, wrapping and skipping the child itself. Skip the test if that candidate is the target or another child of the same target. Count only positions where all three have script routines and the two candidates disagree. In 14,114 comparisons, 47,002 of 56,355 positions match the linked target, 21 match the alternative and 9,332 match neither. These comparisons share routines and programs. They do not give independent probabilities or prove runtime inheritance. Unavailable comparisons include the Ambient 78 lead.

The portable verifier repeats the resolution and comparison using the pinned fields, program metadata, import ranges and slot lists. Only the local verifier replays the private scan. The source archives remain read-only.
