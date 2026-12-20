import test from "node:test";
import assert from "node:assert/strict";
import { existsSync, readFileSync, statSync } from "node:fs";
import { fileURLToPath } from "node:url";
import path from "node:path";

const REPO_ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const SITE_ORIGIN = "https://billyx86.github.io/javascript-calculator/";

function readHead() {
    const html = readFileSync(path.join(REPO_ROOT, "index.html"), "utf8");
    const match = html.match(/<head\b[^>]*>([\s\S]*?)<\/head>/i);
    assert.ok(match, "expected <head>...</head> in index.html");
    return match[1];
}

function parseAttributes(tag) {
    const attrs = {};
    const re = /\b([a-zA-Z_:][-a-zA-Z0-9_:.]*)(?:\s*=\s*(?:"([^"]*)"|'([^']*)'|([^\s"'=<>`]+)))?/g;
    // Skip the tag name itself
    const body = tag.replace(/^<\s*[a-zA-Z0-9-]+/, "").replace(/\/?>$/, "");
    let m;
    while ((m = re.exec(body))) {
        const key = m[1].toLowerCase();
        const val = m[2] ?? m[3] ?? m[4] ?? "";
        attrs[key] = val;
    }
    return attrs;
}

function getHeadTags(head, tagName) {
    const re = new RegExp(`<${tagName}\\b[^>]*>`, "gi");
    return Array.from(head.matchAll(re), (m) => parseAttributes(m[0]));
}

function findMeta(head, attr, value) {
    return getHeadTags(head, "meta").find(
        (m) => (m[attr] ?? "").toLowerCase() === value.toLowerCase()
    );
}

function readPngDimensions(filePath) {
    const buf = readFileSync(filePath);
    const pngSig = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]);
    assert.ok(buf.length >= 24, `PNG file too small: ${filePath}`);
    assert.deepEqual(buf.subarray(0, 8), pngSig, `invalid PNG signature in ${filePath}`);
    assert.equal(buf.subarray(12, 16).toString("ascii"), "IHDR", `missing IHDR chunk in ${filePath}`);
    return {
        width: buf.readUInt32BE(16),
        height: buf.readUInt32BE(20),
    };
}

test("head declares charset, viewport, non-empty title, and non-empty meta description (#14)", () => {
    const head = readHead();
    const metas = getHeadTags(head, "meta");

    const charset = metas.find((m) => "charset" in m);
    assert.ok(charset, "expected <meta charset=\"...\">");
    assert.equal(charset.charset.toLowerCase(), "utf-8");

    const viewport = findMeta(head, "name", "viewport");
    assert.ok(viewport, "expected <meta name=\"viewport\">");
    assert.match(viewport.content ?? "", /width=device-width/i);

    const titleMatch = head.match(/<title\b[^>]*>([\s\S]*?)<\/title>/i);
    assert.ok(titleMatch, "expected <title> element");
    assert.ok(titleMatch[1].trim().length > 0, "expected non-empty <title>");

    const description = findMeta(head, "name", "description");
    assert.ok(description, "expected <meta name=\"description\">");
    assert.ok((description.content ?? "").trim().length > 0, "expected non-empty meta description");
});

