const fs = require('fs');
const path = require('path');
const assert = require('assert');

console.log('[TEST] Starting ZTDS Interactive Trust Badge Generator Test Suite...');

const badgeHtmlPath = path.join(__dirname, '../badge/index.html');
const badgeJsPath = path.join(__dirname, '../assets/js/pages/badge.js');
const badgeHtml = fs.readFileSync(badgeHtmlPath, 'utf8');
const badgeJs = fs.readFileSync(badgeJsPath, 'utf8');

// --> Test 1: DOM Elements & Structural Controls
console.log('\n--> Test 1: DOM Elements & Structural Controls');
const requiredIds = [
  'slugInput',
  'registryQuickSelect',
  'registryStatusPill',
  'themeSelector',
  'themeDarkBtn',
  'themeLightBtn',
  'tierSelector',
  'customLabelInput',
  'clearCustomLabelBtn',
  'badgePreviewContainer',
  'badgePreviewLink',
  'badgeSvgMount',
  'canvasBgSwitcher',
  'canvasZoomSwitcher',
  'btnDownloadBadgeSvg',
  'codeMd',
  'codeHtml',
  'codeSvg',
  'codeReact'
];

requiredIds.forEach(id => {
  assert(badgeHtml.includes(`id="${id}"`), `Must contain element with id="${id}"`);
});
console.log('    [PASS] All 18 core DOM elements and structural controls verified.');

// --> Test 2: Badge Visual Theme Switcher
console.log('\n--> Test 2: Badge Visual Theme Switcher');
assert(badgeHtml.includes('data-theme="dark"'), 'Must have dark theme switcher button');
assert(badgeHtml.includes('data-theme="light"'), 'Must have light theme switcher button');
assert(badgeHtml.includes('Dark Badge'), 'Must have Dark Badge label');
assert(badgeHtml.includes('Light Badge'), 'Must have Light Badge label');
console.log('    [PASS] Dark & Light theme switcher buttons verified.');

// --> Test 3: Conformance Tiers Coverage (including AIR-GAPPED)
console.log('\n--> Test 3: Conformance Tiers Coverage');
const requiredTiers = [
  'VERIFIED',
  'SOVEREIGN',
  'NO SUBPROCESSOR',
  'AIR-GAPPED',
  'SELF-ATTESTED'
];

requiredTiers.forEach(tier => {
  assert(badgeHtml.includes(`data-tier="${tier}"`), `Must support conformance tier: ${tier}`);
});
console.log('    [PASS] All 5 conformance tiers including AIR-GAPPED verified.');

// --> Test 4: Quick Preset Label Chips
console.log('\n--> Test 4: Quick Preset Label Chips');
const requiredPresets = [
  'WASM-ONLY',
  'AIR-GAPPED',
  'ART-32-ALIGNED',
  'PCI-DSS',
  'ZERO-EGRESS',
  'SOC-2-READY',
  'OFFLINE-FIRST'
];

requiredPresets.forEach(preset => {
  assert(badgeHtml.includes(`data-preset="${preset}"`), `Must include quick label chip for: ${preset}`);
});
console.log('    [PASS] All 7 quick preset label chips verified.');

// --> Test 5: Live Preview Canvas Controls (Background & Zoom)
console.log('\n--> Test 5: Live Preview Canvas Controls (Background & Zoom)');
assert(badgeHtml.includes('data-bg="light"'), 'Must support light canvas background');
assert(badgeHtml.includes('data-bg="dark"'), 'Must support dark canvas background');
assert(badgeHtml.includes('data-bg="grid"'), 'Must support grid canvas background');
assert(badgeHtml.includes('data-zoom="1"'), 'Must support 1x zoom');
assert(badgeHtml.includes('data-zoom="1.5"'), 'Must support 1.5x zoom');
assert(badgeHtml.includes('data-zoom="2"'), 'Must support 2x zoom');
console.log('    [PASS] Canvas background switcher and retina zoom controls verified.');

