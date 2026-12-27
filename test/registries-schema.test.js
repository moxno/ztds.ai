/**
 * ZTDS.ai Registry & Ecosystem JSON Schema Verification Suite
 * Validates data/registry.json, data/companies.json, and data/fellows.json against RFC v1.0 specifications.
 */

const fs = require('fs');
const path = require('path');
const assert = require('assert');
const { verifyCertificate } = require('../lib/certificate-manager');

console.log('[TEST] Starting ZTDS Registry & Ecosystem Schema Verification Suite...\n');

const dataDir = path.join(__dirname, '..', 'data');

// Test 1: Registry Manifest (data/registry.json)
console.log('--> Test 1: data/registry.json Conformance');
const registryRaw = fs.readFileSync(path.join(dataDir, 'registry.json'), 'utf8');
const registry = JSON.parse(registryRaw);

assert.strictEqual(registry.$schema, 'https://ztds.ai/schemas/registry-v1.json');
assert(Array.isArray(registry.entities), 'entities must be an array');
assert(registry.entities.length >= 8, `Expected at least 8 certified entities, got ${registry.entities.length}`);

const sha256Regex = /^sha256:[a-f0-9]{64}$/;
const isoDateRegex = /^\d{4}-\d{2}-\d{2}$/;
const slugRegex = /^[a-z0-9-]+$/;

const registryIds = new Set();
for (const item of registry.entities) {
  assert(item.id && slugRegex.test(item.id), `Invalid or non-slug entity id: ${item.id}`);
  assert(!registryIds.has(item.id), `Duplicate entity id in registry: ${item.id}`);
  registryIds.add(item.id);

  assert(item.name && item.name.length > 2, `Missing or invalid name for ${item.id}`);
  assert(item.url && item.url.startsWith('http'), `Invalid url for ${item.id}`);
  assert(item.category && item.tier, `Missing category or tier for ${item.id}`);
  assert(item.license, `Missing license for ${item.id}`);
  assert(item.description && item.description.length > 10, `Missing description for ${item.id}`);
  assert(item.architecture, `Missing architecture specification for ${item.id}`);
  assert(isoDateRegex.test(item.verified_date), `Invalid verified_date format for ${item.id}: ${item.verified_date}`);
  const isValidHash = sha256Regex.test(item.verified_hash) || item.verified_hash.startsWith('pending-');
  assert(isValidHash, `Invalid verified_hash (must be sha256:64hex or pending-*) for ${item.id}: ${item.verified_hash}`);
  assert(Array.isArray(item.frameworks) && item.frameworks.length > 0, `Missing frameworks array for ${item.id}`);

  // Cryptographic Ed25519 Conformance Certificate Verification
  assert(item.certificate && typeof item.certificate === 'object', `Missing certificate object for ${item.id}`);
  assert(item.certificate.id && item.certificate.id.startsWith('ZTDS-CERT-'), `Invalid certificate id for ${item.id}`);
  assert(item.certificate.token && item.certificate.token.startsWith('ZTDS-CERT-v1.'), `Invalid certificate token for ${item.id}`);
  assert(item.certificate.verify_url && item.certificate.verify_url.startsWith('https://ztds.ai/verify/#cert='), `Invalid verify_url for ${item.id}`);

  const certVerification = verifyCertificate(item.certificate.token);
  assert(certVerification.valid, `Cryptographic signature validation failed for ${item.id}`);
  assert.strictEqual(certVerification.invariants.invariant_1_zero_egress, 'PASS');
  assert.strictEqual(certVerification.invariants.invariant_4_zero_subprocessors, 'PASS');
}
console.log(`    [PASS] Verified ${registry.entities.length} certified entities and Ed25519 certificates in registry.json.`);

// Test 2: Corporate Members (data/companies.json)
console.log('--> Test 2: data/companies.json Conformance');
const companiesRaw = fs.readFileSync(path.join(dataDir, 'companies.json'), 'utf8');
const companies = JSON.parse(companiesRaw);

assert.strictEqual(companies.$schema, 'https://ztds.ai/schemas/companies-v1.json');
assert(Array.isArray(companies.companies), 'companies must be an array');
assert(companies.companies.length >= 3, 'Expected corporate adopters');

