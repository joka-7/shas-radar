# daf-renderer (vendored)

`daf-renderer.umd.js` is `dist/daf-renderer.umd.js` of the npm package
[daf-renderer](https://www.npmjs.com/package/daf-renderer) 1.1.4 (MIT, `LICENSE-daf-renderer`),
which lays out the Gemara with Rashi and Tosafot around it like the Vilna print.
`Mekorot-Vilna.ttf` and `Mekorot-Rashi.ttf` are from its `examples/fonts/`; the Mekorot typeface
is under the SIL Open Font License (`OFL-mekorot.txt`).

Two local changes to the bundle, each marked `shas-radar patch` in the file. Re-apply them when
updating it:

- `setVars`: the library looks for its own stylesheet by reading `sheet.rules[0]` of every
  stylesheet in the document, which throws on the cross-origin Google Fonts stylesheet in
  `index.html` (and on an empty one). The lookup now skips a sheet it cannot read.
- `render`: it added a `resize` listener on every call and never removed the old ones once a
  new renderer was made, so each page turned left one behind, all rewriting the same global CSS
  variables. The listeners and the `console.log("resizing")` are gone; `redrawDafAfterResize` in
  `static/app.js` redraws the page when its width changes.
