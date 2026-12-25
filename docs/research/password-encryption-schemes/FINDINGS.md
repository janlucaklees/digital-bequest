---
topic: password-encryption-schemes
created: 2026-12-25
last_verified: 2026-12-25
status: active
depth: deep
anchors: required
related: [static-site-secret-delivery]
sources:
  - id: keepass-argon2-source
    url: "https://raw.githubusercontent.com/dlech/KeePass2.x/VS2022/KeePassLib/Cryptography/KeyDerivation/Argon2Kdf.cs (mirror of KeePass source)"
    fetched: 2026-12-25
  - id: keepass-kdbx4
    url: "https://keepass.info/help/kb/kdbx_4.html"
    fetched: 2026-12-25
  - id: keepass-security
    url: "https://keepass.info/help/base/security.html"
    fetched: 2026-12-25
  - id: keepassxc-source
    url: "https://github.com/keepassxreboot/keepassxc/tree/develop/src (crypto/kdf/Argon2Kdf.h, crypto/kdf/Kdf.h, gui/dbsettings/DatabaseSettingsWidgetEncryption.cpp)"
    fetched: 2026-12-25
  - id: bitwarden-kdf
    url: "https://bitwarden.com/help/kdf-algorithms/"
    fetched: 2026-12-25
  - id: bitwarden-encryption
    url: https://bitwarden.com/help/what-encryption-is-used/
    fetched: 2026-12-25
  - id: 1password-secure-items
    url: https://agilebits.github.io/security-design/secureItems.html
    fetched: 2026-12-25
  - id: 1password-security-design
    url: "https://agilebits.github.io/security-design/deepKeys.html"
    fetched: 2026-12-25
  - id: age-spec
    url: "https://raw.githubusercontent.com/C2SP/C2SP/main/age.md"
    fetched: 2026-12-25
  - id: age-scrypt-source
    url: "https://raw.githubusercontent.com/FiloSottile/age/main/scrypt.go"
    fetched: 2026-12-25
  - id: rfc9106
    url: "https://www.rfc-editor.org/rfc/rfc9106.txt"
    fetched: 2026-12-25
  - id: rfc5116
    url: "https://www.rfc-editor.org/rfc/rfc5116.txt"
    fetched: 2026-12-25
  - id: owasp-password-storage
    url: "https://raw.githubusercontent.com/OWASP/CheatSheetSeries/master/cheatsheets/Password_Storage_Cheat_Sheet.md"
    fetched: 2026-12-25
  - id: nist-sp800-63b-4
    url: "https://pages.nist.gov/800-63-4/sp800-63b.html"
    fetched: 2026-12-25
  - id: nist-sp800-132
    url: "https://nvlpubs.nist.gov/nistpubs/Legacy/SP/nistspecialpublication800-132.pdf"
    fetched: 2026-12-25
  - id: nist-800-132-revision
    url: "https://csrc.nist.gov/news/2023/decision-to-revise-nist-sp-800-132"
    fetched: 2026-12-25
  - id: nist-sp800-38d
    url: "https://nvlpubs.nist.gov/nistpubs/Legacy/SP/nistspecialpublication800-38d.pdf"
    fetched: 2026-12-25
  - id: nist-ir-8547
    url: "https://nvlpubs.nist.gov/nistpubs/ir/2026/NIST.IR.8547.pdf"
    fetched: 2026-12-25
  - id: wicg-modern-algos
    url: "https://wicg.github.io/webcrypto-modern-algos/"
    fetched: 2026-12-25
  - id: w3c-webcrypto
    url: "https://w3c.github.io/webcrypto/"
    fetched: 2026-12-25
  - id: chromestatus-webcrypto
    url: "https://chromestatus.com/feature/5198951632470016 (read through its API)"
    fetched: 2026-12-25
  - id: chrome-155-beta
    url: "https://developer.chrome.com/blog/chrome-155-beta"
    fetched: 2026-12-25
  - id: webkit-position-641
    url: "https://github.com/WebKit/standards-positions/issues/641"
    fetched: 2026-12-25
  - id: mozilla-position-1282
    url: "https://github.com/mozilla/standards-positions/issues/1282"
    fetched: 2026-12-25
  - id: mozilla-bug-1310762
    url: "https://bugzilla.mozilla.org/show_bug.cgi?id=1310762"
    fetched: 2026-12-25
  - id: mdn-browser-compat
    url: "https://github.com/mdn/browser-compat-data (api/SubtleCrypto.json, webassembly/api.json)"
    fetched: 2026-12-25
  - id: hash-wasm-npm
    url: "https://registry.npmjs.org/hash-wasm (README and jsDelivr file also read)"
    fetched: 2026-12-25
  - id: noble-hashes
    url: "https://github.com/paulmillr/noble-hashes (README; release date from npm)"
    fetched: 2026-12-25
  - id: libsodium-js-npm
    url: "https://registry.npmjs.org/libsodium-wrappers-sumo (size from jsDelivr libsodium-sumo 0.7.15)"
    fetched: 2026-12-25
  - id: argon2-browser-npm
    url: "https://registry.npmjs.org/argon2-browser (size from jsDelivr)"
    fetched: 2026-12-25
  - id: byteguard-argon2
    url: "https://bytelink.online/en/blog/argon2id-tuning-in-practice/"
    fetched: 2026-12-25
  - id: mycarlos-pr39
    url: "https://github.com/carlos-emr/mycarlos/pull/39"
    fetched: 2026-12-25
  - id: privlab-kdf
    url: "https://topriv.com/lab/key-derivation"
    fetched: 2026-12-25
  - id: webkit-bug-277601
    url: "https://bugs.webkit.org/show_bug.cgi?id=277601"
    fetched: 2026-12-25
  - id: webkit-bug-269777
    url: "https://bugs.webkit.org/show_bug.cgi?id=269777"
    fetched: 2026-12-25
  - id: webkit-bug-273824
    url: "https://bugs.webkit.org/show_bug.cgi?id=273824"
    fetched: 2026-12-25
  - id: apple-lockdown
    url: "https://support.apple.com/en-us/105120"
    fetched: 2026-12-25
  - id: xchacha-draft
    url: "https://www.ietf.org/archive/id/draft-irtf-cfrg-xchacha-03.txt"
    fetched: 2026-12-25
  - id: partitioning-oracle-paper
    url: "https://eprint.iacr.org/2020/1491 (abstract only)"
    fetched: 2026-12-25
  - id: digital-bequest-code
    url: "src/lib/message-functions.ts in the project worktree"
    fetched: 2026-12-25
  - id: hashcat-4090
    url: "https://gist.github.com/Chick3nman/32e662a5bb63bc4f51b847bb422222fd"
    fetched: 2026-12-25
  - id: hashcat-5090
    url: "https://gist.github.com/Chick3nman/09bac0775e6393468c2925c1e1363d5c"
    fetched: 2026-12-25
  - id: hashcat-22500-source
    url: "https://raw.githubusercontent.com/hashcat/hashcat/master/OpenCL/m22500_a0-pure.cl"
    fetched: 2026-12-25
  - id: hashcat-7-notes
    url: "https://raw.githubusercontent.com/hashcat/hashcat/master/docs/releases_notes_v7.0.0.md"
    fetched: 2026-12-25
  - id: hashcat-7-1
    url: "https://hashcat.net/forum/printthread.php?tid=13353"
    fetched: 2026-12-25
  - id: l40s-hashcat-gist
    url: "https://gist.github.com/mimi89999/c4230180104de3de4c441953fee22ea3"
    fetched: 2026-12-25
  - id: specops-argon2
    url: "https://specopssoft.com/blog/does-argon2-mean-password-uncrackable/ (HTTP 403; figure from search excerpts only)"
    fetched: 2026-12-25
  - id: valsorda-128-bits
    url: "https://words.filippo.io/128-bits/"
    fetched: 2026-12-25
  - id: staticrypt-readme
    url: "https://raw.githubusercontent.com/robinmoisson/staticrypt/main/README.md"
    fetched: 2026-12-25
