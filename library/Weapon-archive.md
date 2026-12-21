# Weapon archive supplement

[Download the standalone browser](https://raw.githubusercontent.com/ItsMK1/florinida-research-library/main/library/Weapon-archive.html) · [CSV](Weapon-archive.csv) · [Generator](weapon-archive.cjs) · [Credits](Community-credits.md)

This follow-up to [v2026.12.21](https://github.com/ItsMK1/florinida-research-library/releases/tag/v2026.12.21) covers all 2,896 entries in `data.rpf/models/weapons.rpf` for Series X 1.0.2.1. Save the HTML file and open it offline. Try **receiver**, **42f99a348b6639d3** or **963ad5a5**. Use the **Paired variants** filter to inspect the seven newly inferred base names.

| Evidence in weapons.rpf | Files |
|---|---:|
| Original listing | 15 |
| Previous archive and file name passes | 10 |
| Community update | 2,011 |
| Existing weapon model names linked to previously unnamed records | 853 |
| Base names inferred from both high and medium detail variants | 7 |
| Total | 2,896 |

Another 72 previously unnamed records share one of those 860 newly linked identifiers. The CSV and browser include those 72 once each under **Related file**, for 2,968 distinct archive positions. This accounts for 932 of the 12,218 gaps in the December 21 inventory. Applying these links would leave 11,286. The original snapshot counts remain unchanged.

## Seven candidate base names

| Name | Archive ID |
|---|---|
| w_lr_hauners_02 | 0x42f99a348b6639d3 |
| w_lr_hauners_02_receiver_01 | 0x8be4e8af38620f05 |
| w_sg_kozlov_01_barrel_02 | 0xd08286959b6dfc38 |
| w_sports_football_02_ball_01 | 0xf14a666b9b1d38fe |
| w_sports_football_03_ball_01 | 0x1e2b84afd6bb32bb |
| w_sr_fortune_01_sight_f_02 | 0xca2d7977fe4d9195 |
| w_sr_fortune_01_sight_r_02 | 0x8afa7c2f79bcb9ff |

All seven stems occur with both `_hi` and `_mid` suffixes. Removing the suffix produces the 64-bit identifier stored for each unlabelled base. The archive lacks a second identifier on these records. The 853 earlier model keys also agree with the separate weapon table's JOAAT values. Computed JOAATs and identifiers stored in the archive have separate CSV columns.

The direct slot filter requires a matching name and model ID from the weapon options table. It returns 767 distinct models in weapons.rpf and repeats 58 of those links on related files elsewhere. A match does not establish in-game compatibility, spawnability or appearance.

## Reproduce the check

Place the supplement files next to `archive-names.cjs` and the two SQLite databases from the full offline pack. Use Node.js 24 or later and run `node --no-warnings weapon-archive.cjs --check`. It recomputes the names and slot links and compares both exports. To regenerate the files, omit `--check`.

The source tables include work from OpenRage, DurtyFree and Pleb Masters, ViceHook, the Kerosene contributors and the SixNG weapon research cited in the [project attribution](../ATTRIBUTION.md). The supplement contains metadata only.
