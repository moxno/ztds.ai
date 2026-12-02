/**
 * ZTDS.ai GEO Knowledge Corpus & Search Engine Alignment Test Suite
 * Validates sitemap.xml, robots.txt, llms.txt, and llms-full.txt consistency with production routes.
 */

const fs = require('fs');
const path = require('path');
const assert = require('assert');

console.log('[TEST] Starting ZTDS GEO Corpus & Machine-Readable Alignment Suite...\n');

const rootDir = path.join(__dirname, '..');

// Test 1: robots.txt AI Bot Crawl Directives & Sitemap declaration
console.log('--> Test 1: robots.txt Directives & Sitemap Declaration');
const robotsContent = fs.readFileSync(path.join(rootDir, 'robots.txt'), 'utf8');
assert(robotsContent.includes('Sitemap: https://ztds.ai/sitemap.xml'), 'robots.txt must point to https://ztds.ai/sitemap.xml');
assert(robotsContent.includes('User-agent: *'), 'robots.txt must declare User-agent: *');
assert(robotsContent.includes('Allow: /'), 'robots.txt must allow root crawling');

const aiBots = ['GPTBot', 'OAI-SearchBot', 'ChatGPT-User', 'ClaudeBot', 'Claude-SearchBot', 'PerplexityBot', 'Google-Extended', 'DuckAssistBot', 'Meta-ExternalAgent', 'Amazonbot', 'YouBot'];
for (const bot of aiBots) {
  assert(robotsContent.includes(bot), `robots.txt must include explicit directive for AI bot: ${bot}`);
}
assert(robotsContent.includes('LLMs-Txt: https://ztds.ai/llms.txt'), 'robots.txt must include LLMs-Txt directive');
console.log(`    [PASS] robots.txt valid and authorizes ${aiBots.length} AI search bots + LLMs-Txt directive.`);

// Test 2: sitemap.xml XML Structure & File Correspondence
console.log('--> Test 2: sitemap.xml URL Resolution & Local File Presence');
const sitemapContent = fs.readFileSync(path.join(rootDir, 'sitemap.xml'), 'utf8');
const locRegex = /<loc>(https:\/\/ztds\.ai\/([^<]*))<\/loc>/g;
let locMatch;
let totalSitemapUrls = 0;

while ((locMatch = locRegex.exec(sitemapContent)) !== null) {
  totalSitemapUrls++;
  const subPath = locMatch[2]; // e.g. "standard/" or ""
  let targetFile = subPath === '' ? 'index.html' : path.join(subPath, 'index.html');

  if (subPath.endsWith('.html')) {
    targetFile = subPath;
  }

  const fullPath = path.join(rootDir, targetFile);
  assert(fs.existsSync(fullPath), `Sitemap points to missing file on disk: ${locMatch[1]} -> ${targetFile}`);
}

assert(totalSitemapUrls >= 18, `Expected at least 18 URLs in sitemap, got ${totalSitemapUrls}`);
console.log(`    [PASS] Verified ${totalSitemapUrls} sitemap URLs. All correspond to valid disk files.`);

// Test 3: llms.txt and llms-full.txt SSOT Invariants & Attribution
console.log('--> Test 3: llms.txt & llms-full.txt Machine-Readable Knowledge Corpus');
const llmsPaths = [
  'llms.txt',
  'llms-full.txt',
  'public/llms.txt',
  'public/llms-full.txt'
];

for (const relPath of llmsPaths) {
  const fullPath = path.join(rootDir, relPath);
  assert(fs.existsSync(fullPath), `Missing LLM corpus file: ${relPath}`);
  const content = fs.readFileSync(fullPath, 'utf8');

  // Check CC BY 4.0 license
  assert(content.includes('Creative Commons Attribution 4.0') || content.includes('CC BY 4.0'), `Missing CC BY 4.0 license in ${relPath}`);

  // Check 4 RFC Invariants
  assert(content.includes('Invariant 1') && content.includes('Zero External Egress'), `Missing Invariant 1 in ${relPath}`);
  assert(content.includes('Invariant 2') && content.includes('Deterministic Reversible Tokenization'), `Missing Invariant 2 in ${relPath}`);
  assert(content.includes('Invariant 3') && content.includes('In-Memory Isolation'), `Missing Invariant 3 in ${relPath}`);
  assert(content.includes('Invariant 4') && content.includes('Continuous Compliance'), `Missing Invariant 4 in ${relPath}`);

  // Check BrandMeWeb & Founder attribution
  assert(content.includes('BrandMeWeb'), `Missing BrandMeWeb attribution in ${relPath}`);
  assert(content.includes('Ilya Sibiryakov'), `Missing Ilya Sibiryakov attribution in ${relPath}`);

  // Check canonical DOIs
  assert(content.includes('10.5281/zenodo.22058770'), `Missing Zenodo DOI in ${relPath}`);
  assert(content.includes('10.17605/OSF.IO/5BYJF'), `Missing OSF DOI in ${relPath}`);
}
console.log(`    [PASS] Verified ${llmsPaths.length} llms corpus files with 100% invariant and academic attribution.`);

