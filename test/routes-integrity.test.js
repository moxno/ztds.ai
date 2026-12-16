/**
 * ZTDS.ai Routes Integrity & Compliance Test Suite
 * Validates HTML5 document structure, meta tags, zero-emoji policy, and BrandMeWeb spelling SSOT.
 */

const fs = require('fs');
const path = require('path');
const assert = require('assert');

console.log('[TEST] Starting ZTDS Routes Integrity & Compliance Verification Suite...\n');

const rootDir = path.join(__dirname, '..');

const prodPages = [
  'index.html',
  'standard/index.html',
  'ciso/index.html',
  'ciso/memo.html',
  'sdk/index.html',
  'whitepaper/index.html',
  'scanner/index.html',
  'registry/index.html',
  'companies/index.html',
  'fellows/index.html',
  'governance/index.html',
  'badge/index.html',
  'verify/index.html',
  'certification/index.html',
  'apply/index.html',
  'roi/index.html',
  'security/index.html',
  'privacy/index.html',
  'terms/index.html',
  'accessibility/index.html',
  'inspector/index.html',
  'soc2/index.html',
  'deck/index.html',
  'agency/index.html',
  'fellows/ilya-sibiryakov/index.html',
  'fellows/cliford-fanyuy/index.html',
  'companies/brandmeweb/index.html',
  'companies/privacyscrubber/index.html',
  'companies/learningcenterusa/index.html',
  'case-studies/index.html',
  'evidentiary-sovereignty/index.html',
  'mcp/index.html',
  'benchmarks/index.html',
  'blueprints/index.html',
  'compliance/index.html',
  'ciso/memo/index.html',
  'ietf/index.html',
  'ietf/draft-sibiryakov-ztds-protocol-01/index.html',
  'ietf/draft-sibiryakov-ztds-protocol-02/index.html',
  'docs/index.html',
  'docs/legal/index.html',
  '404.html'
];

