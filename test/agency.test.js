/**
 * ZTDS.ai — BrandMeWeb Agency Package & Proposal Generator Test Suite
 * Validates /agency/ landing page, Schema.org entities, pricing tiers,
 * Proposal & SOW workbench, and scanner/companies cross-link integration.
 */

const fs = require('fs');
const path = require('path');
const assert = require('assert');

console.log('\n[TEST] Starting BrandMeWeb Agency Package Verification Suite...\n');

const agencyHtmlPath = path.join(__dirname, '../agency/index.html');
const indexHtmlPath = path.join(__dirname, '../index.html');
const scannerHtmlPath = path.join(__dirname, '../scanner/index.html');
const companiesHtmlPath = path.join(__dirname, '../companies/index.html');
const sitemapPath = path.join(__dirname, '../sitemap.xml');
const llmsPath = path.join(__dirname, '../llms.txt');

// Test 1: /agency/index.html file existence and HTML5 integrity
console.log('--> Test 1: /agency/index.html HTML5 Structure & Meta Tags');
assert(fs.existsSync(agencyHtmlPath), 'agency/index.html must exist');
const agencyHtml = fs.readFileSync(agencyHtmlPath, 'utf8');

assert(agencyHtml.includes('<!DOCTYPE html>'), 'agency/index.html must contain HTML5 DOCTYPE');
assert(agencyHtml.includes('<title>AI Safety &amp; GEO Audit — BrandMeWeb Enterprise Snapshot | ZTDS.ai</title>'), 'Title must declare BrandMeWeb Enterprise Snapshot');
assert(agencyHtml.includes('rel="canonical" href="https://ztds.ai/agency/"'), 'Canonical link must point to https://ztds.ai/agency/');
assert(agencyHtml.includes('name="description"'), 'Meta description must be present');
console.log('    [PASS] HTML5 structure, title, canonical, and meta tags validated.');

// Test 2: Schema.org @graph Validation (Service, Organization, FAQPage, BreadcrumbList)
console.log('--> Test 2: Schema.org @graph Structured Data Validation');
const jsonLdMatch = agencyHtml.match(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/);
assert(jsonLdMatch, 'agency/index.html must contain JSON-LD structured data block');
const jsonLd = JSON.parse(jsonLdMatch[1]);
assert(jsonLd['@context'] === 'https://schema.org', '@context must be https://schema.org');
assert(Array.isArray(jsonLd['@graph']), '@graph must be an array');

const types = jsonLd['@graph'].map(item => item['@type']);
assert(types.includes('Service'), 'Schema must declare Service entity');
assert(types.includes('BreadcrumbList'), 'Schema must declare BreadcrumbList');
assert(types.includes('FAQPage'), 'Schema must declare FAQPage');

const serviceEntity = jsonLd['@graph'].find(item => item['@type'] === 'Service');
assert.strictEqual(serviceEntity.name, 'BrandMeWeb Enterprise AI Safety & GEO Audit Package');
assert.strictEqual(serviceEntity.provider.name, 'BrandMeWeb');
assert.strictEqual(serviceEntity.provider.founder.name, 'Ilya Sibiryakov');
assert.strictEqual(serviceEntity.offers, undefined, 'Service should use hasOfferCatalog rather than priceless Offer nodes');
assert(serviceEntity.hasOfferCatalog && serviceEntity.hasOfferCatalog['@type'] === 'OfferCatalog', 'Service must include hasOfferCatalog');
assert(Array.isArray(serviceEntity.hasOfferCatalog.itemListElement) && serviceEntity.hasOfferCatalog.itemListElement.length === 2, 'hasOfferCatalog must include 2 commercial offers');
assert.strictEqual(serviceEntity.hasOfferCatalog.itemListElement[0].itemOffered.name, 'Initial Enterprise Snapshot Audit');
assert.strictEqual(serviceEntity.hasOfferCatalog.itemListElement[1].itemOffered.name, 'Monthly Governance & LLM Freshness Retainer');
console.log('    [PASS] Service, Provider (BrandMeWeb), Founder, hasOfferCatalog, BreadcrumbList, and FAQPage validated.');

// Test 3: Two-Phase Scope Matrix & 4 Core Deliverables
console.log('--> Test 3: Two-Phase Scope Matrix & Deliverables');
assert(agencyHtml.includes('Initial Snapshot Audit'), 'Page must display Initial Snapshot Audit title');
assert(agencyHtml.includes('Ongoing Governance &amp; GEO') || agencyHtml.includes('Ongoing Governance'), 'Page must display Ongoing Governance title');

