---
created: 2026-12-26
from: "thread: fix of the outdated code and the unchecked password"
---
# Don't show a readable code in the preview before the password is set

What: the preview on screen shows a scannable code while the password is empty, not repeated yet or repeated differently. Download and print are blocked then, but a screenshot or "save image" still gets the code.
Why: a code made with an empty password can be opened by anybody, without a password.
Where: `src/Encode.svelte` (`pageIsReady` already knows when the page is safe), `src/components/QrCode.svelte`.