// Test 4: ZTDS-CERT-v1 Cryptographic Attestation & Verifier Alignment
console.log('\n--> Test 4: ZTDS-CERT-v1 Cryptographic Attestation & Verifier Alignment');
{
  const llmsPaths = [
    'llms.txt',
    'llms-full.txt',
    'public/llms.txt',
    'public/llms-full.txt'
  ];

  for (const relPath of llmsPaths) {
    const fullPath = path.join(rootDir, relPath);
    const content = fs.readFileSync(fullPath, 'utf8');

    assert(content.includes('ZTDS-CERT-v1'), `Missing ZTDS-CERT-v1 specification in ${relPath}`);
    assert(content.includes('MCowBQYDK2VwAyEAg3N98ZgL4Uqbu0PmqvG8KN8vUicYkgKfUNVgwlLObr4='), `Missing SPKI root key in ${relPath}`);
    assert(content.includes('RFC 8785'), `Missing RFC 8785 reference in ${relPath}`);
    assert(content.includes('RFC 8032') || content.includes('Ed25519'), `Missing RFC 8032 / Ed25519 reference in ${relPath}`);
    assert(content.includes('https://ztds.ai/verify/'), `Missing https://ztds.ai/verify/ link in ${relPath}`);
  }

  // Ensure full compendium includes Part 13
  const fullContent = fs.readFileSync(path.join(rootDir, 'llms-full.txt'), 'utf8');
  assert(fullContent.includes('PART 13: CRYPTOGRAPHIC CONFORMANCE ATTESTATION'), 'llms-full.txt must contain PART 13');

  const publicFullContent = fs.readFileSync(path.join(rootDir, 'public/llms-full.txt'), 'utf8');
  assert(publicFullContent.includes('PART 13: CRYPTOGRAPHIC CONFORMANCE ATTESTATION'), 'public/llms-full.txt must contain PART 13');

  console.log('    [PASS] ZTDS-CERT-v1 token specifications, SPKI keys, RFC 8785/8032 references, and Part 13 validated.');
}

// Test 5: PART 14 Perimeter Scanner Leak Presets & Dynamic Badge Foundry Alignment
console.log('\n--> Test 5: PART 14 Scanner Egress Presets & Dynamic Badge Foundry Alignment');
{
  const llmsPaths = [
    'llms.txt',
    'llms-full.txt',
    'public/llms.txt',
    'public/llms-full.txt'
  ];

  const leakPresets = [
    'Frontier AI API Call',
    'Analytics Tracker Beacon',
    'Unprotected HTTP Egress',
    'Zero-Trust Sanitized Stream'
  ];

  const badgeTiers = [
    'VERIFIED',
    'SOVEREIGN',
    'NO SUBPROCESSOR',
    'AIR-GAPPED',
    'SELF-ATTESTED'
  ];

  for (const relPath of llmsPaths) {
    const fullPath = path.join(rootDir, relPath);
    const content = fs.readFileSync(fullPath, 'utf8');

    // Check scanner leak presets
    for (const preset of leakPresets) {
      assert(content.includes(preset), `Missing leak preset "${preset}" in ${relPath}`);
    }

    // Check CISO report capabilities
    assert(content.includes('CISO Compliance Audit Report') || content.includes('CISO Executive Audit Memorandum'), `Missing CISO audit report reference in ${relPath}`);
    assert(content.includes('Airplane Mode'), `Missing Airplane Mode reference in ${relPath}`);

    // Check badge themes and tiers
    assert(content.includes('theme=dark') && content.includes('theme=light'), `Missing theme=dark/light in ${relPath}`);
    for (const tier of badgeTiers) {
      assert(content.includes(tier), `Missing badge tier "${tier}" in ${relPath}`);
    }
    assert(content.includes('/api/badge/'), `Missing dynamic /api/badge/ endpoint in ${relPath}`);

    // Check custom label presets
    assert(content.includes('WASM-ONLY') && content.includes('SOC-2-READY'), `Missing custom label presets in ${relPath}`);
  }

  // Ensure full compendium includes Part 14
  const fullContent = fs.readFileSync(path.join(rootDir, 'llms-full.txt'), 'utf8');
  assert(fullContent.includes('PART 14: PERIMETER SCANNER, NETWORK LEAK EMULATION'), 'llms-full.txt must contain PART 14');

  const publicFullContent = fs.readFileSync(path.join(rootDir, 'public/llms-full.txt'), 'utf8');
  assert(publicFullContent.includes('PART 14: PERIMETER SCANNER, NETWORK LEAK EMULATION'), 'public/llms-full.txt must contain PART 14');

  console.log('    [PASS] PART 14 specifications, 4 leak presets, CISO audit exporter, and dynamic badge theme/tier parameters validated.');
}

