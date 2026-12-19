# Plan · one rule engine, two ways to use it

## Thin slice

Start with a Markdown report and an image. Give each its own file slot to avoid guessing which of several drafts to use. Keep one current file per slot. A settings panel changes the required report name, word range, image minimum width and shared MB limit. A report-only option covers assignments without evidence. Keep rules in a small JSON format so the CLI can use exactly the same thresholds.

## Design decisions

| Choice | Why | Cost |
| --- | --- | --- |
| Static HTML and classic scripts | Open directly from a ZIP with no account or package install | Manual DOM updates |
| One validator over byte arrays | Same decisions in a terminal and browser | Header checks cannot prove an image will render |
| Compare plain and Markdown word estimates | Portal counting rules are often unclear | Disagreement needs a person |
| Separate privacy reminders | A matching email can be intentional | Human inspection is still essential |
| Generate the demo locally | No student artifacts or network requests | Demo must be clearly labelled |

## Delivery order

1. Implement file policy and the command line. Reject invalid settings, empty input and mismatched image headers. Limit reads before loading files.
2. Add the browser workspace, sample files, rule editor and local copies with corrected names. Make replacing a file safe during asynchronous reads.
3. Test real boundaries and a generated set of word counts. Compare the CLI and browser against the same examples.
4. Review privacy, missing files, reset behavior and keyboard access. Document findings and address defects.
5. Produce a self-contained HTML release and verify it in a browser. Run tests and package on every push and pull request.

## Release gate

A clean checkout should pass the test suite, build twice with identical bytes and complete the sample correction flow. Verify the desktop and phone layouts. Record any checks that remain untested.