// --> Test 6: Certified Solutions Quick Select from Registry
console.log('\n--> Test 6: Certified Solutions Quick Select from Registry');
const expectedSolutions = [
  'privacyscrubber-web',
  'privacyscrubber-extension',
  'privacyscrubber-mcp',
  'privacyscrubber-sdk',
  'ztds-core',
  'ztds-python',
  'ztds-mcp',
  'langchain-ztds',
  'llamaindex-ztds',
  'ollama-ztds-filter',
  'envoy-ztds-wasm',
  'fastmcp-ztds'
];

expectedSolutions.forEach(slug => {
  assert(badgeHtml.includes(`value="${slug}"`), `Quick select must include certified solution: ${slug}`);
});
console.log('    [PASS] 12 flagship certified solutions verified in quick select.');

// --> Test 7: Dynamic API Handler Test (api/badge.js)
console.log('\n--> Test 7: Dynamic API Handler Test (api/badge.js)');
const badgeApi = require('../api/badge.js');

function testBadgeRequest(query) {
  let output = '';
  let status = 0;
  let headers = {};
  const req = { query };
  const res = {
    setHeader: (k, v) => { headers[k] = v; },
    status: (s) => {
      status = s;
      return {
        send: (body) => { output = body; }
      };
    }
  };
  badgeApi(req, res);
  return { status, headers, output };
}

// 7a: Default Dark Theme
const darkRes = testBadgeRequest({ slug: 'privacyscrubber-web' });
assert.strictEqual(darkRes.status, 200);
assert(darkRes.output.includes('fill="#0f172a"'), 'Dark theme must have slate-900 left wing');
assert(darkRes.output.includes('fill="#f8fafc"'), 'Dark theme must have white text for ZTDS');
assert(darkRes.output.includes('VERIFIED'), 'Must display VERIFIED');

// 7b: Light Theme
const lightRes = testBadgeRequest({ slug: 'privacyscrubber-web', theme: 'light' });
assert.strictEqual(lightRes.status, 200);
assert(lightRes.output.includes('fill="#f1f5f9"'), 'Light theme must have slate-100 left wing');
assert(lightRes.output.includes('fill="#0f172a"'), 'Light theme must have dark text for ZTDS');
assert(lightRes.output.includes('stroke="#cbd5e1"'), 'Light theme must have slate-300 border');

// 7c: AIR-GAPPED Tier
const airGappedRes = testBadgeRequest({ slug: 'privacyscrubber-web', tier: 'air-gapped' });
assert.strictEqual(airGappedRes.status, 200);
assert(airGappedRes.output.includes('AIR-GAPPED'), 'Must display AIR-GAPPED');
assert(airGappedRes.output.includes('fill="#4f46e5"'), 'AIR-GAPPED tier must have indigo right wing');

// 7d: NO SUBPROCESSOR (?tier=dpa backward-compat) in Light Theme
const dpaLightRes = testBadgeRequest({ slug: 'privacyscrubber-web', tier: 'dpa', theme: 'light' });
assert.strictEqual(dpaLightRes.status, 200);
assert(dpaLightRes.output.includes('NO SUBPROCESSOR'), 'Must display NO SUBPROCESSOR');
assert(dpaLightRes.output.includes('fill="#047857"'), 'DPA light theme must have emerald text');
assert.strictEqual(dpaLightRes.headers['Content-Type'], 'image/svg+xml; charset=utf-8', 'Badge Content-Type must specify utf-8 charset');

