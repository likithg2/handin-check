# Review log

## What changed after testing

| Observation | Decision | Evidence |
| --- | --- | --- |
| An email-only input produced two reminders alongside a hard length failure. | Show the second count warning only when the Markdown estimate passes and the whitespace count fails. | The first test run passed 16 of 17. The fix and long-input regression test passed 18 of 18. |
| Unfinished Markdown links and long unbroken text could require repeated scans. | Limit matches to one link segment and count tokens incrementally. | The test includes 50,000 unmatched brackets and a 200,000-character word. |
| Mobile report-only mode suggested inspecting a disabled image. The practice completion message suggested uploading sample files. | Keep sample language explicit and never direct a sample user to upload. | Browser test checks the practice message. |
| A disabled screenshot slot could retain hidden details and download handlers after the file was cleared. | Rerender the cleared slot immediately. | Browser test checks hidden details as well as the file input. |
| A slow read might finish after a newer selection or reset. | Increment a per-slot version and ignore stale completions. | Browser test deliberately resolves the old read last. |

## Residual limits

The count is an estimate for whitespace-separated writing. It is unsuitable for languages needing dictionary segmentation. The CLI reads image headers only. The browser checks decoding, but readability, capture authenticity and private information require human review. Image width is a user preference. The app cannot repair portal permissions, verify a deadline or prove a submission.

The review used synthetic examples and a local pair of files kept out of Git. No third-party usability study or independent reviewer was involved.

## SonarQube follow-up

The first GitHub Actions checks passed while a separate SonarQube Cloud gate failed. The nine open findings covered build-time JavaScript parsing, the content policy, asynchronous file operations and the file slot template.

- Replaced VM compilation with Node's syntax-only check. The source page uses local assets. The portable build derives its script and style allowlists from the exact content embedded on each build.
- Added rejection handling for file selection, name correction, rule changes and sample creation. A failed file read must leave review locked and permit a successful retry.
- Added a fallback heading and a unique associated label for each cloned picker.

Local verification passed 20 Node tests and 12 browser checks. The tests compare the portable policy to the embedded bytes, exercise a read failure followed by retry, and verify that the file labels belong to distinct inputs. The manual desktop demo reached two passing files and opened the image preview. This covers the tested workflows only.
