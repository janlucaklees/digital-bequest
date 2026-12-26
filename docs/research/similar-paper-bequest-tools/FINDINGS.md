---
topic: similar-paper-bequest-tools
created: 2026-12-25
last_verified: 2026-12-25
status: active
depth: quick
anchors: required
related: [static-site-secret-delivery, password-encryption-schemes]
sources:
  - id: origamivault-readme
    url: https://github.com/origamivault/origamivault
    fetched: 2026-12-25
  - id: origamivault-code
    url: https://github.com/origamivault/origamivault/blob/main/encrypt.html
    fetched: 2026-12-25
  - id: rememory-readme
    url: https://github.com/eljojo/rememory
    fetched: 2026-12-25
  - id: rememory-site
    url: https://eljojo.github.io/rememory/
    fetched: 2026-12-25
  - id: rememory-guide
    url: https://github.com/eljojo/rememory/blob/main/docs/guide.md
    fetched: 2026-12-25
  - id: papervault-readme
    url: https://github.com/boazeb/papervault
    fetched: 2026-12-25
  - id: banana-split-readme
    url: https://github.com/paritytech/banana_split
    fetched: 2026-12-25
  - id: paper-age-readme
    url: https://github.com/matiaskorhonen/paper-age
    fetched: 2026-12-25
  - id: binarypaper-play
    url: https://play.google.com/store/apps/details?id=app.binarypaper
    fetched: 2026-12-25
  - id: paperdisk-appstore
    url: https://apps.apple.com/app/id6805853563
    fetched: 2026-12-25
  - id: papercript-fdroid
    url: https://f-droid.org/packages/com.javimetallab.papercript/
    fetched: 2026-12-25
  - id: weexpire
    url: https://www.weexpire.org/
    fetched: 2026-12-25
  - id: seal-summary
    url: https://zeli.app/story/49763311
    fetched: 2026-12-25
  - id: google-target-api
    url: https://support.google.com/googleplay/android-developer/answer/11917020?hl=en
    fetched: 2026-12-25
  - id: apple-improvements
    url: https://developer.apple.com/support/app-store-improvements/
    fetched: 2026-12-25
  - id: apple-renewal
    url: https://developer.apple.com/support/renewal/
    fetched: 2026-12-25
---

# Tools similar to Digital Bequest, and web page versus phone app

## Summary

No tool found combines everything wanted here: a letter on paper that holds the data itself, room for long guided text, and opening on any phone without an installation. OrigamiVault is the closest twin, ReMemory the most mature project for the same purpose. Several paper tools already scan codes with the camera inside a web page, or spread data over many codes in an app. A native app is a poor fit for decades: both stores hide or remove apps that nobody maintains.

## Findings

| Tool | What it is | Difference to Digital Bequest | Source |
|---|---|---|---|
| OrigamiVault | Offline web app, prints an encrypted QR code plus machine-readable text with a tiny decryption script; explicitly for "emergency or death"; made to be forked to GitHub Pages; 281 stars | Meant for one secret such as a master password; no guided topics described | [@origamivault-readme] |
| ReMemory | Encrypts files and splits the key among people; each gets a bundle with an offline recovery page; German available; 1,524 stars, release 0.0.25 of 7 December 2026 | The encrypted data is a digital file, only instructions and key pieces are printed | [@rememory-readme; @rememory-site] |
| PaperVault | Web app and standalone program; vault on paper, key split into cards | 300 characters per vault; several people or cards needed | [@papervault-readme] |
| Banana Split | Self-contained web page, splits the secret over several codes, passphrase by hand on every sheet | Refuses to work unless opened locally and offline; last release 2021 | [@banana-split-readme] |
| PaperAge and Needles | Prints one code in the open age format; Needles is a separate iPhone app that opens it | About 1.9 KiB; no letter or guidance for survivors | [@paper-age-readme] |
| BinaryPaper | Android and Windows app, many codes per page, optional password, redundancy for damaged codes, restoring is free and offline | Survivor must install it; no iPhone version listed; 10+ downloads | [@binarypaper-play] |
| Paper Disk | iPhone, iPad and Mac app, 9 codes per page, up to 128 KB | No password: whoever has all pages can read them | [@paperdisk-appstore] |
| PaperCript | Android app, one card per password, no network permission | F-Droid notes that the source code is no longer available | [@papercript-fdroid] |
| WeExpire | Note in a QR code, revealed if the author does not answer in time | Needs their service; notes expire after 365 days | [@weexpire] |
| Seal | iPhone app, opens envelopes when the author stops checking in | Encrypted data is in Apple's cloud, author must keep checking in (from a summary of the discussion) | [@seal-summary] |

OrigamiVault derives its key with PBKDF2 at 100,000 rounds and uses AES-CBC with 128 bits [@origamivault-code].

ReMemory lets friends recover by dragging a file, typing words or scanning a QR code on the page [@rememory-guide]. OrigamiVault and PaperVault also scan with the camera inside the web page [@origamivault-readme; @papervault-readme].

**App stores over time.** On Google Play, an app that is not updated and falls more than two years behind the newest Android version is not available to new users on newer devices; people who already installed it can still get it [@google-target-api]. Apple contacts developers of apps that were not updated for three years and are hardly ever downloaded, for possible removal [@apple-improvements]. When the Apple developer membership expires, the apps are no longer available for download [@apple-renewal].

## Insights

- Inference: a survivor is always a new user on a newer device, so both store rules hit exactly the person the app is for. A bequest app also has very few downloads by nature, which is Apple's second criterion [@google-target-api; @apple-improvements].
- Inference: the wishes that suggest an app (several codes in any order, offline use after loading, guided questions) can be met by a web page, since existing pages already scan codes themselves [@origamivault-readme; @papervault-readme; @rememory-guide].
- Tools that split the key need several people to act together; a single letter plus one password asks less of a survivor [@rememory-readme; @papervault-readme].

## Strongest objection

ReMemory is actively maintained, works offline, is available in German and independent of its website, so for someone willing to hand digital files to several people it is the safer choice today [@rememory-readme; @rememory-site].

## Discarded approaches

| Approach | Why dropped | Date |
|---|---|---|

## Open questions

- None of the tools was tried out; descriptions come from their own pages and, for OrigamiVault, its code.
- How reliably a web page scans several dense codes from paper on old phones needs a test.

## Timeline

- 2026-12-25 - initial entry
