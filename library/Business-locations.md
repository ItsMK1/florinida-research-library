# Business locations and venue references

[Directory](Business-locations.html) · [Main search](Library.html) · [CSV](Business-locations.csv) · [JSON](Business-locations.json)

**Series X 1.0.2.1** · 863 named commercial records at 770 distinct XY positions, plus 47 activity or property references. The latter include 17 pool activities inside venues. The two lists can refer to the same premises. The number of enterable businesses remains unknown.

## Using the records

Search the main Library under **Commercial businesses** or **Venue references**. Try `24/7 Key Lento`, `Flip Flop House`, `0xe9197b4f` or `Moreau Sawmill`. The directory accepts names, keys and coordinates. The offline SQLite table is `business_locations`.

Use the record ID to distinguish branches. The game labels `247 - Key Lento` and `247 Gas - Key Lento` have separate IDs and positions. World XYZ is in metres, rounded to three decimal places. Check entrances, floor height and road access in game before placing actors or navigation targets.

- **Shared XY** means another source record has the same horizontal position. 134 business records share positions. One position is reused 43 times. Some referenced keys belong to excluded equipment or unresolved entries.
- **Adjacent marker** means another commercial record is under six metres away horizontally. This is a review threshold.
- **Script XYZ** is the nearest plausible world vector by horizontal distance in the matching script asset. Its precise purpose is unknown. 457 business records have a comparison, with 437 within 20 m. Offsets over 20 m, offsets over 75 m, height differences over 8 m and zero elevations are flagged. Missing comparisons are null in JSON.
- **Alternate record type** flags a type value other than 21. Gameplay implications are unverified. Categories use script filenames when available and otherwise use label or group context. Venue categories describe the source of the point.

## Sources and verification

Florinida Research Library read the Series X game metadata with ViceRPF. The JSON identifies the source file and SHA-256 of its decoded data. At each decimal byte offset, the 24-byte entry contains a little-endian 32-bit key at +0, type at +4 and three float32 coordinates at +8, +12 and +16. The English text table supplies the name. IDs are eight hexadecimal digits without a prefix. Treat them as build-specific references.

The 994-row region starts at byte 598592. Filtering out 127 charging points, 16 drive-through interactions, 11 impounds and 22 unresolved names leaves 818 records. Another 45 named records begin at byte 521928. The 47 additional activity and property references retain their own offsets. All 910 keys, names and coordinate triples were checked against the local sources.

795 commercial keys match script filenames from `script.rpf`. Where present, comparison vectors come from the parsed scenario data block tagged `0xAEB623D8`, in 12-byte triples with zero-based indices. A match indicates proximity only. No in-game access or behavior is claimed. No community location rows were added in this batch.