---

# Password-based encryption for a browser app that prints to paper

## Summary
- The current scheme is effectively unprotected against guessing. An RTX 4090 tests about 5.3 billion passwords/s against hashcat's near-identical MD5+AES-256-CBC mode, versus about 14,800/s for PBKDF2-SHA256 at 600,000 iterations and 1,703/s for Argon2id at 64 MiB, t=3.
- No mainstream browser was found to ship native Argon2id. Chrome's WebCrypto update leaves it out, WebKit has "reservations", and Firefox says "not soon". PBKDF2 and AES-GCM are native everywhere since Safari 11.
- Best fit (judgement): native PBKDF2-HMAC-SHA256 with well over 600,000 iterations, AES-256-GCM, a 16-byte random salt, no stored nonce, a 16-byte tag and one version byte. That is 33 bytes of overhead, against 17 to 32 today.
- The serious alternative is Argon2id (64 MiB, t=3) from a bundled library. It is about 8.7x (3 bits) harder to crack than PBKDF2 at 600,000, but relies on WebAssembly or slow pure JavaScript.
- Password strength matters more than either choice: one extra random Diceware word adds about 13 bits.
- AES-256 is not the long-term weak point. NIST's final 2026 post-quantum transition report leaves AES in place.

## Findings

**1. How password managers and age do it today**

