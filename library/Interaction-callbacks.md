# Interaction callbacks

Series X 1.0.2.1 · [Library](Library.html) · [All sites](Interaction-callbacks.csv) · [Field checks](Interaction-callback-checks.csv) · [Type lookup](Script-types.html)

Choose **Interaction callbacks** in the library to search all 3,169 calls across 300 programs. **Callback field checks** narrows the list to 54 registrations or removals with corresponding checks. Search for `e15a8196` to see the clearest example. Treat identifiers and site addresses as hexadecimal text. Type indices and slot numbers in the CSV are decimal.

## What reaches the disputed check?

OpenRage labels `bf3072e0cffae89e` as `PLAYER::IS_PLAYER_CONTROL_ON`. Its input often looks like an interaction option. The callback comparison finds **34 distinct calls** in 12 programs that read the same first-argument field as a callback binding. There are 64 relationships because the same routine can be referenced from several places. Nine of the 34 calls also appear in the earlier [removal guards](Interaction-guards.csv).

In `smallcamperspotsmithridatismguy` (`e15a8196`) the instructions show this sequence.

| Routine | Site | Observation |
|---|---|---|
| 3a5e | 003ab0 | A proposed option addition with action ID `86466347` stores its result in the first argument's field at +0x29c. |
| 3a5e | 003ae8 | The script loads the address of routine 3bbd and constructs a callback with the first argument. |
| 3a5e | 003af3 | The proposed trigger registration uses field +0x29c and this callback. |
| 3bbd | 003be9 | The callback compares its second argument to field +0x29c. The unequal path returns immediately. |
| 3bbd | 003c09 | The disputed check receives a new read of field +0x29c. |

This is the only linked comparison with that exact equality-and-return pattern. The field can change between reads. Neither runtime object identity nor the meaning of a positive result is established. The original label remains disputed.

Script `ambientobjectiveflowtasks` (`eb70469c`) has two more direct links, to routines 1eaa8 and 200dd. The latter links to the same action ID, `86466347`, through field +0x1c. Of the six unnamed scripts, only `b1501266` contains callback sites. Both have targets. The callbacks alone do not establish a script name.

## Coverage and limitations

| Binding pattern | Sites |
|---|---:|
| Callback constructed immediately before the call | 2,403 |
| Reload from a saved local | 186 |
| Reload from a reference field | 122 |
| No supported construction | 458 |

Of the 2,711 bindings, 2,652 use a direct routine address and 59 use a virtual slot. Together they reference 1,889 distinct program/routine pairs. For the virtual cases the [slot index](Script-types.md) resolves 21 distinct declarations. The actual object can override a declaration. Virtual cases are excluded from the 64 field relationships.

The scan includes 13 two-input, zero-result handlers proposed to bind or remove interaction callbacks. Site selection uses the handler IDs in [the scanner](scan-interaction-callbacks.cjs). Direct bindings require an adjacent function reference and callback construction. Saved locals must match the load and store in a short straight-line window. Field reloads must match a store on the first argument with only intervening loads and constants. Explicit branch entries into these matched sequences are excluded. Untraced cases include callbacks supplied as arguments and more complex paths.

At 831 sites the callback receiver and the loaded field use the first argument. For 382 of these, a preceding straight-line store links to one of 45 [action or verb IDs](Interaction-calls.csv) at 375 distinct producer sites. The scanner checks the receiver load pattern and field offset. Indirect writes or side effects are possible. Of the 64 field relationships, 21 have this additional input link, covering 16 distinct checks.

## Verification

Local verification rescans the saved SixNG listings. The portable verifier compares the pinned site and relationship tables with SQLite, checks every callback call, target routine, virtual declaration, input reference, query site and search title, and checks the CSV exports. The dispatch and callback rows are derived indexes. No raw listings are included and no runtime behavior was tested. Proposed native names come from [OpenRage](https://github.com/openragee/openrage) 0.2.0.
