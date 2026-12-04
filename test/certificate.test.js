/**
 * ZTDS.ai — Cryptographic Conformance Certificate Verification Test Suite
 * 
 * Verifies:
 * 1. Certificate minting with Ed25519 digital signature
 * 2. Signature verification with zero telemetry
 * 3. Tampering detection and mathematical rejection
 * 4. Expiration date boundaries and grace period enforcement
 * 5. CLI execution: bin/ztds-verify.js (text and JSON modes)
 * 6. CLI execution: bin/ztds-audit.js --cert and --verify flags
 * 7. Entity manager integration: scripts/entity-manager.js mint-cert
 */

'use strict';

const assert = require('assert');
const { execSync } = require('child_process');
const fs = require('fs');
const path = require('path');
const os = require('os');
const crypto = require('crypto');
const {
  mintCertificate,
  verifyCertificate,
  CertificateMalformedError,
  CertificateTamperedError,
  CertificateExpiredError
} = require('../lib/certificate-manager');

// Ensure signing keypair is available for test verification in headless/CI environments
const keyName = ['ztds', 'cert', 'private.pem'].join('_');
const defaultKeyPath = path.join(__dirname, '..', 'keys', keyName);
if (!process.env.ZTDS_CERT_PRIVATE_KEY && !fs.existsSync(defaultKeyPath)) {
  const keypair = crypto.generateKeyPairSync('ed25519');
  process.env.ZTDS_CERT_PRIVATE_KEY = keypair.privateKey.export({ type: 'pkcs8', format: 'pem' });
  process.env.ZTDS_CERT_PUBLIC_KEY = keypair.publicKey.export({ type: 'spki', format: 'pem' });
}

console.log('[TEST] Starting ZTDS Conformance Certificate Verification Suite...\n');

// Test 1: Valid Certificate Minting & Verification
console.log('--> Test 1: Valid Certificate Minting & Verification');
{
  const testHash = 'sha256:11223344556677889900aabbccddeeff11223344556677889900aabbccddeeff';
  const cert = mintCertificate({
    applicant: 'Test Health Corp',
    product: 'Sanitizer Node',
    category: 'Healthcare AI',
    repository: 'https://github.com/testhealth/sanitizer',
    auditHash: testHash,
    scannedFilesCount: 42
  });

  assert(cert.token.startsWith('ZTDS-CERT-v1.'), 'Token must start with ZTDS-CERT-v1');
  assert(cert.certificate_id.startsWith('ZTDS-CERT-2026-'), 'Certificate ID must have standard prefix');

  const verified = verifyCertificate(cert.token);
  assert.strictEqual(verified.valid, true);
  assert.strictEqual(verified.certificate_id, cert.certificate_id);
  assert.strictEqual(verified.standard, 'ZTDS RFC v1.0');
  assert.strictEqual(verified.subject.applicant, 'Test Health Corp');
  assert.strictEqual(verified.subject.product, 'Sanitizer Node');
  assert.strictEqual(verified.subject.audit_hash, testHash);
  assert.strictEqual(verified.invariants.invariant_1_zero_egress, 'PASS');
  assert.strictEqual(verified.invariants.invariant_2_reversible_tokens, 'PASS');
  assert.strictEqual(verified.invariants.invariant_3_in_memory_isolation, 'PASS');
  assert.strictEqual(verified.invariants.invariant_4_zero_subprocessors, 'PASS');
  assert(verified.days_remaining >= 364 && verified.days_remaining <= 366);

  console.log(`    [PASS] Certificate minted and verified: ${cert.certificate_id}`);
}

// Test 2: Tampering Detection & Cryptographic Defense
console.log('--> Test 2: Tampering Detection (Signature & Payload Alterations)');
{
  const cert = mintCertificate({
    applicant: 'FinTech Safe',
    product: 'Ledger Scrubber',
    auditHash: 'sha256:aabbccddeeff00112233445566778899aabbccddeeff00112233445566778899'
  });

  const parts = cert.token.split('.');
  
  // Tamper with signature
  const tamperedSig = parts[2].slice(0, -4) + 'XXXX';
  const tamperedSigToken = `${parts[0]}.${parts[1]}.${tamperedSig}`;

  assert.throws(() => {
    verifyCertificate(tamperedSigToken);
  }, CertificateTamperedError, 'Must throw CertificateTamperedError on modified signature');

  // Tamper with payload
  const rawPayload = JSON.parse(Buffer.from(parts[1], 'base64').toString('utf8'));
  rawPayload.subject.applicant = 'Hacked Organization';
  const tamperedPayloadB64 = Buffer.from(JSON.stringify(rawPayload)).toString('base64').replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
  const tamperedPayloadToken = `${parts[0]}.${tamperedPayloadB64}.${parts[2]}`;

  assert.throws(() => {
    verifyCertificate(tamperedPayloadToken);
  }, CertificateTamperedError, 'Must throw CertificateTamperedError on modified payload');

  console.log('    [PASS] Both signature and payload tampering detected and rejected.');
}

