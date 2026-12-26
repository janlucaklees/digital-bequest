# Digital Bequest

<p align="center">
<img src="src/assets/digital-bequest.svg" alt="Digital Bequest Logo" width="200">
</p>

A privacy-first web app for leaving encrypted credentials to loved ones after death.

## About

Digital Bequest helps you pass on important credentials - email passwords, bank logins, account
details - to a trusted person without risking exposure while you're alive.

You write down what they will need, topic by topic, protect it with a password, print the result as a
PDF, and leave it somewhere safe (like an envelope with your will). The paper carries a letter you can
read and one or more QR codes. When the time comes, the recipient scans the codes, enters the password,
and is led through your notes step by step - no account, no app install, no cloud service required.

The app speaks English, German and Japanese.

The security model is simple: **the printed paper alone is useless** without the password. Paper and
password together grant full access.

To get started, visit **[janlucaklees.github.io/digital-bequest](https://janlucaklees.github.io/digital-bequest/)**.

## How it Works

### 1. Write down what they will need

Go through the topics (phone, passwords, bank, funeral, ...) and write in your own words. Everything
goes into the encrypted codes. Topics that are not secret can also be printed readable.

### 2. Choose a password and print the PDF

The app can suggest a password. Then create the PDF and print it. Long notes simply become more codes
and more pages. The PDF file also holds a link that brings your notes back for changes, protected by
the password.

### 3. Leave it somewhere safe

Store the paper with your important documents. Whoever receives it has to have the password already,
best in their own password manager - never next to the paper.

When the recipient scans one of the codes, they land on the same web app, scan the remaining codes in
any order, enter the password, and see your notes. If a code is lost, only its own part is missing.

Papers printed with the first version of the app (before 26 December 2026) still open. Their encryption
is much easier to guess, though, and scanning them sends the encrypted text to the server. Please print
a new one, then destroy the old paper and its PDF file. The
[security report](docs/research/security-report/REPORT.md) explains why.

## Self-Hosting

This app is hosted on GitHub Pages and I don't plan to take it down. But the QR codes you print
point to _my_ deployment - if it ever goes away, so does the decode link.

If you want to be sure your loved ones can always access their credentials, fork this repo and
deploy your own copy. GitHub Pages makes this free and straightforward:

1. Fork the repository on GitHub.
2. In your fork's settings, enable GitHub Pages from the `master` branch `/docs` folder.
3. Your app is now live at `https://<your-username>.github.io/<your-repo>/`.
4. Update the link at the top of this README to point to your own deployment.

Point your printed QR codes at your own deployment and you're no longer dependent on anyone.

## Development

Needs [Bun](https://bun.sh). The browser tests run in Docker.

```bash
bun install
bun run dev      # development server
bun run test     # unit tests
bun run check    # type check
bun run lint
bun run build    # production build into docs/

# Browser tests against the build in docs/
docker run --rm --ipc=host -v "$PWD":/w -w /w mcr.microsoft.com/playwright:v1.66.0-noble \
  npx playwright test
```

The tests with a photo and a film of a printed paper are skipped until those exist. They are made in
two steps, because the browser container cannot turn a PDF into a picture: run the browser tests once
with `-e PRINT=1` and `tests/print.spec.ts`, then `tests/make-photo.sh` (needs `pdftoppm`, ImageMagick
and ffmpeg).

---

## Donations

The most valuable contribution to this project is your time and ideas. Open source becomes meaningful through people participating in it.

If you would like to support the project financially, you can do so through the following options:

- [PayPal](https://www.paypal.com/donate/?hosted_button_id=8DBMRF3D9GUFY)

Thank you for using, sharing, contributing and/or supporting the project in whatever way makes sense to you.

---

**Digital Bequest** is a fully client-side web app for encrypting personal credentials into printable QR codes, to be left for loved ones after death. All cryptography runs in the browser - neither your notes nor your password are ever sent to a server. The printed page plus a separately shared password is the only artifact needed to recover the credentials.