// 7d-bis: HTTP method validation (OPTIONS -> 204, POST -> 405)
{
  let optStatus = 0;
  let optEnded = false;
  badgeApi({ method: 'OPTIONS', query: {} }, {
    setHeader: () => {},
    status: (s) => { optStatus = s; return { end: () => { optEnded = true; }, send: () => {}, json: () => {} }; }
  });
  assert.strictEqual(optStatus, 204, 'OPTIONS preflight must return 204');
  assert.strictEqual(optEnded, true, 'OPTIONS preflight must end response');

  let postStatus = 0;
  badgeApi({ method: 'POST', query: {} }, {
    setHeader: () => {},
    status: (s) => { postStatus = s; return { json: () => {}, send: () => {}, end: () => {} }; }
  });
  assert.strictEqual(postStatus, 405, 'POST to badge endpoint must return 405');
}

// 7e: Custom Label & SVG XSS Sanitization
const customRes = testBadgeRequest({ slug: 'my-app', label: 'WASM-ONLY' });
assert.strictEqual(customRes.status, 200);
assert(customRes.output.includes('WASM-ONLY'), 'Must render custom label WASM-ONLY');

const xssRes = testBadgeRequest({ slug: 'my-app', label: '</text><script>alert(1)</script><text>' });
assert.strictEqual(xssRes.status, 200);
assert(!xssRes.output.includes('<script') && !xssRes.output.includes('<SCRIPT'), 'Must strip XML/SVG script tags from label');

// 7f: Level 1 Protected Web Domain Lookup (data/domains.json)
const domainRes1 = testBadgeRequest({ slug: 'barrelswood.com' });
assert.strictEqual(domainRes1.status, 200);
assert(domainRes1.output.includes('VERIFIED') && domainRes1.output.includes('fill="#059669"'), 'Verified domain barrelswood.com must render Emerald VERIFIED badge');

const domainRes2 = testBadgeRequest({ slug: 'barrelswood-com-ztds' });
assert.strictEqual(domainRes2.status, 200);
assert(domainRes2.output.includes('VERIFIED') && domainRes2.output.includes('fill="#059669"'), 'Certificate badge slug barrelswood-com-ztds must render Emerald VERIFIED badge');

const domainRes3 = testBadgeRequest({ domain: 'https://www.barrelswood.com/contact-us/' });
assert.strictEqual(domainRes3.status, 200);
assert(domainRes3.output.includes('VERIFIED') && domainRes3.output.includes('fill="#059669"'), '?domain= query param must normalize and resolve verified Level 1 domain');

// 7f-bis: Anti-Spoofing & Tier Color Parity Regressions
const spoofAliasRes = testBadgeRequest({ slug: 'evil-privacyscrubber-scam' });
assert.strictEqual(spoofAliasRes.status, 200);
assert(spoofAliasRes.output.includes('SELF-ATTESTED') && spoofAliasRes.output.includes('fill="#d97706"'), 'Substring privacyscrubber must NOT spoof VERIFIED badge');
assert(!spoofAliasRes.output.includes('VERIFIED') && !spoofAliasRes.output.includes('fill="#059669"'), 'Spoofed slug must not receive emerald VERIFIED fill');

const spoofStatusRes = testBadgeRequest({ slug: 'unverified-corp', status: 'verified' });
assert.strictEqual(spoofStatusRes.status, 200);
assert(spoofStatusRes.output.includes('SELF-ATTESTED') && spoofStatusRes.output.includes('fill="#d97706"'), 'Unverified slug must not spoof ?status=verified');

const spoofTierRes = testBadgeRequest({ slug: 'unverified-corp', tier: 'air-gapped' });
assert.strictEqual(spoofTierRes.status, 200);
assert(spoofTierRes.output.includes('SELF-ATTESTED') && spoofTierRes.output.includes('fill="#d97706"'), 'Unverified slug must not spoof ?tier=air-gapped');

const spoofLabelRes = testBadgeRequest({ slug: 'unverified-corp', label: 'VERIFIED' });
assert.strictEqual(spoofLabelRes.status, 200);
assert(spoofLabelRes.output.includes('SELF-ATTESTED') && !spoofLabelRes.output.includes('>VERIFIED<'), 'Unverified slug must not spoof ?label=VERIFIED');

