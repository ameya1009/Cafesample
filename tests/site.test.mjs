import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import vm from "node:vm";
import { fileURLToPath } from "node:url";

const rootDir = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const html = fs.readFileSync(path.join(rootDir, "index.html"), "utf8");
const css = fs.readFileSync(path.join(rootDir, "css", "style.css"), "utf8");
const mainJs = fs.readFileSync(path.join(rootDir, "js", "main.js"), "utf8");

test("local stylesheet and script references in index.html resolve to files on disk", () => {
  const localRefs = [];
  for (const match of html.matchAll(/<(?:link|script)\b[^>]*(?:href|src)="([^"]+)"/gi)) {
    const ref = match[1];
    if (!/^https?:\/\//i.test(ref) && !ref.startsWith("#")) {
      localRefs.push(ref);
    }
  }
  assert.ok(localRefs.includes("css/style.css"), "index.html must load css/style.css");
  assert.ok(localRefs.includes("js/main.js"), "index.html must load js/main.js");
  for (const ref of localRefs) {
    const resolved = path.join(rootDir, ref);
    assert.equal(fs.existsSync(resolved), true, `Missing local asset referenced in index.html: ${ref}`);
  }
});

test("every DOM ID queried by js/main.js exists in index.html", () => {
  const requiredIds = [
    "loader",
    "loader-fill",
    "cursor",
    "navbar",
    "hero",
    "hero-video-wrap",
    "hero-hud",
    "hud-roast",
    "res-form",
    "res-success",
    "btn-confirm",
    "g-minus",
    "g-plus",
    "g-count",
  ];

  for (const id of requiredIds) {
    assert.match(
      mainJs,
      new RegExp(`['"#]${id}['"]`),
      `Expected js/main.js to reference #${id}`,
    );
    assert.match(
      html,
      new RegExp(`id="${id}"`),
      `index.html is missing id="${id}" required by js/main.js`,
    );
  }
});

test("CSS classes toggled by js/main.js are defined in css/style.css", () => {
  const requiredClasses = ["hidden", "scrolled", "cursor-hover"];
  for (const cls of requiredClasses) {
    assert.match(
      mainJs,
      new RegExp(`classList\\.(?:add|remove|toggle)\\(['"]${cls}['"]\\)`),
      `Expected js/main.js to toggle class .${cls}`,
    );
    assert.match(
      css,
      new RegExp(`\\.${cls}(?=[\\s.{,:])`),
      `css/style.css is missing style rule for .${cls}`,
    );
  }
});

