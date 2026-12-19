# Handin Check

Catch the wrong report, a missed word limit or a tiny screenshot before handing in an assignment. Everything runs locally. No account, install or upload is needed.

**[Download v1.0.1](https://github.com/likithg2/handin-check/archive/refs/tags/v1.0.1.zip)** · [Quality gate](https://sonarcloud.io/dashboard?id=likithg2_handin-check&branch=main) · [Review notes](docs/review.md) · [Design plan](docs/plan.md)

## Try it in a minute

1. Extract the ZIP. Open **index.html** in a modern browser. Keep the extracted files together.
2. Choose **Try sample files**. The sample has 202 words but the wrong filename. The checklist shows one of two files passing.
3. Select **Use corrected name**. Both file checks should pass. Inspect the screenshot and tick the two review boxes.
4. Save the checklist, then clear the workspace. The sample is generated on your device.

## Check your own work

Choose **Edit rules** first. The defaults are a UTF-8 file named `report.md`, 200–250 estimated words, one PNG or JPEG at least 800 pixels wide and a decimal 10 MB limit per file. The width is a suggested threshold. Turn off the screenshot requirement for a report-only assignment.

Select one file per field or drop it onto its card. The tool compares an estimated Markdown count with a whitespace count. Review the portal's policy when they differ. A suggested rename changes the in-memory copy only. Select **Download copy** and check the saved name if your browser adds a duplicate suffix.

The checklist includes filenames, rules and your review answers. Keep it private. It records your checks only. Upload the actual files through the official portal and keep its confirmation separately.

## Build one portable file

Node.js 22 or 24 is needed only for development and command-line use. There are no package dependencies.

```sh
node --test
node scripts/build.mjs
```

Open `dist/Handin-Check.html` offline. Move that file by itself if you want a portable copy. To exercise the compiled UI, run `node scripts/smoke.mjs` and open [the local test page](http://127.0.0.1:4177/test/browser.html). Expect twelve passes. The server serves only the test and the compiled HTML for five minutes.

## Reuse checks from a terminal

```sh
node cli.cjs report.md evidence.png
node cli.cjs report.md evidence.png examples/rules.json
```

Copy [the JSON settings](examples/rules.json) for your course. Set `image` to `false` and use `node cli.cjs report.md - rules.json` to skip screenshots. Provide explicit paths. The CLI prints JSON with estimates, issues and reminders. Exit codes are 0 for passing file checks, 1 for policy failures and 2 for usage, configuration or filesystem errors. Reminders do not change the exit code.

## Boundaries

- The CLI checks image headers. The browser also decodes the image. Neither can certify legibility or spot every private detail.
- Counting includes headings and code. Markdown handling is approximate. See [the review log](docs/review.md) for known limitations.
- Settings and files last for one page session. Reset clears files and keeps rules. Reload restores defaults.
- No telemetry, external assets, local storage or form submissions. Downloaded files remain on your device.
