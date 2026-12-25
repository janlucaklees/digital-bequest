# Measurements, 2026-12-25

Laptop: AMD Ryzen 7 7840U, Linux. App at commit `f22d993`, served locally only.

| Test | Result |
|---|---|
| Current scheme, wrong passwords giving non-empty output | 74 of 20,000 (1 in 270; theory 1 in 256) |
| Current scheme, one bit changed in the ciphertext | One block garbled, one character changed in the next, no error |
| Current scheme, empty password | Encrypts and decrypts |
| Golden ciphertext with `openssl enc -d -aes-256-cbc -md md5` | Decrypts |
| Ciphertexts from the July 2022 build (`bf33dce`), three cases with umlauts, emojis and symbols | All decrypt with today's code |
| Same, password typed in decomposed Unicode (NFD) | Both passwords with umlauts or accents fail |
| Password and repetition differ | Download button stays active |
| Credentials 840, then 1,200 characters, then other password | QR code identical in all three states; error only in the console |
| Largest credentials that fit, level H | 815 to 844 ASCII characters today (varies with the random data), about 885 with the recommended format |
| `?c=` link | Full query string appears in the local server's log |
| `?cipher=` link | Shows the "create" page |
| Requests to other hosts, opening and PDF creation | None |
| Rebuild from source compared with committed `docs/` | Identical |
| File placed in `docs/research/`, then build | Deleted by the build |
| Guessing speed, current scheme, one CPU core, unoptimised code | 0.88 million/s |
| PBKDF2-SHA256, 600,000 / 1,000,000 / 2,000,000 rounds | 70 / 117 / 176 ms |
| Argon2id 64 MiB, t=3, p=1, native / pure JavaScript | 156 / 1,547 ms |
| Recommended scheme (2,000,000 rounds) from a local HTML file, encrypt and decrypt | Works: Chromium 219 ms, Firefox 312 ms |
| Recommended format: 3,000 wrong passwords and one tampered text | None accepted |

Link format of each published build: `?cipher=` in `08a876c`, `063cfcd`, `bf33dce`, `2da5aa3`, `ee70295`; `?c=` from `96a1474` (21 November 2022) on.

| Repository check | Result |
|---|---|
| `bun audit` | 73 known problems: 4 critical, 34 high, 24 moderate, 11 low |
| Jest | Configuration error on Node 20.18.1, 22.12.0 and 26.15.1 |
| `bun test src` | 3 of 3 pass |
| Branch protection on `master` | None |
| Forks | 0 |

QR version at level H, today / recommended: 50 characters 13 / 13, 200 characters 20 / 20, 400 characters 29 / 28, 800 characters 40 / 39. Can vary by one version with the random data.
