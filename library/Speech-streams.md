# Speech streams and line intervals · Series X 1.0.2.1

[Search lines and streams](Speech-streams.html) · [Line intervals CSV](Speech-intervals.csv) · [Streams CSV](Speech-streams.csv) · [Verifier](speech-streams.cjs)

The comparison uses 180,346 conversation line references and 228,313 stream descriptors. Several references can point to the same stream. The measurements describe file metadata. In-game playback, voice identity and subtitle synchronization remain unverified. This release contains no recordings or dialogue.

## How to trace a line

[Key 4972406c](Speech-streams.html#key-4972406c) has five lines associated with unnamed script f826e688. The first line has code IE_SECDDAU_AALR and a recorded interval from 5,363 to 9,310 ms. The [candidate stream](Speech-streams.html#stream-192958) has 189,440 samples at 48,000 Hz, giving 3,946.667 ms. The difference is 0.333 ms. You can follow the [file name evidence](Audio-names.html#237441230b070bef) and [language references](Conversation-lines.html#key-4972406c) separately.

Use **All streams by file** to search the full set by file name, hash, bank or stream ID, including streams without a conversation match. The main catalog indexes 684 keys with direct script inputs. The dedicated browser includes every comparison.

## Match evidence

For each line code, append _01 and take the low 29 bits of its JOAAT hash. ViceRPF 0.3.3 independently reproduced the full hashes of the 132,461 distinct inputs. They yield 132,446 distinct IDs. Each of 15 IDs is shared by two codes. These collisions take precedence over all other classifications, even when the file set has no corresponding stream.

| Line classification | References | Rule |
| --- | ---: | --- |
| Key and stream ID | 130,350 | One stream with this ID has a file name derived from the same conversation key. |
| Stream ID only | 29,003 | Only one matching stream exists, without confirming key evidence. |
| [Shared code hash](Speech-streams.html#line-9a80806c.0.109) | 47 | Two codes produce the same proposed ID. |
| [Multiple candidates](Speech-streams.html#line-086fba73.0.2) | 648 | More than one candidate remains after checking file names. |
| [Missing](Speech-streams.html#key-5d251c4e) | 20,298 | No stream with this ID appears in the checked set. |

When matching streams exist in files named from the same key, the comparison considers that subset first. It never chooses a candidate by duration. The last three groups total 20,993 unresolved references. The interval export preserves the full match count and the same-key count. Its stream_row field is the one-based data row in Speech-streams.csv, excluding the header. A blank field means no unique candidate. Stream index, variant and line numbers start at zero.

## Comparing durations

The two unsigned little-endian words at offsets 20 and 24 within each 40-byte conversation line record are consistent with start and end times in milliseconds. The source record offset is in [Conversation-lines.csv](Conversation-lines.csv). Use the conversation list file hash in [Conversation-keys.csv](Conversation-keys.csv) to locate that record. The line export's file hash identifies the language table.

Of 159,353 references with one candidate, 52,647 have two zero fields and no measurable interval. Of the remaining 106,706, 102,997 intervals differ from the stream length by less than 1 ms and [3,709 differ by at least 1 ms](Speech-streams.html#line-3c739a14.0.0). The comparison uses integer arithmetic before rounding. The browser displays the recorded interval minus 1,000 times the sample count divided by the sample rate. A difference alone cannot determine its cause.

## Scope and reproduction

The archive inventory contains 63,491 entries in 11 speech banks. This comparison covers 60,213 scripted speech files, 3,270 player speech files and five voice effects files. Three voice effects files use other header layouts and are excluded. The set includes 155,383 distinct stored stream IDs. File names for the player speech bank remain unresolved.

Only ADAT headers with format word ff020001 are included. Each descriptor begins at byte 16 plus four times its stream index. The low 29 bits give the ID and the top three bits give its chunk count. After the descriptor array, each little-endian 64-bit chunk record holds a 28-bit offset, a 28-bit size and an 8-bit tag. Tag 0x76 contains a 32-bit sample count at offset zero and a 16-bit rate at offset eight. The metadata offset in the stream export is relative to the audio file. A separate read with ViceRPF checked 6,406 descriptors from 42 files across all 11 banks.

The local build checks the saved metadata scan and reads the interval words from the source conversation files. The portable verifier checks the pinned exports, archive index, conversation records, stream selection, timing groups, browser data and search entries without requiring game files.
