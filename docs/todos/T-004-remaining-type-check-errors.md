---
created: 2026-12-26
from: "thread: fix of the outdated code and the unchecked password"
---
# Fix the last 5 type check errors

What: `yarn check` reports 5 errors: four about byte arrays in `src/lib/message-functions.ts` (lines 34, 36, 55, 57) and the missing types of the `qrcode` package in `src/lib/qr-code.ts`.
Why: the check is always red, so a new error goes unnoticed. The app itself works.
Where: type annotations only in `message-functions.ts`, the cipher format must not change; `@types/qrcode` as a development dependency.
