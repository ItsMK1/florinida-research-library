# Conversation line references

[Browse individual references](Conversation-lines.html) · [Reference data](Conversation-lines.csv) · [Conversation keys](Conversation-keys.md) · [Language tables](Language-tables.md)

The 68,695 conversation records contain 180,346 line references. These point to 153,095 distinct labels. A label can occur more than once. One conversation key, [203d8b60](Conversation-keys.html#203d8b60), has a variant with no lines. All other conversation keys have at least one line reference.

| Result for the expected table and row | Distinct labels | References |
| --- | ---: | ---: |
| Row present in all 13 locales | 152,710 | 179,961 |
| Row present in 12 locales | 36 | 36 |
| Row absent in all 13 locales | 347 | 347 |
| Table missing | 2 | 2 |
| Total | 153,095 | 180,346 |

Of the 36 rows missing from a single locale, 35 are absent from the French table and one from the [Russian table](Conversation-lines.html#row-81e83175). A missing key does not establish whether a translation is missing in the game. The game may use a fallback. This check does not assess translation quality.

## How to trace a line

[Conversation 4972406c](Conversation-lines.html#key-4972406c) contains five references. The first has the internal label `IE_SECDD_V2_IG2_INTRO_1`. Its lowercase JOAAT is 134fa14e. That row appears in all 13 copies of [table a616aecf](Language-tables.html#454faa53a3035fb8). The conversation key is present in unnamed script f826e688. The identifiers alone cannot establish what plays.

The table ID matters. The row hashes [096acb8f](Conversation-lines.html#row-096acb8f) and [b4a021fb](Conversation-lines.html#row-b4a021fb) each occur with two different labels in two different tables. Using the table ID alongside the row key separates all 153,095 labels.

## Method and scope

The [verifier](conversation-lines.cjs) follows each list entry through its variant and line arrays to a 40-byte record. The CSV retains its byte offset in the extracted conversation file and the two internal identifiers. Variant and line positions start at zero. The field called `label` reproduced 179,997 references in the expected English tables. The adjacent `code` field reproduced none there. Its role is unverified. A separate ViceRPF calculation confirmed the 153,095 label hashes.

The local replay checks source digests and every referenced record. It compares 736 table identities across 9,568 language files. The two missing table IDs belong to temporary entries. Among 2,078 references under direct script keys, every label matched the expected English table. The portable verifier checks the pinned evidence, hashes, identifiers, locale differences, database, search filters and links. The release excludes dialogue and raw game files.

The main catalog groups references under 738 expected table IDs. The line browser supports searches by label, code, list, table, conversation key and row hash.