const companyIds = new Set();
for (const comp of companies.companies) {
  assert(comp.id && slugRegex.test(comp.id), `Invalid company id: ${comp.id}`);
  assert(!companyIds.has(comp.id), `Duplicate company id: ${comp.id}`);
  companyIds.add(comp.id);

  assert(comp.name, `Missing company name for ${comp.id}`);
  assert(comp.tier, `Missing tier for ${comp.id}`);
  assert(comp.industry, `Missing industry for ${comp.id}`);
  assert(comp.url && comp.url.startsWith('http'), `Invalid url for ${comp.id}`);
  assert(comp.headquarters, `Missing headquarters for ${comp.id}`);
  assert(comp.description, `Missing description for ${comp.id}`);
  assert(isoDateRegex.test(comp.verified_date), `Invalid verified_date for ${comp.id}`);
  assert(comp.compliance_scope, `Missing compliance_scope for ${comp.id}`);

  if (comp.case_study) {
    assert(comp.case_study.headline, `Case study missing headline in ${comp.id}`);
    assert(comp.case_study.challenge, `Case study missing challenge in ${comp.id}`);
    assert(comp.case_study.metrics, `Case study missing metrics in ${comp.id}`);
  }
}
console.log(`    [PASS] Verified ${companies.companies.length} corporate adopters in companies.json.`);

// Test 3: Research Fellows (data/fellows.json)
console.log('--> Test 3: data/fellows.json Conformance');
const fellowsRaw = fs.readFileSync(path.join(dataDir, 'fellows.json'), 'utf8');
const fellows = JSON.parse(fellowsRaw);

assert.strictEqual(fellows.$schema, 'https://ztds.ai/schemas/fellows-v1.json');
assert(Array.isArray(fellows.fellows), 'fellows must be an array');
assert(fellows.fellows.length >= 3, 'Expected fellows and working groups');

const fellowIds = new Set();
for (const f of fellows.fellows) {
  assert(f.id && slugRegex.test(f.id), `Invalid fellow id: ${f.id}`);
  assert(!fellowIds.has(f.id), `Duplicate fellow id: ${f.id}`);
  fellowIds.add(f.id);

  assert(f.name, `Missing name for ${f.id}`);
  assert(f.role, `Missing role for ${f.id}`);
  assert(f.status, `Missing status for ${f.id}`);
  assert(f.track, `Missing track for ${f.id}`);
  assert(f.affiliation, `Missing affiliation for ${f.id}`);
  assert(f.contribution && f.contribution.length > 15, `Missing or brief contribution for ${f.id}`);
  assert(isoDateRegex.test(f.verified_date), `Invalid verified_date for ${f.id}`);
}
console.log(`    [PASS] Verified ${fellows.fellows.length} research fellows and working group chairs.`);

// Test 4: Protected Web Domains (data/domains.json) & JSON Schema Mirrors
console.log('--> Test 4: data/domains.json Conformance & Schema Mirrors');
const schemasDir = path.join(__dirname, '..', 'schemas');
const publicSchemasDir = path.join(__dirname, '..', 'public', 'schemas');
for (const schemaFile of ['registry-v1.json', 'companies-v1.json', 'fellows-v1.json', 'domains-v1.json']) {
  const rootSchemaPath = path.join(schemasDir, schemaFile);
  const pubSchemaPath = path.join(publicSchemasDir, schemaFile);
  assert(fs.existsSync(rootSchemaPath), `Missing root schema file: schemas/${schemaFile}`);
  assert(fs.existsSync(pubSchemaPath), `Missing public schema mirror: public/schemas/${schemaFile}`);
  assert(fs.readFileSync(rootSchemaPath).equals(fs.readFileSync(pubSchemaPath)), `Schema mirror drift: ${schemaFile}`);
}

const domainsRaw = fs.readFileSync(path.join(dataDir, 'domains.json'), 'utf8');
const domainsData = JSON.parse(domainsRaw);
assert.strictEqual(domainsData.$schema, 'https://ztds.ai/schemas/domains-v1.json');
assert(Array.isArray(domainsData.domains) && domainsData.domains.length >= 1, 'domains must be a non-empty array');

