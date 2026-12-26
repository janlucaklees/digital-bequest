# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Commands

```bash
bun run dev         # dev server (Vite HMR)
bun run build       # production build → ./docs (served via GitHub Pages)
bun run test        # unit tests (bun test src)
bun run check       # generate the messages, then type check
bun run lint
```

A single test file: `bun run messages && bun test src/write/draft.test.ts`. The build leaves
`src/paraglide` in a form only Vite can read, so plain `bun test` fails with "Cannot find module
'virtual:paraglide/…'" until the messages are generated again; for the same reason don't build while the
tests run. Browser tests (`tests/`, Playwright in Docker) run against the build in `docs/`, see
README.md; build first.

## Architecture

**Digital Bequest** is a fully client-side Solid 2 + Vite app. The author writes notes per topic, they
are encrypted into one or more QR codes on an A4 PDF, and the survivors scan the codes and are led
through the notes.

**Entry** (`src/entry.ts`): there is no router. The address decides: nothing → write; `#<code>` or
`#open=<letterId>` → read; `#edit.<code>.<code>…` → change; `?c=` or `?cipher=` → a paper of the first
version.

**Writing** (`src/write/`): `WritePage` with the steps topics, letter, password, paper. `draft.ts` turns
the answers into sections and back. The last section has an empty title and holds the settings (letter,
printed and skipped topics) as JSON. Topic titles are stored in the author's language and recognised in
every language (`src/topics/catalogue.ts`).

**Paper** (`src/paper/`): `layout.ts` places everything on pages in millimetres, `draw.ts` draws it on a
canvas (preview), `pdf.ts` builds the PDF. Text goes into the PDF as a picture because jsPDF has no
Japanese font; codes are vector shapes. The preview never shows a real code.

**Reading** (`src/read/`): scan (`CodeCollector`) → password → `Guide`. Scanned codes stay encrypted in
localStorage for 24 hours, one entry per code, so codes scanned with the phone's own camera meet in one
place.

**Formats**: `src/lib/letter/letter.ts` is the current format (every code is encrypted on its own),
`src/lib/old-letter/` opens the first one. Printed papers cannot be changed, so every
version must stay readable forever. `tests/papers/` holds sample papers of all of them; read its README
before changing anything that ends up in a code. Never change a sample to make a test pass.

**Languages** (`messages/{en,de,ja}.json`, Paraglide): `src/i18n/locale.ts` keeps the language in a
signal, so switching needs no reload and keeps what was typed. All three files need the same keys.

**Styling**: Tailwind 4, `src/main.css`. The build adds a Content-Security-Policy with
`style-src 'self'`, so no `style` attributes.

**Build output**: Vite builds to `./docs/`, which GitHub Pages serves from `master`. The build only
clears `docs/assets/`, because `docs/todos/` and `docs/research/` hold notes that must survive it.
The commit hook builds as well and refuses a commit whose site does not match its source: stage
`docs/index.html` and `docs/assets` along with it, never all of `docs/`.