| Product | KDF and defaults | Encryption / integrity | Source |
|---|---|---|---|
| KeePass (KDBX 4) | Argon2d in code defaults: 2 iterations, 64 MB, parallelism 2; a "1 Second Delay" button tunes the count | HMAC-SHA-256 over header and ciphertext blocks is part of KDBX 4; ChaCha20 selectable | [@keepass-argon2-source; @keepass-kdbx4; @keepass-security] |
| KeePassXC (develop) | New databases: Argon2d, 64 MiB (1<<16 KiB), parallelism up to 4, base rounds 10, then auto-benchmarked to 1000 ms | AES-256 by default | [@keepassxc-source] |
| Bitwarden | PBKDF2-SHA256 600,000 (default). Argon2id option: memory 32, iterations 6, parallelism 4 | AES-256-CBC with HMAC-SHA256 | [@bitwarden-kdf; @bitwarden-encryption] |
| 1Password | PBKDF2-HMAC-SHA256, 650,000 iterations, combined with a device-held Secret Key | AES-256-GCM | [@1password-security-design; @1password-secure-items] |
| age (passphrase) | scrypt N=2^18, r=8, p=1, 16-byte salt; "1s on a modern machine"; decryption accepts up to 2^22 by default | ChaCha20-Poly1305 with an all-zero 12-byte nonce wraps the file key | [@age-spec; @age-scrypt-source] |

Bitwarden's current English page says 32/6/4, while search excerpts of older Bitwarden material still show 64 MiB/3/4, so older articles are out of date [@bitwarden-kdf]. Bitwarden's 2026.2.1 release raised its minimum PBKDF2 count to 600,000 [@bitwarden-kdf].

1Password estimates that 2^32 guesses against 650,000 PBKDF2 iterations cost an optimized attacker about 30 to 40 US dollars [@1password-security-design]. Its Secret Key means an attacker with only the ciphertext cannot brute-force the password alone [@1password-security-design]. A paper QR code has no such second secret unless one is stored separately (inference) [@1password-security-design].

**2. Recommended parameters**

| Authority | Recommendation | Source |
|---|---|---|
| RFC 9106, first option | Argon2id, t=1, p=4, m=2^21 KiB (2 GiB), 128-bit salt, 256-bit tag | [@rfc9106] |
| RFC 9106, second option (less memory) | Argon2id, t=3, p=4, m=2^16 KiB (64 MiB), 128-bit salt, 256-bit tag | [@rfc9106] |
| OWASP Argon2id | Minimum 19 MiB, t=2, p=1; listed alternatives: 46 MiB/t=1, 12 MiB/t=3, 9 MiB/t=4, 7 MiB/t=5 | [@owasp-password-storage] |
| OWASP scrypt | N=2^17 (128 MiB), r=8, p=1; alternatives down to 2^13 with p=10 | [@owasp-password-storage] |
| OWASP PBKDF2-HMAC-SHA256 | 600,000 iterations; the choice where FIPS-140 is required | [@owasp-password-storage] |
| NIST SP 800-63B-4 (login verifiers) | Salt at least 32 bits | [@nist-sp800-63b-4] |
| NIST SP 800-132 (2010, storage keys) | Random salt part at least 128 bits; minimum 1,000 iterations; 10,000,000 "may be appropriate" for critical keys | [@nist-sp800-132] |

- **Salt length:** RFC 9106 calls 128 bits sufficient for all applications and allows 64 bits "in the case of space constraints" [@rfc9106]. SP 800-132 is the NIST text that fits this use, because it covers keys for stored data, and it requires 128 bits [@nist-sp800-132].
- **SP 800-132 status:** NIST decided in 2023 to revise it, adding a memory-hard function. Its page says draft preparation "has not yet started", and I found no 2026 draft [@nist-800-132-revision].

