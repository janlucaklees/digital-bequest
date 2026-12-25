# Measurements behind the storage report

Taken 2026-12-25 with throwaway scripts on commit f22d993. The app's own `encodeMessage` and the installed `qrcode` 1.5.4 were used, with the live address `https://janlucaklees.github.io/digital-bequest/` in front. The six sample texts are in `samples/`; all data in them is made up. They contain what compresses badly in real life too: a secret key, random passwords, backup codes and 24 wallet words.

"New format" below assumes 45 bytes for the encryption itself (today: 17 to 32). The security thread decides the real number; every 10 bytes cost about two words.

## Today

60 encryptions per length, because the random salt changes the length of the link.

|                  | English                   | German                    |
| ---------------- | ------------------------- | ------------------------- |
| Always fits      | 812 characters, 123 words | 808 characters, 109 words |
| Never fits above | 860 characters            | 848 characters            |

| Sample          | Bytes | Link length | Code size at H / Q / M / L (1 to 40, - = does not fit) |
| --------------- | ----- | ----------- | ------------------------------------------------------ |
| short, English  | 199   | 368         | 20 / 18 / 15 / 13                                      |
| short, German   | 197   | 370         | 20 / 18 / 15 / 13                                      |
| medium, English | 961   | 1446        | - / 38 / 31 / 27                                       |
| medium, German  | 987   | 1476        | - / 38 / 32 / 28                                       |
| long, English   | 3590  | 5212        | - / - / - / -                                          |
| long, German    | 3849  | 5556        | - / - / - / -                                          |

Measured on the exported pages, without the white border:

|              | Printed from the browser | Downloaded PDF          |
| ------------ | ------------------------ | ----------------------- |
| Short sample | 103 mm, squares 1.06 mm  | 103 mm, squares 1.06 mm |
| Full code    | 130 mm, squares 0.73 mm  | 163 mm, squares 0.92 mm |

The downloaded PDF is a single JPEG of 794 x 1119 pixels, so a full code has about 3.5 pixels per square. The browser print embeds the code with 4 whole pixels per square.

### What happens when it is too long

Real build, Chromium, exported with the app's own button, code read back from the page.

| Order of input                                                   | What the printed page holds                                                                                                                                  |
| ---------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| Password first, then text typed until too long                   | The last text that fitted, right password                                                                                                                    |
| Text typed until too long, then password (the order of the form) | The last text that fitted, encrypted with an empty password. Opening the link shows 820 characters with no password typed. The right password shows nothing. |
| Password first, long text pasted at once                         | An empty message                                                                                                                                             |

There is no message in any case, only an error in the browser console.

## Compression

Bytes after compression. "Deflate" is built into browsers and is the zip method. "Dictionary" is deflate with a small list of common words added in advance.

| Sample          | None | Deflate | Deflate + dictionary | Brotli |
| --------------- | ---- | ------- | -------------------- | ------ |
| short, English  | 199  | 168     | 159                  | 158    |
| short, German   | 197  | 169     | 160                  | 163    |
| medium, English | 961  | 601     | 552                  | 501    |
| medium, German  | 987  | 647     | 601                  | 627    |
| long, English   | 3590 | 1839    | 1762                 | 1467   |
| long, German    | 3849 | 2062    | 1978                 | 1936   |

## Words in one code

New format except in the first row. The number after the letter is the largest code size allowed. Text: the long sample plus five more made-up topics, cut at a word.

| Variant                           | Largest, H: EN / DE | Largest, M: EN / DE | Size 25, M: EN / DE |
| --------------------------------- | ------------------- | ------------------- | ------------------- |
| Today's encoding, no compression  | 134 / 119           | 274 / 227           | 97 / 82             |
| Shorter encoding only (base64url) | 138 / 121           | 288 / 239           | 103 / 87            |
| Densest encoding only (digits)    | 193 / 164           | 373 / 316           | 143 / 123           |
| Deflate only                      | 245 / 192           | 502 / 398           | 173 / 142           |
| Deflate + base64url               | 257 / 199           | 548 / 422           | 176 / 144           |
| Deflate + digits                  | 372 / 296           | 797 / 616           | 266 / 205           |
| Brotli + digits                   | 469 / 311           | 951+ / 660          | 367 / 217           |

