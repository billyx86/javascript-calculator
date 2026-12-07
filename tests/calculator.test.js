import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import path from "node:path";

// A minimal in-memory DOM good enough to load and drive script.js.
class FakeElement {
    constructor(id, text) {
        this.id = id;
        this.textContent = text ?? "";
        this._listeners = {};
        this._class = "";
        this.className = "";
    }
    addEventListener(type, fn) {
        (this._listeners[type] ??= []).push(fn);
    }
    click() {
        for (const fn of this._listeners["click"] ?? []) fn();
    }
}

// Build the element map from the real index.html so the test always drives
// the ids the page actually exposes (and would catch a missing/duplicate id).
function buildDom() {
    const html = readFileSync(
        path.join(path.dirname(fileURLToPath(import.meta.url)), "..", "index.html"),
        "utf8"
    );
    const byId = new Map();
    const numButtons = [];
    let decimalButton = null;
    const idRe = /<button[^>]*id="([^"]+)"([^>]*)>/g;
    let m;
    const seenIds = new Set();
    while ((m = idRe.exec(html))) {
        const id = m[1];
        const attrs = m[2];
        assert.ok(
            !seenIds.has(id),
            `duplicate id "${id}" in index.html (buttons)`
        );
        seenIds.add(id);
        const el = new FakeElement(id, id);
        byId.set(id, el);
        if (/class="num-button"/.test(attrs)) numButtons.push(el);
        if (/class="decimal-button"/.test(attrs)) decimalButton = el;
    }
    // calcScreen is a div, not a button
    byId.set("calcScreen", new FakeElement("calcScreen", "0"));

    const docListeners = {};
    const documentStub = {
        getElementById: (id) => byId.get(id) ?? null,
        querySelectorAll: (sel) => (sel === ".num-button" ? numButtons : []),
        querySelector: (sel) => (sel === ".decimal-button" ? decimalButton : null),
        addEventListener: (type, fn) => {
            (docListeners[type] ??= []).push(fn);
        },
    };
    return { documentStub, byId, docListeners };
}

// Load the real script.js against a fresh DOM and return the screen + helpers.
function loadCalculator() {
    const { documentStub, byId, docListeners } = buildDom();
    const scriptSrc = readFileSync(
        path.join(path.dirname(fileURLToPath(import.meta.url)), "..", "script.js"),
        "utf8"
    );
    // Execute in a fresh function scope with a local `document` binding.
    const fn = new Function("document", scriptSrc);
    fn(documentStub);
    const screen = () => byId.get("calcScreen").textContent;
    const press = (id) => byId.get(id)?.click();
    const keydown = (key, opts = {}) => {
        const event = {
            key,
            ctrlKey: false,
            metaKey: false,
            altKey: false,
            target: { tagName: "BODY" },
            defaultPrevented: false,
            preventDefault() {
                this.defaultPrevented = true;
            },
            ...opts,
        };
        for (const handler of docListeners["keydown"] ?? []) handler(event);
        return event;
    };
    return { screen, press, keydown, byId };
}