**3. Browser availability and phones**

#### Native Argon2id

- The WICG "Modern Algorithms" document includes Argon2. It is a Draft Community Group Report dated 21 December 2026 and not a W3C Standard [@wicg-modern-algos].
- Chrome's entry, listed for milestone 155, covers ML-KEM, ML-DSA, ChaCha20-Poly1305 and X-Wing, and not Argon2 [@chromestatus-webcrypto; @chrome-155-beta].
- WebKit's position is neutral, with "reservations about including Argon2" over memory use. In the same thread the developer identified as doing the Firefox work wrote "Maybe at some point we will add Argon2, but not soon" [@webkit-position-641].
- Mozilla's position is neutral, and its Argon2 implementation bug is still NEW [@mozilla-position-1282; @mozilla-bug-1310762].

#### What is native

- WebCrypto dates from Chrome 37, Firefox 34 and Safari 11, and needs a secure context in current browsers [@mdn-browser-compat].
- WebAssembly dates from Chrome 57, Firefox 52 and Safari 11 [@mdn-browser-compat]. On iPhones the oldest usable version is therefore the same for both routes (inference) [@mdn-browser-compat].

#### Libraries (file sizes measured from the published packages)

| Library | Size | Maintenance and audit | Source |
|---|---|---|---|
| hash-wasm (Argon2 file, 4.12.0) | 29.5 kB, 11.6 kB gzipped | 4.13.0 released 2026-11-07; no audit found | [@hash-wasm-npm] |
| @noble/hashes (pure JS, no WASM) | Argon2 size not measured | 2.5.1 released 2026-12-18; Cure53 audited version 1.0.0 (Jan 2022). README: "Argon2 can't be fast in JS" and suggests scrypt | [@noble-hashes] |
| libsodium.js (sumo build, 0.7.15) | 960 kB, 318 kB gzipped | wrapper 0.9.0 released 2026-12-22; audit status not checked | [@libsodium-js-npm] |
| argon2-browser | 45.9 kB, 20.2 kB gzipped | last release 1.18.0, June 2021 | [@argon2-browser-npm] |

*Phone timings for Argon2id, 64 MiB, t=3.* These are native apps, not browsers. Each figure comes from one developer, so treat them as indicative [@byteguard-argon2; @mycarlos-pr39].
- iPhone 15 Pro 180 ms, iPhone 12 290 ms, iPhone XS 410 ms [@byteguard-argon2].
- One unnamed Android device: median 815 ms with 4 lanes [@mycarlos-pr39].
- A browser study claims roughly 150 ms on phones at reduced settings (mobile median 32 MB, t=2). Its cracking figures contradict hashcat's, so I do not rely on it [@privlab-kdf; @hashcat-7-notes].

*PBKDF2 timing.* On an M1 MacBook, 8,388,608 iterations took 1,287 ms in Safari and 827 ms in Chrome [@webkit-bug-277601]. That scales to about 92 ms and 59 ms for 600,000 (calculated) [@webkit-bug-277601]. I found no phone measurement.

#### Memory limits

- Bitwarden warns that Argon2id above 64 MiB triggers a dialogue on every iOS autofill [@bitwarden-kdf]. That concerns its autofill and share extensions, not Safari pages (inference) [@bitwarden-kdf].
- A WebKit bug reports about 1 GB available to WebAssembly on first load, about 300 to 500 MB after a reload, and once only 28 MB on an iPhone Xs [@webkit-bug-269777].
- So 64 MiB normally fits, while RFC 9106's 2 GiB option does not (inference) [@webkit-bug-269777; @rfc9106].

*Lockdown Mode.* Apple says only that "certain complex web technologies are blocked" [@apple-lockdown]. A WebKit bug, still open, reports that since iOS 17.4 WebAssembly fails in Lockdown Mode even with a site exception, and names Bitwarden as affected [@webkit-bug-273824].

**4. Authenticated encryption**

