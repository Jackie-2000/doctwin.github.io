# DocTwin project page

Source for the DocTwin project website: <https://jackie-2000.github.io/doctwin.github.io/>

Static HTML, CSS and JavaScript with no build step and no external dependencies besides Google Fonts.

| File | Contents |
|---|---|
| `index.html` | Page content, links and citation |
| `style.css` | Styles and responsive layout |
| `app.js` | Twin-forgery demo, scope explorer, per-model answers on one page, results chart, generator-gap switch, cross-dataset explorer |
| `assets/` | Paper figures and favicon |

Preview locally:

```sh
python3 -m http.server 8000
```

then open <http://localhost:8000/>.

Paper: <https://arxiv.org/abs/XXXX.XXXXX> · Code: <https://github.com/UCSB-AI/DocTwin> · Data: <https://huggingface.co/datasets/rippleripple/DocTwin>
