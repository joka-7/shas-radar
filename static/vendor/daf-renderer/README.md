# daf-renderer (vendored)

`daf-renderer.umd.js` is `dist/daf-renderer.umd.js` of the npm package
[daf-renderer](https://www.npmjs.com/package/daf-renderer) 1.1.4 (MIT, `LICENSE-daf-renderer`),
which lays out the Gemara with Rashi and Tosafot around it like the Vilna print.
`Mekorot-Vilna.ttf` and `Mekorot-Rashi.ttf` are from its `examples/fonts/`; the Mekorot typeface
is under the SIL Open Font License (`OFL-mekorot.txt`).

One local change to the bundle, in `setVars`: the library looks for its own stylesheet by reading
`sheet.rules[0]` of every stylesheet in the document, which throws on the cross-origin Google Fonts
stylesheet in `index.html` (and on an empty one). The lookup now skips a sheet it cannot read.
Re-apply it when updating the bundle.
