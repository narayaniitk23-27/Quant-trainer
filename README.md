# Quant-trainer

Free, offline practice for the mental-maths tests trading firms use with result storing option (locally!). No account, no ads, no install. Nothing leaves your computer.

**Play:** download `80in8.html` from the [latest release](../../releases/latest) and double-click it. It opens in your browser and works with no internet.

## 80 in 8

80 questions, 8 minutes, no calculator. The score appears only when time runs out or you answer the last question.

- **Scoring (fixed):** +1 correct, -1 wrong, 0 for a skip.
- **Answers:** type integers and decimals (`-30` is the same as `-30.00`). Fractions are answered as `p/q` in lowest terms, e.g. `3/4`.
- **Keys:** Enter submits. Enter on a blank answer (or with no option chosen) skips. Esc also skips. 1-5 pick an option in multiple-choice mode.
- **Fresh questions every run.** No repeats within a run, and a new random set each time you start or restart.
- **Standard settings (recommended):** +, -, x, / on integers, decimals and fractions, up to 3 digits per term, up to 2 decimal places, negative answers on, typed answers, 80 questions in 8 minutes. Division is exact integers only.
- **Customise:** operations, number types, digits (1-3), decimal places (2-4), negatives on/off, typed or 3/4/5 options (options need negatives off), time (2-8 min) and question count (20-80, steps of 10).

### Your stats

Tick "Save my results to a .txt file", pick a name, and a stats file downloads after every finished test. Next time, open the Stats tab and drop the file in (or browse for it) to see your history. Nothing is kept in the browser, so keep the file somewhere safe.

## Roadmap

More trainers and market-making games, one at a time, all in this repo and all offline.

## Feedback

Suggestions and bug reports are welcome: open an [issue](../../issues). This is a solo project, so outside code changes are not merged, but every suggestion is read.

## For developers

```
npm install
npm run dev        # play in the browser with live reload
npm test           # question-generator tests
npm run build      # one self-contained file: apps/web/dist/index.html
```

- `packages/core`: question generation, answer checking, scoring, stats file (no UI)
- `apps/web`: React UI

Pushing a tag like `v0.2.0` builds the app and attaches `80in8.html` to a new release automatically.

## Disclaimer

Independent practice tool. Not affiliated with, endorsed by, or connected to any trading firm or test provider. "80 in 8" here just means the timed 80-questions-in-8-minutes format.

## License

[MIT](LICENSE)
