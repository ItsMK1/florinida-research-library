# Text calls

[Inspect calls](Text-calls.html) · [Inputs](Text-call-inputs.csv) · [Key comparisons](Text-call-matches.csv) · [Program and file links](Text-call-links.csv) · [English keys](Text-keys.html)

The scan checks 6,580 calls across 490 scripts. At 4,409 calls a recognized sequence constructs an input from a literal. The remaining 2,171 stay searchable with empty key fields. The names describe proposed functions. This analysis leaves the native labels unchanged.

| Proposed operation | RVA | Calls | Candidate inputs | Table ID matches | Row key matches |
| --- | --- | ---: | ---: | ---: | ---: |
| Request block | 44cb470 | 227 | 171 | 165 | 18 |
| Delete block | 44cb300 | 174 | 103 | 98 | 10 |
| Block loaded | 44cb350 | 113 | 57 | 57 | 7 |
| Block exists | 44bdbe0 | 88 | 16 | 12 | 1 |
| Async request | 44cb410 | 54 | 23 | 22 | 0 |
| Block streamed | 44cb3b0 | 12 | 10 | 10 | 0 |
| Action prompt label | 4507870 | 3,600 | 2,575 | 0 | 2,550 |
| Dialogue context | 45074b0 | 530 | 359 | 0 | 359 |
| Character voice | 45073a0 | 277 | 172 | 0 | 172 |
| Entity purpose | 3e91340 | 1,044 | 778 | 0 | 777 |
| Map label | 44bc690 | 461 | 145 | 0 | 142 |

The first six functions have 364 matches to table IDs. The other five have 4,000 matches to row keys. A number may have both meanings. At [684d77](Text-calls.html#08d17348.684d77) in shared, e9816d77 identifies ban_final and a row in global. The two match columns overlap at 33 calls. Another 42 traced inputs match neither English index.

## Evidence in unnamed scripts

Three unnamed programs have 41 calls here. The scan traces 17 inputs across those three programs. The examples also include a program named with help from [story animations](Name-review.md).

- smallcamperspotsmithridatismguy [e15a8196](Text-calls.html#e15a8196.000342) uses 0450da8b before a proposed request. This identifies discoscs3. The [action prompt at 001a6e](Text-calls.html#e15a8196.001a6e) uses e39c7f14, the sole row key in that table. These are separate routines.
- [28497506](Text-calls.html#28497506.004943) uses local 1 and key 5524a1b5 at 004922 and 004943. Seven such pairs occur in this program. The two proposed function names are estimates. Each of the 21 pairs across four programs loads the same local slot before constructing the same key for both calls.
- [eb70469c](Text-calls.html#eb70469c.01903c) uses cb832294 at 01901d and 01903c. [f826e688](Text-calls.html#f826e688.015aff) uses 303860ab at 015aff and 0161cc. Both numbers lack a match in the English table and row indexes.

The [13-locale comparison](Language-tables.md) also found no table or row key matching cb832294 or 303860ab. All 13 copies of discoscs3 have the same single key.

A [comparison with conversation lists](Conversation-keys.md) links these two inputs to list IDs. The code cb832294 matches con_ptfr and 303860ab matches ie_secdd. The earlier language-table results are unchanged.

## Verification and interpretation

The local scan checks call addresses, input and output cell counts and routine IDs against the SixNG listings. It recognizes a one-slot construction followed by a direct store, a preserved local value or two consecutive locals read together. The asynchronous operation additionally requires two specific trailing loads. The earlier [request analysis](Native-signatures.md) supplies an independent list of request candidates. Every one of its 227 sites agrees.

The paired-call test requires a load from the same local immediately after 45074b0 and before construction of the key used by 45073a0. The earlier call also loads that local immediately before its own construction. No other instruction may intervene between the first call and that load. The verifier compares the keys after selecting pairs by instruction shape.

Program and file links count the first six calls by table ID and the other five by row key. The separate key count includes all distinct scalar row matches in the same script from the [text key scan](Text-keys.md). Of 697 program and file associations, 48 have a table call and a row constant in the program. Thirteen have both a table call and a traced label or context call. The portable checks rebuild these associations from pinned inputs, verify the original site lists and test the browser. Neither shared keys nor adjacent calls establish execution order, runtime meaning or script spelling.