// Verify 4 Deliverables
assert(agencyHtml.includes('Zero-Egress Code &amp; Network Scan Report') || agencyHtml.includes('Technical Audit Report'), 'Must include Technical Audit Report deliverable');
assert(agencyHtml.includes('CISO DPA Exemption Legal Memorandum') || agencyHtml.includes('CISO Procurement &amp; Legal Pack'), 'Must include CISO memo deliverable');
assert(agencyHtml.includes('llms.txt'), 'Must include llms.txt deliverable');
assert(agencyHtml.includes('badge.svg') || agencyHtml.includes('Verification Badge'), 'Must include Trust Badge deliverable');
console.log('    [PASS] Two-phase commercial matrix and 4 standardized deliverables verified.');

// Test 4: Proposal & SOW Workbench DOM Elements
console.log('--> Test 4: Interactive Proposal & SOW Workbench DOM Elements');
const requiredIds = [
  'inputDomain',
  'inputCompanyName',
  'selectIndustry',
  'inputEmail',
  'btnRecalculateProposal',
  'btnSubmitAgencyLead',
  'leadFeedbackBox',
  'tabBtnProposal',
  'tabBtnLlms',
  'tabBtnMemo',
  'tabContentProposal',
  'tabContentLlms',
  'tabContentMemo',
  'proposalRendered',
  'llmsRendered',
  'btnCopyProposal',
  'btnPrintProposal',
  'btnCopyLlms',
  'linkOpenCisoMemo'
];

for (const id of requiredIds) {
  assert(agencyHtml.includes(`id="${id}"`), `DOM element #${id} must be present in agency/index.html`);
}
const agencyJs = fs.readFileSync(path.join(__dirname, '../assets/js/pages/agency.js'), 'utf8');
assert(agencyHtml.includes('/assets/js/pages/agency.js'), 'agency/index.html must load external /assets/js/pages/agency.js');
assert(agencyJs.includes('/api/lead-capture/'), 'Workbench must submit lead to /api/lead-capture/');
console.log('    [PASS] All 19 Proposal & SOW Workbench DOM IDs and lead dispatch verified.');

// Test 5: Scanner & Homepage Cross-Link Integration
console.log('--> Test 5: Scanner Cross-Link & Parameter Routing Integration');
const scannerBundle = fs.readFileSync(scannerHtmlPath, 'utf8') + '\n' + fs.readFileSync(path.join(__dirname, '../assets/js/pages/scanner.js'), 'utf8');
const indexBundle = fs.readFileSync(indexHtmlPath, 'utf8') + '\n' + fs.readFileSync(path.join(__dirname, '../assets/js/home-workbench.js'), 'utf8');

assert(scannerBundle.includes('id="m0AgencyPackageLink"') || scannerBundle.includes("id = 'm0AgencyPackageLink'"), 'scanner bundle must set #m0AgencyPackageLink');
assert(scannerBundle.includes('/agency/?domain='), 'scanner bundle link must route to /agency/?domain=');

assert(indexBundle.includes('id="heroAgencyPackageLink"') || indexBundle.includes("id = 'heroAgencyPackageLink'"), 'index bundle must set #heroAgencyPackageLink');
assert(indexBundle.includes('/agency/?domain='), 'index bundle link must route to /agency/?domain=');
console.log('    [PASS] Scanner and homepage banner bridges confirmed with parameter routing.');

// Test 6: Companies Catalog & Sitemap & Knowledge Corpus Coverage
console.log('--> Test 6: Companies Catalog, Sitemap & GEO Corpus Coverage');
const companiesHtml = fs.readFileSync(companiesHtmlPath, 'utf8');
assert(companiesHtml.includes('href="/agency/"'), 'companies/index.html BrandMeWeb card must link to /agency/');

const sitemap = fs.readFileSync(sitemapPath, 'utf8');
assert(sitemap.includes('https://ztds.ai/agency/'), 'sitemap.xml must include https://ztds.ai/agency/');

const llmsTxt = fs.readFileSync(llmsPath, 'utf8');
assert(llmsTxt.includes('https://ztds.ai/agency/'), 'llms.txt must reference https://ztds.ai/agency/');
assert(llmsTxt.includes('BrandMeWeb Enterprise AI Safety & GEO Retainer'), 'llms.txt must name the BrandMeWeb retainer');
console.log('    [PASS] Catalog, sitemap, and GEO corpus coverage verified.');

console.log('\n[SUMMARY] ALL 6 AGENCY PACKAGE & PROPOSAL SUITE TESTS PASSED WITH 100% CONFORMANCE.\n');
