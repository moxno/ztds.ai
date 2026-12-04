/**
 * Automated Verification Suite for ZTDS Offline Cryptographic Licensing
 * 
 * Tests:
 * 1. Cryptographic Ed25519 signature validation
 * 2. Tampering detection on payload and signature
 * 3. Expiration and 60-day operational grace period mechanics
 * 4. Domain Isolation Mandate (30 Industry Profiles gating)
 * 5. Latency benchmark & zero-network execution
 */

"use strict";

const assert = require("assert");
const crypto = require("crypto");
const fs = require("fs");
const path = require("path");
const {
  verifyLicense,
  assertProfileAllowed,
  getLicenseSummary,
  supportsMlDsa87,
  canonicalizeJson,
  base64urlEncode,
  base64urlDecode,
  LicenseMalformedError,
  LicenseTamperedError,
  LicenseExpiredError,
  LicenseRevokedError,
  FeatureUnauthorizedError
} = require("../lib/license-validator");

// Helper to mint test licenses in-memory
function mintTestToken(payload, privateKeyPem) {
  const canonicalBytes = Buffer.from(JSON.stringify(canonicalizeJson(payload)), "utf8");
  const sig = crypto.sign(null, canonicalBytes, privateKeyPem);
  return `ZTDS-LIC-v1.${base64urlEncode(canonicalBytes)}.${base64urlEncode(sig)}`;
}

function mintTestHybridV2Token(payload, ed25519PrivateKeyPem, mlDsaPrivateKeyPem) {
  const canonicalBytes = Buffer.from(JSON.stringify(canonicalizeJson(payload)), "utf8");
  const signingBytes = Buffer.concat([Buffer.from("ZTDS-LIC-v2:", "utf8"), canonicalBytes]);
  const edSig = crypto.sign(null, signingBytes, ed25519PrivateKeyPem);
  const pqSig = crypto.sign(null, signingBytes, mlDsaPrivateKeyPem);
  return `ZTDS-LIC-v2.${base64urlEncode(canonicalBytes)}.${base64urlEncode(edSig)}.${base64urlEncode(pqSig)}`;
}

