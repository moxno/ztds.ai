/**
 * ZTDS.ai — Corporate Adopters & Case Studies Interactive Search & Filter Test Suite
 * 
 * Verifies:
 * 1. Existence and integrity of search input and industry filter tabs
 * 2. Exact 1:1 parity between data/companies.json (9 entities) and companies/index.html cards
 * 3. Exact industry distribution across all 9 sectors
 * 4. Zero duplicate company cards or slug collisions
 * 5. Interactive empty state and reset button controls
 * 6. Client-side reactive controller functions and hash deep-linking
 * 7. Strict zero-emoji compliance and BrandMeWeb single word rule
 */

'use strict';

const assert = require('assert');
const fs = require('fs');
const path = require('path');

console.log('[TEST] Starting ZTDS Companies Interactive Search & Filter Suite...\n');

const ROOT = path.resolve(__dirname, '..');
const companiesHtmlPath = path.join(ROOT, 'companies/index.html');
const companiesJsPath = path.join(ROOT, 'assets/js/pages/companies.js');
const companiesJsonPath = path.join(ROOT, 'data/companies.json');

assert(fs.existsSync(companiesHtmlPath), 'companies/index.html must exist');
assert(fs.existsSync(companiesJsPath), 'assets/js/pages/companies.js must exist');
assert(fs.existsSync(companiesJsonPath), 'data/companies.json must exist');

const html = fs.readFileSync(companiesHtmlPath, 'utf8');
const companiesJs = fs.readFileSync(companiesJsPath, 'utf8');
const companiesData = JSON.parse(fs.readFileSync(companiesJsonPath, 'utf8'));

// Test 1: DOM Elements & Industry Filter Tabs Integrity
console.log('--> Test 1: Search & Industry Filter Tabs DOM Integrity');
{
  assert(html.includes('id="companySearch"'), 'Must have #companySearch input element');
  assert(html.includes('id="companyFilterTabs"'), 'Must have #companyFilterTabs container');
  assert(html.includes('id="companyResultsCount"'), 'Must have #companyResultsCount element');
  assert(html.includes('id="btnClearCompanyFilters"'), 'Must have #btnClearCompanyFilters button');
  assert(html.includes('id="companyEmptyState"'), 'Must have #companyEmptyState container');
  assert(html.includes('id="btnEmptyCompanyReset"'), 'Must have #btnEmptyCompanyReset button');

  // Verify all 4 active industry filter tabs exist
  const expectedFilters = [
    'all',
    'agency',
    'privacy',
    'saas'
  ];
  expectedFilters.forEach(f => {
    assert(html.includes(`data-filter="${f}"`), `Filter tab for "${f}" must exist`);
  });

  console.log('    [PASS] All 4 industry filter tabs and search controls verified.');
}

