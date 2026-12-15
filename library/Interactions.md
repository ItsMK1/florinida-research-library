# Player actions and verbs · Series X 1.0.2.1

Open [Library.html](Library.html) and choose **Interaction verbs**. Search for `talk` to find ID `e546133a` and the options and presets that reference it. Choose **Player actions** and search for `offset lead eb70469c` to inspect two setup values associated with ambientobjectiveflowtasks. Use the [call table](Interaction-calls.csv) for individual sites. Import identifiers as text to preserve leading zeroes.

## What was identified

Five local player-action metadata files contain 709 action definitions, 173 action modifiers, 29 group modifiers, 20 groups, 41 presets and 50 option records in the indexed tables. The presets also supply 31 distinct verb keys. The 1,053 entries are identifiers across seven categories. A preset referencing one verb in several places does not create multiple verb entries.

* [Keys](Interaction-keys.csv) identify each record by category, ID and source file. A prompt match requires a local word whose lowercase JOAAT matches the verb and whose spelling agrees with the linked English prompt after case normalization. Nineteen verbs meet both tests. The remaining three hash candidates are `sendtext`, `mash` and `insult`. Nine keys remain unnamed. No claim is made about original capitalization.
* [Links](Interaction-edges.csv) retain 62 preset-to-verb assignments and the corresponding 62 verb-to-option assignments. Join the latter on both verb and preset. A verb can select different options under different presets. A further 17 option references resolve to actions, 25 preset references resolve to groups and 95 references resolve to modifiers.
* Among 387 nonzero values in field `abb1b7e6` across the action and option tables, 320 match keys in the English text index. The remaining 67 are recorded separately. A matching key alone cannot prove that a particular prompt appears in play.
* [Source checksums](Interaction-provenance.csv) refer to the five private XML conversions. The table keys come from the outer maps in fields `8b339a09`, `7831d640`, `ab0acb9d`, `42e25ba3` and `3606f0da`. Preset verbs come from the nested map in `18526e8a`. Only references and derived research are included here.

## Which scripts use these IDs?

The scan checked 18,366 calls across 465 scripts. A link requires an immediately preceding 32-bit literal and a matching key in the expected table. The scanner rejects a literal if a direct jump can enter at the call. This excludes three apparent matches. All 332 distinct retained values resolve in the corresponding tables. The other 554 calls remain unlinked. Two unnamed programs account for 37 calls, all with literal links.

| Proposed operation | RVA | Calls | Linked | Distinct inputs |
| --- | --- | ---: | ---: | ---: |
| Add option | 44fbfc0 | 1,775 | 1,671 | 143 |
| Add option modifier | 44fbf70 | 10,988 | 10,901 | 141 |
| Add group modifier | 44fbf20 | 3,468 | 3,460 | 27 |
| Look up by name | 4500eb0 | 1,186 | 1,108 | 25 |
| Look up by verb | 4500f10 | 949 | 672 | 16 |

The first and fourth rows share action IDs. Adding the distinct counts double-counts shared inputs. The descriptions summarize observed relationships to the files. The original OpenRage proposals remain in the native index.

## Disputed native bf3072e0cffae89e

The [interaction check browser](Interaction-checks.html) compares both branch paths at all 1,923 calls. It also indexes 425 calls to seven more functions, including 419 direct matches to the action and modifier tables. See [the comparison guide](Interaction-checks.md) for details.

The source proposes `PLAYER::IS_PLAYER_CONTROL_ON`. The evidence favors a check on an interaction option, but the exact condition remains unknown. Lookup and addition results pass directly or through a saved local to the disputed check at 47 sites. Among them, 17 sites use seven literal inputs linked to metadata. These 47 are the same sites in the [earlier input analysis](Native-input-sites.csv), counted once. The other 30 transfers lack an immediate literal.

The [guard table](Interaction-guards.csv) contains 295 checks followed by proposed option removal and 352 followed by proposed group removal. In each, the zero branch lands immediately after removal and the nonzero path repeats the exact load before the removal call. The scanner excludes extra explicit branch targets inside this sequence. Filter for a nonempty `prior_guard` to find the 64 adjacent pairs in ten scripts. Fifty-eight check the option first and six check the group first.

In `ambientobjectiveflowtasks` (`eb70469c`), 17 such pairs occur. Seven share the same two field offsets as a [setup sequence](Interaction-setups.csv) in that program. The setup requires a group registration result stored in a field followed by a reload of that offset, a constant action ID, an option addition and a store to a different field. The cleanup matches cover actions `881f0204` and `86466347`. Distinct objects can reuse the same field offsets. This evidence cannot identify the instance or name the program.

The [callback comparison](Interaction-callbacks.md) links 34 distinct disputed checks to registered or removed callbacks by field and routine. One in `e15a8196` tests a field also compared to the callback argument. The exact predicate remains open.

## Reproduction

The local scanner compares the XML tables, script listings and 2,347 English text tables. The portable verifier checks the SQLite tables against the six exports, validates cross-references, checks native call sites, compares all 47 transfers to the independent earlier table and regenerates the search titles. Rechecking branch targets and prompt spellings requires the private inputs. No runtime behavior was tested.
