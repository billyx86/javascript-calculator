# javascript-calculator

A basic web-based calculator written in vanilla JavaScript (no frameworks,
no build step). It supports the four standard operations, chained
operations, decimals, `+/-` sign flip, and an `Error` state for
division by zero.

## Usage

Just open `index.html` in a browser — no build step required.

| Key      | Action                          |
|----------|---------------------------------|
| `0`–`9`  | Enter digits (18-char limit)    |
| `.`      | Decimal point                   |
| `+ - x /`| Choose the operation            |
| `=`      | Evaluate the running operation  |
| `C`      | Clear the display               |
| `AC`     | Clear display **and** state     |
| `+/-`    | Flip the sign of the display    |

Division by zero (and any other non-finite result) shows `Error`; press
`C` or `AC` to get out of it.

## Tests

The project ships with a `node:test` suite that loads the real `script.js`
against a minimal in-memory DOM built from the real `index.html`, so the
tests drive the exact button ids the page exposes:

```sh
npm test
```

## Project structure

- `index.html` — page markup (the calculator grid)
- `style.css` — styling
- `script.js` — calculator logic
- `tests/calculator.test.js` — unit tests for the logic above