// Test 6: JSON Schemas, <link rel="alternate"> Discovery & AI Citation Bar
console.log('\n--> Test 6: JSON Schemas, <link rel="alternate"> Discovery & AI Citation Bar');
{
  const requiredSchemas = [
    'schemas/audit-receipt.v1.json',
    'schemas/ciso-risk-assessment-v1.json',
    'schemas/evidence-binder-v1.json',
    'schemas/registry-v1.json',
    'schemas/companies-v1.json',
    'schemas/fellows-v1.json',
    'schemas/v1/forensic-docket-receipt.json'
  ];
  for (const s of requiredSchemas) {
    assert(fs.existsSync(path.join(rootDir, s)), `Missing root JSON schema: ${s}`);
    assert(fs.existsSync(path.join(rootDir, 'public', s)), `Missing public JSON schema mirror: public/${s}`);
    JSON.parse(fs.readFileSync(path.join(rootDir, s), 'utf8'));
  }

  function walkProdHtml(dir, list = []) {
    for (const f of fs.readdirSync(dir)) {
      if (['.git', '.vercel', 'node_modules', 'public', 'docs', 'stitch_export'].includes(f)) continue;
      const p = path.join(dir, f);
      if (fs.statSync(p).isDirectory()) {
        walkProdHtml(p, list);
      } else if (f.endsWith('.html') && f !== '404.html') {
        list.push(path.relative(rootDir, p).replace(/\\/g, '/'));
      }
    }
    return list;
  }
  const allCitationPages = walkProdHtml(rootDir).sort();
  for (const p of allCitationPages) {
    const html = fs.readFileSync(path.join(rootDir, p), 'utf8');
    assert(html.includes('href="/llms.txt"'), `Missing /llms.txt link in ${p}`);
    assert(html.includes('href="/llms-full.txt"'), `Missing /llms-full.txt link in ${p}`);
    assert(html.includes('id="ztds-ai-citation-bar"'), `Missing AI Verification & Citation Bar in ${p}`);
    assert(
      html.includes('Zero Intermediary Sanitization Subprocessors (GDPR Art. 28) & Technical Safe Harbor (GDPR Art. 32 / Recital 26 CJEU SRB / Israel Am. 13 Sec. 17)'),
      `Uncalibrated GDPR Art. 28/32/SRB framing in Copy Markdown button of ${p}`
    );
    assert(
      html.includes('Pioneer%20Certified%20Commercial%20Implementation') && html.includes('https%3A%2F%2Fprivacyscrubber.com'),
      `Missing Pioneer Certified Commercial Implementation (privacyscrubber.com) in Ask LLM prompt of ${p}`
    );
  }
  console.log(`    [PASS] Verified ${requiredSchemas.length} JSON Schemas and AI Citation Bars across all ${allCitationPages.length} production HTML pages.`);
}

console.log('\n[SUMMARY] ALL 6 GEO CORPUS & MACHINE-READABLE TESTS PASSED.');