| Scheme | Overhead with 16-byte salt | Native in WebCrypto | Source |
|---|---|---|---|
| Today: "Salted__" + 8-byte salt + CBC padding | 8+8+(1 to 16) = 17 to 32 bytes, no integrity check | AES-CBC yes, MD5 no (bundled) | [@digital-bequest-code] |
| AES-256-GCM, nonce not stored | 16+16 = 32 | yes | [@w3c-webcrypto; @nist-sp800-38d] |
| AES-256-GCM, random 12-byte nonce stored | 16+12+16 = 44 | yes | [@w3c-webcrypto; @nist-sp800-38d] |
| XChaCha20-Poly1305, 24-byte nonce stored | 16+24+16 = 56 | no; Chrome's addition is plain ChaCha20-Poly1305 | [@xchacha-draft; @chromestatus-webcrypto] |
| AES-CTR + HMAC-SHA256, counter not stored | 16+16 (truncated) = 32, or 48 with the full tag | yes, but combined by hand | [@w3c-webcrypto] |

- **Shorter options:** an 8-byte salt saves 8 bytes and is allowed by RFC 9106 but falls short of SP 800-132 [@rfc9106; @nist-sp800-132]. GCM tags of 96 to 128 bits are for general use, while 64 and 32 bits are restricted to special cases [@nist-sp800-38d].
- **Fixed nonce:** it is safe if the key is used once. NIST's rule is that the same IV *and* key must not repeat on different inputs, with probability at most 2^-32 [@nist-sp800-38d]. RFC 5116 says many nonce problems "can be avoided by changing a key" [@rfc5116]. age does exactly this: scrypt with a new 16-byte salt per file, then a nonce of twelve zero bytes [@age-spec].
- **Condition:** every encryption, including every live-preview refresh, needs a fresh random salt (inference) [@age-spec; @nist-sp800-38d]. Deriving the nonce from the KDF output is equivalent and also costs no bytes (inference) [@nist-sp800-38d].
- **Key commitment:** GCM and ChaCha20-Poly1305 do not commit to one key. Partitioning-oracle attacks use that to recover passwords, but they need a party that repeatedly reports whether attacker-made ciphertexts decrypt [@partitioning-oracle-paper]. age mitigates this by checking the body length first [@age-spec].
- **Relevance here:** with one person decrypting one printed code offline, no such oracle exists, so it does not matter in practice (inference) [@partitioning-oracle-paper].

**5. Cracking speeds**

Per single GPU. Rows marked "calculated" are scaled from hashcat's 999-iteration benchmark [@hashcat-4090; @hashcat-5090].

| Target | RTX 4090 | RTX 5090 | Source |
|---|---|---|---|
| Raw MD5 | 164.1 GH/s | 220.6 GH/s | [@hashcat-4090; @hashcat-5090] |
| Mode 22500 (MultiBit .key: MD5 key derivation + AES-256-CBC) | 5,307.6 MH/s | 6,959.8 MH/s | [@hashcat-4090; @hashcat-5090] |
| PBKDF2-HMAC-SHA256, 999 iterations | 8,865.7 kH/s | 11,157.2 kH/s | [@hashcat-4090; @hashcat-5090] |
| PBKDF2-HMAC-SHA256, 600,000 (calculated) | about 14,800 H/s | about 18,600 H/s | [@hashcat-4090; @hashcat-5090] |
| KeePass AES-KDF, 24,569 rounds (mode 13400) | 329.8 kH/s | 451.1 kH/s | [@hashcat-4090; @hashcat-5090] |
| scrypt, N=16384 | 7,126 H/s | 7,760 H/s | [@hashcat-4090; @hashcat-5090] |
| Argon2id, m=65536, t=3, p=1 (mode 34000) | 1,703 H/s | none found | [@hashcat-7-notes] |

- **Closeness of mode 22500:** its kernel computes MD5(password+salt) three times, chained into key and IV, with an 8-byte salt and AES-256-CBC. That is the app's derivation [@hashcat-22500-source; @digital-bequest-code].
- **Cross-check on an NVIDIA L40S:** measured speeds were 14,285 H/s for PBKDF2 at 600,000, 7,066 H/s for Argon2id at 19 MiB/t=2, 2,600 H/s at 32 MiB/t=3, and 1,256 H/s at 64 MiB/t=3/p=4 [@l40s-hashcat-gist].
- **KeePass with Argon2:** hashcat added KDBX 4 support in 7.1.0 [@hashcat-7-1]. I found no published speed. The L40S reached 1,256 H/s on raw Argon2d at 64 MiB/t=3/p=4 [@l40s-hashcat-gist].
- **Conflicting result:** Specops reported about 490 Argon2id H/s on eight RTX 5090s. Its page blocked access and I could not find its parameters, so it is not comparable [@specops-argon2].