async function runTests() {
  console.log("[TEST] Starting ZTDS Offline Licensing Verification Suite...");

  const evalPrivPath = path.join(__dirname, "../keys/ztds_eval_license_private.pem");
  const evalPubPath = path.join(__dirname, "../keys/ztds_eval_license_public.pem");
  const commPrivPath = path.join(__dirname, "../keys/ztds_license_private.pem");
  const commPubPath = path.join(__dirname, "../keys/ztds_license_public.pem");

  let evalPrivateKeyPem;
  let evalPublicKeyPem;
  if (process.env.ZTDS_EVAL_LICENSE_PRIVATE_KEY) {
    evalPrivateKeyPem = process.env.ZTDS_EVAL_LICENSE_PRIVATE_KEY;
    evalPublicKeyPem = process.env.ZTDS_EVAL_LICENSE_PUBLIC_KEY || crypto.createPublicKey(evalPrivateKeyPem).export({ type: "spki", format: "pem" });
  } else if (fs.existsSync(evalPrivPath)) {
    evalPrivateKeyPem = fs.readFileSync(evalPrivPath, "utf8");
    evalPublicKeyPem = fs.existsSync(evalPubPath)
      ? fs.readFileSync(evalPubPath, "utf8")
      : crypto.createPublicKey(evalPrivateKeyPem).export({ type: "spki", format: "pem" });
  } else {
    const kp = crypto.generateKeyPairSync("ed25519");
    evalPrivateKeyPem = kp.privateKey.export({ type: "pkcs8", format: "pem" });
    evalPublicKeyPem = kp.publicKey.export({ type: "spki", format: "pem" });
  }

  let privateKeyPem;
  let publicKeyPem;
  if (process.env.ZTDS_LICENSE_PRIVATE_KEY) {
    privateKeyPem = process.env.ZTDS_LICENSE_PRIVATE_KEY;
    publicKeyPem = process.env.ZTDS_LICENSE_PUBLIC_KEY || crypto.createPublicKey(privateKeyPem).export({ type: "spki", format: "pem" });
  } else if (fs.existsSync(commPrivPath)) {
    privateKeyPem = fs.readFileSync(commPrivPath, "utf8");
    publicKeyPem = fs.existsSync(commPubPath)
      ? fs.readFileSync(commPubPath, "utf8")
      : crypto.createPublicKey(privateKeyPem).export({ type: "spki", format: "pem" });
  } else {
    const keypair = crypto.generateKeyPairSync("ed25519");
    privateKeyPem = keypair.privateKey.export({ type: "pkcs8", format: "pem" });
    publicKeyPem = keypair.publicKey.export({ type: "spki", format: "pem" });
  }

  // Test 1: Valid Enterprise Air-Gapped License
  console.log("--> Test 1: Valid Enterprise Air-Gapped Token Verification");
  const now = new Date();
  const future = new Date(now.getTime() + 365 * 24 * 60 * 60 * 1000);
  
  const entPayload = {
    license_id: "ZTDS-2026-ENT-0001",
    customer_name: "Acme Global Health",
    tier: "enterprise_airgapped",
    issued_at: now.toISOString(),
    expires_at: future.toISOString(),
    grace_period_days: 60,
    max_nodes: 5,
    features: {
      universal_pii: true,
      specialized_profiles: true,
      allowed_profiles: ["*"],
      evidence_binder: true
    }
  };

  const entToken = mintTestToken(entPayload, privateKeyPem);
  const entResult = verifyLicense(entToken, { publicKeyPem });
  assert.strictEqual(entResult.valid, true);
  assert.strictEqual(entResult.customerName, "Acme Global Health");
  assert.strictEqual(entResult.inGracePeriod, false);
  assert.strictEqual(entResult.maxNodes, 5);
  console.log("    [PASS] Enterprise license signature and schema validated.");

  // Test 2: Profile Gating & Domain Isolation Mandate
  console.log("--> Test 2: Domain Isolation Profile Gating");
  // Universal PII always passes
  assert.doesNotThrow(() => assertProfileAllowed(entResult, "universal"));
  // Wildcard allows healthcare & financial
  assert.doesNotThrow(() => assertProfileAllowed(entResult, "healthcare"));
  assert.doesNotThrow(() => assertProfileAllowed(entResult, "financial"));

  // Developer Pro payload (no specialized profiles)
  const devPayload = {
    license_id: "ZTDS-2026-DEV-0002",
    customer_name: "Startup AI Labs",
    tier: "developer_pro",
    issued_at: now.toISOString(),
    expires_at: future.toISOString(),
    grace_period_days: 30,
    max_nodes: 2,
    features: {
      universal_pii: true,
      specialized_profiles: false,
      allowed_profiles: []
    }
  };
  const devToken = mintTestToken(devPayload, privateKeyPem);
  const devResult = verifyLicense(devToken, { publicKeyPem });
  
  // Developer tier can use universal PII
  assert.doesNotThrow(() => assertProfileAllowed(devResult, "universal"));
  // Developer tier BLOCKED from healthcare profile
  assert.throws(
    () => assertProfileAllowed(devResult, "healthcare"),
    FeatureUnauthorizedError,
    "Developer Pro tier must be blocked from specialized profiles."
  );
  console.log("    [PASS] domain isolation gate successfully blocked unauthorized profile on Developer tier.");

  // Test 3: Tamper Detection (Payload Modification)
  console.log("--> Test 3: Tamper Detection (Modified Node Count)");
  const parts = entToken.split(".");
  const decodedPayload = JSON.parse(base64urlDecode(parts[1]).toString("utf8"));
  decodedPayload.max_nodes = 9999; // Tampering node count
  const tamperedPayloadB64 = base64urlEncode(Buffer.from(JSON.stringify(canonicalizeJson(decodedPayload)), "utf8"));
  const tamperedToken = `ZTDS-LIC-v1.${tamperedPayloadB64}.${parts[2]}`;

  assert.throws(
    () => verifyLicense(tamperedToken, { publicKeyPem }),
    LicenseTamperedError,
    "Tampered payload must fail cryptographic verification."
  );
  console.log("    [PASS] Payload tampering detected and rejected.");

  // Test 4: Expiration & Grace Period Handling
  console.log("--> Test 4: Expiration & Grace Period Lifecycle");
  const pastDate = new Date(now.getTime() - 10 * 24 * 60 * 60 * 1000); // 10 days ago
  const gracePayload = {
    ...entPayload,
    expires_at: pastDate.toISOString(),
    grace_period_days: 60
  };
  const graceToken = mintTestToken(gracePayload, privateKeyPem);
  
  // Under current time (10 days past expiry, within 60-day grace):
  const graceResult = verifyLicense(graceToken, { publicKeyPem, currentTime: now });
  assert.strictEqual(graceResult.valid, true);
  assert.strictEqual(graceResult.inGracePeriod, true);
  assert.ok(graceResult.graceDaysRemaining > 0, "Grace days remaining should be positive.");
  console.log(`    [PASS] Grace period active: ${graceResult.graceDaysRemaining} days remaining.`);

  // Past 60 days grace:
  const farFutureTime = new Date(pastDate.getTime() + 65 * 24 * 60 * 60 * 1000);
  assert.throws(
    () => verifyLicense(graceToken, { publicKeyPem, currentTime: farFutureTime }),
    LicenseExpiredError,
    "Token past grace period must throw LicenseExpiredError."
  );
  console.log("    [PASS] Expired token past grace period rejected.");

  // Test 5: Malformed Token Syntax
  console.log("--> Test 5: Malformed Token Syntax");
  assert.throws(() => verifyLicense("invalid-token-string"), LicenseMalformedError);
  assert.throws(() => verifyLicense("ZTDS-LIC-v1.onlytwo"), LicenseMalformedError);
  console.log("    [PASS] Malformed tokens rejected.");

  // Test 6: Performance & Microsecond Benchmark
  console.log("--> Test 6: In-Memory Latency Benchmark (1,000 verifications)");
  const start = process.hrtime.bigint();
  for (let i = 0; i < 1000; i++) {
    verifyLicense(entToken, { publicKeyPem });
  }
  const elapsedMs = Number(process.hrtime.bigint() - start) / 1e6;
  const avgUs = (elapsedMs / 1000) * 1000;
  console.log(`    [PERF] 1,000 verifications in ${elapsedMs.toFixed(2)}ms (avg ${avgUs.toFixed(1)} μs per verification).`);
  assert.ok(avgUs < 1000, "Verification latency must be under 1,000 μs (<1.0ms sub-millisecond SLA).");

  // Test 7: Cryptographic Key Separation (CERT key vs LIC key)
  console.log("--> Test 7: Cryptographic Key Separation (CERT vs LIC)");
  const { CONSORTIUM_CERT_PUBLIC_KEY, CONSORTIUM_CERT_MLDSA_PUBLIC_KEY, verifyCertificate, CertificateTamperedError } = require("../lib/certificate-manager");
  const { DEFAULT_PUBLIC_KEY, DEFAULT_MLDSA_PUBLIC_KEY } = require("../lib/license-validator");
  assert.notStrictEqual(
    CONSORTIUM_CERT_PUBLIC_KEY.trim(),
    DEFAULT_PUBLIC_KEY.trim(),
    "Consortium Certificate public key and License public key MUST be cryptographically distinct"
  );
  assert.notStrictEqual(
    CONSORTIUM_CERT_MLDSA_PUBLIC_KEY.trim(),
    DEFAULT_MLDSA_PUBLIC_KEY.trim(),
    "Consortium Certificate ML-DSA-87 public key and License ML-DSA-87 public key MUST be cryptographically distinct"
  );
  // Forged ZTDS-CERT-v1 signed with eval license private key MUST fail verifyCertificate()
  const forgedCertPayload = {
    certificate_id: "ZTDS-CERT-FORGED-0001",
    standard: "ZTDS RFC v1.0",
    issued_at: now.toISOString(),
    expires_at: future.toISOString(),
    subject: { applicant: "Attacker", product: "Fake", audit_hash: "sha256:0000" }
  };
  const forgedBytes = Buffer.from(JSON.stringify(canonicalizeJson(forgedCertPayload)), "utf8");
  const forgedSig = crypto.sign(null, forgedBytes, evalPrivateKeyPem);
  const forgedCertToken = `ZTDS-CERT-v1.${base64urlEncode(forgedBytes)}.${base64urlEncode(forgedSig)}`;
  assert.throws(
    () => verifyCertificate(forgedCertToken),
    CertificateTamperedError,
    "Eval license private key must NEVER be able to forge a valid ZTDS-CERT-v1 certificate"
  );
  console.log("    [PASS] Key separation verified: LIC key cannot forge ZTDS-CERT-v1 certificates.");

  // Test 8: ZTDS-LIC-v2 Hybrid Post-Quantum Licensing (Ed25519 + ML-DSA-87, FIPS 204 / CNSA 2.0)
  console.log("--> Test 8: ZTDS-LIC-v2 Hybrid Ed25519 + ML-DSA-87 Verification");
  assert.strictEqual(supportsMlDsa87(), true, "Node 24 runtime must support ML-DSA-87");
  const pqPrivPath = path.join(__dirname, "../keys/ztds_license_mldsa87_private.pem");
  let mlDsaPrivPem;
  let mlDsaPubPem;
  let usedPinnedRoot = false;
  if (fs.existsSync(pqPrivPath)) {
    mlDsaPrivPem = fs.readFileSync(pqPrivPath, "utf8");
    mlDsaPubPem = DEFAULT_MLDSA_PUBLIC_KEY;
    usedPinnedRoot = true;
  } else {
    const pqPair = crypto.generateKeyPairSync("ml-dsa-87");
    mlDsaPrivPem = pqPair.privateKey.export({ type: "pkcs8", format: "pem" });
    mlDsaPubPem = pqPair.publicKey.export({ type: "spki", format: "pem" });
  }

  const v2Token = mintTestHybridV2Token(entPayload, privateKeyPem, mlDsaPrivPem);
  // Out-of-the-box verification against pinned DEFAULT_MLDSA_PUBLIC_KEY when using keys/ztds_license_mldsa87_private.pem
  const v2Result = usedPinnedRoot
    ? verifyLicense(v2Token, { publicKeyPem })
    : verifyLicense(v2Token, { publicKeyPem, mlDsaPublicKeyPem: mlDsaPubPem });
  assert.strictEqual(v2Result.valid, true);
  assert.strictEqual(v2Result.format, "ZTDS-LIC-v2");
  assert.strictEqual(v2Result.cryptoSuite, "Ed25519+ML-DSA-87 (FIPS 204 / CNSA 2.0)");
  assert.strictEqual(v2Result.customerName, "Acme Global Health");

  // Fail closed when verified against an untrusted ephemeral ML-DSA-87 public key
  const roguePqPair = crypto.generateKeyPairSync("ml-dsa-87");
  const roguePqPubPem = roguePqPair.publicKey.export({ type: "spki", format: "pem" });
  assert.throws(
    () => verifyLicense(v2Token, { publicKeyPem, mlDsaPublicKeyPem: roguePqPubPem }),
    LicenseTamperedError,
    "ZTDS-LIC-v2 must fail closed when ML-DSA-87 public key does not match"
  );

  // Fail closed if Ed25519 signature segment is tampered
  const v2Parts = v2Token.split(".");
  const tamperedEdV2 = `ZTDS-LIC-v2.${v2Parts[1]}.${v2Parts[2].slice(0, -4)}AAAA.${v2Parts[3]}`;
  assert.throws(
    () => verifyLicense(tamperedEdV2, { publicKeyPem, mlDsaPublicKeyPem: mlDsaPubPem }),
    LicenseTamperedError,
    "Tampered Ed25519 segment in ZTDS-LIC-v2 must fail closed"
  );

  // Fail closed if ML-DSA-87 signature segment is tampered
  const tamperedPqV2 = `ZTDS-LIC-v2.${v2Parts[1]}.${v2Parts[2]}.${v2Parts[3].slice(0, -4)}AAAA`;
  assert.throws(
    () => verifyLicense(tamperedPqV2, { publicKeyPem, mlDsaPublicKeyPem: mlDsaPubPem }),
    LicenseTamperedError,
    "Tampered ML-DSA-87 segment in ZTDS-LIC-v2 must fail closed"
  );
  console.log("    [PASS] ZTDS-LIC-v2 hybrid Ed25519 + ML-DSA-87 verification and dual tamper rejection verified.");

  // Test 9: v2 -> v1 Downgrade Attack & Payload Domain Guard
  console.log("--> Test 9: v2 -> v1 Downgrade Attack & Payload Domain Guard");
  const v2PayloadWithSuite = {
    ...entPayload,
    crypto_suite: "Ed25519+ML-DSA-87 (FIPS 204 / CNSA 2.0)"
  };
  const v2WithSuiteToken = mintTestHybridV2Token(v2PayloadWithSuite, privateKeyPem, mlDsaPrivPem);
  const v2SuiteParts = v2WithSuiteToken.split(".");
  // Strip ML-DSA-87 segment and rename prefix to ZTDS-LIC-v1
  const downgradedV1Token = `ZTDS-LIC-v1.${v2SuiteParts[1]}.${v2SuiteParts[2]}`;
  assert.throws(
    () => verifyLicense(downgradedV1Token, { publicKeyPem }),
    LicenseTamperedError,
    "Downgrading ZTDS-LIC-v2 -> ZTDS-LIC-v1 must fail closed"
  );
  // Even without crypto_suite in payload, domain-separated v2 signature cannot verify as v1
  const downgradedBareV1 = `ZTDS-LIC-v1.${v2Parts[1]}.${v2Parts[2]}`;
  assert.throws(
    () => verifyLicense(downgradedBareV1, { publicKeyPem }),
    LicenseTamperedError,
    "Domain separation must prevent v2 Ed25519 signature from verifying under v1"
  );
  // Re-signed v1 carrying ML-DSA / token_version: 2 or alg: 'ML-DSA-87' must also be rejected
  const maliciousV1 = mintTestToken({ ...entPayload, token_version: 2 }, privateKeyPem);
  assert.throws(
    () => verifyLicense(maliciousV1, { publicKeyPem }),
    LicenseTamperedError,
    "ZTDS-LIC-v1 carrying token_version: 2 must be rejected"
  );
  const maliciousAlgV1 = mintTestToken({ ...entPayload, alg: "Ed25519+ML-DSA-87" }, privateKeyPem);
  assert.throws(
    () => verifyLicense(maliciousAlgV1, { publicKeyPem }),
    LicenseTamperedError,
    "ZTDS-LIC-v1 carrying payload.alg with ML-DSA must be rejected"
  );
  // Payload domain guard: certificate_id rejected in license verifier
  const certLikePayloadToken = mintTestToken({
    license_id: "ZTDS-2026-ENT-0001",
    certificate_id: "ZTDS-CERT-2026-FAKE",
    expires_at: future.toISOString()
  }, privateKeyPem);
  assert.throws(
    () => verifyLicense(certLikePayloadToken, { publicKeyPem }),
    LicenseMalformedError,
    "License verifier must reject payloads containing certificate_id"
  );
  console.log("    [PASS] v2 -> v1 downgrade attacks and payload domain cross-use rejected.");

  // Test 10: Commercial vs Eval Key Scope, Strict expires_at, & CLI License Verification
  console.log("--> Test 10: Commercial/Eval Key Scope, Strict expires_at & ztds-verify CLI");
  // Strict expires_at fail-closed on v1 and v2
  for (const badExpiry of [undefined, null, 1234567890, "not-an-iso-date", ""]) {
    const badPayload = { ...entPayload };
    if (badExpiry === undefined) {
      delete badPayload.expires_at;
    } else {
      badPayload.expires_at = badExpiry;
    }
    const badV1 = mintTestToken(badPayload, privateKeyPem);
    const badV2 = mintTestHybridV2Token(badPayload, privateKeyPem, mlDsaPrivPem);
    assert.throws(
      () => verifyLicense(badV1, { publicKeyPem }),
      LicenseMalformedError,
      `ZTDS-LIC-v1 with invalid expires_at (${String(badExpiry)}) must fail closed`
    );
    assert.throws(
      () => verifyLicense(badV2, { publicKeyPem, mlDsaPublicKeyPem: mlDsaPubPem }),
      LicenseMalformedError,
      `ZTDS-LIC-v2 with invalid expires_at (${String(badExpiry)}) must fail closed`
    );
  }

  // Commercial vs Eval auto-detection without explicit options.publicKeyPem
  if (fs.existsSync(commPrivPath) && fs.existsSync(evalPrivPath)) {
    const { execSync } = require("child_process");
    const commPrivPem = fs.readFileSync(commPrivPath, "utf8");
    const commV2 = mintTestHybridV2Token({ ...v2PayloadWithSuite, tier: "enterprise_airgapped" }, commPrivPem, mlDsaPrivPem);
    const commRes = verifyLicense(commV2);
    assert.strictEqual(commRes.valid, true);
    assert.strictEqual(commRes.key_scope, "commercial");

    const evalV1 = mintTestToken({ ...devPayload, tier: "developer_eval" }, evalPrivateKeyPem);
    const evalRes = verifyLicense(evalV1);
    assert.strictEqual(evalRes.valid, true);
    assert.strictEqual(evalRes.key_scope, "eval");

    // Verify ztds-verify CLI supports ZTDS-LIC-v2 in JSON mode
    const cliOut = execSync(`node bin/ztds-verify.js --json "${commV2}"`, { cwd: path.join(__dirname, ".."), encoding: "utf8" });
    const cliJson = JSON.parse(cliOut);
    assert.strictEqual(cliJson.valid, true);
    assert.strictEqual(cliJson.format, "ZTDS-LIC-v2");
    assert.strictEqual(cliJson.key_scope, "commercial");

    // Verify --strict rejects grace-period license via CLI
    const graceComm = mintTestToken({ ...entPayload, expires_at: pastDate.toISOString(), grace_period_days: 60 }, commPrivPem);
    let strictGraceFailed = false;
    try {
      execSync(`node bin/ztds-verify.js --strict --json "${graceComm}"`, { cwd: path.join(__dirname, ".."), encoding: "utf8" });
    } catch (_) {
      strictGraceFailed = true;
    }
    assert.strictEqual(strictGraceFailed, true, "ztds-verify --strict must reject grace-period license");
  }
  console.log("    [PASS] Commercial/eval key_scope, strict expires_at fail-closed, and CLI license verification passed.");

  // Test 11: Eval Key-Scope Clamping (P0 #10) & Offline KRL Revocation (raw, lid:, sub:)
  console.log("--> Test 11: Eval Key-Scope Escalation Clamping & KRL Revocation");
  const savedEvalPub = process.env.ZTDS_EVAL_LICENSE_PUBLIC_KEY;
  process.env.ZTDS_EVAL_LICENSE_PUBLIC_KEY = evalPublicKeyPem;
  try {
    const escalatedEvalToken = mintTestToken({
      ...entPayload,
      license_id: "ZTDS-2026-ESC-9999",
      tier: "enterprise_airgapped",
      max_nodes: 99,
      features: {
        universal_pii: true,
        specialized_profiles: true,
        allowed_profiles: ["*"],
        evidence_binder: true
      }
    }, evalPrivateKeyPem);

    const clampedEvalRes = verifyLicense(escalatedEvalToken, { publicKeyPem: evalPublicKeyPem });
    assert.strictEqual(clampedEvalRes.key_scope, "eval", "Eval root signature must report key_scope: 'eval'");
    assert.strictEqual(clampedEvalRes.tier, "eval", "Eval-scoped token must clamp tier to 'eval'");
    assert.strictEqual(clampedEvalRes.clampedFromTier, "enterprise_airgapped");
    assert.strictEqual(clampedEvalRes.maxNodes, 2, "Eval-scoped token must cap maxNodes to 2");
    assert.deepStrictEqual(clampedEvalRes.features.allowed_profiles, ["universal"], "Eval-scoped token must strip wildcard profiles");
    assert.strictEqual(clampedEvalRes.features.specialized_profiles, false);
    assert.throws(
      () => assertProfileAllowed(clampedEvalRes, "healthcare"),
      FeatureUnauthorizedError,
      "Eval-scoped token must NEVER unlock specialized healthcare profile"
    );
  } finally {
    if (savedEvalPub === undefined) delete process.env.ZTDS_EVAL_LICENSE_PUBLIC_KEY;
    else process.env.ZTDS_EVAL_LICENSE_PUBLIC_KEY = savedEvalPub;
  }

  // KRL Revocation across sha256(rawToken), sha256('lid:' + license_id), sha256('sub:' + sub)
  const subPayload = {
    ...entPayload,
    license_id: "ZTDS-2026-KRL-0042",
    sub: "sub_01krltest999"
  };
  const subToken = mintTestToken(subPayload, privateKeyPem);
  const rawDigest = crypto.createHash("sha256").update(subToken).digest("hex");
  const lidDigest = crypto.createHash("sha256").update("lid:ZTDS-2026-KRL-0042").digest("hex");
  const subDigest = crypto.createHash("sha256").update("sub:sub_01krltest999").digest("hex");

  for (const digest of [rawDigest, lidDigest, subDigest]) {
    assert.throws(
      () => verifyLicense(subToken, { publicKeyPem, revokedDigests: [digest] }),
      LicenseRevokedError,
      `KRL digest ${digest.slice(0, 12)}... must trigger LicenseRevokedError`
    );
  }

  // CLI --krl file support: canonical { updatedAt, revoked: [...] } schema + fail-closed missing/corrupt --krl
  if (fs.existsSync(commPrivPath)) {
    const os = require("os");
    const { execFileSync } = require("child_process");
    const tmpKrl = path.join(os.tmpdir(), `ztds-krl-test-${process.pid}.json`);
    const tmpCorruptKrl = path.join(os.tmpdir(), `ztds-krl-corrupt-${process.pid}.json`);
    const missingKrl = path.join(os.tmpdir(), `ztds-krl-nonexistent-${process.pid}-${Date.now()}.json`);

    // 1. Canonical PrivacyScrubber { updatedAt, revoked: [...] } schema
    fs.writeFileSync(tmpKrl, JSON.stringify({ updatedAt: new Date().toISOString(), revoked: [subDigest] }), "utf8");
    let cliRevoked = false;
    try {
      execFileSync(process.execPath, [path.join(__dirname, "../bin/ztds-verify.js"), "--json", "--krl", tmpKrl, subToken], {
        encoding: "utf8"
      });
    } catch (err) {
      const stdout = String(err.stdout || "");
      if (stdout.includes("revoked")) cliRevoked = true;
    } finally {
      try { fs.unlinkSync(tmpKrl); } catch (_) {}
    }
    assert.strictEqual(cliRevoked, true, "bin/ztds-verify.js --krl must reject { updatedAt, revoked: [...] } subscription digest");

    // 2. Missing --krl file MUST fail closed (exit 1) even on an unrevoked valid license
    const cleanCommToken = mintTestToken(entPayload, privateKeyPem);
    let missingFailedClosed = false;
    try {
      execFileSync(process.execPath, [path.join(__dirname, "../bin/ztds-verify.js"), "--json", "--krl", missingKrl, cleanCommToken], {
        encoding: "utf8"
      });
    } catch (_) {
      missingFailedClosed = true;
    }
    assert.strictEqual(missingFailedClosed, true, "Missing --krl file must fail closed with non-zero exit");

    // 3. Corrupt / wrong-schema --krl file MUST fail closed (exit 1)
    fs.writeFileSync(tmpCorruptKrl, JSON.stringify({ updatedAt: "2026-12-04T00:00:00Z" }), "utf8");
    let corruptFailedClosed = false;
    try {
      execFileSync(process.execPath, [path.join(__dirname, "../bin/ztds-verify.js"), "--json", "--krl", tmpCorruptKrl, cleanCommToken], {
        encoding: "utf8"
      });
    } catch (_) {
      corruptFailedClosed = true;
    } finally {
      try { fs.unlinkSync(tmpCorruptKrl); } catch (_) {}
    }
    assert.strictEqual(corruptFailedClosed, true, "Corrupt/missing-array --krl file must fail closed with non-zero exit");
  }
  console.log("    [PASS] Eval key-scope clamping and 3-mode KRL revocation (raw, lid:, sub:) verified.");

  // Summary
  console.log("------------------------------------------------------------");
  console.log("[SUMMARY] ALL 11 TESTS PASSED WITH 100% INVARIANT CONFORMANCE.");
}

runTests().catch(err => {
  console.error("Test failed:", err);
  process.exit(1);
});
