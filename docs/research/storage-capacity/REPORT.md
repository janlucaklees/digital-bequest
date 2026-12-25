# How much the printed page can hold

2026-12-25. Nothing in the app was changed. Numbers and method: [measurements.md](measurements.md). Outside facts with sources: [scanning from paper](../qr-paper-scanning/FINDINGS.md), [other carriers](../other-data-carriers/FINDINGS.md).

## In short

- **Today about 110 German or 120 English words fit**, roughly a quarter of a typed page. A password manager login with its secret key fits. A one-page letter with logins does not.
- **Too much text goes wrong silently.** The page still prints, but with an old code. In the worst case that code opens without any password.
- **Recommended: compress the text, use a shorter link and calmer codes, and print more than one code when the text is long.** One to four codes then hold about 140 to 800 German words, or 175 to more than 950 English ones, up to roughly two typed pages. No account and no cloud needed.
- **A PDF does not fit on paper, and rarely has to.** For 1Password, the secret key and login typed as text are enough.

## The problem in the live app

The form asks for the secret text first and the password second. When the text gets too long, the preview keeps the last code that still fitted, and nothing tells the author. That code was made before the password was entered. In our test, scanning the printed page showed 820 characters of the secret text **without a password**. The correct password showed nothing. If a long text is pasted in one go, the code is empty.

Whoever wrote more than about 110 words before setting the password may have such a page in a drawer. Scanning it once shows whether it is affected. A separate session is already repairing this, so it is not a decision here.

## What each option gains

Words that fit, English / German, for text with real-looking passwords in it.

| Option                                  | Words                                | What it means for the survivor                                                                                                                       | No account, no cloud? |
| --------------------------------------- | ------------------------------------ | ---------------------------------------------------------------------------------------------------------------------------------------------------- | --------------------- |
| Today                                   | 134 / 119, always at least 123 / 109 | Very dense code once it is full                                                                                                                      | yes                   |
| Compression only                        | 245 / 192                            | No difference                                                                                                                                        | yes                   |
| Shorter link writing only               | 138 / 121                            | No difference                                                                                                                                        | yes                   |
| Less error correction only (level M)    | 274 / 227                            | Copes with a little less dirt and damage                                                                                                             | yes                   |
| All three, one code as dense as today's | 548 / 422                            | The code is as hard to scan as a full one today                                                                                                      | yes                   |
| **All three, one calmer code**          | **176 / 142**                        | **Easier to scan than a full code today**                                                                                                            | **yes**               |
| **The same, four codes on one page**    | **950+ / 791**                       | **Scans the first code; the page then asks for the others. The survivor has to allow it the camera and scan up to three more**                       | **yes**               |
| USB stick next to the paper             | practically unlimited                | Needs a computer: an iPhone does not run such a file. A stick can also fail unnoticed over the years                                                 | yes                   |
| Hosted file, code holds only the link   | practically unlimited                | Fails when the provider deletes it. Google may delete after two years without use, Dropbox's free plan after one year (six months from January 2027) | **no**                |
| NFC tag                                 | less than one QR code                | Needs a recent phone; common chips are rated for 10 years                                                                                            | yes                   |

Notes:

- There is no compression today. It nearly halves long text, but saves only about 15 % on a short list of passwords, because random characters cannot be compressed.
- An even denser way of writing the data (digits only) gains another 40 to 50 %. It makes the link much longer, and an iPhone was reported to cut off a very long link of that kind. Not recommended for now.
- Better encryption costs a few words. The numbers include an allowance; the security thread decides the scheme.
- Today the encrypted text is part of the web address, so it is sent to GitHub on every scan. Moving it behind a `#` keeps it on the phone and costs nothing.

## What still scans from paper

- **Print size is not the limit; the number of squares is.** Even the fullest code today has squares of 0.7 mm when printed from the browser and 0.9 mm in the downloaded PDF, and published schemes work with 0.4 mm. But a full code has 177 squares per side, and the more there are, the sharper the photo must be.
- **Established schemes stop well before that.** The Swiss payment slip stops at 117 squares per side, digital vaccination cards at 105. The calmer code above uses the Swiss limit, with larger squares. Those schemes are often read by special apps, so ordinary cameras still need the test below.
- **In simulated photos** the calmer code tolerated about half as much blur again as the full one. A full code read from the app's own PDF failed in 4 of 10 slightly blurred pictures.
- **The downloaded PDF is blurrier than it has to be.** It is one coarse picture of the page, with about 3.5 dots per square, so the edges smear. A sharply drawn code costs no space and helps every option.
- **Highest error correction is not the safest choice.** It survives stains best, but forces a denser code that needs a sharper photo. The middle level still read 11 of 12 codes with a stain over 12 % of the area.
- **Ageing:** a black laser print on ordinary modern paper, kept dry, is the best choice. Fold lines through the code and PVC sleeves do the most harm.

**Tested here:** capacity, the app's real pages, simulated photos with two reading programs, and that the live page runs the same code as our copy. **Not tested:** real paper and real phones. That is what the [three-page scan test](scan-test.pdf) is for. Page 1 is a real download from the app, pages 2 and 3 are the two alternatives from D41. The text is made up and the links open in the live page (password `test`). Page 2 shows whether a phone copes with calmer codes next to each other. It does not show the guided scanning of several codes, which does not exist yet.

## An attached PDF

Not on paper. The only size we found for a 1Password Emergency Kit is 45 KB, from one forum post. That would be about 65 codes on 17 pages.

It is not needed either. What counts in that PDF is the sign-in address, the email, the secret key and the password: four short lines. The same holds for the recovery codes of Bitwarden, Apple, Google and Dashlane. Real exceptions are a KeePass database and Proton's recovery file. For those, the text can say where the file is kept.

## Codes already printed

- They can stay readable: old links use `?c=`, new ones would use `#`, so the app can tell them apart and keep the old way of decrypting. The existing test guards the decryption of one old text and passes with `bun test src`. Nothing tests yet that an old link is recognised; that has to be added with the change.
- Codes printed between July and 21 November 2022 **do not open today**: they use an older link the app no longer recognises (found by the security thread). The text in them is not lost, the app only has to accept that link again.
- Every code depends on the page staying online at its address. No storage option changes that.

## Decisions

**D40: Pack the text better (compression, shorter link, middle error correction)?** Recommended: yes, together with a sharply drawn code in the PDF. A one-page letter then fits in one calmer code. The survivor notices nothing, old codes keep working.

**D41: What happens when the text needs more than one calmer code?** Recommended: several codes, up to four on one page. The survivor scans the first with the normal camera and the page guides them through the rest. The price: the page needs its own scanner and the survivor's permission to use the camera, and that is one more thing that can go wrong. Digital vaccination cards gave up splitting into several codes because it was awkward to use. We have not built or tried it. Short texts stay at one code. The alternative is one large dense code: a single scan, but only about 420 German words and a higher risk that a phone fails. The scan test should settle this.

**D42: Leave files out?** Recommended: yes. The page holds text; for a file, the author writes where it is. A USB stick as an optional extra could come later without changing the paper.

**D43: Where do these reports live?** Every build empties `docs/` and deletes them, and once on `master` they are public on the website. Recommended: move the website's build output elsewhere as part of the overhaul; until then the reports stay on their branches.
