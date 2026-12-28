# Agency, animation and script research

[Browse evidence](Research.html) · [Search the Library](Library.html) · [CSV](Research.csv) · [JSON and source hashes](Research.json)

Series X 1.0.2.1 · 28 December 2026. 550 new search records and 2131 annotations on existing records. The latter do not increase the catalog count. No new gameplay verification. A profile groups related records, so counts measure search entries rather than distinct game assets.

| Dataset | Records |
|---|---:|
| Agencies and leads | 22 |
| Officers and uniforms | 105 |
| Agency vehicles | 128 |
| Motorcycle units | 7 |
| Vest and patch lettering | 46 |
| Cruiser laptops | 13 |
| Dispatch calls | 17 |
| Arrest clip pairs | 173 |
| Tackle transitions | 8 |
| Mid-cuff breakouts | 8 |
| Duty animation sets | 4 |
| Script and field notes | 10 |
| VISE extensions | 1 |
| ViceHook SDK exports | 8 |
| Native annotations | 2057 |
| Weapon annotations | 74 |

## How to read the evidence

Agency associations come from badge and decal lettering, kit records and vehicle options. A named lead may be text only. The later Highway Patrol kit matches supersede the earlier name search. Look for four officer profiles. Compare mr1 and fr1 separately. An item list spans outfits. Check byVariant or outfits before combining items. Player compatibility, simultaneous wear and complete vehicle configurations need game checks. A preset alone cannot identify a department.

Seven motorcycle markings have four dedicated rider pairs and three alternatives. Vests are grouped by slot, decoration and item. Examples are observations of kit references. A visible patch can differ from its carrier. Custom STATE TROOPER vest prototypes are outside the stock item inventory.

Clip pairs share a source, variant, naming convention and duration. This is a search aid and does not validate positional alignment. For example, trans_prone_arrest_breakout_v3 in d3b15b07 runs for 4.6000 s versus 4.0333 s and is excluded from the matched set. Double arrests retain the ally role where available. The eight tackle routes and eight mid-cuff comparisons are separate. TRY_FIRST and EXPERIMENTAL describe offline pose fits. NO_MATCH means the tested bridge did not qualify. The game does not supply a breakout probability in these measurements. See also [walking styles and weapon options](Walk-weapon-notes.md) and the [business directory](Business-locations.html) for alarm locations.

Laptop points use metres in local space. Dispatch sites list values after a vector, without assigning undocumented types. Script offsets are hexadecimal. Vehicle position and command issuance alone do not confirm safe parking. Follow the original evidence status before using a result.

## Related Library research

[Fleet and uniform catalog](Service-notes.md) · [Vehicle tasks and approach calls](Vehicle-tasks.md) · [Vehicle inputs](Vehicle-inputs.md) · [Interaction prompts](Interaction-inputs.md) · [Task and script evidence](Native-fieldwork.md) · [Scenario links](Scenario-links-notes.md) · [Clip search](Clip-index.html) · [Script lookups](Script-lookups.md). These earlier records are excluded from the new-entry count.

## Source revisions and credits

[DurtyFree](https://github.com/DurtyFree/gta-vi-data-dumps/tree/0c7751eb0e3a77bf7210c0adc2ef0124833d6d8b) · [previous snapshot](https://github.com/DurtyFree/gta-vi-data-dumps/tree/0c7751eb0e3a77bf7210c0adc2ef0124833d6d8b) · unchanged

[openrage](https://github.com/openragee/openrage/tree/5f5c0d5dd4e38c6938434a289377b9694ededafc) · [previous snapshot](https://github.com/openragee/openrage/tree/5f5c0d5dd4e38c6938434a289377b9694ededafc) · unchanged

[Kerosene](https://github.com/ACDevkit/Kerosene/tree/b811081d50ae3c2062f5ef79d50c26043cdca6e1) · [previous snapshot](https://github.com/ACDevkit/Kerosene/tree/f0157f2056a4cd4ac6b1caf2d02772bef0da61c3)

[VISE](https://github.com/letilav0/VISE/tree/7ad90ab41d207dfa78957ff72d8c78492c7c7314) · [previous snapshot](https://github.com/letilav0/VISE/tree/fc9d801d8073aa74219ef3e0cc254d4ef41c3ef8)

[vicehook](https://github.com/0x000NULL/vicehook/tree/cc6d716949e9d01c3fb5f896552adfd5a3e00d97) · [previous snapshot](https://github.com/0x000NULL/vicehook/tree/9202bb202d5b42b334338e1690c9f6eb4d9cbdb1)

ViceHook by Ethan Aldrich and contributors (MIT). 1,977 names are aliases and 69 signature revisions retain previous values. NativeDB via ScriptHook VI / modpapi 505c54a (CC BY 4.0), adapted for lookup by ID. Confidence is supplied by the source. SDK minimum versions apply independently of the game build. See the distribution notices and LICENSES.

[Kerosene research](https://kerosene.gg/research/) by ACDevkit and contributors including KLVS and Z-ROX. Compared 22 tables from 0.15.0-alpha to the prior snapshot by identity. Updated usage, descriptions and shop annotations. The items table changed order only. The manifest and input digests are recorded in JSON. The original historical comparison is preserved.

VISE by letilav0 reports a different emergency siren control. Confirm it in the target runtime before relying on either label. The shop kit API is exclusive to VISE. VI-Emotes by skicarver522 is a separate source comparison. Local metadata and geometry review used the existing Library inventories, ViceRPF and SixNG research. No game assets included.

MIT License

Copyright (c) 2026 letilav0

Permission is hereby granted, free of charge, to any person obtaining a copy
of this software and associated documentation files (the "Software"), to deal
in the Software without restriction, including without limitation the rights
to use, copy, modify, merge, publish, distribute, sublicense, and/or sell
copies of the Software, and to permit persons to whom the Software is
furnished to do so, subject to the following conditions:

The above copyright notice and this permission notice shall be included in all
copies or substantial portions of the Software.

THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR
IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY,
FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE
AUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER
LIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING FROM,
OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN THE
SOFTWARE.
