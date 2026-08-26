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

    const documentStub = {
        getElementById: (id) => byId.get(id) ?? null,
        querySelectorAll: (sel) => (sel === ".num-button" ? numButtons : []),
        querySelector: (sel) => (sel === ".decimal-button" ? decimalButton : null),
    };
    return { documentStub, byId };
}

// Load the real script.js against a fresh DOM and return the screen + helper.
function loadCalculator() {
    const { documentStub, byId } = buildDom();
    const scriptSrc = readFileSync(
        path.join(path.dirname(fileURLToPath(import.meta.url)), "..", "script.js"),
        "utf8"
    );
    // Execute in a fresh function scope with a local `document` binding.
    const fn = new Function("document", scriptSrc);
    fn(documentStub);
    const screen = () => byId.get("calcScreen").textContent;
    const press = (id) => byId.get(id)?.click();
    return { screen, press, byId };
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