test("head links to an existing local SVG favicon and apple-touch-icon (#14)", () => {
    const head = readHead();
    const links = getHeadTags(head, "link");

    const icon = links.find((l) => (l.rel ?? "").toLowerCase() === "icon");
    assert.ok(icon, "expected <link rel=\"icon\">");
    assert.equal(icon.type, "image/svg+xml");
    assert.ok(icon.href, "expected non-empty href on <link rel=\"icon\">");
    assert.ok(!/^https?:\/\//i.test(icon.href), "favicon href should be a local path");

    const iconPath = path.resolve(REPO_ROOT, icon.href);
    assert.ok(existsSync(iconPath) && statSync(iconPath).isFile(), `favicon file missing: ${icon.href}`);
    const svg = readFileSync(iconPath, "utf8");
    assert.match(svg, /<svg\b[^>]*>/i, "favicon.svg should contain an <svg> root element");

    const appleIcon = links.find((l) => (l.rel ?? "").toLowerCase() === "apple-touch-icon");
    assert.ok(appleIcon, "expected <link rel=\"apple-touch-icon\">");
    const applePath = path.resolve(REPO_ROOT, appleIcon.href);
    assert.ok(existsSync(applePath) && statSync(applePath).isFile(), `apple-touch-icon file missing: ${appleIcon.href}`);
});

test("every local href and src in head resolves to an existing file (#14)", () => {
    const head = readHead();
    const refRe = /<(?:link|script)\b[^>]*\b(?:href|src)=["']([^"']+)["'][^>]*>/gi;
    const localRefs = [];

    let m;
    while ((m = refRe.exec(head))) {
        const ref = m[1].trim();
        if (/^(?:https?:|data:|mailto:|\/\/)/i.test(ref)) continue;
        localRefs.push(ref);
    }

    assert.ok(localRefs.length >= 3, `expected at least 3 local head references, found ${localRefs.length}`);
    for (const ref of localRefs) {
        const cleanRef = ref.split(/[?#]/)[0];
        const resolved = path.resolve(REPO_ROOT, cleanRef);
        assert.ok(
            existsSync(resolved) && statSync(resolved).isFile(),
            `local head asset "${ref}" does not exist at ${resolved}`
        );
    }
});

test("canonical, Open Graph, and Twitter Card meta tags use the GitHub Pages URL and match og-image.png (#14)", () => {
    const head = readHead();
    const links = getHeadTags(head, "link");

    const canonical = links.find((l) => (l.rel ?? "").toLowerCase() === "canonical");
    assert.ok(canonical, "expected <link rel=\"canonical\">");
    assert.equal(canonical.href, SITE_ORIGIN);

    const ogTitle = findMeta(head, "property", "og:title");
    const ogDesc = findMeta(head, "property", "og:description");
    const ogType = findMeta(head, "property", "og:type");
    const ogUrl = findMeta(head, "property", "og:url");
    const ogImage = findMeta(head, "property", "og:image");
    const ogWidth = findMeta(head, "property", "og:image:width");
    const ogHeight = findMeta(head, "property", "og:image:height");

    assert.ok((ogTitle?.content ?? "").trim().length > 0, "expected non-empty og:title");
    assert.ok((ogDesc?.content ?? "").trim().length > 0, "expected non-empty og:description");
    assert.equal(ogType?.content, "website");
    assert.equal(ogUrl?.content, SITE_ORIGIN);
    assert.ok(ogImage?.content?.startsWith(SITE_ORIGIN), `og:image must start with ${SITE_ORIGIN}`);
    assert.equal(ogWidth?.content, "1200");
    assert.equal(ogHeight?.content, "630");

    const twCard = findMeta(head, "name", "twitter:card");
    const twTitle = findMeta(head, "name", "twitter:title");
    const twDesc = findMeta(head, "name", "twitter:description");
    const twImage = findMeta(head, "name", "twitter:image");

    assert.equal(twCard?.content, "summary_large_image");
    assert.ok((twTitle?.content ?? "").trim().length > 0, "expected non-empty twitter:title");
    assert.ok((twDesc?.content ?? "").trim().length > 0, "expected non-empty twitter:description");
    assert.ok(twImage?.content?.startsWith(SITE_ORIGIN), `twitter:image must start with ${SITE_ORIGIN}`);
    assert.equal(twImage?.content, ogImage?.content);

    // Verify committed og-image.png exists and IHDR dimensions match 1200x630
    const imageRel = ogImage.content.slice(SITE_ORIGIN.length);
    const imagePath = path.resolve(REPO_ROOT, imageRel);
    assert.ok(existsSync(imagePath) && statSync(imagePath).isFile(), `OG image missing at ${imagePath}`);

    const { width, height } = readPngDimensions(imagePath);
    assert.equal(width, Number(ogWidth.content), "PNG IHDR width should match og:image:width");
    assert.equal(height, Number(ogHeight.content), "PNG IHDR height should match og:image:height");
});
