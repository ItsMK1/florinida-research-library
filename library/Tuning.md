# Tuning and dispatch reference · Series X 1.0.2.1

[Search offline](Tuning.html) · [Rows](Tuning.csv) · [Source fingerprints and rows](Tuning.json) · [Local enum definitions](Enum-members.csv)

Florinida compared every field in the [VISE index](https://github.com/letilav0/VISE/blob/fc9d801d8073aa74219ef3e0cc254d4ef41c3ef8/site/data/tuning-meta-index.json) with the five [domain files](https://github.com/letilav0/VISE/tree/fc9d801d8073aa74219ef3e0cc254d4ef41c3ef8/docs/tuning-meta). The 828 fields are distinct by target, structure and field. The supplement contains 40 decoded schemas, eight enum tables and six file references. Five file references have no fields and appear only in the JSON target list. Only the file references include confirmed virtual paths. Hints describe source observations. They do not establish safe edits, defaults or gameplay effects.

## Matches in our build

We matched 91 members across six complete definitions by table hash, member hash and signed value converted to 64 bits. VISE supplies 79 names for these members. Twelve numeric matches still lack names. Search a definition in [Enumerations](Enumerations.html) to inspect archive sources. Incident lifecycle lacks a matching local definition and explosion tags lack a table hash in this index. We did not match either by number alone.
| Table | Definition | Matches | Named |
| --- | --- | ---: | ---: |
| eVehicleClass | 320e22c4.5b8ef287 | 30 | 25 |
| VehicleType | 4858d8d5.530800a0 | 16 | 12 |
| eWantedLevel | a39be1fe.b347a2a4 | 7 | 7 |
| DispatchType | c1fb74db.3c6d3cce | 14 | 13 |
| eDamageType | d0d753ff.5489a41d | 19 | 17 |
| eFireType | 8ab0a505.90fd724a | 5 | 5 |


For example, DT_PoliceRoadBlock is 7 and DT_PoliceDogs is 11 in DispatchType. Value 12 has member hash 9b56f32e and no supplied name. These associations alone cannot establish which commands accept them or how units behave.

The verified column preserves the upstream assessment (805 true, 23 false). The definition column records our independent numeric check. The 828 rows are separate from the main catalog count. No game files are included.

## Source check · December 25, 2026
- [DurtyFree](https://github.com/DurtyFree/gta-vi-data-dumps/tree/0c7751eb0e3a77bf7210c0adc2ef0124833d6d8b) · 0c7751eb0e · 0 changed paths since [the last check](https://github.com/DurtyFree/gta-vi-data-dumps/tree/0c7751eb0e3a77bf7210c0adc2ef0124833d6d8b)
- [openrage](https://github.com/openragee/openrage/tree/5f5c0d5dd4e38c6938434a289377b9694ededafc) · 5f5c0d5dd4 · 0 changed paths since [the last check](https://github.com/openragee/openrage/tree/5f5c0d5dd4e38c6938434a289377b9694ededafc)
- [Kerosene](https://github.com/ACDevkit/Kerosene/tree/f0157f2056a4cd4ac6b1caf2d02772bef0da61c3) · f0157f2056 · 1 changed paths since [the last check](https://github.com/ACDevkit/Kerosene/tree/aabebecc18709a9af2806f5972e1ed8faa83bd23)
- [VISE](https://github.com/letilav0/VISE/tree/fc9d801d8073aa74219ef3e0cc254d4ef41c3ef8) · fc9d801d80 · 246 changed paths since [the last check](https://github.com/letilav0/VISE/tree/a31973687a63313a3f30f4f26adac453df136f35)
- [vicehook](https://github.com/0x000NULL/vicehook/tree/9202bb202d5b42b334338e1690c9f6eb4d9cbdb1) · 9202bb202d · 280 changed paths since [the last check](https://github.com/0x000NULL/vicehook/tree/d36138a8c31ee5f8bd31d08be7590c94ad9d4d18)


All 22 [Kerosene research tables](https://kerosene.gg/research/) and their manifest match our previous snapshot byte for byte. ViceHook native names and ABI list, VISE native index and world systems are unchanged. This comparison covers these datasets only.

## VISE attribution

Adapted from letilav0’s [VISE tuning metadata](https://github.com/letilav0/VISE/tree/fc9d801d8073aa74219ef3e0cc254d4ef41c3ef8/docs/tuning-meta). Florinida added local comparisons, search and exports.
~~~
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
~~~
