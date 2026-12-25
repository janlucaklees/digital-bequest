# Test page: one letter in several codes

Answers whether a letter can be spread over several QR codes that are scanned from paper in any
order, and how long opening it takes on real phones. Not part of the app; nothing here is released.

- Every code is encrypted on its own. A missing or damaged code costs only its own part.
- A code carries the address of the page, the letter it belongs to and its number.
- Scanned codes are kept in the browser, still encrypted. After 24 hours they are no longer used. That way it also
  works to scan every code with the normal camera, which opens a new tab each time.
- The PDF contains a link that brings all answers back for changing them.

The format of a code is described in `src/letter.ts`.

## Commands

Everything runs in containers, from this folder.

```bash
run() { docker run --rm -u "$(id -u):$(id -g)" -e HOME=/tmp -v "$PWD:/app" -w /app oven/bun:1.5.0-alpine "$@"; }
run bun install --frozen-lockfile
run bun test src
run bun run build
```

Browser tests, after a build. The first two lines create the picture and the film for the fake
camera and need `pdftoppm`, `magick` and `ffmpeg`; without them those two tests are skipped.

```bash
browser() { docker run --rm --ipc=host -u "$(id -u):$(id -g)" -e HOME=/tmp -e PRINT -v "$PWD:/app" -w /app mcr.microsoft.com/playwright:v1.66.0-noble npx playwright test "$@"; }
PRINT=1 browser tests/print.spec.ts
./make-picture.sh
browser
```

Try it on a phone in the same network:

```bash
NAME=multi-code HOST=<address of this computer> PORT=<free port> docker compose up -d
```
