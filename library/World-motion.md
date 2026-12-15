# World animation dictionaries

Series X 1.0.2.1 · [World clips](World-motion.html) · [Primary clips](Clip-index.html) · [Story clips](Story-motion.html) · [Library](Library.html)

## Five additional archives

Look up a dictionary or clip by name or ID. Use the archive filter to narrow the list. The [convertible roof](World-motion.html#3b394066) has one clip. The [lighting dictionary](World-motion.html#6216055c) has 567. The [mixed example](World-motion.html#0656b806) shows four checked clips and six flagged clips. The browser withholds durations where the decoder reported missing animation windows. Playback remains untested.

| Archive | Dictionaries | Recovered names | Clips | Checked | Flagged |
| --- | ---: | ---: | ---: | ---: | ---: |
| levels.rpf | 170 | 170 | 1,212 | 1,212 | 0 |
| core_restofworld.rpf | 1 | 1 | 1 | 1 | 0 |
| core_restofworld001.rpf | 22 | 20 | 34 | 34 | 0 |
| shared_minigame000.rpf | 2 | 2 | 29 | 29 | 0 |
| story000_restofworld.rpf | 77 | 73 | 1,703 | 1,285 | 418 |
| **Total** | **272** | **266** | **2,979** | **2,561** | **418** |

Six dictionaries already had names in the archive index. All 272 names reproduce both the stored JOAAT and 64-bit archive hash. The [file table](World-motion-files.csv) keeps the original name alongside the spelling from SixNG. The [clip table](World-motion-clips.csv) contains 2,406 distinct clip IDs across 2,979 occurrences. Use dictionary ID and ordinal to identify each occurrence. The 418 flagged rows have 1,130 missing windows across 34 dictionaries. The CSV retains decoder values for review. Filter on `checked=true` before using a duration.

## All seven archives containing ZCD files

| Source | ZCD files | Clip occurrences | Passed metadata checks | Timing withheld |
| --- | ---: | ---: | ---: | ---: |
| [Primary](Clip-index.html) including one excluded dictionary | 52,923 | 294,836 | 294,829 | 7 |
| [Story](Story-motion.md) including the earlier scenario pass | 9,189 | 181,472 | 144,843 | 36,629 |
| [Five additional archives](World-motion.html) | 272 | 2,979 | 2,561 | 418 |
| **Total** | **62,384** | **479,287** | **442,233** | **37,054** |

The original primary scan examined 52,928 inputs. It excluded six. Joining each source to its archive entry identifies four ZRD files and one ZPMD file among those exclusions. They account for 3,898 of the [3,905 unverified records](Unverified-clip-IDs.csv). The remaining seven records come from ZCD source `anim.rpf@6cf11010` and have missing windows. These seven contribute only to the occurrence and withheld totals above. The [original review](Clip-review.json) and the primary clip index are unchanged.

## Verification

The [verifier](world-motion.cjs) reconciles the entries in Resources.sqlite by archive, hash and JOAAT. It requires each ZCD to occur exactly once across the three groups. The local comparison also checked every additional file against the original archive bytes read with ViceRPF and the matching SixNG cache. A file source uses the archive name and hexadecimal payload offset. The payload begins 16 bytes after the recorded absolute offset.

The portable verification uses the two packaged databases, exports and recorded digests. It verifies label hashes, file associations, clip ordinals, missing windows, checked counts, browser search and pagination. It does not include the game archives or replay the decoder. The counts describe the indexed build and do not establish playback, availability in gameplay or whole-game completion.
