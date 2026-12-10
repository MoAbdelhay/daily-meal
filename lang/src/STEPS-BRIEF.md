# Translating cooking steps and ingredient amounts

You are translating the cooking text of the recipe app "Daily Meal" (project root: `C:\Users\Agad\Daily Meal`).

## Your input
- `lang/src/steps/NN.tsv` — one English string per line: `id<TAB>text`. Each line is either an
  ingredient amount line ("2 cups (250 g) flour, sifted") or one cooking step. Lines are in recipe
  order, so neighbouring lines belong to the same recipe — use them as context.
- `lang/xx.js` (xx = your language code) — the app's interface text in your language. Read the first
  ~40 lines once to match its tone and register (e.g. informal "tú"/"tu"/"du" where it uses that).

## Your output
For each chunk NN you are assigned, write the translation as one or more files
`lang/recipes/xx/steps-NN-a.tsv`, `steps-NN-b.tsv`, `steps-NN-c.tsv`, … (write ~150–250 lines per file
with the Write tool; all files whose names start with `steps-NN` are read together).
Every output line is `id<TAB>translation` — the SAME id as the English line, one line per id, every id
exactly once, no blank translations, no extra lines, no headers. Only write files for your assigned
chunks and language; touch nothing else.

## A chunk that is already partly translated
First run `node lang/src/steps-check.js xx NN --todo` for each assigned chunk.
- `NN: OK` → already done, skip it.
- `MISSING` → translate all of `lang/src/steps/NN.tsv`.
- Otherwise it writes `lang/recipes/xx/todo-NN.tsv` with only the lines still to translate. Translate
  those lines into NEW files `steps-NN-r1.tsv`, `steps-NN-r2.tsv`, … (pick names that don't exist yet;
  never rewrite the existing steps-NN files). If the checker also reports duplicate or unknown lines,
  fix just those lines in the existing files.

## Scratch files
Other translators work at the same time and share the scratchpad folder. If you use any helper
script or draft file, keep it in your own subfolder named `steps-xx` (your language code), e.g.
`<scratchpad>/steps-fr/`, and never read or write scratch files outside it.

## How to translate
- Natural, clear recipe language as a cookbook in that language would write it (imperative or the
  usual recipe form). Translate the full meaning; do not summarise, shorten or skip sentences.
- Keep every number, fraction, range and temperature exactly as written, in Western digits (0-9),
  e.g. "350°F (175°C)", "1/2", "3–5", "20 minutes" → same numbers. Keep metric/imperial units; you may
  translate unit words (cup, tablespoon, pinch) and use the usual abbreviations of your language.
- Brand names and dish names that have no translation stay as they are.
- Do not add notes, comments or quotes. Keep each translation on one line (no line breaks, no tabs).

## Check your work
After finishing each chunk run, from the project root:
`node lang/src/steps-check.js xx NN`
It must print `NN: OK`. A note about "number differences" is only a warning — look at those ids and
fix any number you changed by mistake. If it reports missing/duplicate/unknown ids, fix them before
moving on. Finish every assigned chunk.

## When done
Report briefly: the checker's final output for each of your chunks.