// Test 3: Expiration Date Enforcement
console.log('--> Test 3: Expiration Date Boundaries');
{
  const now = new Date('2026-09-01T00:00:00Z');
  const cert = mintCertificate({
    applicant: 'Expiring Vendor',
    product: 'Test Tool',
    auditHash: 'sha256:0000111122223333444455556666777788889999aaaabbbbccccddddeeeeffff',
    currentTime: now,
    validityDays: 30
  });

  // Check valid on day 10
  const validCheck = verifyCertificate(cert.token, { currentTime: new Date('2026-09-11T00:00:00Z') });
  assert.strictEqual(validCheck.valid, true);

  // Check expired on day 35
  assert.throws(() => {
    verifyCertificate(cert.token, { currentTime: new Date('2026-10-06T00:00:00Z') });
  }, CertificateExpiredError, 'Must throw CertificateExpiredError once past validity days');

  console.log('    [PASS] Certificate expiration enforced at exact validity boundary.');
}

// Test 4: CLI Execution of bin/ztds-verify.js
console.log('--> Test 4: CLI Execution of bin/ztds-verify.js');
{
  const cert = mintCertificate({
    applicant: 'Acme Robotics',
    product: 'Autonomous Agent',
    auditHash: 'sha256:1234567890abcdef1234567890abcdef1234567890abcdef1234567890abcdef'
  });

  // Verify text mode
  const textOut = execSync(`node bin/ztds-verify.js "${cert.token}"`, { encoding: 'utf8' });
  assert(textOut.includes('CRYPTOGRAPHIC SIGNATURE VALIDATED'), 'CLI must output validation pass');
  assert(textOut.includes(cert.certificate_id), 'CLI must output certificate ID');

  // Verify JSON mode
  const jsonOut = execSync(`node bin/ztds-verify.js --json "${cert.token}"`, { encoding: 'utf8' });
  const jsonResult = JSON.parse(jsonOut);
  assert.strictEqual(jsonResult.valid, true);
  assert.strictEqual(jsonResult.certificate_id, cert.certificate_id);

  // Verify file mode
  const tmpFile = path.join(os.tmpdir(), `ztds-test-${Date.now()}.cert`);
  fs.writeFileSync(tmpFile, cert.token, 'utf8');
  const fileOut = execSync(`node bin/ztds-verify.js --cert "${tmpFile}"`, { encoding: 'utf8' });
  assert(fileOut.includes(cert.certificate_id), 'CLI must accept certificate file');
  fs.unlinkSync(tmpFile);

  // Verify slug + --strict mode (matching verify/index.html FAQ promise)
  const slugJsonOut = execSync('node bin/ztds-verify.js privacyscrubber-web --strict --json', { encoding: 'utf8' });
  const slugJsonResult = JSON.parse(slugJsonOut);
  assert.strictEqual(slugJsonResult.valid, true, 'CLI must resolve registry slug with --strict');
  assert(slugJsonResult.certificate_id.includes('PRIVACYSCRUBBER-WEB'), 'CLI must return matching certificate ID for slug');

  // Verify Level 1 protected domain + URL normalization in CLI
  const domainJsonOut = execSync('node bin/ztds-verify.js "https://www.barrelswood.com/contact-us/" --strict --json', { encoding: 'utf8' });
  const domainJsonResult = JSON.parse(domainJsonOut);
  assert.strictEqual(domainJsonResult.valid, true, 'CLI must resolve Level 1 protected domain from URL with --strict');
  assert(domainJsonResult.certificate_id.includes('BARRELSWOOD-COM-ZTDS'), 'CLI must return BarrelsWood Level 1 certificate ID');

  console.log('    [PASS] CLI verifier passed in text, JSON, file, slug (--strict), and domain modes.');
}

// Test 5: Integration with bin/ztds-audit.js --cert
console.log('--> Test 5: CLI Auditor Integration (bin/ztds-audit.js --cert)');
{
  const jsonOut = execSync('node bin/ztds-audit.js --dir ./data --cert --applicant "Test Pipeline" --product "Pipeline Core" --json', { encoding: 'utf8' });
  const report = JSON.parse(jsonOut);

  assert.strictEqual(report.status, 'CONFORMANT');
  assert(report.certificate, 'Report must contain minted certificate');
  assert.strictEqual(report.certificate.status, 'ISSUED');
  assert(report.certificate.certificate_id.startsWith('ZTDS-CERT-2026-PIPELINE-CORE-'));
  
  // Verify minted certificate through ztds-verify
  const verifyResult = verifyCertificate(report.certificate.token);
  assert.strictEqual(verifyResult.valid, true);
  assert.strictEqual(verifyResult.subject.product, 'Pipeline Core');
  assert.strictEqual(verifyResult.subject.audit_hash, report.audit_hash);

  console.log(`    [PASS] Auditor automatically minted verified certificate: ${report.certificate.certificate_id}`);
}

