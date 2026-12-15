# File name evidence

[Browse names](File-names.html) · [File evidence](File-name-evidence.csv) · [Earlier archive search](Archive-names.md) · [Inventory](Inventory.md)

The additional search identified 5,328 lowercase spellings for 5,641 previously unnamed files. We kept original records intact and excluded names in the earlier archive, language and waypoint tables. The inventory checks that each archive and ordinal is counted once.

| Source | Names | Files | Files with two identifiers |
| --- | ---: | ---: | ---: |
| Filename stem | 4,950 | 4,967 | 14 |
| HD suffix | 99 | 134 | 0 |
| OpenRage 0.2.0 | 279 | 540 | 212 |
| Total | 5,328 | 5,641 | 226 |

The archive stores only the 64-bit identifier for 5,415 files. Another 226 also store a 32-bit identifier. All available identifiers agree with the proposed spellings. The [mixed example](File-names.html#2077c0f6722ec27b) illustrates why the evidence is reported per file. The same name can match records with different levels of support. Twenty-two names appear under both filters.

## How to check a spelling

The [scanner](file-names.cjs) takes the last path segment before its first dot or plus sign for the stem search. For HD matches it appends _hd to a base name after removing detail suffixes. For these two methods, source and source_row identify the input archive and ordinal in the original inventory or earlier archive matches.

The OpenRage contributors supplied [OpenRage](https://github.com/openragee/openrage) 0.2.0 under MIT. We compared names-text.tsv and names-text64.tsv from the local package. The evidence records the source TSV and one-based line including its header. Local replay checks both source digests and the supplied 32-bit or 64-bit ID for each successful spelling. The portable test uses the pinned evidence export for those rows. The package omits the upstream text lists.

Both tests derive the local patterns again, compare the low 64 bits of MurmurHash3 x64_128 with seed zero against each file hash, and require JOAAT agreement wherever the file has that field. A blank stored_joaat means the archive supplies no second value. These comparisons do not establish original capitalization, file contents or runtime use.

## Related script records

* [117 script assets](Asset-list.md) gained name candidates. Sixteen have matching placement model keys, including [tl_notebook_page_08](Asset-list.html#0aa200e56a51322e).
* [Eight table names](Language-tables.md) matched in all 13 locales. The [collehunttut table](File-names.html#27dd738f5d3893d2) contains [key 317d48db](Text-keys.html#317d48db).
* The 17 script keys with newly named sources occur at 23 sites. None belongs to the eight unnamed programs or directly precedes a native under review. All eight script names and 102 native reviews remain open.