test("has a responsive viewport meta tag", () => {
    const html = readFileSync(
        path.join(path.dirname(fileURLToPath(import.meta.url)), "..", "index.html"),
        "utf8"
    );
    const m = html.match(/<meta[^>]*name=["']viewport["'][^>]*>/i);
    assert.ok(m, "no viewport meta tag — on phones the page renders at desktop width and the button grid overflows");
    assert.match(m[0], /width=device-width/i, "viewport should use width=device-width");
});

test("division by zero shows Error, not Infinity", () => {
    const { screen, press } = loadCalculator();
    press("5"); press("/"); press("0"); press("=");
    assert.equal(screen(), "Error");
});

test("pressing '=' with no operator does not crash and normalises", () => {
    const { screen, press } = loadCalculator();
    press("5"); press("=");
    assert.equal(screen(), 5); // parseFloat(5) -> number 5
});

test("basic 2 + 3 = 5", () => {
    const { screen, press } = loadCalculator();
    press("2"); press("+"); press("3"); press("=");
    assert.equal(screen(), 5);
});

test("chained: 2 + 3 + 4 = 9", () => {
    const { screen, press } = loadCalculator();
    press("2"); press("+"); press("3"); press("+"); press("4"); press("=");
    assert.equal(screen(), 9);
});

test("multiply and subtract", () => {
    const { screen, press } = loadCalculator();
    press("6"); press("x"); press("7"); press("=");
    assert.equal(screen(), 42);
    // '=' already resets the running state, so we can start a fresh entry
    press("1"); press("0"); press("-"); press("4"); press("=");
    assert.equal(screen(), 6);
});

test("+/- toggles the sign of the current entry", () => {
    const { screen, press } = loadCalculator();
    press("5"); press("sign");
    assert.equal(screen(), -5);
    press("sign");
    assert.equal(screen(), 5);
});

test("AC clears state so a later divide-by-zero is recoverable", () => {
    const { screen, press } = loadCalculator();
    press("5"); press("/"); press("0"); press("="); // Error
    press("AC");
    assert.equal(screen(), "0");
    press("1"); press("2"); press("+"); press("3"); press("=");
    assert.equal(screen(), 15);
});

test("decimal works and blocks a second decimal", () => {
    const { screen, press } = loadCalculator();
    press("1"); press(".");
    assert.equal(screen(), "1.");
    // a second decimal is ignored
    press(".");
    assert.equal(screen(), "1.");
    press("5"); press("+"); press("1"); press("=");
    assert.equal(screen(), 2.5);
});

test("after Error, operators are inert until cleared", () => {
    const { screen, press } = loadCalculator();
    press("5"); press("/"); press("0"); press("=");
    press("+"); // should do nothing while in Error
    press("3");
    press("AC");
    press("7"); press("=");
    assert.equal(screen(), 7);
});

function readIndexHtml() {
    return readFileSync(
        path.join(path.dirname(fileURLToPath(import.meta.url)), "..", "index.html"),
        "utf8"
    );
}

function escapeRe(str) {
    return str.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

// (#8) Result screen accessibility live-region attributes.
test("#calcScreen exposes status live-region and accessible name (#8)", () => {
    const html = readIndexHtml();
    const m = html.match(/<div\b[^>]*\bid="calcScreen"[^>]*>/);
    assert.ok(m, "expected <div id=\"calcScreen\" ...> in index.html");
    const tag = m[0];
    assert.match(tag, /\brole="status"/);
    assert.match(tag, /\baria-live="polite"/);
    assert.match(tag, /\baria-atomic="true"/);
    assert.match(tag, /\baria-label="Calculator display"/);
});

// (#9) Accessible labels on symbol and action buttons.
const expectedAriaLabels = [
    ["/", "divide"],
    ["x", "multiply"],
    ["-", "subtract"],
    ["+", "add"],
    ["=", "equals"],
    ["sign", "toggle sign"],
    [".", "decimal point"],
    ["AC", "all clear"],
    ["C", "clear entry"],
];

for (const [id, label] of expectedAriaLabels) {
    test(`button id="${id}" has aria-label="${label}" (#9)`, () => {
        const html = readIndexHtml();
        const m = html.match(new RegExp(`<button\\b[^>]*\\bid="${escapeRe(id)}"[^>]*>`));
        assert.ok(m, `expected button with id="${id}" in index.html`);
        assert.match(m[0], new RegExp(`\\baria-label="${escapeRe(label)}"`));
    });
}

// (#10) Keyboard support.
test("keyboard: 2 + 3 Enter -> 5 (#10)", () => {
    const { screen, keydown } = loadCalculator();
    keydown("2"); keydown("+"); keydown("3"); keydown("Enter");
    assert.equal(screen(), 5);
});

test("keyboard: 6 * 7 = -> 42 (#10)", () => {
    const { screen, keydown } = loadCalculator();
    keydown("6"); keydown("*"); keydown("7"); keydown("=");
    assert.equal(screen(), 42);
});

test("keyboard: x and X both multiply (#10)", () => {
    const { screen, keydown } = loadCalculator();
    keydown("4"); keydown("x"); keydown("5"); keydown("=");
    assert.equal(screen(), 20);
    keydown("3"); keydown("X"); keydown("4"); keydown("=");
    assert.equal(screen(), 12);
});

test("keyboard: decimal, subtract, and divide keys work (#10)", () => {
    const { screen, keydown } = loadCalculator();
    keydown("9"); keydown("."); keydown("5"); keydown("-");
    keydown("4"); keydown("."); keydown("5"); keydown("/");
    keydown("2"); keydown("=");
    assert.equal(screen(), 2.5);
});

test("keyboard: Escape resets the calculator (AC) (#10)", () => {
    const { screen, keydown } = loadCalculator();
    keydown("4"); keydown("2"); keydown("+"); keydown("8");
    keydown("Escape");
    assert.equal(screen(), "0");
    keydown("3"); keydown("=");
    assert.equal(screen(), 3);
});

test("keyboard: Delete clears entry (C) without wiping pending operation (#10)", () => {
    const { screen, keydown } = loadCalculator();
    keydown("9"); keydown("+"); keydown("4");
    keydown("Delete");
    assert.equal(screen(), "0");
    keydown("5"); keydown("=");
    assert.equal(screen(), 14);
});

test("keyboard: c and C clear entry (C) without wiping pending operation (#10)", () => {
    const { screen, keydown } = loadCalculator();
    keydown("8"); keydown("+"); keydown("9"); keydown("c");
    assert.equal(screen(), "0");
    keydown("2"); keydown("=");
    assert.equal(screen(), 10);

    keydown("7"); keydown("-"); keydown("9"); keydown("C");
    assert.equal(screen(), "0");
    keydown("3"); keydown("=");
    assert.equal(screen(), 4);
});

test("keyboard: modifier shortcuts (Ctrl/Meta/Alt) are ignored (#10)", () => {
    const { screen, keydown } = loadCalculator();
    const ctrlEv = keydown("5", { ctrlKey: true });
    assert.equal(screen(), "0");
    assert.equal(ctrlEv.defaultPrevented, false);

    const metaEv = keydown("5", { metaKey: true });
    assert.equal(screen(), "0");
    assert.equal(metaEv.defaultPrevented, false);

    const altEv = keydown("5", { altKey: true });
    assert.equal(screen(), "0");
    assert.equal(altEv.defaultPrevented, false);
});

test("keyboard: unmapped keys are ignored and do not call preventDefault (#10)", () => {
    const { screen, keydown } = loadCalculator();
    const f5Ev = keydown("F5");
    assert.equal(screen(), "0");
    assert.equal(f5Ev.defaultPrevented, false);

    const tabEv = keydown("Tab");
    assert.equal(screen(), "0");
    assert.equal(tabEv.defaultPrevented, false);
});

test("keyboard: handled keys call preventDefault (#10)", () => {
    const { keydown } = loadCalculator();
    for (const key of ["2", "+", "3", "Enter", "Escape", "Delete", "*", "x", "X", "c", "C", "."]) {
        const ev = keydown(key);
        assert.equal(ev.defaultPrevented, true, `expected preventDefault for key "${key}"`);
    }
});

test("keyboard: ignores events from input, textarea, and contenteditable targets (#10)", () => {
    const { screen, keydown } = loadCalculator();
    const inputEv = keydown("5", { target: { tagName: "INPUT" } });
    const textareaEv = keydown("6", { target: { tagName: "TEXTAREA" } });
    const editableEv = keydown("7", { target: { tagName: "DIV", isContentEditable: true } });
    assert.equal(screen(), "0");
    assert.equal(inputEv.defaultPrevented, false);
    assert.equal(textareaEv.defaultPrevented, false);
    assert.equal(editableEv.defaultPrevented, false);
});

// (#11) Zero as the first operand chains properly.
test("chaining from 0: 0 - 5 - 2 = -7 (#11)", () => {
    const { screen, press } = loadCalculator();
    press("0"); press("-"); press("5"); press("-"); press("2"); press("=");
    assert.equal(screen(), -7);
});

test("chaining from 0: 0 x 9 + 1 = 1 (#11)", () => {
    const { screen, press } = loadCalculator();
    press("0"); press("x"); press("9"); press("+"); press("1"); press("=");
    assert.equal(screen(), 1);
});

test("chaining from 0: 0 / 5 / 5 = 0 (#11)", () => {
    const { screen, press } = loadCalculator();
    press("0"); press("/"); press("5"); press("/"); press("5"); press("=");
    assert.equal(screen(), 0);
});

test("chaining through an intermediate zero result: 5 - 5 - 3 - 1 = -4 (#11)", () => {
    const { screen, press } = loadCalculator();
    press("5"); press("-"); press("5"); press("-"); press("3"); press("-"); press("1"); press("=");
    assert.equal(screen(), -4);
});

test("AC resets pending zero operand (#11)", () => {
    const { screen, press } = loadCalculator();
    press("0"); press("-"); press("AC"); press("5"); press("=");
    assert.equal(screen(), 5);
});

test("equals clears pending state after computing from zero (#11)", () => {
    const { screen, press } = loadCalculator();
    press("0"); press("-"); press("5"); press("=");
    assert.equal(screen(), -5);
    press("2"); press("=");
    assert.equal(screen(), 2);
});

test("Error resets pending state after 0 / 0 = (#11)", () => {
    const { screen, press } = loadCalculator();
    press("0"); press("/"); press("0"); press("=");
    assert.equal(screen(), "Error");
    press("AC");
    press("4"); press("+"); press("1"); press("=");
    assert.equal(screen(), 5);
});

// (#13) Visible keyboard focus indicator on buttons.
test("style.css defines a :focus-visible rule for buttons with outline/box-shadow (#13)", () => {
    const css = readFileSync(
        path.join(path.dirname(fileURLToPath(import.meta.url)), "..", "style.css"),
        "utf8"
    );
    const match = css.match(/([^{}]+:focus-visible[^{}]*)\{([^}]*)\}/);
    assert.ok(match, "expected a :focus-visible rule in style.css");
    const [, selector, body] = match;
    assert.match(
        selector,
        /(?:^|[,\s])(button|\.(?:num-|decimal-|equals-)?button):focus-visible\b/,
        "expected :focus-visible selector to target calculator buttons"
    );
    assert.match(
        body,
        /\b(outline|box-shadow)\s*:/,
        "expected :focus-visible rule to declare outline or box-shadow"
    );
});