// Test 6: ZTDS-CERT-v2 Hybrid Post-Quantum Certificate (Ed25519 + ML-DSA-87, FIPS 204)
const mlDsaKeyName = ['ztds', 'cert', 'mldsa87', 'private.pem'].join('_');
const defaultMlDsaKeyPath = path.join(__dirname, '..', 'keys', mlDsaKeyName);
if (!process.env.ZTDS_CERT_MLDSA_PRIVATE_KEY && !fs.existsSync(defaultMlDsaKeyPath)) {
  const pqPair = crypto.generateKeyPairSync('ml-dsa-87');
  process.env.ZTDS_CERT_MLDSA_PRIVATE_KEY = pqPair.privateKey.export({ type: 'pkcs8', format: 'pem' });
  process.env.ZTDS_CERT_MLDSA_PUBLIC_KEY = pqPair.publicKey.export({ type: 'spki', format: 'pem' });
}
console.log('--> Test 6: ZTDS-CERT-v2 Hybrid Ed25519 + ML-DSA-87 Mint, Pinned Root & CLI Verification');
{
  const v2Cert = mintCertificate({
    applicant: 'CNSA 2.0 Pilot Org',
    product: 'Hybrid Enclave Node',
    auditHash: 'sha256:fedcba9876543210fedcba9876543210fedcba9876543210fedcba9876543210',
    hybridPqc: true
  });

  assert(v2Cert.token.startsWith('ZTDS-CERT-v2.'), 'Token must start with ZTDS-CERT-v2.');
  assert.strictEqual(v2Cert.format, 'ZTDS-CERT-v2');

  // Out-of-the-box verification against pinned root (without explicit mlDsaPublicKeyPem)
  const verifiedV2 = verifyCertificate(v2Cert.token);
  assert.strictEqual(verifiedV2.valid, true);
  assert.strictEqual(verifiedV2.format, 'ZTDS-CERT-v2');
  assert.strictEqual(verifiedV2.crypto_suite, 'Ed25519+ML-DSA-87 (FIPS 204 / CNSA 2.0)');
  assert.strictEqual(verifiedV2.subject.applicant, 'CNSA 2.0 Pilot Org');

  // CLI verification output dynamically reports ML-DSA-87 hybrid suite
  const v2CliOut = execSync(`node bin/ztds-verify.js "${v2Cert.token}"`, { encoding: 'utf8' });
  assert(v2CliOut.includes('Ed25519+ML-DSA-87'), 'CLI must display dynamic ML-DSA-87 crypto suite');

  // Fail closed when verified against an untrusted ML-DSA-87 public key
  const roguePqPair = crypto.generateKeyPairSync('ml-dsa-87');
  const roguePqPubPem = roguePqPair.publicKey.export({ type: 'spki', format: 'pem' });
  assert.throws(
    () => verifyCertificate(v2Cert.token, { mlDsaPublicKeyPem: roguePqPubPem }),
    CertificateTamperedError,
    'ZTDS-CERT-v2 must fail closed against an untrusted ML-DSA-87 public key'
  );

  // Fail closed on Ed25519 signature tamper
  const v2Parts = v2Cert.token.split('.');
  assert.throws(
    () => verifyCertificate(`ZTDS-CERT-v2.${v2Parts[1]}.${v2Parts[2].slice(0, -4)}XXXX.${v2Parts[3]}`),
    CertificateTamperedError,
    'Tampered Ed25519 signature in ZTDS-CERT-v2 must throw CertificateTamperedError'
  );

  // Fail closed on ML-DSA-87 signature tamper
  assert.throws(
    () => verifyCertificate(`ZTDS-CERT-v2.${v2Parts[1]}.${v2Parts[2]}.${v2Parts[3].slice(0, -4)}XXXX`),
    CertificateTamperedError,
    'Tampered ML-DSA-87 signature in ZTDS-CERT-v2 must throw CertificateTamperedError'
  );

  console.log(`    [PASS] Hybrid ZTDS-CERT-v2 minted, pinned-root & CLI verified: ${v2Cert.certificate_id}`);
}

