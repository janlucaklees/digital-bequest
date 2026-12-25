# UX draft 1: structure and guidance

`index.html` is a clickable, self-contained mock. Open it in a browser. It shows structure, not visual design; all data is made up and nothing is encrypted. No app code uses it.

## Decisions

- D20 (2026-12-25, JLK): free text per topic with prompts, no fixed fields.
- D21 (2026-12-25, JLK): topics without secrets may be printed readable on the paper. The author ticks this per topic; it is off by default.
- D22 (2026-12-25, JLK): the two flaws of the live app (outdated code when the text is too long, repeated password never compared) are fixed now, separately from this draft.

## Idea: guided free text

- The secret part is split into 11 topics. Each topic has one free text field, buttons with things worth mentioning, and one reminder of what people forget.
- A button only adds a line starter such as `PIN: ` to the text. Nothing is a mandatory field, so "it only starts with the USB stick" fits as well as a PIN.
- For the password manager the buttons are products. "1Password" adds address, email, secret key and password; "KeePass" adds file, password and key file.
- On the survivor's side, short `Label: value` lines are shown large with a copy button. All other lines appear as written.
- Stored text is plain: `# Topic` followed by the author's words. All guidance lives in the app and takes no space in the code. The text stays readable without the app, and old codes without headings can still be shown as one text.

Why not pure key-value: "Password manager: xyz" does not say which manager, how to reach it, or that a secret key is needed. Why not one empty field: it does not remind anyone of anything, and the survivor gets no order.

## Flow

Writer: topics → letter on the paper → password (both entries compared) → print (blocked while the text is too long). After printing: test it, tell people, replace it when something changes. "This is my own page: change this page" reopens the notes, so an update does not start from zero.

Survivor: password → three things not to do yet → topics in order, one open at a time → everything as one text.

Order: people and papers, wishes, phone, computer, password manager, email, login codes, photos, money, contracts, anything else. Wishes come early so that "do not read my diaries" is seen before anyone looks. This order is our proposal; the sources below only give parts of it.

## Catalogue and sources

| Topic                                   | Found in                                                                          |
| --------------------------------------- | --------------------------------------------------------------------------------- |
| Phone, SIM and keeping the number alive | [PCWorld], [Verbraucherzentrale] (devices)                                        |
| Computer, disk password                 | [PCWorld]                                                                         |
| Password manager                        | [Verbraucherzentrale], [PCWorld], [1Password] (secret key needed on a new device) |
| Email                                   | [PCWorld], [SwiftProbate]                                                         |
| Login codes                             | [Verbraucherzentrale], [NTD]                                                      |
| Photos: copy before closing accounts    | [SwiftProbate], [Verbraucherzentrale]                                             |
| Money, crypto                           | [Death with Dignity], [NTD]                                                       |
| Contracts, domains, smart home          | [Verbraucherzentrale], [SwiftProbate], [NTD]                                      |
| People, will, power of attorney         | [Verbraucherzentrale], [NTD]                                                      |
| Wishes, social media, pets              | [PCWorld], [Verbraucherzentrale]                                                  |

Our own additions: SIM PIN after a restart, something needed to start the computer, home Wi-Fi, "do not guess PINs".

[Verbraucherzentrale]: https://www.verbraucherzentrale.de/wissen/digitale-welt/datenschutz/digitale-vorsorge-digitaler-nachlass-was-passiert-mit-meinen-daten-12002
[PCWorld]: https://www.pcworld.com/article/3260417/my-friend-died-suddenly-i-wish-hed-taken-these-4-steps-for-digital-estate-planning.html
[SwiftProbate]: https://www.swiftprobate.com/blog/email-password-manager-cloud-photos-after-death
[NTD]: https://www.ntd.com/the-digital-estate-you-forgot-to-plan-for-a-checklist-before-your-family-gets-locked-out_1152758.html
[Death with Dignity]: https://deathwithdignity.org/resources/life-file-digital-estate-planning/
[1Password]: https://support.1password.com/secret-key/

## Space

Measured with the app's own `encodeMessage` and `qrcode`, live URL included. Text is UTF-8 bytes including the topic headings.

| Example                           | English    | German     |
| --------------------------------- | ---------- | ---------- |
| Phone, computer, password manager | 732        | 821        |
| First five topics                 | 992        | 1107       |
| Ten topics filled in              | about 1700 | about 1900 |

| Error correction | Text that always fits today |
| ---------------- | --------------------------- |
| H (used now)     | 815                         |
| Q                | 1087                        |
| M                | 1551                        |
| L                | 1967                        |

The full example does not fit at the current level. A usable target is 2000 bytes or more.
Compressing the text before encryption (deflate) brings the full example to 933 bytes in English and 1076 in German.