test("reservation form handler and guest stepper markup and runtime behavior work", () => {
  assert.match(html, /<form[^>]*id="res-form"[^>]*onsubmit="handleRes\(event\)"/);
  assert.match(html, /<button[^>]*id="g-minus"[^>]*>/);
  assert.match(html, /<span[^>]*id="g-count"[^>]*>2<\/span>/);
  assert.match(html, /<button[^>]*id="g-plus"[^>]*>/);
  assert.match(html, /<div[^>]*id="res-success"[^>]*hidden/);

  function makeElement(id, initialText = "") {
    const listeners = new Map();
    const attrs = new Map();
    return {
      id,
      textContent: initialText,
      innerHTML: initialText,
      style: {},
      classList: { add() {}, remove() {}, toggle() {} },
      addEventListener(type, fn) {
        if (!listeners.has(type)) listeners.set(type, []);
        listeners.get(type).push(fn);
      },
      dispatch(type, event = {}) {
        for (const fn of listeners.get(type) ?? []) fn(event);
      },
      getAttribute(name) {
        return attrs.get(name) ?? null;
      },
      setAttribute(name, val) {
        attrs.set(name, String(val));
      },
      removeAttribute(name) {
        attrs.delete(name);
      },
    };
  }

  const elements = new Map([
    ["loader", makeElement("loader")],
    ["loader-fill", makeElement("loader-fill")],
    ["cursor", makeElement("cursor")],
    ["navbar", makeElement("navbar")],
    ["hud-roast", makeElement("hud-roast", "Yirgacheffe Natural")],
    ["res-form", makeElement("res-form")],
    ["res-success", makeElement("res-success")],
    ["btn-confirm", makeElement("btn-confirm", "Confirm Reservation")],
    ["g-minus", makeElement("g-minus")],
    ["g-plus", makeElement("g-plus")],
    ["g-count", makeElement("g-count", "2")],
  ]);
  elements.get("res-success").setAttribute("hidden", "");

  const domContentLoadedHandlers = [];
  const scheduledTimeouts = [];

  const sandbox = {
    document: {
      body: { classList: { add() {}, remove() {} } },
      addEventListener(type, fn) {
        if (type === "DOMContentLoaded") domContentLoadedHandlers.push(fn);
      },
      getElementById(id) {
        return elements.get(id) ?? null;
      },
      querySelectorAll() {
        return [];
      },
      querySelector() {
        return null;
      },
    },
    window: {
      innerWidth: 1280,
      innerHeight: 720,
      scrollY: 0,
      matchMedia: () => ({ matches: false }),
      addEventListener() {},
      scrollTo() {},
    },
    gsap: {
      registerPlugin() {},
      to() {},
      fromTo() {},
      timeline: () => ({ to() { return this; } }),
    },
    ScrollTrigger: { create() {} },
    requestAnimationFrame() {},
    setInterval() { return 1; },
    clearInterval() {},
    setTimeout(fn) {
      scheduledTimeouts.push(fn);
      return scheduledTimeouts.length;
    },
  };
  sandbox.window.document = sandbox.document;
  vm.runInNewContext(mainJs, sandbox, { filename: "js/main.js" });

  for (const fn of domContentLoadedHandlers) fn();

  const gMinus = elements.get("g-minus");
  const gPlus = elements.get("g-plus");
  const gCount = elements.get("g-count");

  gMinus.dispatch("click");
  assert.equal(gCount.textContent, 1);
  gMinus.dispatch("click");
  assert.equal(gCount.textContent, 1, "stepper must not go below 1");
  for (let i = 0; i < 10; i++) gPlus.dispatch("click");
  assert.equal(gCount.textContent, 8, "stepper must clamp at 8");

  let prevented = false;
  sandbox.window.handleRes({ preventDefault() { prevented = true; } });
  assert.equal(prevented, true);
  assert.equal(elements.get("btn-confirm").textContent, "Processing...");
  for (const fn of scheduledTimeouts) fn();
  assert.equal(elements.get("res-form").style.display, "none");
  assert.equal(elements.get("res-success").getAttribute("hidden"), null);
});