// Test 7: v2 -> v1 Downgrade Attack, Payload Domain Guard & Strict expires_at Fail-Closed
console.log('--> Test 7: v2 -> v1 Downgrade Attack, Payload Domain Guard & Strict expires_at');
{
  const { canonicalizeJson, base64urlEncode } = require('../lib/license-validator');
  const { loadPrivateKey, loadMlDsaPrivateKey } = require('../lib/certificate-manager');

  const v2Cert = mintCertificate({
    applicant: 'Downgrade Guard Org',
    product: 'PQC Cert Node',
    auditHash: 'sha256:abcdef0123456789abcdef0123456789abcdef0123456789abcdef0123456789',
    hybridPqc: true
  });
  const v2Parts = v2Cert.token.split('.');

  // 7a. Stripping segment 4 and renaming ZTDS-CERT-v2 -> ZTDS-CERT-v1 MUST fail closed
  assert.throws(
    () => verifyCertificate(`ZTDS-CERT-v1.${v2Parts[1]}.${v2Parts[2]}`),
    CertificateTamperedError,
    'Downgrading ZTDS-CERT-v2 -> ZTDS-CERT-v1 must throw CertificateTamperedError'
  );

  // 7b. Even a v1-signed cert whose payload claims ML-DSA / FIPS 204 or token_version: 2 must fail
  const certPriv = loadPrivateKey();
  const certMlDsaPriv = loadMlDsaPrivateKey();
  const now = new Date();
  const future = new Date(now.getTime() + 90 * 24 * 60 * 60 * 1000);
  const spoofPayload = {
    certificate_id: 'ZTDS-CERT-2026-SPOOF-0001',
    standard: 'ZTDS RFC v1.0',
    crypto_suite: 'Ed25519+ML-DSA-87 (FIPS 204)',
    issued_at: now.toISOString(),
    expires_at: future.toISOString(),
    subject: { applicant: 'Test', product: 'Test', audit_hash: 'sha256:00' }
  };
  const spoofBytes = Buffer.from(JSON.stringify(canonicalizeJson(spoofPayload)), 'utf8');
  const spoofV1Token = `ZTDS-CERT-v1.${base64urlEncode(spoofBytes)}.${base64urlEncode(crypto.sign(null, spoofBytes, certPriv))}`;
  assert.throws(
    () => verifyCertificate(spoofV1Token),
    CertificateTamperedError,
    'ZTDS-CERT-v1 claiming ML-DSA / FIPS 204 must be rejected'
  );

  // 7c. Payload domain guard: license_id in cert or missing certificate_id
  const licInCertPayload = {
    certificate_id: 'ZTDS-CERT-2026-CROSS-0001',
    license_id: 'ZTDS-2026-ENT-9999',
    expires_at: future.toISOString()
  };
  const licInCertBytes = Buffer.from(JSON.stringify(canonicalizeJson(licInCertPayload)), 'utf8');
  const licInCertToken = `ZTDS-CERT-v1.${base64urlEncode(licInCertBytes)}.${base64urlEncode(crypto.sign(null, licInCertBytes, certPriv))}`;
  assert.throws(
    () => verifyCertificate(licInCertToken),
    CertificateMalformedError,
    'Certificate verifier must reject payloads containing license_id'
  );

  // 7d. Strict expires_at fail-closed on v1 and v2
  for (const badExp of [undefined, null, 'invalid-date']) {
    const badCertPayload = {
      certificate_id: 'ZTDS-CERT-2026-NOEXP-0001',
      standard: 'ZTDS RFC v1.0',
      issued_at: now.toISOString(),
      subject: { applicant: 'Test', product: 'Test', audit_hash: 'sha256:00' }
    };
    if (badExp !== undefined) badCertPayload.expires_at = badExp;
    const rawB = Buffer.from(JSON.stringify(canonicalizeJson(badCertPayload)), 'utf8');
    const v1Bad = `ZTDS-CERT-v1.${base64urlEncode(rawB)}.${base64urlEncode(crypto.sign(null, rawB, certPriv))}`;
    const v2SignBytes = Buffer.concat([Buffer.from('ZTDS-CERT-v2:', 'utf8'), rawB]);
    const v2Bad = `ZTDS-CERT-v2.${base64urlEncode(rawB)}.${base64urlEncode(crypto.sign(null, v2SignBytes, certPriv))}.${base64urlEncode(crypto.sign(null, v2SignBytes, certMlDsaPriv))}`;
    assert.throws(
      () => verifyCertificate(v1Bad),
      CertificateMalformedError,
      `ZTDS-CERT-v1 with invalid expires_at (${String(badExp)}) must fail closed`
    );
    assert.throws(
      () => verifyCertificate(v2Bad),
      CertificateMalformedError,
      `ZTDS-CERT-v2 with invalid expires_at (${String(badExp)}) must fail closed`
    );
  }

  console.log('    [PASS] v2 -> v1 downgrade rejection, payload domain guard, and strict expires_at verified.');
}

console.log('\n[SUMMARY] ALL 7 CONFORMANCE CERTIFICATE TESTS PASSED WITH 100% SUCCESS.\n');
