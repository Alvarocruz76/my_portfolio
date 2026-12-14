# Portfolio

Personal site of Cruz Alvaro, a full stack developer in Chicago: <https://alvarocruz76.github.io/my_portfolio/>

It includes a small sequence workbench that finds open reading frames on both strands of a DNA or RNA sequence and translates them, entirely in the browser.

## Run it

There is no build step and nothing to install. Open `index.html` in a browser.

The analysis code has tests, which need Node 20 or later:

```
node --test
```

## Files

| File | Purpose |
| --- | --- |
| `index.html`, `styles.css` | Page content and styling, with light and dark themes |
| `script.js` | Career track and workbench interface |
| `seq.js` | FASTA parsing, reverse complement, translation, ORF search |
| `samples.js` | Example sequence (human insulin) |
| `tests/` | Tests for `seq.js` |
| `profile-readme/` | Source for the GitHub profile README |
