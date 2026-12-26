# Security report: Digital Bequest

> **This describes the first version of the app, which was replaced on 2026-12-26.** What became of each finding stands in the next section. Everything after it is the report as written on 2026-12-25 and speaks of the first version as "today".

Date: 2026-12-25. Reviewed: the whole repository at commit `f22d993`, its history, its dependencies, the published build and the public GitHub settings. Method: reading, tests on a local copy, research. The live site was not touched. Nothing in the app was changed for this report.

Outside facts and their primary sources are collected in two research entries: [encryption schemes](../password-encryption-schemes/FINDINGS.md) and [delivery through a static page](../static-site-secret-delivery/FINDINGS.md). The most important sources are also linked here. Test results are summarised in [raw/measurements.md](raw/measurements.md).

## State after the new version (2026-12-26)

**If you printed a page before 2026-12-26:** it still opens, but its weak encryption cannot be repaired on paper. Print a new one, then destroy the old paper and the old PDF file, see [Old printouts](#old-printouts).

| # | Finding | State |
|---|---|---|
| 1 | Passwords can be guessed fast | **Fixed for new papers.** PBKDF2-HMAC-SHA256 with 20,000,000 rounds and AES-256-GCM. The app can suggest a random password (about 79 bits); own ones need at least 15 characters. An ordinary password of 15 characters can still be weak. Old papers stay as they are |
| 2 | Printouts that never open | **Fixed.** Both password entries are compared, an empty password is refused, long notes become more codes, and every paper is decrypted once before the PDF is handed out. A bad print is still only noticed by scanning the finished paper |
| 3 | Printouts of 2022 no longer open by scanning | **Fixed.** `?cipher=` and `?c=` both open. Sample papers of every published version are tested automatically |
| 4 | Whoever controls the page gets the password | **Open, and not solvable in the page.** A content security policy now forbids connections to other servers. `master` still has no branch protection. The paper names the genuine address. Authors who host their own copy depend on nobody else's account |
| 5 | The site disappears | **Partly.** Decided against an offline file; the way out is an own copy of the app. The paper does not describe the format, the source code does |
| 6 | Encrypted data goes to GitHub | **Fixed for new papers,** their codes carry it after the `#`. Old papers still send it when scanned |
| 7 | Browser conveniences in the form | **Reduced.** Spell checking and autocomplete are switched off for the notes, and the password fields are marked as a new password |
| 8 | No word about a wrong password | **Fixed.** A wrong password and a damaged code are both reported, and tampering is detected. Old papers can in rare cases still show random signs for a wrong password |
| 9 | Dependencies | **Reduced.** 22 known problems instead of 73, one of them critical, in a development tool and only on Windows. In the shipped code only `dompurify` is affected, which comes with the PDF library and which the app does not use. The PDF library is loaded only for authors. The site is still built by hand, but the commit hook refuses a build that does not match its source |

What was built differs from the [recommended scheme](#recommended-scheme) in these points:

- **20,000,000 rounds instead of 2,000,000.** A Pixel 7 needs about 2.4 seconds, once per letter. Guessing takes ten times as long as in the table of finding 1.
- **Several codes per letter.** Layout of one code: `version (1) | salt (16) | number (1) | count (1) | encrypted text | tag (16)`. All codes share salt and key; the nonce is the number of the code, so it is never used twice with the same key. The first 19 bytes are protected by the tag. The text is compressed before it is encrypted.
- **Unicode NFKC instead of NFC** for the password, and typographic quotes and dashes become plain ones, because phones and Japanese keyboards change them.
- **A suggested password of 16 random letters and digits** instead of five words.

Not checked: real paper with real phones, and how the browsers behave in a private window.

## In short

- **Passwords can be guessed far too fast.** The encryption itself (AES-256) is fine, but the step that turns the password into a key is so fast that one graphics card can try about 5 billion passwords per second. A typical self-chosen password falls in seconds to hours.
- **The likelier disaster is not theft but loss.** Today the app can print a page that nobody will ever open: a typo in the password is not noticed, and with too much text the QR code silently keeps an older text and an older password.
- **Printouts from July to November 2022 no longer open** by scanning. The data is intact; only the link format is no longer recognised. Easy to repair.
- **"Nothing is ever sent to a server" is not true today.** Scanning the code sends the encrypted data (not the password) to GitHub. Easy to repair for new printouts; the ones already on paper will always do it.
- **No encryption protects against a manipulated page.** Whoever controls the site when a survivor types the password can read everything. Only a way to decrypt without the site helps.
- **Recommendation:** a slow, standard key derivation built into every browser, tamper-proof encryption, a password of five random words generated by the app, a mandatory trial decryption before printing, and an offline copy of the decryption page. The QR code does not get bigger.

## Who could attack, and what they achieve today

| Who | What they have | What they achieve today | After the recommended changes |
|---|---|---|---|
| Finder, burglar, curious relative | The paper or a photo of it | Reads the credentials if the password is self-chosen and ordinary. No limit on attempts, no trace | With five random words: practically nothing |
| Host (GitHub), or someone with access to its logs | The encrypted data, from the moment someone scans the code | Same guessing attack, without the paper | Does not receive the data from new codes, as long as it serves the genuine page. Old codes still send it |
| Someone who takes over the site: the GitHub account, the username after a rename, a poisoned dependency in a new build | Control over the page | Reads password and credentials of every survivor who opens a code from then on | Same, unless the survivor uses the offline copy. Harder to get there |
| Someone who swaps the paper or sticks another QR code on it | Access to the envelope | Leads survivors to a fake page and gets the password; together with a copy of the original, everything | Harder: the paper states the genuine address in plain text |
| Someone with access to the creator's computer, cloud storage or printer | The downloaded PDF; with malware, also what is typed | Same as the finder; with malware, everything | PDF: same as the finder. Malware: no protection, as with every password manager |
| Browser vendor | What is typed into the form | Edge sends typed text to Microsoft for spell checking by default, Chrome only with "Enhanced spell check" on ([Microsoft](https://learn.microsoft.com/en-us/legal/microsoft-edge/privacy), [Google](https://support.google.com/chrome/answer/12027911?hl=en)) | Switched off for these fields |
| Nobody: time, typos, a vanished site | - | Survivors are locked out for good | Caught before printing; offline copy |

Mass attacks are unlikely: there is no central store to steal. The realistic attacker is close to the family or controls the site.

## Findings, ranked by real impact

### 1. Critical: passwords can be guessed extremely fast

`src/lib/message-functions.ts:7` turns the password into the key with a few single MD5 computations. This is the old CryptoJS/OpenSSL default. Benchmarks for a practically identical construction show that one RTX 4090 tries [5.3 billion passwords per second](https://gist.github.com/Chick3nman/32e662a5bb63bc4f51b847bb422222fd).

Time to find a password with one such card (calculated; first row: all 10 billion guesses, other rows: on average):

| Password | Today | Recommended scheme |
|---|---|---|
| Ordinary self-chosen one, found within 10 billion guesses | 2 seconds | 26 days |
| 8 random lowercase letters | 20 seconds | 9 months |
| 8 random letters and digits | 6 hours | 780 years |
| 4 random words from a list of 7,776 | 4 days | 13,000 years |
| 5 random words | 85 years | 100 million years |
| 6 random words | 660,000 years | far beyond |

The times shrink in proportion to the number of cards, and cards get faster. The first row is the important one: even the new scheme does not rescue a bad password.

### 2. Critical: the app can produce a printout that can never be opened

- **Typos.** `src/Encode.svelte` asks for the password twice and never compares the entries (tested: download works with two different ones). What counts is the first field, unseen.
- **Too much text.** Beyond roughly 800 characters of credentials, building the QR code fails without any message and the page keeps showing the previous one (tested in the browser). The printout then holds an older text. If the password is changed afterwards, the code still needs the *old* password. `src/components/QrCode.svelte:9` ignores the error.
- **Empty password.** Accepted; the paper is then readable by anyone.
- **Possible mix-up while typing.** Every keystroke starts an encryption, and nothing ensures the last one also finishes last. Not observed, but it becomes real once the key derivation is slow.

### 3. High: printouts from 1 July to 21 November 2022 no longer open by scanning

The published versions of that time printed links with `?cipher=`. Since 21 November 2022 the app only reads `?c=` (`src/App.svelte:7`). Scanning such a paper today shows the "create" page, not the password field (tested). The encrypted data is still good: ciphertexts made with the July 2022 build, including umlauts and emojis in the password, decrypt with today's code. Until this is repaired, replacing `cipher=` by `c=` in the address opens them. Exception: if the creator's address already contained a `?`, for example `?locale=en`, the link has two question marks and needs more repair; the fix has to cover that too.

The test meant to prevent this only checks decryption, not the link. It also does not run at the moment: Jest, which `yarn test` calls, stops with a configuration error on Node 20, 22 and 26 (the tests pass with Bun's runner), and nothing runs it automatically.

### 4. High: whoever controls the page gets the password

This is the basic weakness of every encryption page on the web, [described in 2011](https://gist.github.com/atoponce/e90089cb5a13ef38a7a07f8e64370dab) and [still unsolved](https://blog.cloudflare.com/improving-the-trustworthiness-of-javascript-on-the-web/). For this project it means:

- The GitHub account `janlucaklees` is the master key to all printouts. After a rename, the old name [can be claimed by anyone](https://docs.github.com/en/account-and-profile/concepts/username-changes), and with it every printed address.
- `master` has no branch protection, and a push publishes immediately. Whether the account uses two-factor login could not be seen from here.
- The published build is committed by hand. A rebuild from source gave exactly the same files, so the current one is clean, but nothing checks this.
- All projects under `janlucaklees.github.io` share one browser origin. A hole in one of the others could reach this app. Today little is stored there (only the language), so this matters mainly if the app ever stores more.

Browser techniques against this exist only as prototypes ([Firefox Nightly](https://hacks.mozilla.org/2026/05/trustworthy-javascript-for-the-open-web/)), and none helps a survivor on a new phone.

### 5. High: if the site disappears, survivors depend on an expert

GitHub promises no permanence. Old codes can be decrypted without the site with one standard command (tested), but the paper does not say so and no survivor would know:

```
openssl enc -d -aes-256-cbc -md md5 -base64 -A
```

### 6. Medium: the encrypted data is sent to GitHub

Everything after `?` in an address goes to the server (confirmed in the local server log). GitHub states that it [logs visitors' IP addresses](https://docs.github.com/en/pages/getting-started-with-github-pages/what-is-github-pages); whether it keeps the full address is not documented. Combined with finding 1, that is enough to guess the password. This also applies to the creator's own test scan. The part after `#` [never leaves the browser](https://www.rfc-editor.org/rfc/rfc9110.txt); Bitwarden and PrivateBin use it for that reason. It still ends up in the browser history, and possibly with some scanner apps.

The README sentence "nothing is ever sent to a server" is wrong until this changes.

### 7. Medium: the form leaks through browser conveniences

The credentials field allows cloud spell checking (see the table above), and Firefox stores its content on disk for session restore. The password field does not tell the browser that this is a new password. Two attributes per field fix this. They become mandatory for the password field if the password is shown in plain text, because hidden fields are exempt from spell checking and visible ones are not.

### 8. Medium: survivors are not told when the password is wrong

A wrong password shows nothing at all. About 1 in 256 wrong passwords shows garbage as if it were the answer (measured: 74 of 20,000). For the same reason, tampering is not detected. Someone without the password can change individual characters, but leaves visible garbage next to them, so tampering itself is a minor issue.

Related: a password with umlauts or accents fails if a device enters them in the other of the two Unicode spellings (tested). Phones and computers normally use the same one, so this is rare, but the survivor would only see an empty field.

### 9. Low: dependencies

`bun audit` reports 73 known problems, 4 of them critical. Nearly all are in development tools that never reach users. In the shipped code they concern `dompurify`, `i18next` and `i18next-http-backend`, in functions this app does not use with foreign input. No third-party requests were seen, neither when opening the page nor when creating the PDF.

One deserves prompt attention for the development machine: the installed Vite 8.0.16 has a [critical hole](https://github.com/advisories/GHSA-p4f5-76q4-ffq7) when the development server is reachable from the network, which `package.json` and `docker-compose.yml` set up. Fixed in 8.1.7.

The PDF libraries make up a large part of the page and are also loaded for survivors, who do not need them. Less code on the decryption page means less that can break or be poisoned.

Measures: install strictly from the lock file, update the shipped libraries before each release, and let an automatic build publish the site instead of a manually committed one. The build pipeline then has to be trusted as well, so its external steps should be pinned to exact versions.

## How password managers solve it

| Product | Password to key | Protection against tampering | Second secret |
|---|---|---|---|
| [KeePass](https://keepass.info/help/kb/kdbx_4.html) (current file format) | Argon2d, 64 MB memory; the user can tune it to one second | Yes | Optional key file |
| KeePassXC | Argon2d, 64 MB, tuned to one second | Yes | Optional key file |
| [Bitwarden](https://bitwarden.com/help/kdf-algorithms/) | PBKDF2, 600,000 rounds; Argon2id optional | [Yes](https://bitwarden.com/help/what-encryption-is-used/) | no |
| [1Password](https://agilebits.github.io/security-design/deepKeys.html) | PBKDF2, 650,000 rounds | [Yes](https://agilebits.github.io/security-design/secureItems.html), the same AES-256-GCM as recommended below | Random key stored on the devices |
| [age](https://github.com/C2SP/C2SP/blob/main/age.md) (file encryption) | scrypt, about one second | Yes | no |

What carries over:

- **Make every guess expensive** (about a second on a normal device). Fits.
- **Detect wrong passwords and tampering reliably.** Fits, costs 16 bytes.
- **A second secret** besides the password. Does not fit well: it would be one more thing for survivors to lose. Paper and password are already two parts.
- **Raise the settings over the years.** Impossible on paper. So the starting values must be generous.

## Recommended scheme

| Part | Choice | Why |
|---|---|---|
| Password to key | PBKDF2-HMAC-SHA256, 2,000,000 rounds | Built into every browser and practically every programming language. More than three times the [OWASP minimum of 600,000](https://cheatsheetseries.owasp.org/cheatsheets/Password_Storage_Cheat_Sheet.html) |
| Salt | 16 random bytes, new for every encryption | [NIST SP 800-132](https://nvlpubs.nist.gov/nistpubs/Legacy/SP/nistspecialpublication800-132.pdf) asks for 128 bits |
| Encryption | AES-256-GCM, 16-byte tag, fixed zero nonce | Detects wrong passwords and tampering. The fixed nonce is safe because each key is used once; [age does the same](https://github.com/C2SP/C2SP/blob/main/age.md) |
| Version | 1 byte, protected by the tag | Fixes all parameters, so future versions can change them while this one stays readable |
| Password text | Unicode NFC, spaces at the ends removed, multiple spaces reduced to one, then UTF-8; the same when encrypting and decrypting | The same password typed on different devices gives the same key. Part of the format, so it has to be in the description on the paper |
| Link | `#` plus Base64url | Not sent to the server; no `%2B` expansion |

Layout: `version (1) | salt (16) | encrypted text | tag (16)`.

**Size.** 33 extra bytes, against 17 to 32 today. The more compact link makes up for it (measured, highest error correction):

| Credentials | QR size today | QR size recommended |
|---|---|---|
| 50 characters | version 13 | version 13 |
| 200 characters | version 20 | version 20 |
| 400 characters | version 29 | version 28 |
| 800 characters | version 40 (the maximum) | version 39 |

Compression, if the storage thread adds it, has to happen before encryption.

**Speed.** 0.2 to 0.3 seconds on the test laptop. **Not measured on an old phone**, and no trustworthy published figure was found. The number of rounds should be fixed only after a test on the oldest phone available: up to about five seconds is acceptable for something done once. Encryption and decryption then run on a button press instead of with every keystroke, and only the newest result may be used.

**Decades.** NIST's [2026 transition report](https://nvlpubs.nist.gov/nistpubs/ir/2026/NIST.IR.8547.pdf) leaves AES in place, also with quantum computers in mind. The part that ages is the password step: from one graphics card generation to the next, guessing PBKDF2 became about 26% faster, against 9% for scrypt, which like Argon2 needs a lot of memory. That is the price of this choice. Five random words leave enough margin to pay it, an ordinary password does not. The format is simple enough to describe on the paper and to rebuild in a few lines in any language.

### Rejected alternatives

| Alternative | Why not |
|---|---|
| Argon2id, from the family KeePass uses | The strongest option: about 2.6 times harder to guess than the recommendation at 64 MB on today's cards, and it ages better. No browser found that has it built in, so the app would have to ship it, usually as WebAssembly, which [reportedly fails on iPhones in Lockdown Mode](https://bugs.webkit.org/show_bug.cgi?id=273824). One additional random word is worth 7,776 times, not 2.6 times. Remains a sound second choice |
| PBKDF2 with 600,000 rounds | Today's minimum, but the paper has to last for decades |
| Argon2id with little memory, to suit old phones | Loses most of its advantage while keeping the drawbacks |
| scrypt | Same problem as Argon2id: not built in |
| XChaCha20-Poly1305 | Not built in, no benefit here |
| AES-CBC plus separate check (HMAC) | Equally safe if done right, but assembled by hand |
| The complete `age` format | Good existing tools, but needs a bundled library and considerably more space on the QR code |
| Splitting the secret among several people | More for survivors to find and to get wrong |

## The password

1. **The app generates it:** five random words from a [German](https://codeberg.org/fossarchive/wordlists-de) or [English](https://www.eff.org/deeplinks/2016/07/new-wordlists-random-passphrases) list of 7,776 words. EFF recommends six; with the slow key derivation five leave ample margin and are easier to type on a phone.
2. **An own password stays possible,** but not empty, not on a list of common passwords, and at least 15 characters ([NIST SP 800-63B-4](https://pages.nist.gov/800-63-4/sp800-63b.html)), with an honest note. Strength meters are not reliable enough: people's own four-word phrases [probably give less than 30 bits](https://jbonneau.com/doc/BS12-USEC-passphrase_linguistics.pdf).
3. **Shown in plain text while creating,** instead of two hidden fields.
4. **Trial decryption before the download:** the app reads its own finished QR code and decrypts it with the password typed once more. This catches typos, overlong text and mix-ups together. It does not catch a bad print, so the last step is to scan the finished paper with a phone. Whether large codes scan reliably from paper was not tested here.
5. **Forgiving entry for survivors:** if the password fails as typed, try it in lowercase too, because phones capitalise the first letter. A wrong password then takes twice as long. Old codes always get the password exactly as typed first, then the two Unicode spellings.
6. **The way to the survivors:** never on the same paper and never in the same envelope. Good places: with a second person or with the notary. The README currently suggests keeping the paper with the will *and* sharing the password in the will; followed literally, both lie together. That has to be corrected. The paper should say *where* the password is, not what it is. The app can offer a second page for the password, to be written by hand.

## If the site is changed or disappears

- **Offline copy:** one self-contained HTML file that decrypts old and new codes without the internet, offered for download next to the PDF and kept on a USB stick with the paper or with the password. A local test file with the recommended scheme worked in Chromium and Firefox on the desktop; iPhone and Android need testing.
- **On the paper:** the genuine address in plain text, what the page is, where the password is, and one line with the technical format so that any IT person can decrypt it without the site.
- **The account:** two-factor login, never rename it, protect `master`, and name a [successor at GitHub](https://docs.github.com/en/site-policy/other-site-policies/github-deceased-user-policy).
- **GitHub's own advice** is not to use Pages for ["sensitive transactions like sending passwords"](https://docs.github.com/en/pages/getting-started-with-github-pages/github-pages-limits). The app sends no password, but the sentence shows that GitHub does not see Pages as a high-security service. Another host would have the same basic weakness.
- **An own domain** makes the address independent of GitHub, but it has to be paid for every year, and a lapsed domain falls into strangers' hands. That is the worse risk for something meant to outlive its owner.
- **In the page:** a content security policy that forbids connections to other servers, and a decryption page without the PDF libraries.

## Old printouts

- **They stay readable.** The old decryption code stays in the app for reading only. Tests should cover complete links, `?cipher=` and `?c=`, not just the encrypted text.
- **Should people print new ones? Yes,** unless the password was long and random. The old paper and the downloaded PDF have to be destroyed: a new printout does not make the old one safer.
- **Change the credentials themselves** if the password was ordinary and the old code was ever scanned (test scans included), the PDF was in cloud storage, or someone could have photographed the paper. In those cases copies exist that nobody can recall.
- **Own copies of the app** (the README recommends them) and their printouts get none of the repairs unless their owners update. GitHub lists no forks at the moment.
- **There is no way to notify anyone,** because the app knows no users. What remains is the README and a note in the app when an old code is opened.

## Decisions

| ID | Question | Recommendation |
|---|---|---|
| D60 | Which key derivation: built into the browser (PBKDF2) or from the family KeePass uses (Argon2id)? | Built in, with the number of rounds set after a test on an old phone |
| D61 | Does the app generate the password? | Yes, five words by default; own passwords allowed with a minimum length |
| D62 | Offline decryption file, plus instructions on the paper? | Yes, both |
| D63 | Stay on the GitHub address or use an own domain? | Stay, and secure the account |
| D64 | Tell people publicly to renew old printouts? | Yes, in the README and when an old code is opened, together with the release of the new version |
| D65 | `docs/` is the published website: every build, and so every commit through the commit hook, deletes other files there, and merged reports would be public on the site. Where do documents live? | Let GitHub build and publish the site itself; `docs/` is then free for documents |
| D66 | When does this report become public? The repository is public, so every push publishes it | Together with the repaired version. Until then it stays local |

Not up for decision because the promise already covers them: repairing the 2022 links, reporting overlong text, comparing passwords, moving the data of new codes out of the server request, and getting the tests to run.

### What was decided

- **D60:** built into the browser, with 20,000,000 rounds.
- **D61:** the app suggests a password, own ones have a minimum length.
- **D62:** no offline file. Non-technical survivors cannot be expected to have a USB stick or the author's computer.
- **D63:** every author can host an own copy, so there is no single address that everything depends on.
- **D64:** old printouts should be renewed. The README says so.
- **D65:** `docs/` stays the published site. The build no longer deletes other files there.
- **D66:** published together with the new version.
- **D67:** a web page, not a phone app. Background: [similar tools](../similar-paper-bequest-tools/FINDINGS.md).
