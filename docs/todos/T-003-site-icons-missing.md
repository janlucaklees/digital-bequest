---
created: 2026-12-26
from: "thread: fix of the outdated code and the unchecked password"
---
# Add the missing site icons

What: `index.html` links five icons (favicon in three sizes, Apple touch icon, Safari pinned tab). None of the files exists in `public/`, and the links point to the root of the domain instead of `/digital-bequest/`, so the live site shows no icon.
Why: the browser tab, bookmarks and the home screen show an empty default icon.
Where: `index.html`, `public/`, `public/site.webmanifest`; the logo is `src/assets/digital-bequest.svg`.