Average time to find a random password on one RTX 4090 (calculated from [@hashcat-4090; @hashcat-7-notes]):

| Password | Today | PBKDF2 600,000 | Argon2id 64 MiB/t=3 | Source |
|---|---|---|---|---|
| 40 bits | about 1.7 minutes | about 1.2 years | about 10 years | [@hashcat-4090; @hashcat-7-notes] |
| 4 Diceware words (51.7 bits) | about 4 days | about 3,900 years | about 34,000 years | [@hashcat-4090; @hashcat-7-notes] |

**6. Longevity**
- **AES:** NIST IR 8547 (final, October 2026) says symmetric standards are "significantly less vulnerable" to known quantum attacks. Primitives with at least 128 bits of classical security are believed to meet at least Category 1, and AES-256 is Category 5 [@nist-ir-8547].
- **Grover:** the attack parallelizes poorly, so even AES-128 is considered safe [@valsorda-128-bits].
- **Native route:** PBKDF2 and AES-GCM need no shipped crypto code, but WebCrypto works only on HTTPS or localhost. StatiCrypt documents the same limit [@mdn-browser-compat; @staticrypt-readme].
- **Bundled route:** the library is served with the page, so it lasts as long as the page does (inference) [@hash-wasm-npm]. It still depends on WebAssembly being enabled, unless it is pure JavaScript [@webkit-bug-273824; @noble-hashes].

**Verdict (judgement).** Use native PBKDF2-HMAC-SHA256 and AES-256-GCM as described in the Summary. Set the iteration count as high as an old phone tolerates. 2,000,000 is a reasonable starting point but needs testing on real phones [@owasp-password-storage; @webkit-bug-277601]. Tie the version byte to fixed parameters so they can change later while old codes stay readable. Choose Argon2id instead only if the extra 3 bits outweigh the WebAssembly dependency [@hashcat-7-notes; @webkit-bug-273824].

## Insights
- Changing the KDF is the main gain. PBKDF2 at 600,000 cuts guessing about 360,000x (18 bits) against today, and moving on to Argon2id adds only about 8.7x (3 bits) [@hashcat-4090; @hashcat-7-notes].
- Low-memory Argon2id loses most of its advantage. On the same L40S, OWASP's 19 MiB minimum is only about 2x harder than PBKDF2 at 600,000, while 64 MiB/t=3/p=4 is about 11x harder. Going below 64 MiB to suit phones removes the reason to bundle a library [@l40s-hashcat-gist; @owasp-password-storage].
- Raising PBKDF2 to 2,000,000 iterations narrows the RTX 4090 gap to Argon2id from about 8.7x to about 2.6x (calculated) [@hashcat-4090; @hashcat-7-notes].
- Memory-hardness ages better. From RTX 4090 to 5090, PBKDF2 cracking rose about 26% and scrypt about 9%. A code printed today cannot be re-encrypted later, so this favours Argon2id or a generous PBKDF2 count [@hashcat-4090; @hashcat-5090].
- Password managers can raise their settings over time, as Bitwarden did in 2026. A printed code is frozen, so their defaults are a floor here, not a target [@bitwarden-kdf].
- Integrity protection costs almost no QR space. Dropping the 8-byte "Salted__" marker and the padding offsets most of the longer salt and the tag [@digital-bequest-code; @nist-sp800-38d].

## Strongest objection
PBKDF2 is the weakest of the modern options: it is not memory-hard, OWASP prefers Argon2id and reserves PBKDF2 for FIPS cases, and because the decrypt page must survive anyway, a bundled Argon2 library adds little extra longevity risk [@owasp-password-storage; @hashcat-7-notes; @hash-wasm-npm]. Still open: no reliable in-browser timing on an old phone was found for either KDF, so the final settings must be measured on real devices [@byteguard-argon2; @webkit-bug-277601].

## Discarded approaches

| Approach | Why dropped | Date |
|---|---|---|

## Open questions

- How long the candidate settings take in the browser of an old phone: no trustworthy published figure, needs measuring on real devices.
- Audit status of libsodium.js was not checked.

## Timeline

- 2026-12-25 - initial entry