const domainIds = new Set();
for (const dom of domainsData.domains) {
  assert(dom.id && slugRegex.test(dom.id), `Invalid domain id: ${dom.id}`);
  assert(!domainIds.has(dom.id), `Duplicate domain id: ${dom.id}`);
  domainIds.add(dom.id);

  assert(dom.slug, `Missing slug for ${dom.id}`);
  assert(dom.domain, `Missing domain for ${dom.id}`);
  assert(dom.name, `Missing name for ${dom.id}`);
  assert(dom.tier, `Missing tier for ${dom.id}`);
  assert(dom.url && dom.url.startsWith('http'), `Invalid url for ${dom.id}`);
  assert(isoDateRegex.test(dom.verified_date), `Invalid verified_date for ${dom.id}`);
  assert(sha256Regex.test(dom.audit_hash), `Invalid audit_hash for ${dom.id}`);
  assert(dom.certificate && typeof dom.certificate === 'object', `Missing certificate for ${dom.id}`);
  assert(dom.certificate.id && dom.certificate.id.startsWith('ZTDS-CERT-'), `Invalid certificate id for ${dom.id}`);
  assert(dom.certificate.token && dom.certificate.token.startsWith('ZTDS-CERT-v1.'), `Invalid certificate token for ${dom.id}`);

  const domCertVerification = verifyCertificate(dom.certificate.token);
  assert(domCertVerification.valid, `Cryptographic signature validation failed for domain ${dom.id}`);
  assert.strictEqual(domCertVerification.invariants.invariant_1_zero_egress, 'PASS');
  assert.strictEqual(domCertVerification.invariants.invariant_4_zero_subprocessors, 'PASS');
}
console.log(`    [PASS] Verified ${domainsData.domains.length} protected web domain(s) and 4/4 schema mirrors.`);

// Test 5: Cross-file certificate download_url uniqueness, disk byte-parity & public/certs mirror
console.log('--> Test 5: Cross-file .cert Uniqueness & Mirror Parity');
const certsDir = path.join(__dirname, '..', 'certs');
const publicCertsDir = path.join(__dirname, '..', 'public', 'certs');
const seenCertFiles = new Map();
const allCertRecords = [
  ...registry.entities.map(e => ({ source: 'registry.json', id: e.id, cert: e.certificate })),
  ...companies.companies.filter(c => c.certificate).map(c => ({ source: 'companies.json', id: c.id, cert: c.certificate }))
];
for (const entry of allCertRecords) {
  assert(entry.cert && entry.cert.download_url, `Missing download_url for ${entry.source}:${entry.id}`);
  const fileName = path.basename(new URL(entry.cert.download_url).pathname);
  assert(!seenCertFiles.has(fileName), `Cross-file .cert collision on ${fileName}: ${seenCertFiles.get(fileName)} vs ${entry.source}:${entry.id}`);
  seenCertFiles.set(fileName, `${entry.source}:${entry.id}`);

  const rootCertPath = path.join(certsDir, fileName);
  const pubCertPath = path.join(publicCertsDir, fileName);
  assert(fs.existsSync(rootCertPath), `Missing certs/${fileName}`);
  assert(fs.existsSync(pubCertPath), `Missing public/certs/${fileName}`);
  const rootBytes = fs.readFileSync(rootCertPath, 'utf8').trim();
  const pubBytes = fs.readFileSync(pubCertPath, 'utf8').trim();
  assert.strictEqual(rootBytes, pubBytes, `certs/ vs public/certs/ drift on ${fileName}`);
  assert.strictEqual(rootBytes, entry.cert.token.trim(), `certs/${fileName} does not match ${entry.source}:${entry.id} certificate.token`);
  const certCheck = verifyCertificate(rootBytes);
  assert(certCheck.valid, `Invalid Ed25519 signature in certs/${fileName}`);
}
console.log(`    [PASS] Verified ${seenCertFiles.size} unique .cert files with exact root/public/data byte parity.`);

console.log('\n[SUMMARY] ALL 5 REGISTRY & ECOSYSTEM SCHEMA TESTS PASSED.');
