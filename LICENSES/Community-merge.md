# Community research · December 22, 2026

[Browse the changes](Community-merge.html) · [Main library](Library.html) · [Full record and source hashes](Community-merge.json)

For Series X 1.0.2.1, the catalog grew from 856,857 to 857,994. The 1,137 new searchable records include 1,135 picture links, one vehicle part and one wardrobe entry. The 147 annotations cover 146 existing entries. One outfit native has both a new alias and a usage change. Historical downloads retain their original data.

## Picture links

[ViceHook / ViceMenu](https://github.com/0x000NULL/vicehook/blob/4659062588f8a5cd50ff3a6aa22f22c3a099852f/menu/nativepictures.h) supplied 243 new animal links. The earlier 278 vehicle, 475 rim, 113 weapon inventory and 26 prop links were also missing locally. These 1,135 mappings use 1,089 distinct keys in the UI texture index. The check read the key table only. It did not render or redistribute any artwork. Source IDs for named models were recomputed. The rim and inventory IDs were checked against the respective menu lists. Numeric positions are zero-based.

Thanks to Ethan Aldrich and the ViceHook contributors. Their mapping credits Kerosene vehicle picture research and [afkarxyz's species aliases](https://github.com/ACDevkit/Kerosene/pull/151). The rim labels use Kerosene part names.

## Kerosene

The [public research database](https://kerosene.gg/research/database/) moved from 0.13.0-alpha to 0.14.5-alpha. All 22 tables were compared. The [vehicle parts file](https://github.com/ACDevkit/Kerosene/blob/b7c889337af42b31fd467815cd65faa8f42b17cd/data/vehicle_parts.txt) independently agrees on the changed names. Thanks to ACDevkit, the Kerosene contributors, KLVS and Z-ROX.

- Vehicle parts have 45 revised names. Body Armour 3 matches an existing base part. The two new slot labels match local IDs and the JOAAT values of body_armour and tyre_armour.
- Body Armour 5 (0x46564C08) has no matching local base part. The local record 0x5C9F2A3F in the same slot remains unresolved. The Chapter 2 hairstyle for Lucia (0xA187DEC1) comes from the Kerosene wardrobe table. Neither was tested in-game.
- 89 native usage notes changed. The IDs and addresses match all 6,829 local records. Kerosene usage fields describe that project.

## Native references

[ViceHook's eight additional names](https://github.com/0x000NULL/vicehook/blob/4659062588f8a5cd50ff3a6aa22f22c3a099852f/data/native-names.json) appear as aliases on existing records. Seven local names were provisional and one was an estimate. The label for 0x028F05B3DB4CB0FA conflicts with the prior OpenRage suggestion. Both ViceHook and VISE point to a HUD message. Keep the conflict visible pending testing.

[VISE](https://github.com/letilav0/VISE/blob/55d46f99bba3b9fd47bdf99e0f54cf17b2fecd41/docs/natives-verified-1.0.2.1.md) changed the signature notes for DELETE_ENTITY and DELETE_PED. The native identifiers and addresses match. The buffer descriptions are VISE findings. Thanks to letilav0 and contributors.

[DurtyFree and Pleb Masters](https://github.com/DurtyFree/gta-vi-data-dumps/tree/0c7751eb0e3a77bf7210c0adc2ef0124833d6d8b) and [OpenRage](https://github.com/openragee/openrage/tree/5f5c0d5dd4e38c6938434a289377b9694ededafc) had unchanged repository revisions. See [earlier sources and credits](Community-credits.md) for additional attribution and license terms.

## Upstream notices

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
