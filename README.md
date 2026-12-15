Free, local, open-source mental-maths trainers. First module: **80 in 8**. More trainers and games will be added one by one.
Everything runs on your machine; nothing is uploaded.

Download the zip on your pc/laptop and follow the following steps to run without internet. 

```
npm install
npm run dev        # play in the browser
npm test           # question-generator tests
npm run build      # one self-contained file: apps/web/dist/index.html (double-click it, works offline)
```

- `packages/core` - question generation, answer checking, config (no UI)
- `apps/web` - React UI.

80 in 8 rules: +1 correct, -1 wrong, skips allowed (0). Fractions are answered as lowest-terms `p/q`. Questions are random every time you refresh or restart.

People are welcome to suggest and contribute. All the best!
