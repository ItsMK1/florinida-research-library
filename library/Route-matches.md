# Route ID matches

[Browse the evidence](Route-matches.html) or open the [instruction sites](Route-literals.csv) and [enum positions](Route-members.csv).

Of 3,855 recordings, 1,890 already have a route ID in waypoint_calls, waypoint_choices, waypoint_paths, waypoint_extensions or waypoint_selectors. Among the other 1,965, a further 258 share a number with an instruction or an enum value in 41 programs. The remaining 1,707 have no match in these checks. No existing route link, script identity or disputed label changed.

| Evidence for a recording ID | Recordings |
| --- | ---: |
| Constant and enum in the same program | 90 |
| Constant and enum in different programs only | 1 |
| Constant only | 155 |
| Enum only | 12 |

## How to interpret a match

- [Gang Car Follow](Route-matches.html#009ee2da) has all 32 values of local type 74 in the recording inventory. Position 12 also occurs at instruction 00336e. The next instruction writes to offset 0x24. This is a useful lead for tracing a field.
- [9fa63290](Route-matches.html#9fa63290) occurs at position 8 in a list of 48 recording IDs. There is no matching scalar constant in the listings.
- [Bison](Route-matches.html#fefd644f) is the sole cross-program case. It and [Shasa](Route-matches.html#5f677ec0) share both the 32-bit ID and the 64-bit filename hash with vehicle models. Bison also occurs in ten vehicle placements. Two routines in fc5335b8 contain both the constant and disputed native 4a85500. The comparison does not trace the constant into those calls.

## Reproduction and limits

The local check verifies all 746 extracted bodies against Native-program-checks.csv. It checks the common opcode and one-to-one operand byte mapping for 1,554,728 scalar const.u32 instructions in the SixNG listings, following the consistency check in check-native-sites.cjs. Independent disassembly would require a separate decoder. The export keeps the 415 matching sites from the 1,965 recordings, with routine, address and next sequential instruction. Following an instruction in the listing does not imply it ran.

The enum pass compares the decoded values_hex members of script_enum_lists against all recordings, then exports the 117 matching positions for the 1,965 recordings. It does not use arbitrary four-byte windows. Positions are zero-based. A full list has a recording ID at every position. A sparse list has matches at fewer than half its positions. These flags describe overlap only.

The portable verifier rebuilds the enum matches, checks the pinned instruction table, verifies the SQLite rows, repeats the model and disputed-call joins and tests the search and filters. The local verifier also replays the instruction pass. No private script body or listing is included.
