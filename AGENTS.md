# Working on Handin Check

Keep the student's files in memory. Never log their contents, send them over a network or commit them. Use generated examples only. Keep the release runnable by opening index.html offline. Use standard browser APIs and Node built-ins.

## Change process

1. Read docs/brief.md and docs/plan.md. Reproduce the need with a small synthetic case.
2. Keep deterministic policy in checks.js. Make browser and CLI behavior agree. Describe any unavoidable differences.
3. For a rule change, add a passing example, a failing example and a boundary case. Check both small and large layouts for UI changes.
4. Run `node --test` and `node scripts/build.mjs`. Check the release with the built-in demo before publishing.
5. Record the observed result, limitations and meaningful decisions. Never invent traces, model choices, user feedback or elapsed time.

Do not commit .env files, real submissions, screenshots of account pages, session exports or credentials. Keep workflow permissions read-only and dependencies minimal.
