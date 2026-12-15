# Vehicle speed

[Browse offline](Vehicle-speed.html) · [Calls](Speed-calls.csv) · [Input sources](Speed-sources.csv) · [Name review](Name-review.md)

## Why the label stays open

The Series X 1.0.2.1 scripts pass measured speeds to two related operations. The speed can come from another vehicle. Static calls establish where the value came from. They cannot establish what happens to it later.

| Native ID | Calls | Evidence |
| --- | ---: | --- |
| 5a75ddc1186c4668 | 44 | OpenRage proposes removal of a clearance radius or a speed override. Three calls receive GET_ENTITY_SPEED directly. |
| 097595d7b800f25d | 42 | The original inferred name is SET_SPECIAL_FLIGHT_MODE_RATIO. OpenRage suggests adding a clearance radius. Two calls receive GET_ENTITY_SPEED directly. |

OpenRage 0.2.0 describes the second ID as inserting or updating an entity value in a shared table and the first as removing an entry. Its notes suggest the removal may only check the sign of the float. These are external interpretations from the pinned merged data, with no independent runtime confirmation here. A speed argument on the removal side would therefore be weak evidence of what the table controls. The library preserves both proposals, the original labels and the review status.

## Follow the values

- [Two vehicle keys](Vehicle-speed.html#cf4876ea.01613c) shows local 7 supplying the speed of key 40a1d9b4 and local 2 supplying target b49268b1. Both keys match a Gallivanter Baller ST-D in the layouts. Four calls in this routine use the same two locals. One is followed by a zero playback override and three by default playback speed on the target local. A model match cannot prove runtime identity.
- [Sanchez](Vehicle-speed.html#3dbf3026.01aced) reads speed from the vehicle associated with key 47c00f06 and passes it alongside a vehicle obtained through GET_VEHICLE_PED_IS_USING.
- [Alternate branches](Vehicle-speed.html#cf4876ea.05215a) use the same target key 0082c606 in routine 519df. At 052091 a negative value at +0x64 selects the path that saves speed to +0x68 and passes zero to the removal. The other path adjusts +0x68 and passes that field to the counterpart. The jump at 05212d skips the removal. These calls are alternatives.
- [Fractional input](Vehicle-speed.html#91247c37.03db18) uses vehicle key f29c1724. Two values in this script would correspond to 49.5 and 55 mph if their units are metres per second. This is a numerical comparison only.

## Coverage and method

The 86 calls above span 20 programs. The comparison adds 560 forward speed calls, 114 playback overrides, 33 playback defaults, 49 calls to a provisional maximum speed operation and four to an inferred maximum speed operation. All 846 calls across 132 programs match the program, routine, address, native and signature in the call index. Of 18 adjacent GET_ENTITY_SPEED results, 16 have a listed path and two occur in routines with incomplete switch listings.

The scanner checks 84 inline vehicle wrappers and two equivalent helper calls against instruction bytes. Where a local supplies a two-slot value, the scanner looks for a single assignment on every listed path to the read. It rejects overlapping writes, address escapes and incomplete control flow for that inference. Branch offsets are checked against the targets in the listings. In the stack example at 3dbf3026 / 01ce9a, two intervening task calls consume two saved locals before a third vehicle reaches the wrapper.

The source table includes 640 target records and 18 speed sources. It records the input expression even when the origin remains unknown. A total of 398 links at 391 calls have literal vehicle keys, covering 172 distinct values. Of those links, 316 have one model, ten have several and 72 have no resolved model. The vehicle lookup browser retains the separate program, key and layout evidence.

Import identifiers as text. Addresses, IDs, vehicle keys and float bits are hexadecimal. Decimal float displays are rounded to eight significant digits. The 594 literal rows include zero and bit constants. A dynamic row shows the visible instruction before a call or its final flag. The default playback operation has no explicit speed. A join means another listed path enters the span. Partial means a switch list is incomplete. Listed paths are static observations.

Local verification replays private SixNG listings and checks the OpenRage source digest. Portable verification checks the saved table digests, the source and call indexes, vehicle links, label provenance, search results and offline navigation. Private source files are excluded.
