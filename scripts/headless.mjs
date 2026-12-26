/*
 * Reusable headless-browser harness — the committed replacement for the long-lost `scripts/shot.mjs`.
 * GLSL shaders compile only at runtime, so `tsc`/`vite build`/`verify:campaign` all pass a broken
 * shader; the only way to catch it is to boot the real game in a real WebGL context and watch the
 * console. This wraps Playwright (devDependency) + software WebGL (swiftshader/ANGLE) so any script can
 * launch the game, collect console/page errors, and screenshot.
 *
 * `verify:render` (scripts/verify-render.mjs) is the boot/shader smoke gate built on this; reuse `boot`
 * + `screenshot` for one-off captures too. The game exposes `window.__game` only when `?qa` (or DEV)
 * is present (see src/three/main.ts), so QA/headless URLs must carry `?qa`.
 */
import { chromium } from 'playwright';

// Software-WebGL flags proven in .og-shot.cjs — swiftshader gives a real GL context with no GPU, so
// shaders genuinely compile (the whole point) on a headless CI box.
export const GL_ARGS = [
  '--no-sandbox',
  '--use-angle=swiftshader',
  '--use-gl=angle',
  '--ignore-gpu-blocklist',
  '--enable-unsafe-swiftshader',
];

export async function launchBrowser() {
  return chromium.launch({ headless: true, args: GL_ARGS });
}

// Shader/GL compile-link failures — ALWAYS fatal (this is the class verify:campaign can't see).
const SHADER_RE = /THREE\.WebGLProgram|Shader Error|shader.*(compile|link)|GL_INVALID|WebGL:? INVALID|VALIDATE_STATUS|gl\.getProgramInfoLog|program info log/i;
// Benign console noise in a local preview (no edge analytics, no Supabase env, favicons may 404).
// The front door ('/') fires best-effort live-wildfire fetches (CIFFC/CWFIS/GWIS) + CARTO/Natural-Earth
// map tiles; their failure is handled honestly in-page (degrades to "unavailable"), so a third-party
// outage or a network-restricted CI runner must NOT false-fail this shader/boot gate — allowlist those
// hosts. Chromium leaves the URL out of the message ("the server responded with a status of 400 ()"), so
// `boot` appends it: a host here is matched by name, and any other failure says what failed. A network-LAYER
// failure (CORS / DNS / blocked egress, common on a CI runner) logs a URL-less "Failed to load
// resource: net::ERR_*", so we allowlist that whole class too. Safe: the per-route DOM render
// assertions (buttons / text / canvas present) stay authoritative, so a genuinely blank or crashed page
// still fails — only the benign resource-load network noise is silenced, never a real boot/shader bug.
const BENIGN_RE =
  /favicon|og-image|apple-touch|manifest\.json|site\.webmanifest|cloudflareinsights|supabase|leaderboard|robots\.txt|ciffc|cwfis|cartocdn|basemaps|ies-ows\.jrc\.ec\.europa\.eu|geo\.weather\.gc\.ca|arcgisonline|Failed to load resource: net::ERR_/i;

/** Split collected console/page messages into fatal shader errors vs. other (non-benign) errors. */
export function classify(messages) {
  const shader = messages.filter((m) => SHADER_RE.test(m));
  const errors = messages.filter((m) => !SHADER_RE.test(m) && !BENIGN_RE.test(m));
  return { shader, errors };
}

/**
 * Open a page, wire up error capture, navigate, and wait for `ready` (a function evaluated in the page).
 * Returns the page + the live `messages` array (console errors + pageerrors + crash), which keeps
 * filling after this resolves — read it AFTER any settle/drive so late shader compiles are caught.
 */
export async function boot(browser, { url, viewport = { width: 1280, height: 720 }, ready, timeout = 60000 }) {
  const ctx = await browser.newContext({ viewport, deviceScaleFactor: 1 });
  const page = await ctx.newPage();
  const messages = [];
  page.on('console', (m) => {
    if (m.type() !== 'error') return;
    const text = m.text().slice(0, 300);
    const from = /^Failed to load resource/.test(text) && m.location().url;
    messages.push(from ? `${text} ${from.slice(0, 200)}` : text);
  });
  page.on('pageerror', (e) => messages.push('PAGEERROR ' + String((e && e.stack) || e).slice(0, 300)));
  page.on('crash', () => messages.push('PAGE CRASH'));
  try {
    await page.goto(url, { waitUntil: 'load', timeout });
    if (ready) await page.waitForFunction(ready, { timeout });
  } catch (e) {
    messages.push('BOOT TIMEOUT/ERROR: ' + String(e).slice(0, 200));
  }
  return { ctx, page, messages };
}

/** Capture a JPEG (resurrects the shot.mjs convenience). */
export async function screenshot(page, path, opts = {}) {
  await page.screenshot({ path, type: 'jpeg', quality: 84, ...opts });
}

export const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