const verifiedCustomColorRes = testBadgeRequest({ slug: 'privacyscrubber-web', tier: 'dpa', label: 'WASM-ONLY' });
assert.strictEqual(verifiedCustomColorRes.status, 200);
assert(verifiedCustomColorRes.output.includes('WASM-ONLY') && verifiedCustomColorRes.output.includes('fill="#0f172a"'), 'Verified custom label must preserve tier color');

// 7g: Shared Navigation Modal/Drawer Scroll-Lock & Escape Guard (nav.js)
const navJs = fs.readFileSync(path.join(__dirname, '../nav.js'), 'utf8');
assert(navJs.includes('function getOpenDialogs()'), 'nav.js must define getOpenDialogs() to exclude closed #mobile-drawer');
assert(!navJs.includes("querySelectorAll('[role=\"dialog\"]:not(.hidden)')"), 'nav.js must not match closed #mobile-drawer via [role="dialog"]:not(.hidden)');

console.log('    [PASS] Dynamic API endpoint passed all theme, tier, custom label, and XSS sanitization validations.');

// --> Test 8: Mobile Touch Target & Ergonomics
console.log('\n--> Test 8: Mobile Touch Target & Ergonomics');
assert(badgeHtml.includes('touch-target'), 'Must contain touch-target utility classes');
assert(badgeHtml.includes('min-h-[44px]'), 'Must enforce min-h-[44px] on primary action targets');
console.log('    [PASS] Mobile touch target ergonomics verified.');

// --> Test 9: Zero-Emoji Policy Audit
console.log('\n--> Test 9: Zero-Emoji Policy Audit');
const emojiRegex = /[\u{1F300}-\u{1F9FF}\u{2600}-\u{26FF}\u{2700}-\u{27BF}]/u;
assert(!emojiRegex.test(badgeHtml), 'badge/index.html must contain ZERO emojis');
const apiBadgeCode = fs.readFileSync(path.join(__dirname, '../api/badge.js'), 'utf8');
assert(!emojiRegex.test(apiBadgeCode), 'api/badge.js must contain ZERO emojis');
console.log('    [PASS] Zero emojis verified across badge HTML and API.');

// --> Test 10: Brand Spelling SSOT ("BrandMeWeb" single word rule)
console.log('\n--> Test 10: Brand Spelling SSOT');
assert(badgeHtml.includes('BrandMeWeb'), 'Must contain BrandMeWeb');
assert(!badgeHtml.includes('Brand Me Web'), 'Must not contain Brand Me Web with spaces');
console.log('    [PASS] Strict single-word BrandMeWeb spelling verified.');

// --> Test 11: Multi-Registry Client Hydration (Fellows & Domains + Dot-Preserving Deep Links)
console.log('\n--> Test 11: Multi-Registry Client Hydration & Domain Deep-Linking');
assert(badgeHtml.includes('/assets/js/pages/badge.js'), 'badge/index.html must load external /assets/js/pages/badge.js');
assert(badgeJs.includes("fetch('/data/fellows.json')"), 'badge.js must fetch /data/fellows.json');
assert(badgeJs.includes("fetch('/data/domains.json')"), 'badge.js must fetch /data/domains.json');
assert(badgeJs.includes("params.get('domain')"), 'badge.js must support ?domain= query param');
assert(badgeJs.includes('replace(/[^a-z0-9.-]/g'), 'badge.js must preserve dots in domain slugs');
assert(badgeJs.includes('https://ztds.ai/verify/?domain='), 'badge.js must link domain badges to /verify/?domain=');
assert(badgeJs.includes('badgePreviewLink.href = verifyUrl'), 'badge.js must sync live preview link href');
console.log('    [PASS] Fellows/Domains fetch, dot-preserving URL hydration, and domain verify routing verified.');

console.log('\n[SUMMARY] ALL 11 INTERACTIVE TRUST BADGE GENERATOR TESTS PASSED WITH 100% SUCCESS.\n');