// Test 2: Corporate Adopter Count and JSON Parity (3 Verified Real Companies)
console.log('--> Test 2: Corporate Adopter Parity with data/companies.json');
{
  const cardRegex = /<article[^>]*id="([^"]+)"[^>]*data-industry="([^"]+)"[^>]*>/g;
  const cards = [];
  let match;
  while ((match = cardRegex.exec(html)) !== null) {
    cards.push({ id: match[1], industry: match[2] });
  }

  assert.strictEqual(companiesData.companies.length, 3, 'data/companies.json must contain exactly 3 verified production companies');
  assert.strictEqual(cards.length, 3, `companies/index.html must contain exactly 3 verified cards (no synthetic blueprints or fake open seat), found ${cards.length}`);

  assert(!html.includes('id="open-company-card"'), 'companies/index.html must not contain #open-company-card');

  // Verify every company in data/companies.json has a matching card in HTML
  companiesData.companies.forEach(company => {
    const found = cards.find(c => c.id === company.slug);
    assert(found, `Company "${company.slug}" from data/companies.json must exist in companies/index.html`);
  });

  console.log('    [PASS] Exact parity confirmed: 3 verified real companies matching data/companies.json.');
}

// Test 3: Industry Sector Distribution
console.log('--> Test 3: Industry Sector Distribution');
{
  const industryCounts = {
    agency: 0,
    privacy: 0,
    saas: 0
  };

  const cardRegex = /<article[^>]*id="([^"]+)"[^>]*data-industry="([^"]+)"[^>]*>/g;
  let match;
  while ((match = cardRegex.exec(html)) !== null) {
    const id = match[1];
    const ind = match[2];
    assert(industryCounts[ind] !== undefined, `Unknown industry "${ind}" on card "${id}"`);
    industryCounts[ind]++;
  }

  assert.strictEqual(industryCounts.agency, 1, 'Expected 1 Agency & GEO member (BrandMeWeb)');
  assert.strictEqual(industryCounts.privacy, 1, 'Expected 1 Zero-Server Privacy member (PrivacyScrubber)');
  assert.strictEqual(industryCounts.saas, 1, 'Expected 1 EdTech & Voice AI member (LearningCenterUsa.net)');

  console.log('    [PASS] Industry distribution verified across all 3 verified production sectors.');
}

// Test 4: Card ID and Slug Uniqueness
console.log('--> Test 4: Zero Duplicate IDs or Slugs');
{
  const cardRegex = /<article[^>]*id="([^"]+)"[^>]*data-industry="([^"]+)"[^>]*>/g;
  const ids = [];
  let m;
  while ((m = cardRegex.exec(html)) !== null) {
    ids.push(m[1]);
  }

  const uniqueIds = new Set(ids);
  assert.strictEqual(ids.length, 3, `Expected 3 total cards, found ${ids.length}`);
  assert.strictEqual(uniqueIds.size, 3, 'All 3 card IDs must be completely unique');

  console.log('    [PASS] 3 unique article card IDs verified with zero collisions.');
}

// Test 5: Client-Side Controller Functions & Hash Deep-Linking
console.log('--> Test 5: JavaScript Controller Functions & Event Listeners');
{
  assert(html.includes('/assets/js/pages/companies.js'), 'companies/index.html must load external /assets/js/pages/companies.js');
  assert(companiesJs.includes('function filterCompanies()'), 'Must define filterCompanies() function');
  assert(companiesJs.includes('function setActiveCompanyTab('), 'Must define setActiveCompanyTab() function');
  assert(companiesJs.includes('function resetAllCompanyFilters()'), 'Must define resetAllCompanyFilters() function');
  assert(companiesJs.includes('history.replaceState'), 'Must support URL hash deep-linking');
  assert(companiesJs.includes('e.key === \'Escape\''), 'Must support Escape key to clear search');

  console.log('    [PASS] JavaScript reactive controller, hash deep-linking, and keyboard handlers verified.');
}

// Test 6: Strict Zero-Emoji Conformance
console.log('--> Test 6: Strict Zero-Emoji Conformance');
{
  const emojiRegex = /[\u{1F300}-\u{1F9FF}\u{2600}-\u{26FF}\u{2700}-\u{27BF}]/u;
  const selfContent = fs.readFileSync(__filename, 'utf8');
  assert(!emojiRegex.test(selfContent), 'Test suite must not contain any emoji characters');
  assert(!emojiRegex.test(html + '\n' + companiesJs), 'companies HTML/JS must not contain any emoji characters');

  console.log('    [PASS] Zero emojis verified across test suite and companies HTML.');
}

// Test 7: Brand Spelling SSOT ("BrandMeWeb" single word rule)
console.log('--> Test 7: Brand Spelling SSOT ("BrandMeWeb" single word rule)');
{
  const invalidBrandPattern = /\bBrand\s+Me\s+Web\b/i;
  assert(!invalidBrandPattern.test(html), 'companies/index.html must never spell "Brand Me Web" with spaces');
  assert(html.includes('BrandMeWeb'), 'companies/index.html must reference BrandMeWeb');

  console.log('    [PASS] BrandMeWeb single word rule verified.');
}

// Test 8: Zero Synthetic/Fictional Companies Ratchet & 301 Redirect Coverage
console.log('--> Test 8: Synthetic Blueprint Removal Ratchet & Certificate Verification');
{
  const { verifyCertificate } = require('../lib/certificate-manager');
  const caseStudiesHtml = fs.readFileSync(path.join(ROOT, 'case-studies/index.html'), 'utf8');
  const syntheticSlugs = [
    'apex-health-ai',
    'lex-veritas-legal',
    'aegis-fintech',
    'cloudscale-saas',
    'valkyrie-defense',
    'cybershield-siem',
    'talenthub-hr'
  ];

  const blueprints = companiesData.companies.filter(c => c.tier === 'Sandbox Blueprint');
  assert.strictEqual(blueprints.length, 0, 'data/companies.json must contain 0 synthetic Sandbox Blueprints');

  for (const slug of syntheticSlugs) {
    assert(!JSON.stringify(companiesData).includes(slug), `data/companies.json must not contain synthetic slug ${slug}`);
    assert(!html.includes(slug), `companies/index.html must not reference synthetic slug ${slug}`);
    assert(!caseStudiesHtml.includes(slug), `case-studies/index.html must not reference synthetic slug ${slug}`);
    assert(!fs.existsSync(path.join(ROOT, 'companies', slug)), `Synthetic directory companies/${slug} must be deleted`);
  }

  for (const co of companiesData.companies) {
    assert(co.certificate && co.certificate.token, `Company ${co.slug} must have signed certificate`);
    const verified = verifyCertificate(co.certificate.token);
    assert(verified.valid && verified.level && verified.payload && verified.payload.authority, `Company ${co.slug} certificate must verify cleanly`);
  }

  console.log('    [PASS] Zero synthetic/fictional companies remain and all 3 real company certificates verify.');
}

console.log('\n[SUMMARY] ALL 8 COMPANIES SEARCH & FILTER TESTS PASSED WITH 100% SUCCESS.\n');
