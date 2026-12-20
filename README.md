# javascript-calculator

A basic web-based calculator written in vanilla JavaScript (no frameworks,
no build step). It supports the four standard operations, chained
operations, decimals, `+/-` sign flip, and an `Error` state for
division by zero.

## Usage

Just open `index.html` in a browser — no build step required.

| Keypad button | Action                          |
|---------------|---------------------------------|
| `0`–`9`       | Enter digits (18-char limit)    |
| `.`           | Decimal point                   |
| `+ - x /`     | Choose the operation            |
| `=`           | Evaluate the running operation  |
| `C`           | Clear the display               |
| `AC`          | Clear display **and** state     |
| `+/-`         | Flip the sign of the display    |

Division by zero (and any other non-finite result) shows `Error`; press
`C` or `AC` to get out of it.

### Physical keyboard

The same buttons are reachable from the keyboard, so the calculator is
usable without a pointer:

| Key                        | Action                          |
|----------------------------|---------------------------------|
| `0`–`9`, `.`               | Enter digits / decimal point    |
| `+` `-` `*` `/`            | Choose the operation (`x`/`X` also multiply) |
| `Enter` or `=`             | Evaluate                        |
| `Delete` or `c`            | Clear the display (`C`)         |
| `Escape`                   | Clear display and state (`AC`)  |

Handled keys call `preventDefault()`; every other key is left alone, so
`Tab`, `F5` and browser shortcuts keep working. Key events are ignored
while the user is typing in an input, textarea or contenteditable element,
and while a Ctrl/Cmd/Alt modifier is held.

## Page metadata & share image

`index.html` declares a `<meta name="description">`, a canonical link to
`https://billyx86.github.io/javascript-calculator/`, a hand-authored SVG
favicon (`favicon.svg`, also linked as `apple-touch-icon`), and Open Graph /
Twitter Card tags referencing `og-image.png` (1200×630).

`og-image.png` is committed to the repository and can be regenerated
deterministically with Python 3 and [Pillow](https://python-pillow.org/):

```sh
python3 scripts/make-og-image.py --out og-image.png
```

To render a preview without overwriting the committed image:

```sh
python3 scripts/make-og-image.py --out /tmp/og-preview.png
```

## Tests

The project ships with a `node:test` suite covering two areas:

- `tests/calculator.test.js` — loads the real `script.js` against a minimal
  in-memory DOM built from `index.html`, exercising the exact button ids,
  keyboard bindings, and accessibility attributes the page exposes.
- `tests/head.test.js` — verifies `<head>` metadata (charset, viewport,
  title, description, canonical, Open Graph, and Twitter Card tags), confirms
  every local head `href`/`src` and favicon resolves to a committed file, and
  checks that `og-image.png`'s PNG IHDR dimensions match `1200×630`.

```sh
npm test
```

## Project structure

- `index.html` — page markup (calculator grid, head metadata, favicon and social tags)
- `style.css` — styling
- `script.js` — calculator logic
- `favicon.svg` — hand-authored SVG calculator favicon
- `og-image.png` — 1200×630 Open Graph / Twitter share card image
- `scripts/make-og-image.py` — deterministic Python 3 + Pillow generator for `og-image.png`
- `tests/calculator.test.js` — unit tests for calculator logic, keyboard support, and a11y
- `tests/head.test.js` — unit tests for `<head>` metadata, favicon, local assets, and `og-image.png`
