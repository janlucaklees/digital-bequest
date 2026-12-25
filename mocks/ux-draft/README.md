# UX draft 3: structure, guidance and design

`index.html` is a clickable, self-contained mock. Open it in a browser. It joins the structure of draft 2 with the design JLK chose (`design/proposals/4-black-cross.html` on branch `claude/design-proposals-1305b9`). All data is made up and nothing is encrypted. No app code uses it. The QR code is only a picture: it opens the live app with other sample text, and a full code would be denser.

The font Commissioner is embedded under the SIL Open Font License (`commissioner.LICENSE`).

## Decisions

- D20 (2026-12-25, JLK): free text per topic with prompts, no fixed fields.
- D21 (2026-12-25, JLK): topics without secrets may be printed readable on the paper. The author ticks this per topic; it is off by default.
- D22 (2026-12-25, JLK): the two flaws of the live app (outdated code when the text is too long, repeated password never compared) are fixed now, separately from this draft.
- D23 (2026-12-26, JLK): structure and design are joined in one draft.
- D24 (open): German version of the app next to the English one.

## Idea: guided free text

- The secret part is split into 17 topics in three groups. Each topic has one free text field, buttons with things worth mentioning, and one reminder of what people forget.
- A button only adds a line starter such as `PIN: ` to the text. Nothing is a mandatory field, so "it only starts with the USB stick" fits as well as a PIN.
- For the password manager the buttons are products. "1Password" adds address, email, secret key and password; "KeePass" adds file, password and key file.
- On the survivor's side, short `Label: value` lines are shown large with a copy button. All other lines appear as written.
- Stored text is plain: `# Topic` followed by the author's words. All guidance lives in the app and takes no space in the code. The text stays readable without the app, and old codes without headings can still be shown as one text.

Why not pure key-value: "Password manager: xyz" does not say which manager, how to reach it, or that a secret key is needed. Why not one empty field: it does not remind anyone of anything, and the survivor gets no order.

## Flow

All four steps of the writer are on one scrolling page, as in the chosen design and in the app today.

Writer: topics → letter on the paper → password (both entries compared) → print (blocked while the text is too long). After printing: test it, tell people, replace it when something changes. "This is my own page: change this page" reopens the notes, so an update does not start from zero.

Survivor: password → three things not to do yet → three parts, one topic open at a time → everything as one text.

1. In the first days: funeral, people, home and pets, will and papers, insurance.
2. When you are ready: wishes, phone, computer, password manager, email, login codes.
3. In the following weeks: money, work and pension, debts, contracts, photos, anything else.

Wishes come before the devices, so that "do not read my diaries" is seen before anyone looks. The order is our proposal.

## Catalogue and sources

Draft 2 follows a comparison of 18 checklists for the bereaved: [research entry](../../docs/research/after-a-death-what-relatives-need/FINDINGS.md). It changed:

- New: insurance, funeral, debts and money lent, work and pension, home and pets. "People and papers" became two topics.
- Banks and insurers need one sentence. Relatives mostly lack the name; with it they can ask for the rest.
- Funeral wishes are needed in the first days, so the app suggests printing them readable.
- "Nothing here has to be done today" is gone. It was wrong: some accident insurance contracts ask for a report within 48 hours.
- Deadlines in the texts are German law and say so. Other countries need their own.

Device topics come from the sources below. Our own additions: SIM PIN after a restart, something needed to start the computer, home Wi-Fi, "do not guess PINs", accident cover through a bank card, club or employer.

- Verbraucherzentrale: https://www.verbraucherzentrale.de/wissen/digitale-welt/datenschutz/digitale-vorsorge-digitaler-nachlass-was-passiert-mit-meinen-daten-12002
- PCWorld: https://www.pcworld.com/article/3260417/my-friend-died-suddenly-i-wish-hed-taken-these-4-steps-for-digital-estate-planning.html
- SwiftProbate: https://www.swiftprobate.com/blog/email-password-manager-cloud-photos-after-death
- NTD: https://www.ntd.com/the-digital-estate-you-forgot-to-plan-for-a-checklist-before-your-family-gets-locked-out_1152758.html
- Death with Dignity: https://deathwithdignity.org/resources/life-file-digital-estate-planning/
- 1Password: https://support.1password.com/secret-key/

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

The filled-in example of draft 2 has 2383 bytes in English with the funeral printed on the paper; German was not measured and will be longer. It does not fit today. The mock can switch between today's limit (815), roughly one full code (2700) and several codes (5000). The last two are converted from word counts in the storage thread's report (branch `claude/storage-report-a780a0`) and are rough.

Compressing the text before encryption (deflate) brought the draft 1 example to 933 bytes in English and 1076 in German.

On the paper, the letter and the readable topics share the space above the code. The text gets smaller when there is more of it, and then the readable topics move to a second page. If the letter still does not fit, the download is blocked with a message.
