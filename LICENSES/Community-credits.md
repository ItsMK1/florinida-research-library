# Community update · December 21, 2026

[Search the update](Community.html) · [Main library](Library.html) · [Source revisions and checksums](Community-sources.json)

The local Series X 1.0.2.1 catalog grew from 563,717 to 856,857 entries. The count includes 291,189 newly identified archive keys, 1,391 inventory items and 560 other game data records. The separate update browser also displays 16,943 reference rows. Those include new details on existing IDs, native comparisons and previously covered records. They do not count as new catalog entries.

## How to read the results

- One archive name counts once per distinct 64-bit key. Each result lists the matching archive locations. All 428,909 file links were previously unnamed. Among them, 59,830 also have a stored 32-bit JOAAT that must match. The other matches rely on the 64-bit key. A file match alone does not confirm spawnability.
- Names already known from the earlier catalog, identified archive keys and repeated source names are excluded. When sources overlap, the first matching source gets the count and the entry lists other matching sources. ViceHook contributed 11,830 first matches, DurtyFree 143,553 and OpenRage 135,806.
- One new match is the script `utilitymarkingspuzzlestorageunit`, counted once with the archive names. Its existing script entry is now named. Five scripts remain unnamed.
- The inventory import cross-checks all 1,627 item rows against the current Kerosene item list. IDs already present in the previous catalog or checked model, enum and weapon tables are treated as related records. This conservative test can also exclude unrelated entries with the same 32-bit value.
- The weapon reference includes 130 weapon profiles, 2,488 attachment and slot combinations, 130 variants, 1,792 finish records and 639 builds. The older Kerosene snapshot in the main library remains available for comparison.
- VISE and OpenRage native labels are suggestions. The 6,829 comparisons use the same native ID and build-relative address as the local table. No proposed label replaces a verified local name. Kerosene changed usage notes for 41 natives. One VISE enum description failed the name check and was excluded.
- The explosion profiles join by index. Seventeen previously blank source labels were supplied by VISE and checked with both name hashes. Ten remain unidentified. Game behavior and spawning were not tested.

## Sources

- [DurtyFree and Pleb Masters](https://github.com/DurtyFree/gta-vi-data-dumps/tree/0c7751eb0e3a77bf7210c0adc2ef0124833d6d8b) supplied the drawable and fragment vocabularies and game data dumps for this build.
- [OpenRage contributors](https://github.com/openragee/openrage/tree/5f5c0d5dd4e38c6938434a289377b9694ededafc) supplied name candidates and native estimates.
- [Ethan Aldrich and ViceHook contributors](https://github.com/0x000NULL/vicehook/tree/1923886be19d4fc2f4709a9fa43d774f0609e342) supplied the spawn list and native reference. NativeDB credits remain with modpapi and ScriptHook VI contributors under [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/).
- [ACDevkit and Kerosene contributors](https://github.com/ACDevkit/Kerosene/tree/0fc654d9e759595af89479eea26faaaafe138d46) supplied the item list. [Kerosene Research](https://kerosene.gg/research/database/) supplied the December 16 database, version 0.13.0-alpha. The repository and the public database have different update schedules.
- [letilav0 and VISE contributors](https://github.com/letilav0/VISE/tree/5f08670876891d680828b344b8e0f765ee5199f9) supplied the native and world system comparisons.
- Original notices follow. The local checks, joins and presentation are by Florinida. The original rights and attribution of the individual sources remain unchanged.

## Kerosene

MIT License

Copyright (c) 2026 ACDevkit and the Kerosene contributors (https://github.com/ACDevkit/Kerosene, https://kerosene.gg)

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


## VISE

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


## vicehook

MIT License

Copyright (c) 2026 Ethan Aldrich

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


## openrage

MIT License

Copyright (c) 2026 OpenRage contributors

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