// Test 1: HTML5 Document Structure & Essential Meta Tags
console.log('--> Test 1: HTML5 Document Structure & Meta Tags');
let metaChecks = 0;
for (const relPath of prodPages) {
  const fullPath = path.join(rootDir, relPath);
  assert(fs.existsSync(fullPath), `Missing production route: ${relPath}`);
  const html = fs.readFileSync(fullPath, 'utf8');

  // Title check
  const titleMatch = html.match(/<title>([^<]+)<\/title>/i);
  assert(titleMatch && titleMatch[1].trim().length > 5, `Missing or empty <title> in ${relPath}`);
  assert(
    titleMatch[1].includes('ZTDS') || titleMatch[1].includes('BrandMeWeb'),
    `Title in ${relPath} must include ZTDS or BrandMeWeb entity: "${titleMatch[1]}"`
  );

  // Canonical tag check
  const canonicalMatch = html.match(/<link\s+[^>]*rel=["']canonical["'][^>]*href=["']([^"']+)["']/i);
  assert(canonicalMatch && canonicalMatch[1].startsWith('https://ztds.ai'), `Missing or invalid canonical tag in ${relPath}`);

  // Viewport check
  assert(/<meta\s+[^>]*name=["']viewport["']/i.test(html), `Missing viewport meta in ${relPath}`);

  // OpenGraph check
  assert(/<meta\s+[^>]*property=["']og:title["']/i.test(html), `Missing og:title in ${relPath}`);
  assert(/<meta\s+[^>]*property=["']og:description["']/i.test(html), `Missing og:description in ${relPath}`);

  // Robots, theme-color & raster icon checks
  const noindexProdPages = new Set([
    '404.html',
    'deck/index.html',
    'ietf/draft-sibiryakov-ztds-protocol-01/index.html'
  ]);
  const vercelCfg = JSON.parse(fs.readFileSync(path.join(rootDir, 'vercel.json'), 'utf8'));
  const removedCompanySlugs = [
    'apex-health-ai',
    'lex-veritas-legal',
    'aegis-fintech',
    'cloudscale-saas',
    'valkyrie-defense',
    'cybershield-siem',
    'talenthub-hr'
  ];
  for (const slug of removedCompanySlugs) {
    const redir = (vercelCfg.redirects || []).find(r => r.source === `/companies/${slug}(/)?`);
    assert(redir && redir.destination === '/companies/' && redir.permanent === true, `vercel.json must permanently redirect /companies/${slug}(/)? to /companies/`);
  }
  if (noindexProdPages.has(relPath)) {
    assert(
      /<meta\s+[^>]*name=["']robots["'][^>]*content=["']noindex,\s*follow["']/i.test(html),
      `${relPath} must have robots="noindex, follow"`
    );
  } else {
    assert(
      /<meta\s+[^>]*name=["']robots["'][^>]*content=["'][^"']*max-image-preview:large/i.test(html),
      `Missing robots max-image-preview:large directive in ${relPath}`
    );
  }
  assert(/<meta\s+[^>]*name=["']theme-color["']/i.test(html), `Missing theme-color meta in ${relPath}`);
  assert(/href=["']\/assets\/img\/favicon-48\.png["']/i.test(html), `Missing raster favicon-48.png in ${relPath}`);
  assert(/href=["']\/assets\/img\/apple-touch-icon\.png["']/i.test(html), `Missing apple-touch-icon.png in ${relPath}`);

  // Ensure JSON-LD does not use SVG for Organization.logo
  const jsonLdBlocks = [...html.matchAll(/<script[^>]*type=["']application\/ld\+json["'][^>]*>([\s\S]*?)<\/script>/gi)];
  for (const block of jsonLdBlocks) {
    assert(!block[1].includes('favicon.svg'), `JSON-LD in ${relPath} must use raster logo-512.png instead of favicon.svg`);
  }

  metaChecks++;
}
console.log(`    [PASS] All ${metaChecks} production routes have valid titles, canonicals, OG, robots, and raster icons.`);

// Test 2: Zero-Emoji Compliance Audit across HTML & JSON
console.log('--> Test 2: Zero-Emoji Compliance Audit (Strict Policy)');
const emojiRegex = /[\u{1F300}-\u{1F5FF}\u{1F600}-\u{1F64F}\u{1F680}-\u{1F6FF}\u{1F700}-\u{1F77F}\u{1F780}-\u{1F7FF}\u{1F800}-\u{1F8FF}\u{1F900}-\u{1F9FF}\u{1FA00}-\u{1FA6F}\u{1FA70}-\u{1FAFF}\u{2600}-\u{26FF}\u{2700}-\u{27BF}]/u;

const scanFiles = [
  ...prodPages,
  'data/registry.json',
  'data/companies.json',
  'data/fellows.json'
];

let emojiViolations = [];
for (const relPath of scanFiles) {
  const fullPath = path.join(rootDir, relPath);
  const content = fs.readFileSync(fullPath, 'utf8');
  const lines = content.split('\n');
  lines.forEach((line, index) => {
    if (emojiRegex.test(line)) {
      emojiViolations.push({ file: relPath, line: index + 1, content: line.trim() });
    }
  });
}

assert.strictEqual(
  emojiViolations.length,
  0,
  `Detected emoji violations:\n${JSON.stringify(emojiViolations, null, 2)}`
);
console.log(`    [PASS] 0 emoji characters detected across ${scanFiles.length} production files.`);

// Test 3: Brand Spelling SSOT (BrandMeWeb - Never "Brand Me Web")
console.log('--> Test 3: Brand Spelling SSOT ("BrandMeWeb" single word rule)');
const improperBrandRegex = /\bBrand\s+Me\s+Web\b/i;
let brandViolations = [];

for (const relPath of scanFiles) {
  const fullPath = path.join(rootDir, relPath);
  const content = fs.readFileSync(fullPath, 'utf8');
  const lines = content.split('\n');
  lines.forEach((line, index) => {
    if (improperBrandRegex.test(line)) {
      brandViolations.push({ file: relPath, line: index + 1, snippet: line.trim() });
    }
  });
}

assert.strictEqual(
  brandViolations.length,
  0,
  `Detected incorrect brand spelling (must be 'BrandMeWeb'):\n${JSON.stringify(brandViolations, null, 2)}`
);
console.log(`    [PASS] 0 brand spelling defects found. "BrandMeWeb" strictly verified.`);

// Test 4: Critical Static Assets Integrity
console.log('--> Test 4: Critical Static Assets Integrity');
const criticalAssets = [
  'styles.css',
  'favicon.svg',
  'favicon.ico',
  'public/favicon.ico',
  'site.webmanifest',
  'public/site.webmanifest',
  'assets/img/favicon-48.png',
  'assets/img/favicon-96.png',
  'assets/img/favicon-192.png',
  'assets/img/apple-touch-icon.png',
  'assets/img/logo-512.png',
  'nav.js',
  'robots.txt',
  'sitemap.xml',
  'llms.txt',
  'llms-full.txt'
];

for (const asset of criticalAssets) {
  const fullPath = path.join(rootDir, asset);
  assert(fs.existsSync(fullPath), `Critical static asset missing: ${asset}`);
  const stats = fs.statSync(fullPath);
  assert(stats.size > 0, `Critical asset is empty: ${asset}`);
}
console.log(`    [PASS] All ${criticalAssets.length} critical assets verified and non-empty.`);

// Test 5: Desktop Navigation & Mobile Drawer Structural Invariant
console.log('--> Test 5: Desktop Navigation & Mobile Drawer Structural Invariant');
const canonicalNavLinks = [
  '/standard/',
  '/mcp/',
  '/sdk/',
  '/frameworks/',
  '/benchmarks/',
  '/ciso/'
];

for (const relPath of prodPages) {
  const fullPath = path.join(rootDir, relPath);
  const html = fs.readFileSync(fullPath, 'utf8');

  // Verify desktop navigation 6 canonical links in exact order with whitespace-nowrap
  const desktopNavMatch = html.match(/<nav[^>]*id=["']desktop-nav["'][^>]*>([\s\S]*?)<\/nav>/i);
  if (desktopNavMatch) {
    const navContent = desktopNavMatch[1];
    const linkMatches = [...navContent.matchAll(/<a\s+[^>]*href=["']([^"']+)["'][^>]*>([\s\S]*?)<\/a>/gi)];
    const hrefs = linkMatches.map(m => m[1]);

    assert.strictEqual(
      hrefs.length,
      canonicalNavLinks.length,
      `Desktop nav in ${relPath} must have ${canonicalNavLinks.length} links, found ${hrefs.length}`
    );

    canonicalNavLinks.forEach((expectedHref, idx) => {
      assert(
        hrefs[idx] === expectedHref,
        `Desktop nav link #${idx + 1} in ${relPath} is "${hrefs[idx]}", expected "${expectedHref}"`
      );
    });

    linkMatches.forEach((m, idx) => {
      assert(
        m[0].includes('whitespace-nowrap'),
        `Desktop nav link "${hrefs[idx]}" in ${relPath} missing "whitespace-nowrap" class`
      );
    });
  }

  // Verify mobile drawer backdrop and drawer classes + canonical links
  if (html.includes('id="mobile-drawer"')) {
    assert(
      html.includes('id="mobile-backdrop" class="mobile-nav-backdrop drawer-backdrop"'),
      `Missing #mobile-backdrop classes in ${relPath}`
    );
    assert(
      html.includes('id="mobile-drawer" class="mobile-nav-drawer drawer"'),
      `Missing #mobile-drawer classes in ${relPath}`
    );
    const mobileDrawerMatch = html.match(/<aside[^>]*id=["']mobile-drawer["'][^>]*>([\s\S]*?)<\/aside>/i);
    assert(mobileDrawerMatch, `Could not parse #mobile-drawer in ${relPath}`);
    const drawerContent = mobileDrawerMatch[1];
    canonicalNavLinks.forEach(expectedHref => {
      assert(
        drawerContent.includes(`href="${expectedHref}"`),
        `Mobile drawer in ${relPath} missing canonical link "${expectedHref}"`
      );
    });
  }
}
console.log(`    [PASS] Desktop navigation and mobile drawer structural invariant verified across all routes.`);

// Test 6: Fellow Profiles Architecture & Layout Invariant
console.log('--> Test 6: Fellow Profiles Architecture & Layout Invariant');
const fellowPages = [
  'fellows/ilya-sibiryakov/index.html',
  'fellows/cliford-fanyuy/index.html'
];

for (const relPath of fellowPages) {
  const fullPath = path.join(rootDir, relPath);
  assert(fs.existsSync(fullPath), `Fellow profile missing: ${relPath}`);
  const html = fs.readFileSync(fullPath, 'utf8');

  // Verify responsive 2-column layout grid: lg:grid-cols-3 and lg:col-span-2
  assert(
    html.includes('grid grid-cols-1 lg:grid-cols-3'),
    `Missing 3-column responsive grid container in ${relPath}`
  );
  assert(
    html.includes('lg:col-span-2'),
    `Missing lg:col-span-2 main content column in ${relPath}`
  );

  // Verify Specs Grid exists
  assert(
    html.includes('Specs Grid') || html.includes('FELLOWSHIP TIER'),
    `Missing Specs Grid in ${relPath}`
  );

  // Verify Badge section with interactive CSP-safe copy buttons (data-ztds-copy / ztdsCopy)
  assert(
    html.includes('data-ztds-copy') || html.includes('ztdsCopy'),
    `Missing data-ztds-copy / ztdsCopy button triggers in ${relPath}`
  );
  assert(
    html.includes('Copy Markdown') && html.includes('Copy HTML'),
    `Missing Copy Markdown or Copy HTML buttons in ${relPath}`
  );

  // Verify image loading: all avatars and peer review photos must use loading="eager" (no lazy-load glitch)
  const imgMatches = [...html.matchAll(/<img\s+[^>]*src=["']([^"']+)["'][^>]*>/gi)];
  imgMatches.forEach(img => {
    const tag = img[0];
    const src = img[1];
    if (src.includes('/assets/img/')) {
      assert(
        tag.includes('loading="eager"'),
        `Avatar/photo ${src} in ${relPath} must have loading="eager", got: ${tag}`
      );
    }
  });

  // Verify institutional roles and peer review cross-links
  assert(
    html.includes('Institutional Roles'),
    `Missing Institutional Roles in ${relPath}`
  );
  assert(
    html.includes('Consortium Architecture') || html.includes('Consortium'),
    `Missing Consortium Architecture/peer section in ${relPath}`
  );
}
console.log(`    [PASS] All ${fellowPages.length} fellow profiles conform 100% to the layout & interactive architecture invariant.`);

// Test 7: Open Graph & Twitter Card Raster PNG Integrity (1200x630 Invariant)
console.log('--> Test 7: Open Graph & Twitter Card Raster PNG Integrity (1200x630 Invariant)');
assert(fs.existsSync(path.join(rootDir, 'og-image.png')), 'Missing root og-image.png');
assert(fs.existsSync(path.join(rootDir, 'public', 'og-image.png')), 'Missing public/og-image.png');

for (const relPath of prodPages) {
  const fullPath = path.join(rootDir, relPath);
  const html = fs.readFileSync(fullPath, 'utf8');

  const ogImgMatch = html.match(/<meta\s+[^>]*property=["']og:image["'][^>]*content=["']([^"']+)["']/i);
  assert(ogImgMatch, `Missing og:image in ${relPath}`);
  const ogImgUrl = ogImgMatch[1];
  assert(
    ogImgUrl.startsWith('https://ztds.ai/assets/img/og/') && ogImgUrl.endsWith('.png'),
    `og:image in ${relPath} must be a canonical raster PNG in /assets/img/og/, got: ${ogImgUrl}`
  );
  assert(
    /<meta\s+[^>]*property=["']og:image:width["'][^>]*content=["']1200["']/i.test(html),
    `Missing og:image:width="1200" in ${relPath}`
  );
  assert(
    /<meta\s+[^>]*property=["']og:image:height["'][^>]*content=["']630["']/i.test(html),
    `Missing og:image:height="630" in ${relPath}`
  );

  const twImgMatch = html.match(/<meta\s+[^>]*name=["']twitter:image["'][^>]*content=["']([^"']+)["']/i);
  assert(twImgMatch && twImgMatch[1] === ogImgUrl, `Missing or mismatched twitter:image in ${relPath}`);

  const diskRel = ogImgUrl.replace('https://ztds.ai/', '');
  assert(fs.existsSync(path.join(rootDir, diskRel)), `Missing physical OG PNG file: ${diskRel}`);
  assert(fs.existsSync(path.join(rootDir, 'public', diskRel)), `Missing public mirror OG PNG file: public/${diskRel}`);
  const webpRel = diskRel.replace(/\.png$/i, '.webp');
  assert(fs.existsSync(path.join(rootDir, webpRel)), `Missing physical OG WebP companion: ${webpRel}`);
  assert(fs.existsSync(path.join(rootDir, 'public', webpRel)), `Missing public mirror OG WebP companion: public/${webpRel}`);

  // Verify dedicated per-framework OG & unique alt on /frameworks/{slug}/ spokes
  const fwMatch = relPath.match(/^frameworks\/([^/]+)\/index\.html$/);
  if (fwMatch) {
    const expectedFwOg = `https://ztds.ai/assets/img/og/og-framework-${fwMatch[1]}.png`;
    assert.strictEqual(ogImgUrl, expectedFwOg, `${relPath} must use dedicated OG image ${expectedFwOg}, got ${ogImgUrl}`);
    const ogAltMatch = html.match(/<meta\s+[^>]*property=["']og:image:alt["'][^>]*content=["']([^"']+)["']/i);
    assert(
      ogAltMatch && ogAltMatch[1] !== 'ZTDS Framework Mappings for Client-Side AI Data Sanitization | ZTDS.ai',
      `${relPath} must have unique og:image:alt instead of generic framework alt`
    );
  }

  // Verify every <source srcset="/assets/img/og/..."> and <img src="/assets/img/..."> exists in root and public/
  for (const srcMatch of html.matchAll(/<(?:source|img)\b[^>]*\b(?:srcset|src)=["'](\/assets\/img\/[^"'?\s]+)(?:\?[^"']*)?["']/gi)) {
    const assetRel = srcMatch[1].replace(/^\//, '');
    assert(fs.existsSync(path.join(rootDir, assetRel)), `Broken image reference in ${relPath}: ${srcMatch[1]}`);
    assert(fs.existsSync(path.join(rootDir, 'public', assetRel)), `Missing public mirror for image in ${relPath}: public/${assetRel}`);
  }

  // Verify every ztds.ai/assets/* image/file referenced inside JSON-LD exists on disk & primaryImageOfPage matches og:image
  const ldBlocks = [...html.matchAll(/<script\s+type=["']application\/ld\+json["'][^>]*>([\s\S]*?)<\/script>/gi)];
  for (const blk of ldBlocks) {
    const ldAssets = [...blk[1].matchAll(/https:\/\/ztds\.ai\/(assets\/[^\s"'<>)]+)/g)];
    for (const m of ldAssets) {
      const ldRel = m[1].split('?')[0];
      assert(fs.existsSync(path.join(rootDir, ldRel)), `Broken JSON-LD asset URL in ${relPath}: https://ztds.ai/${ldRel}`);
      assert(fs.existsSync(path.join(rootDir, 'public', ldRel)), `Missing public mirror for JSON-LD asset in ${relPath}: public/${ldRel}`);
    }
    if (relPath !== '404.html') {
      const parsed = JSON.parse(blk[1]);
      const nodes = parsed['@graph'] || [parsed];
      for (const node of nodes) {
        if (node.primaryImageOfPage) {
          assert.strictEqual(
            node.primaryImageOfPage.url,
            ogImgUrl,
            `primaryImageOfPage.url mismatch in ${relPath}: ${node.primaryImageOfPage.url} vs ${ogImgUrl}`
          );
          assert.strictEqual(
            node.primaryImageOfPage.contentUrl,
            ogImgUrl,
            `primaryImageOfPage.contentUrl missing or mismatched in ${relPath}`
          );
          assert(
            typeof node.primaryImageOfPage.caption === 'string' && node.primaryImageOfPage.caption.length > 5,
            `primaryImageOfPage.caption missing in ${relPath}`
          );
        }
      }
    }
  }
}
console.log(`    [PASS] All ${prodPages.length} production routes use verified 1200x630 raster PNG Open Graph & Twitter cards.`);

// Test 8: Typography Invariant (min 12px, self-hosted fonts, no third-party font CDN)
console.log('--> Test 8: Typography Invariant (min 12px, self-hosted fonts, no font CDN)');
const { execSync } = require('child_process');
const typoFiles = execSync('git ls-files "*.html"', { cwd: rootDir, encoding: 'utf8' }).trim().split('\n').filter(f => f && f !== 'public/logo-foundry.html');
const typoViolations = [];
for (const relPath of typoFiles) {
  const html = fs.readFileSync(path.join(rootDir, relPath), 'utf8');
  if (/text-\[(?:[0-9]|1[01])(?:\.\d+)?px\]/.test(html)) typoViolations.push(relPath + ': arbitrary text size below 12px');
  if (/font-size:\s*(?:[0-9]|1[01])(?:\.\d+)?px/.test(html)) typoViolations.push(relPath + ': inline/CSS font-size below 12px');
  if (/fonts\.(googleapis|gstatic)\.com/.test(html)) typoViolations.push(relPath + ': third-party font CDN');
}
assert.strictEqual(typoViolations.length, 0, 'Typography violations:\n' + typoViolations.join('\n'));
for (const f of ['inter-latin', 'inter-latin-ext', 'jetbrains-mono-latin', 'jetbrains-mono-latin-ext']) {
  assert(fs.existsSync(path.join(rootDir, 'assets/fonts', f + '.woff2')), 'Missing font assets/fonts/' + f + '.woff2');
  assert(fs.existsSync(path.join(rootDir, 'public/assets/fonts', f + '.woff2')), 'Missing mirror public/assets/fonts/' + f + '.woff2');
}
const builtCss = fs.readFileSync(path.join(rootDir, 'styles.css'), 'utf8');
assert((builtCss.match(/@font-face/g) || []).length >= 4, 'styles.css missing self-hosted @font-face rules');
console.log('    [PASS] ' + typoFiles.length + ' pages: no text below 12px, no font CDN, local woff2 verified.');

// Test 9: Root vs. public/ Mirror Parity & Deployable Route Resolution Invariant
console.log('--> Test 9: Root vs. public/ Mirror Parity & Deployable Route Resolution Invariant');
const mirrorPairs = [
  ['assets/js/scanner-engine.js', 'public/assets/js/scanner-engine.js'],
  ['assets/js/home-workbench.js', 'public/assets/js/home-workbench.js'],
  ['sitemap.xml', 'public/sitemap.xml'],
  ['llms.txt', 'public/llms.txt'],
  ['llms-full.txt', 'public/llms-full.txt'],
  ['robots.txt', 'public/robots.txt'],
  ['favicon.svg', 'public/favicon.svg'],
  ['site.webmanifest', 'public/site.webmanifest'],
  ['og-image.png', 'public/og-image.png'],
  ['mcp_config.json', 'public/mcp_config.json'],
  ['plugin.json', 'public/plugin.json'],
  ['server-card.json', 'public/server-card.json'],
  ['server-card.json', 'public/.well-known/mcp/server-card.json'],
  ['.well-known/security.txt', 'public/.well-known/security.txt'],
  ['ciso/memo/index.html', 'ciso/memo.html'],
  ['ietf/draft-sibiryakov-ztds-protocol-01/index.html', 'ietf/draft-sibiryakov-ztds-protocol-01.html'],
  ['ietf/draft-sibiryakov-ztds-protocol-02/index.html', 'ietf/draft-sibiryakov-ztds-protocol-02.html'],
  ['docs/legal/order-form/index.html', 'docs/legal/order-form.html'],
  ['docs/legal/order-form.html', 'public/docs/legal/order-form.html'],
  ['docs/legal/order-form/index.html', 'public/docs/legal/order-form/index.html']
];
for (const [srcRel, pubRel] of mirrorPairs) {
  const srcPath = path.join(rootDir, srcRel);
  const pubPath = path.join(rootDir, pubRel);
  assert(fs.existsSync(srcPath), `Missing root mirror source: ${srcRel}`);
  assert(fs.existsSync(pubPath), `Missing public mirror target: ${pubRel}`);
  assert(
    fs.readFileSync(srcPath).equals(fs.readFileSync(pubPath)),
    `Mirror drift detected between ${srcRel} and ${pubRel}`
  );
}
for (const relPath of typoFiles) {
  const html = fs.readFileSync(path.join(rootDir, relPath), 'utf8');
  assert(
    !html.includes('/docs/enterprise/'),
    `${relPath} references /docs/enterprise/ which is excluded by .vercelignore; use /docs/ instead`
  );
}
console.log(`    [PASS] All ${mirrorPairs.length} root-to-public mirror pairs are 100% synchronized and deployable routes verified.`);

// Test 10: SERP Length Bounds, <main> Landmark, Skip Link, and Zero External CSS @import Invariant
console.log('--> Test 10: SERP Length Bounds, <main> Landmarks, Skip Links & Zero External CSS @import');
for (const relPath of typoFiles) {
  const html = fs.readFileSync(path.join(rootDir, relPath), 'utf8');
  const titleM = html.match(/<title>([\s\S]*?)<\/title>/i);
  const title = titleM ? titleM[1].trim().replace(/&amp;/g, '&').replace(/&mdash;/g, '—').replace(/&ndash;/g, '–') : '';
  assert(title.length >= 30 && title.length <= 70, `Title length out of SERP bounds (${title.length}) in ${relPath}: "${title}"`);

  const descM = html.match(/<meta\s+name=["']description["']\s+content=["']([^"']*)["']/i) ||
                html.match(/<meta\s+content=["']([^"']*)["']\s+name=["']description["']/i);
  const desc = descM ? descM[1].trim().replace(/&amp;/g, '&').replace(/&mdash;/g, '—') : '';
  assert(desc.length >= 70 && desc.length <= 165, `Meta description length out of SERP bounds (${desc.length}) in ${relPath}`);

  const canM = html.match(/<link\s+[^>]*rel=["']canonical["'][^>]*href=["']([^"']+)["']/i);
  const ogUrlM = html.match(/<meta\s+[^>]*property=["']og:url["'][^>]*content=["']([^"']+)["']/i);
  assert(canM && ogUrlM && canM[1] === ogUrlM[1], `Canonical and og:url mismatch in ${relPath}`);
  if (relPath !== '404.html') {
    assert(canM[1].endsWith('/'), `Canonical URL in ${relPath} must end with trailing slash: ${canM[1]}`);
  }

  assert(/<main[\s>]/i.test(html), `Missing <main> landmark in ${relPath}`);
  assert(/href=["']#main/i.test(html) || /Skip to/i.test(html), `Missing skip-to-content link in ${relPath}`);
  assert(!/@import\s+url\(["']?https?:/i.test(html), `External CSS @import violates strict CSP in ${relPath}`);
  assert(html.includes('href="/site.webmanifest"'), `Missing <link rel="manifest" href="/site.webmanifest"> in ${relPath}`);
  assert(html.includes('href="/favicon.ico"'), `Missing <link rel="icon" href="/favicon.ico"> in ${relPath}`);
  assert(html.includes('href="/assets/img/favicon-96.png"'), `Missing <link rel="icon" href="/assets/img/favicon-96.png"> in ${relPath}`);
  assert(html.includes('href="/assets/img/favicon-192.png"'), `Missing <link rel="icon" href="/assets/img/favicon-192.png"> in ${relPath}`);
  assert(new RegExp(`<link\\s+[^>]*rel=["']alternate["'][^>]*hreflang=["']en["'][^>]*href=["']${canM[1].replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}["']`, 'i').test(html), `Missing or mismatched hreflang="en" in ${relPath}`);
  assert(new RegExp(`<link\\s+[^>]*rel=["']alternate["'][^>]*hreflang=["']x-default["'][^>]*href=["']${canM[1].replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}["']`, 'i').test(html), `Missing or mismatched hreflang="x-default" in ${relPath}`);
  assert(/<meta\s+[^>]*property=["']og:site_name["']/i.test(html), `Missing og:site_name in ${relPath}`);
  assert(/<meta\s+[^>]*property=["']og:locale["']/i.test(html), `Missing og:locale in ${relPath}`);
  assert(/<meta\s+[^>]*property=["']og:image:alt["']/i.test(html), `Missing og:image:alt in ${relPath}`);
  assert(/<meta\s+[^>]*name=["']twitter:title["']/i.test(html), `Missing twitter:title in ${relPath}`);
  assert(/<meta\s+[^>]*name=["']twitter:description["']/i.test(html), `Missing twitter:description in ${relPath}`);
  assert(/<meta\s+[^>]*name=["']twitter:image:alt["']/i.test(html), `Missing twitter:image:alt in ${relPath}`);
  assert(html.includes('/assets/fonts/inter-latin.woff2'), `Missing font preload inter-latin.woff2 in ${relPath}`);
  assert(html.includes('/assets/fonts/jetbrains-mono-latin.woff2'), `Missing font preload jetbrains-mono-latin.woff2 in ${relPath}`);
  assert(/<script\s+[^>]*src=["']\/nav\.js["'][^>]*\bdefer\b/i.test(html), `<script src="/nav.js" defer> required in ${relPath}`);
  assert(/<footer[\s>]/i.test(html), `Missing semantic <footer> in ${relPath}`);

  // Verify all <img> tags have decoding="async" for CWV non-blocking decode and zero malformed "/ decoding"
  assert(!html.includes('/ decoding="async"'), `Malformed self-closing slash before decoding="async" in ${relPath}`);
  const allImgs = html.match(/<img\b[^>]*>/gi) || [];
  for (const imgTag of allImgs) {
    assert(/\bdecoding=["']async["']/i.test(imgTag), `<img> missing decoding="async" in ${relPath}: ${imgTag}`);
  }

  // Verify all subpages (except index.html and 404.html) feature semantic <nav aria-label="Breadcrumb">
  if (relPath !== 'index.html' && relPath !== '404.html') {
    assert(/<nav\b[^>]*aria-label=["']Breadcrumb["']/i.test(html), `Missing <nav aria-label="Breadcrumb"> in ${relPath}`);
    assert(/aria-current=["']page["']/i.test(html), `Missing aria-current="page" on active breadcrumb item in ${relPath}`);
  }

  // Verify every <button> (outside <script>) has explicit type= attribute
  const htmlWithoutScripts = html.replace(/<script\b[\s\S]*?<\/script>/gi, '');
  const allBtns = htmlWithoutScripts.match(/<button\b[^>]*>/gi) || [];
  for (const btnTag of allBtns) {
    assert(/\btype=["'](?:button|submit|reset)["']/i.test(btnTag), `<button> missing explicit type attribute in ${relPath}: ${btnTag}`);
  }

  // Verify every <h2>, <h3>, and <details> inside <main> has an id attribute for SERP fragment sitelinks & deep linking
  const mainBlock = (htmlWithoutScripts.match(/<main\b[\s\S]*?<\/main>/i)?.[0] || '');
  const mainAnchorTags = mainBlock.match(/<(?:h2|h3|details)\b[^>]*>/gi) || [];
  for (const tag of mainAnchorTags) {
    assert(/\bid=["'][^"']+["']/i.test(tag), `<h2/h3/details> inside <main> missing id attribute in ${relPath}: ${tag}`);
  }

  // Verify zero invalid #fragment?query syntax and zero broken cross-page fragment links
  const crossFrags = [...html.matchAll(/<a\b[^>]*href=["'](\/[^"#?'\s]*?)#([^"']+)["']/gi)];
  for (const m of crossFrags) {
    const targetRoute = m[1];
    const frag = m[2];
    assert(!frag.includes('?'), `Invalid URL syntax (query param after #fragment) in ${relPath}: ${m[0]}`);
    const targetFile = targetRoute === '/' ? 'index.html' : path.join(targetRoute.replace(/^\//, '').replace(/\/$/, ''), 'index.html');
    const fullTarget = path.join(rootDir, targetFile);
    if (fs.existsSync(fullTarget)) {
      const targetHtml = fs.readFileSync(fullTarget, 'utf8');
      assert(
        targetHtml.includes(`id="${frag}"`) || targetHtml.includes(`id='${frag}'`),
        `Broken cross-page fragment link in ${relPath}: ${m[0]} (#${frag} not found in ${targetFile})`
      );
    }
  }

  // Verify every .overflow-x-auto table wrapper has tabindex="0" and role="region" for WCAG 2.1 AA keyboard scrollability
  const overflowTableMatches = [...htmlWithoutScripts.matchAll(/<div\b[^>]*class=["'][^"']*overflow-x-auto[^"']*["'][^>]*>\s*<table\b/gi)];
  for (const om of overflowTableMatches) {
    assert(/\btabindex=["']0["']/i.test(om[0]) && /\brole=["']region["']/i.test(om[0]), `Scrollable .overflow-x-auto table wrapper missing tabindex="0" role="region" in ${relPath}: ${om[0]}`);
  }

  // Verify every <th> table header cell has explicit scope="col" or scope="row"
  const thMatches = htmlWithoutScripts.match(/<th\b[^>]*>/gi) || [];
  for (const thTag of thMatches) {
    assert(/\bscope=["'](?:col|row|colgroup|rowgroup)["']/i.test(thTag), `<th> missing explicit scope attribute in ${relPath}: ${thTag}`);
  }
}
console.log(`    [PASS] All ${typoFiles.length} public HTML files pass SERP bounds, <main>/<footer> landmarks, <h2/h3/details id> anchors, cross-page fragment links, manifest, OG/Twitter, font preloads, and CSP checks.`);

// Verify Google Image Sitemap extension in sitemap.xml
const sitemapXml = fs.readFileSync(path.join(rootDir, 'sitemap.xml'), 'utf8');
assert(sitemapXml.includes('xmlns:image="http://www.google.com/schemas/sitemap-image/1.1"'), 'sitemap.xml missing xmlns:image namespace');
const sitemapUrlCount = (sitemapXml.match(/<url>/g) || []).length;
const sitemapImgCount = (sitemapXml.match(/<image:image>/g) || []).length;
const sitemapCaptionCount = (sitemapXml.match(/<image:caption>/g) || []).length;
assert.strictEqual(sitemapImgCount, sitemapUrlCount, `sitemap.xml <image:image> count (${sitemapImgCount}) must match <url> count (${sitemapUrlCount})`);
assert.strictEqual(sitemapCaptionCount, sitemapUrlCount, `sitemap.xml <image:caption> count (${sitemapCaptionCount}) must match <url> count (${sitemapUrlCount})`);
for (const urlBlk of sitemapXml.matchAll(/<url>([\s\S]*?)<\/url>/g)) {
  const inner = urlBlk[1];
  const loc = (inner.match(/<loc>([^<]+)<\/loc>/) || [])[1];
  const smImg = (inner.match(/<image:loc>([^<]+)<\/image:loc>/) || [])[1];
  const relPage = loc === 'https://ztds.ai/' ? 'index.html' : loc.replace('https://ztds.ai/', '') + 'index.html';
  const pageHtml = fs.readFileSync(path.join(rootDir, relPage), 'utf8');
  const ogImg = (pageHtml.match(/<meta\s+[^>]*property=["']og:image["'][^>]*content=["']([^"']+)["']/i) || [])[1];
  assert.strictEqual(smImg, ogImg, `sitemap.xml <image:loc> mismatch for ${loc}: ${smImg} vs ${ogImg}`);
}

console.log('\n[SUMMARY] ALL 10 ROUTES INTEGRITY & COMPLIANCE TESTS PASSED.');


