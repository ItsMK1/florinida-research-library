# Script types and module imports

Series X 1.0.2.1 · [Search types](Script-types.html) · [Library](Library.html) · [Type records](Script-types.csv) · [Module ranges](Script-imports.csv) · [Native sites](Native-type-sites.csv)

## Browse value lists

[Script enums](Script-enums.html) groups 605,352 values by program and local type, with [field checks and limitations](Script-enums.md).

## Compare related records

[Type families](Type-families.html) follows 25,244 references at byte offset 32 across the same import ranges. See the [comparison method](Type-families.md) for evidence and limits.

## Resolve a type number

Open the [type browser](Script-types.html), choose **cashiercooperates** as the calling script and enter **0x7882**. Its third imported module is **native**. This module occupies indices 30,226 through 34,253 in this caller. The encoded number is 30,850, so the local type index in native is 624. The record carries JOAAT `5c0f9f1a` and 64-bit identifier `2644334787948aa2`. A matching spelling remains unknown.

Use a decimal index or prefix hexadecimal numbers with `0x`. Without a calling script the lookup searches local indices across all programs. Search for `RobberyCabinetInfo` to see a local match, or `RobberyTillInfo` for an OpenRage match. Searching for `02227788` returns two records with different 64-bit identifiers. Four JOAAT values have this issue. Preserve both hashes.

## Coverage and verification

| Measure | Count | Scope |
| --- | ---: | --- |
| Programs checked | 746 | Includes the 8 programs still awaiting archive names. One program declares no local types. |
| Type records | 167,026 | 165,681 distinct 64-bit identifiers. Repeated declarations stay separate. |
| Records with verified spellings | 1,799 | 1,712 OpenRage matches and 87 additional local matches. These represent 1,473 distinct spellings. |
| Records still unnamed | 165,227 | A valid index and identifier pair do not establish a spelling. |
| Imported module ranges | 5,617 | 19 different target programs. Each range length matches the target's declared type count. |
| External script calls | 338,047 | All 4,576 caller and target pairs occur in the declared imports. An import alone does not imply a direct call. |

After the story animation checks, the 8 scripts awaiting names contain 792 local records and 63 imports. Their five identified records carry the common compiler name `<PrivateImplementationDetails>`. These type matches supply no new script title.

The [reader](scan-script-types.cjs) checks the SHA-256 of each unpacked program against [the earlier body inventory](Native-program-checks.csv). It uses the header counts and module identities documented by SixNG 0.38.1 in `crates/sixng-core/src/scriptcode.rs`. Our local comparison identified a table at header field 0x30 with a 136-byte stride. Each record contains a 64-bit value at +16, a 32-bit value at +24 and a zero-based ordinal at +28. All 167,026 ordinals agree with position. In the 24-byte module entries the values at +16 and +20 form contiguous half-open ranges after the caller's local entries. Every target's program ID and separate header hash match. Module zero denotes the caller itself and is omitted from the import table.

The [OpenRage](https://github.com/openragee/openrage) 0.2.0 Windows x64 file `gta6_script_names/names-types.tsv` supplied 1,386 distinct spellings. Copyright 2026 OpenRage contributors, MIT. Its pinned SHA-256 is `d046bc1278a2b0c9b22fe1587be030662902e7b11391022d4128c3e833373412`. The local search combined type fragments and common words from script vocabulary with naming patterns in the source. It found 29 additional spellings, then another 58 by testing generic type templates with matching arguments. [Local matches](Script-type-matches.json) retain the exact spellings. The [verifier](script-types.cjs) recalculates lowercase JOAAT and the low 64 bits of zero-seed MurmurHash3 x64 **with original case**. The script archive naming check uses lowercase for both. These numbers describe this build only.

## Virtual slots

In the [type browser](Script-types.html), select **Callback slots in 0e8e47d1**. Type 0x991 has 18 slots. Slot 6 identifies routine 0x3d614e. This is a declared target for a [callback](Interaction-callbacks.md). The runtime receiver can select an override.

The 167,026 local types contain 1,284,365 positions. There are 970 types with no slots. All 588,407 script references resolve to one of 385,251 distinct program/routine pairs in the existing procedure index.

| Entry | Positions | Example of the stored notation |
|---|---:|---|
| Local routine | 461,778 | `3d614e` |
| Imported routine | 64,205 | `1:2d062` uses module 1 of the type owner |
| Local routine with an additional flag | 62,424 | `*96b` retains flag 0x100 of unknown meaning |
| Special code | 554,204 | `x1` is one of 11 codes with selector 0xff |
| Empty pair | 141,754 | `-` denotes two all-ones values |

Each row of the SQLite table `script_slots` stores one local type's ordered list as space-separated tokens. Positions are zero-based. Empty lists use an empty string. Numeric module prefixes are decimal. Routine addresses and special codes are hexadecimal. [Browser data](Script-slots.js) groups these same lists by owning program and local index. The special and empty entries have no script routine assigned.

The [scanner](script-slots.cjs) checks every input body against its previously recorded SHA-256. Within the 136-byte record the pointer at +88 and the 16-bit count at +126 describe a list of eight-byte pairs. The first word supplies the routine offset or special code. The second word identifies a module, flag or special case. Testing all references against the 572,590 known procedure boundaries found no unmatched script targets. For the 59 virtual callback references, all 21 distinct program/type/slot combinations were in range and resolved to local procedures. These are static findings for this build.

The portable check verifies the pinned index, both database and browser representations, order, counts, import targets and procedure boundaries. Reproducing the extraction requires the private program bodies. In the working library run `node script-slots.cjs` after the script type scan and before `node interaction-callbacks.cjs`.

## Native comparisons

- At all 129 sites for `abadde9e489fcd2a`, the nearest earlier allocation in the routine resolves to **native index 624** across 45 encoded numbers in 50 scripts. The intervening instructions write byte fields, with 36 distinct offsets. At 128 sites no other native intervenes. At 27 sites across 19 scripts the same routine includes a separate proposed robbery operation. Alongside the upstream analysis, this favors setting robbery flags over generic map data flags. The name remains provisional. Listing order cannot prove the argument was the same object or establish the effect of each field.
- In 321 scripts, a thread lookup precedes a virtual call on **shared index 17426**, then the literal `6bf475d4` and two inline value constructions. The [site reader](scan-native-types.cjs) found slot 8 before 2,886 proposed goal activations and slot 9 before 2,884 proposed deactivations. Both patterns appear in 961 routines. Each matched activation discards the result. Repetition of one pattern can inflate a raw site count. The [signature checks](Native-signatures.md) support a provisional label for `a2bd4f18e965537b` while retaining the original warning.

The [site verifier](native-types.cjs) checks the archived observations against the database. The table includes every flag call and only matching goal patterns. It omits other calls. These comparisons are static. No runtime behavior was tested.

## Reproduction

The full offline pack includes the SQLite tables `script_types` and `script_imports`. Run `node --no-warnings library/script-types.cjs` or `node --no-warnings tools/verify-release.cjs` from the extracted root. The checks compare database records with the CSV and offline browser data, recompute hashes, walk import ranges and simulate searches, pagination and boundary cases. The dedicated browser keeps these rows separate from the main catalog's entry count.

Rebuilding requires the private local program bodies, listings and the pinned naming source. From the working library run `node scan-script-types.cjs` then `node scan-native-types.cjs` before the [name review rebuild](Name-review.md). The release excludes program bodies, instruction listings and private search vocabulary.
