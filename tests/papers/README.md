# Printed papers

Letters as they are on paper, from every version of the app that was ever online. Paper cannot be
updated, so each of them has to open forever. All texts and passwords are made up.

- `version-1.json`: one code, made with the six versions published between July 2022 and December 2026.
  Each address was read from the code that version drew.
- `version-1-passwords.json`: the same, with passwords that are easily typed differently.
- `version-2.json`: several codes, with all topics, in every language of the app.
- `version-2-long-topic.json`: one topic across several codes, and a password full of unusual signs.
- `version-2-exact-text.json`: spaces and line breaks around the texts, which the app cut off before.
- `version-2-suggested-letter.json`: a suggested letter that was not changed. Earlier papers do not hold
  it, so changing them starts with the suggestion of the day.

`src/lib/papers.test.ts` and `tests/old-papers.spec.ts` open them.

## Rules

- **Never change or remove a file here.** When a test fails, the app is wrong, not the paper.
  `tests/papers/check-unchanged.sh` refuses such a change, in the commit hook and on GitHub.
- **Whatever changes what ends up in a code needs a new file here:** more rounds, another layout, other
  settings, a renamed topic. Print a letter with it, add it as a new file and to both tests.
- **A renamed topic** makes an old paper fail when it is changed: teach `src/topics/catalogue.ts` the old
  name as well.
