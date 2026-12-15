# Interaction fields

[Browse checks](Interaction-fields.html) · [Reads](Option-field-reads.csv) · [Writes](Option-field-writes.csv) · [Direct calls](Option-field-calls.csv) · [Possible links](Option-field-links.csv)

Native bf3072e0cffae89e at 4503000 has 1,923 local call sites. OpenRage's proposed name IS_PLAYER_CONTROL_ON remains disputed. In 73 programs, 721 checks read a 32-bit field from the first argument. These checks and the 842 [array reads](Interaction-arrays.md) are disjoint. The remaining 360 inputs fall outside these two patterns.

## What the matches tell us

Of 721 reads, 246 have one candidate action, 21 have multiple candidates and 454 have no matching write in the sample. The 267 matched checks connect to 26 action IDs across 31 programs. All 430 possible pairs are retained.

- [ambientobjectiveflowtasks (eb70469c)](Interaction-fields.html#eb70469c.0388a5) reads field +0x24 at 0388a2, checks it at 0388a5, then reads it again on the nonzero branch before 450a950. Later in the listing, 0389ba passes argument zero to routine 32313. That routine writes the result associated with action 86466347 to +0x24 at 032394. The listing does not establish that this write supplied the earlier check.
- [Story Hubs](Interaction-fields.html#074c5c69.12f169) has two candidate writes for +0x34c. One occurs earlier in the same routine. The other is in a routine called directly with the first argument. Both have action d338bd4d.
- [Club Video](Interaction-fields.html#3a73c1ad.0037fa) illustrates ambiguity. Offset +0x40 matches both 9ce3cbae and ca2a4b00.

Across the 30 sampled reads in eb70469c, 24 match 86466347, five match 881f0204 and one matches fa7cd27f. One additional sampled read in smallcamperspotsmithridatismguy (e15a8196) has no matching write.

## Checks and limits

The local replay scans SixNG listings for the 158 programs calling 4503000. It accepts a direct first-argument field load or a field load after ldarg.0, allowing a saved local copy before the check. Of 364 immediate scalar field stores following 4500eb0, 4500f10 or 44fbfc0, 301 have the destination argument, source field and action literal sequence. Each action is checked against the interaction call index.

Pairs require the same program and field offset. At 34 checks a candidate write is in the same routine, nine earlier and 25 later by address. At 20 checks, eight direct call sites connect the reader and writer across 22 pairs. The comparison requires ldarg.0 immediately before a local call to a one-argument routine, then checks the routine edge. The shared type filter uses local virtual slot targets for different routines. Four checks have at least one such match. The filters can overlap.

The portable verifier checks the exported tables against pinned digests and rebuilds the joins and browser records. Addresses are hexadecimal. Common offsets, type membership and call sites cannot establish runtime object identity, execution order or a native's exact behavior.
