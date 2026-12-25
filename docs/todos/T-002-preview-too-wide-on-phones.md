---
created: 2026-12-26
from: "thread: fix of the outdated code and the unchecked password"
---
# Make the page preview fit on a phone

What: the preview has a fixed width of about 595 px, so on a phone (390 px) the whole page scrolls sideways by about 230 px and the preview is cut off on the right.
Why: on a phone nobody sees the whole page they are about to download.
Where: `.preview` and `.scaler` in `src/Encode.svelte`; the PDF and the print must keep their size.