test("accessibility landmarks, skip-link, unique nav aria-labels, focus-visible, and reduced-motion rules exist", () => {
  assert.match(html, /<main\b[^>]*id="main-content"/, "index.html must include <main id=\"main-content\">");
  assert.match(html, /<\/main>/, "index.html must close </main>");
  assert.match(
    html,
    /<a\b[^>]*class="skip-link"[^>]*href="#main-content"/,
    "index.html must include .skip-link pointing to #main-content",
  );

  const navTags = [...html.matchAll(/<nav\b([^>]*)>/gi)].map((m) => m[1]);
  assert.equal(navTags.length, 2, `Expected 2 <nav> landmarks, found ${navTags.length}`);
  const navLabels = navTags.map((attrs) => {
    const labelMatch = attrs.match(/\baria-label="([^"]+)"/i);
    assert.ok(labelMatch && labelMatch[1].trim().length > 0, `<nav${attrs}> must have a non-empty aria-label`);
    return labelMatch[1].trim();
  });
  assert.equal(new Set(navLabels).size, navLabels.length, "All <nav> aria-label values must be unique");

  assert.match(css, /\.skip-link\s*\{/, "css/style.css must define .skip-link styles");
  assert.match(css, /\.skip-link:focus\s*\{/, "css/style.css must define .skip-link:focus styles");
  assert.match(css, /:focus-visible\b[\s\S]*?outline:\s*2px\s+solid\s+var\(--amber\)/, "css/style.css must define :focus-visible outline styles");
  assert.match(
    css,
    /\.form-group\s+input:focus-visible[\s\S]*?\.form-group\s+select:focus-visible/,
    "css/style.css must ensure .form-group input/select :focus-visible overrides .form-group input outline: none",
  );
  assert.match(
    css,
    /@media\s*\(prefers-reduced-motion:\s*reduce\)\s*\{[\s\S]*animation-duration:\s*0\.01ms\s*!important;[\s\S]*animation-delay:\s*0s\s*!important;[\s\S]*transition-duration:\s*0\.01ms\s*!important;[\s\S]*transition-delay:\s*0s\s*!important;[\s\S]*\.hero-headline\s+\.line[\s\S]*\.reveal-el/,
    "css/style.css @media (prefers-reduced-motion: reduce) must disable animations/delays and keep hero/reveal elements visible",
  );
});

test("guest stepper controls have accessible labels, live region, and zero orphaned label elements", () => {
  const htmlWithoutComments = html.replace(/<!--[\s\S]*?-->/g, "");

  for (const id of ["g-minus", "g-plus"]) {
    const buttonMatch = htmlWithoutComments.match(
      new RegExp(`<button\\b[^>]*\\sid="${id}"[^>]*>`, "i"),
    );
    assert.ok(buttonMatch, `index.html must include <button id="${id}">`);
    const ariaLabelMatch = buttonMatch[0].match(/(?:^|\s)aria-label="([^"]*)"/i);
    assert.ok(
      ariaLabelMatch && ariaLabelMatch[1].trim().length > 0,
      `#${id} must have a non-empty aria-label attribute`,
    );
  }

  const countMatch = htmlWithoutComments.match(/<span\b[^>]*\sid="g-count"[^>]*>/i);
  assert.ok(countMatch, 'index.html must include <span id="g-count">');
  assert.match(
    countMatch[0],
    /(?:^|\s)aria-live="polite"/i,
    '#g-count must include aria-live="polite"',
  );

  assert.match(
    htmlWithoutComments,
    /<span\b(?=[^>]*\sclass="(?:[^"]*\s)?stepper-label(?:\s[^"]*)?")(?=[^>]*\sid="guests-label")[^>]*>/i,
    'index.html must include <span class="stepper-label" id="guests-label">',
  );
  assert.match(
    htmlWithoutComments,
    /<div\b(?=[^>]*\sclass="(?:[^"]*\s)?stepper(?:\s[^"]*)?")(?=[^>]*\srole="group")(?=[^>]*\saria-labelledby="guests-label")[^>]*>/i,
    '.stepper must include role="group" and aria-labelledby="guests-label"',
  );
  assert.match(
    css,
    /\.form-group\s+label,\s*\.form-group\s+\.stepper-label\s*\{/,
    "css/style.css must share .form-group label typography with .form-group .stepper-label",
  );

  const labelTags = [...htmlWithoutComments.matchAll(/<label\b([^>]*)>/gi)];
  assert.ok(labelTags.length > 0, "Expected form <label> elements in index.html");
  for (const match of labelTags) {
    const attrs = match[1];
    const forMatch = attrs.match(/(?:^|\s)for="([^"]*)"/i);
    assert.ok(
      forMatch && forMatch[1].trim().length > 0,
      `Orphaned <label${attrs}> found without a non-empty for attribute`,
    );
    const targetId = forMatch[1].trim().replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
    assert.ok(
      new RegExp(
        `<(?:input|select|textarea|button|meter|output|progress)\\b[^>]*\\sid="${targetId}"`,
        "i",
      ).test(htmlWithoutComments),
      `<label for="${forMatch[1].trim()}"> must reference a labelable form control id in index.html`,
    );
  }
});
