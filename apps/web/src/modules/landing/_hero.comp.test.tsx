import assert from "node:assert/strict";
import test from "node:test";

import { renderToStaticMarkup } from "react-dom/server";

import { HeroSection } from "./_hero.comp";

const markup = renderToStaticMarkup(<HeroSection variant="full" />);
const compact = renderToStaticMarkup(<HeroSection variant="compact" />);

test("the hero clears the fixed header with the header-clear token", () => {
  assert.match(markup, /pt-header-clear/);
  assert.doesNotMatch(markup, /pt-28/);
});

test("the hero is a rounded panel in the accent with a height of its own", () => {
  assert.match(markup, /bg-accent/);
  assert.match(markup, /landing-hero-min-height/);
  assert.match(markup, /rounded-surface/);
});

test("the hero shows the cutouts from the list and no person photo", () => {
  assert.equal((markup.match(/data-hero-cutout/g) ?? []).length, 2);
  assert.doesNotMatch(markup, /hero-person/);
});

test("the primary action is a white button with accent text", () => {
  assert.match(
    markup,
    /<a\b(?=[^>]*href="\/shop")(?=[^>]*class="[^"]*\bbg-white\b)(?=[^>]*class="[^"]*\btext-accent\b)/,
  );
});

test("the compact hero keeps the title, the actions, the cutouts and the ground", () => {
  assert.match(compact, /data-landing-hero/);
  assert.match(compact, /pt-header-clear/);
  assert.match(compact, /bg-accent/);
  assert.equal((compact.match(/<h1\b/g) ?? []).length, 1);
  assert.equal((compact.match(/data-hero-cutout/g) ?? []).length, 2);
  assert.match(compact, /href="\/shop"/);
  assert.match(compact, /href="\/about-us"/);
});

test("only the full hero claims the height of the screen", () => {
  assert.doesNotMatch(compact, /min-height/);
});
