# Design proposals

Self-contained mocks. **Chosen by JLK on 2026-12-26: `4-black-cross.html`** (styles in
`src/4-black-cross.css`). The other three are the rejected first round.

Open a file in a browser and switch between the four screens at the
bottom: writing, unlocking, unlocked, printed page. They share one markup with the app's current
steps and texts; only the CSS differs. All content is invented. The QR code opens the live app; its
password is `example`.

| File                     | Where the gravity comes from                                                                                                                                           |
| ------------------------ | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `1-mourning-border.html` | Enclosure: the black border of a German death notice closes in on the writer and is thin for the survivor.                                                             |
| `2-weight.html`          | Mass: black beams and very heavy type press down. Each finished step takes weight off, until the last one and the survivor's page have the thin type of today.         |
| `3-concrete.html`        | Darkness: a concrete room lit by a cross-shaped slit; only the writing fields are lit. The survivor stands in daylight, and the page turns almost white once unlocked. |
| `4-black-cross.html`     | JLK's choice after round 1: structure and typeface of 3, black on white of 1, outlined fields, no grey and no inset fields. The cross of light becomes a black one.    |

The mocks live here and not in `docs/`, because `vite build` empties `docs/`.

Rebuild after editing `src/` with the command at the top of `build.ts`. The fonts are under the SIL
Open Font License (see `src/fonts/`), so the chosen one can ship with the app.
