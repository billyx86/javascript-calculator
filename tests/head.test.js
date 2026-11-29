import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import path from "node:path";

const html = readFileSync(
    path.join(path.dirname(fileURLToPath(import.meta.url)), "..", "index.html"),
    "utf8"
);
const head = html.slice(0, html.indexOf("</head>"));

test("the page head describes the calculator", () => {
    assert.match(head, /<meta name="description" content="[^"]+"/);
});

test("the page head declares a favicon", () => {
    assert.match(head, /<link rel="icon" href="[^"]+"/);
});

test("the page head has Open Graph and Twitter preview tags", () => {
    assert.match(head, /<meta property="og:title" content="[^"]+"/);
    assert.match(head, /<meta property="og:description" content="[^"]+"/);
    assert.match(head, /<meta property="og:type" content="website">/);
    assert.match(head, /<meta name="twitter:card" content="summary">/);
});
