# Native signature checks

Series X 1.0.2.1 · 15 December 2026 · [Library](Library.html) · [Functions](Functions.html) · [Site classifications](Native-signature-sites.csv) · [Name review](Name-review.md)

Three OpenRage labels move to **provisional** after checking 4,367 local calls. Each call takes one input cell and produces one result cell. The original NativeDB records, source counts and signature warnings remain available in the [comparison](Native-label-review.csv). A matching cell count alone cannot establish a type or behavior.

| Proposed label | Native ID | Sites | VISE v0.6.0 interpretation |
|---|---|---:|---|
| MISC::ACTIVATE_GOAL_CONTEXT | a2bd4f18e965537b | 3,973 | 32-bit input and unsigned 32-bit result |
| HUD::TEXT_BLOCK_REQUEST | 0aefbbf666eba88c | 227 | 32-bit block ID and Boolean result |
| ANIMSCENE::TAKE_OWNERSHIP_OF_ANIM_SCENE | 873f10c9063a3585 | 167 | 32-bit input and 64-bit result |

## Goal context

Of 3,973 results, 234 immediately enter 32-bit instance fields and six go to four static slots. All four slots are read as 32-bit values directly before proposed deactivation at eight sites. This comparison requires the same program and static offset. It avoids the receiver ambiguity in the earlier [225 field matches](Native-goal-results.csv). A later write could replace a stored value. The remaining calls discard 3,721 results, store three locals, make eight indirect stores and feed one virtual call.

[Paired virtual calls](Script-types.md) and [shared inputs](Contexts.md) support the activation role. The static evidence supports a reusable 32-bit value. An exact handle type and lifetime remain uncertain. Both local readers give 3,973 calls in 497 programs. OpenRage lists 3,969 in 497. The four-site discrepancy remains unexplained.

## Text blocks

Of 227 calls, 171 have an immediately preceding one-slot construction with a 32-bit literal. At 165 sites the literal matches one of 50 local English text-table identifiers. The earlier proximity search found 169 sites and did not require a complete construction. One result is tested by a 32-bit branch, one is boxed, one is returned directly and 224 are discarded. This supports the text-block interpretation and is compatible with a Boolean return. The meaning of true remains untested.

## Animation scenes

Of 167 results, 102 are saved and immediately tested by a 64-bit branch, 39 enter reference arrays and 21 enter reference fields. Four go to locals and one feeds a virtual call. Of 101 sites with constructed literal inputs, 83 use one of 76 keys also seen near proposed scene registration. The comparison includes all 178 registration calls. At 138, a literal construction ends within nine intervening load, local-store or branch instructions of registration. Key reuse supports a shared scene identifier. It cannot prove ownership transfer, runtime identity or that all branches reach the call.

## Sources and verification

[OpenRage](https://github.com/openragee/openrage) 0.2.0 supplied the proposed names. [letilav0 and VISE contributors](https://github.com/letilav0/VISE/tree/e3be05ee3bf494edc08623b4a35f9392225013b2) supplied the [signature analysis](https://github.com/letilav0/VISE/blob/e3be05ee3bf494edc08623b4a35f9392225013b2/docs/ragetools-pr-patches.json) and [discovery reports](https://github.com/letilav0/VISE/tree/e3be05ee3bf494edc08623b4a35f9392225013b2/docs/re-deep). These projects share upstream research. VISE's interpretations are credited as external findings. No VISE code or game was run for this comparison.

The local scanner reads SixNG listings and checks the routine, site, handler and cell counts against the indexed calls. It records classifications only. The portable verifier checks the pinned CSV digest, complete site sets for the three candidates and registration, static field pairs, table keys, shared registration keys and earlier goal-result classifications. Reproducing the instruction classifications requires the private local listings and `node scan-native-signatures.cjs` before rebuilding the name review. The CSV includes 4,367 candidate calls plus 178 registration and eight static-read comparison sites.