"Digits" writes the encrypted data as a long number behind the link, because QR codes store digits without waste. The link gets about 2.4 characters per byte.

## Several codes of size 25 at level M

Each code carries the link and 12 characters for its part number.

| Codes | base64url: EN / DE words | digits: EN / DE words |
| ----- | ------------------------ | --------------------- |
| 1     | 176 / 142                | 261 / 201             |
| 2     | 429 / 335                | 608 / 461             |
| 3     | 728 / 556                | 951+ / 777            |
| 4     | 951+ / 791               | 951+ / 829+           |

"+" means the whole test text fitted. One code carries 702 bytes (base64url) or 924 bytes (digits). Four codes of 85 mm fit on one A4 page, with squares of 0.68 mm.

| Sample, deflate + digits | Codes needed: EN / DE |
| ------------------------ | --------------------- |
| short                    | 1 / 1                 |
| medium                   | 1 / 1                 |
| long                     | 3 / 3                 |

## Simulated photos

Codes were rendered, tilted, unevenly lit, blurred, covered with noise and then read with two decoders (ZXing 10 to 12 photos per cell, ZBar as a second opinion). The code fills 80 % of the short side of the picture. This ranks the options. It does not prove that a real phone reads real paper.

Read by ZXing, picture 1080 pixels wide, by blur in pixels:

| Code size, level | 1.5   | 2     | 2.5   | 3     | 3.5   |
| ---------------- | ----- | ----- | ----- | ----- | ----- |
| 15 M             | 10/10 | 10/10 | 10/10 | 10/10 | 10/10 |
| 20 M             | 10/10 | 10/10 | 10/10 | 10/10 | 10/10 |
| 25 M             | 10/10 | 10/10 | 10/10 | 10/10 | 0/10  |
| 30 M             | 10/10 | 10/10 | 9/10  | 0/10  | 0/10  |
| 35 M             | 10/10 | 10/10 | 2/10  | 0/10  | 0/10  |
| 40 M             | 10/10 | 10/10 | 0/10  | 0/10  | 0/10  |

ZBar was weaker on tilted codes throughout and got worse with size: 11 of 12 at size 10, 8 of 12 at size 25, 5 of 12 at size 40 (light blur).

The app's real pages, picture 1080 wide, blur 2: the short sample was read 10 of 10 times, the full code 6 of 10 (downloaded PDF) and 8 of 10 (printed from the browser).

The same letter (911 characters of link) at the four levels:

|                                 | L     | M     | Q     | H     |
| ------------------------------- | ----- | ----- | ----- | ----- |
| Code size                       | 21    | 24    | 30    | 34    |
| Picture 720 wide, blur 1.5      | 12/12 | 12/12 | 11/12 | 7/12  |
| Stain on 6 % of the code, 1080  | 8/12  | 12/12 | 12/12 | 12/12 |
| Stain on 12 % of the code, 1080 | 0/12  | 11/12 | 12/12 | 12/12 |

So H survives stains best but blur worst. M is the balance.

## Link length at the web host

Random text behind `?c=` on the live address: 1200, 2900, 6000 and 8000 characters answered normally, 16000 and 40000 were refused (error 414).

## Old codes

The compatibility test passes when run with `bun test src`. Codes printed between July and 21 November 2022 use `?cipher=` instead of `?c=`; the live app no longer recognises them (found by the security thread; the change is commit bf82432).

## HTML file opened from disk

A self-contained page that encrypts, decrypts and compresses was opened as a local file: it worked in Chromium 160, Firefox 162 and WebKit 27.2 on Linux. Real Safari and phones were not tested.
