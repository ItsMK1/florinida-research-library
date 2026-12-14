# Fleet and uniforms · Series X 1.0.2.1

[Open the catalog](Fleet-and-uniforms.html) · [Library](Library.html) · [Progress](Progress.md)

## December 13, 2026 · Service catalog addition

The catalog covers all 373 models in the local vehicle metadata and all 3,879 factory configurations. The emergency and utility shortlist has 81 candidates. It uses FR references, required service tags, roof bar options and work vehicle names. Select **All vehicles** when a civilian model might have a service variant.

| Record | Coverage | How to interpret it |
|---|---:|---|
| Vehicle mod definitions | 13,999 | Model and shared parts. The [options CSV](Vehicle-options.csv) also includes decal and factory references with a slot or an FR label. |
| Livery groups | 2,555 | [25,572 sticker records](Livery-options.csv) include wear, badges and overlays. Options can be mutually exclusive. |
| Service kits | 22 | Seven station police models, FR fire and air crew, service staff and named characters. The roster is a selection. |
| Outfits | 493 | 322 listed outfits and 171 variations. Body shape and fit remain model specific. |
| Clothing and accessories | 251 | [429 item variants](Uniform-items.csv), counted by kit and part. Includes tint and texture IDs where present. |

## Using the evidence

Select a factory configuration to see its preset references, stored color, parts and lighting. A preset can match multiple configurations. A part listed in a factory configuration has stronger evidence of compatibility than a decal record alone. Some slot links use an item found in a single slot across the vehicle inventory. The short slot labels come from candidate name hashes and project constants. Unknown slots keep their ID. Stored RGB values are a guide, since the renderer can apply paint, material and lighting changes. The catalog cannot establish workshop acceptance, performance gains or runtime availability.

For the Lowline, the Key Lento livery 4e51be6b occurs in configurations 2 and 5. For Police Montagne 9d45fc69, configuration 2 uses 95751f71 and b7ec0dd7. The corresponding decals are recorded on the base Montagne e1b7c320. For the ambulance, f2ab3402 is a sticker part and 02ac36d3 is a chassis part. Treat them as different slots when checking EMS equipment.

Select a uniform and an outfit to filter parts by their actual outfit membership. Unassigned items remain under Every item. These are existing kit references for development. No dressing, in-game menu, replacement asset or unlock is installed.

## Leonard County Coroner · Test 20 · December 13, 2026

The ’98 Declasse Burrito uses vehicle AFBB2CA4 and spawner key 6D2E53BDC0867BE1. Its coroner equipment is in zero-based part group 14, separate from the numbered factory presets. Livery 995A7B57 in slot 805D8F10 belongs to brand E7C43D72. The group also specifies F225A922 → 8F0467FE, 232D2B5F → 5ECA4156 and 84FC20A8 → 0DA1FCC2. All four choices have weight 100.

Visual check of the original local texture pool confirmed the two Leonard County side legends (0D22F8C6770D1AF0 and C8D65429D841AC6A), CORONER lettering (5420EB421E625788) and county seal (90B151BE05FF7F9A). This identifies the livery. Test 20 uses 557B85F9 as an optional neutral base. Runtime acceptance, tint, plate and exact free-roam paint still need a visual check. The test procedure belongs to the separate local FR test project and is not bundled.

## Rebuild

The metadata comes from SixNG vehicle and livery tables, the packs character and wardrobe indexes, local archive IDs and the FR test project's station roster and fleet definitions. service-outfits.cjs reads the model list and caches selected kit records. service-catalog.cjs builds the offline page data and CSV exports. Run node verify-services.cjs to exercise the catalog. The animation scan uses a separate data file and can continue independently.
