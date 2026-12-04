/**
 * ZTDS Offline Cryptographic License Validator
 * 
 * Enforces enterprise subscription terms, node counts, expiration dates,
 * and profile authorization strictly in memory without external network calls.
 * Conforms to ZTDS Invariant 1 (Zero External Egress).
 * 
 * Technology: Asymmetric Ed25519 (RFC 8032) via Node.js native crypto.
 * Licensor: Ilya Sibiryakov / BrandMeWeb Ecosystem
 */

"use strict";

const crypto = require("crypto");
const fs = require("fs");
const path = require("path");

// Embedded Default Eval License Public Verification Key (SPKI PEM — Separated from Commercial & Consortium Cert Keys)
const DEFAULT_PUBLIC_KEY = `-----BEGIN PUBLIC KEY-----
MCowBQYDK2VwAyEA4aQfaGa+ZbbAGWDjKBblHpO71vEqQaDsUG8FPhtYBJU=
-----END PUBLIC KEY-----`;

// Embedded Default Commercial License Public Verification Key (SPKI PEM)
const DEFAULT_COMMERCIAL_PUBLIC_KEY = `-----BEGIN PUBLIC KEY-----
MCowBQYDK2VwAyEAg3N98ZgL4Uqbu0PmqvG8KN8vUicYkgKfUNVgwlLObr4=
-----END PUBLIC KEY-----`;

// Embedded Default Post-Quantum ML-DSA-87 License Public Key (FIPS 204 SPKI PEM — Separated from Consortium Cert Key)
const DEFAULT_MLDSA_PUBLIC_KEY = `-----BEGIN PUBLIC KEY-----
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
b184fHUN/BT6Y3ottsHt3bKUOOPcVw==
-----END PUBLIC KEY-----`;

// Custom Error Hierarchy
class LicenseError extends Error {
  constructor(message, code) {
    super(message);
    this.name = this.constructor.name;
    this.code = code;
    Error.captureStackTrace(this, this.constructor);
  }
}

class LicenseMalformedError extends LicenseError {
  constructor(msg = "License token format is invalid or malformed.") {
    super(msg, "ERR_LICENSE_MALFORMED");
  }
}

class LicenseTamperedError extends LicenseError {
  constructor(msg = "Cryptographic signature validation failed. License payload has been tampered with or corrupted.") {
    super(msg, "ERR_LICENSE_TAMPERED");
  }
}

class LicenseExpiredError extends LicenseError {
  constructor(msg = "License has expired and exceeded the authorized grace period.") {
    super(msg, "ERR_LICENSE_EXPIRED");
  }
}

class LicenseRevokedError extends LicenseError {
  constructor(msg = "License token has been cryptographically revoked via the Key Revocation List (KRL).") {
    super(msg, "ERR_LICENSE_REVOKED");
  }
}

class FeatureUnauthorizedError extends LicenseError {
  constructor(msg = "Requested entity profile or feature is not authorized under the active subscription tier.") {
    super(msg, "ERR_FEATURE_UNAUTHORIZED");
  }
}

// Static Key Revocation List (SHA-256 hex digests of raw token, 'lid:<license_id>', or 'sub:<subscription_id>')
const DEFAULT_REVOKED_KEY_DIGESTS = Object.freeze([]);

function sha256Hex(value) {
  return crypto.createHash("sha256").update(String(value), "utf8").digest("hex").toLowerCase();
}

function addDigestCandidates(targetSet, source) {
  if (!source) return;
  const items = Array.isArray(source) || source instanceof Set ? source : [];
  for (const rawItem of items) {
    const candidate = (rawItem && typeof rawItem === "object")
      ? (rawItem.digest || rawItem.sha256 || "")
      : rawItem;
    if (typeof candidate === "string" && candidate.trim()) {
      const trimmed = candidate.trim();
      const norm = trimmed.toLowerCase();
      if (/^[0-9a-f]{64}$/.test(norm)) {
        targetSet.add(norm);
      } else {
        targetSet.add(sha256Hex(trimmed));
      }
    }
  }
}

function collectRevokedDigests(options = {}) {
  const digests = new Set(DEFAULT_REVOKED_KEY_DIGESTS);
  addDigestCandidates(digests, options.revokedDigests);

  const envRaw = process.env.ZTDS_REVOKED_KEY_DIGESTS;
  if (typeof envRaw === "string" && envRaw.trim()) {
    const trimmed = envRaw.trim();
    if (trimmed.startsWith("[")) {
      try {
        addDigestCandidates(digests, JSON.parse(trimmed));
      } catch (err) {
        throw new LicenseMalformedError("Malformed ZTDS_REVOKED_KEY_DIGESTS JSON: " + err.message);
      }
    } else {
      addDigestCandidates(digests, trimmed.split(/[\s,]+/));
    }
  }

  const rawKrlPath = options.krlPath !== undefined ? options.krlPath : process.env.ZTDS_KRL_PATH;
  if (rawKrlPath !== undefined && rawKrlPath !== null && String(rawKrlPath).trim() !== "") {
    const krlPath = String(rawKrlPath).trim();
    let rawContent;
    try {
      if (!fs.existsSync(krlPath) || !fs.statSync(krlPath).isFile()) {
        throw new Error("KRL file does not exist or is not a regular file");
      }
      rawContent = fs.readFileSync(krlPath, "utf8");
    } catch (err) {
      throw new LicenseMalformedError(`Failed to load Key Revocation List (KRL) at '${krlPath}': ${err.message}`);
    }

    let parsed;
    try {
      parsed = JSON.parse(rawContent);
    } catch (err) {
      throw new LicenseMalformedError(`Malformed JSON in Key Revocation List (KRL) '${krlPath}': ${err.message}`);
    }

    let list = null;
    if (Array.isArray(parsed)) {
      list = parsed;
    } else if (parsed && typeof parsed === "object") {
      list =
        parsed.revoked ??
        parsed.revoked_key_digests ??
        parsed.revokedKeyDigests ??
        parsed.revoked_digests ??
        parsed.digests ??
        parsed.keys ??
        null;
    }

    if (!Array.isArray(list)) {
      throw new LicenseMalformedError(
        `Invalid KRL schema in '${krlPath}': expected a JSON array or an object containing a 'revoked' array.`
      );
    }

    addDigestCandidates(digests, list);
  }

  return digests;
}

/**
 * Checks whether a license token or its payload identifiers appear in a KRL digest set.
 * Evaluates sha256(rawKey), sha256(rawKey.toUpperCase()), sha256('lid:' + licenseId),
 * and sha256('sub:' + subscriptionId) when subscription metadata is present.
 */
function isLicenseRevoked(rawToken, payload, digestSetOrArray) {
  const digests = digestSetOrArray instanceof Set
    ? digestSetOrArray
    : (() => {
        const s = new Set(DEFAULT_REVOKED_KEY_DIGESTS);
        addDigestCandidates(s, digestSetOrArray);
        return s;
      })();
  if (digests.size === 0) return false;

  const trimmed = String(rawToken || "").trim();
  if (trimmed) {
    if (digests.has(sha256Hex(trimmed)) || digests.has(sha256Hex(trimmed.toUpperCase()))) {
      return true;
    }
  }
  if (payload && typeof payload === "object") {
    const lid = typeof payload.license_id === "string" ? payload.license_id.trim() : "";
    if (lid && digests.has(sha256Hex("lid:" + lid))) {
      return true;
    }
    const subId = typeof payload.sub === "string"
      ? payload.sub.trim()
      : (typeof payload.subscription_id === "string" ? payload.subscription_id.trim() : "");
    if (subId && digests.has(sha256Hex("sub:" + subId))) {
      return true;
    }
  }
  return false;
}

/**
 * Deterministically sorts object keys at all nesting levels
 * to guarantee reproducible cryptographic hashing.
 */
function canonicalizeJson(obj) {
  if (obj === null || typeof obj !== "object") {
    return obj;
  }
  if (Array.isArray(obj)) {
    return obj.map(canonicalizeJson);
  }
  const sortedKeys = Object.keys(obj).sort();
  const sortedObj = {};
  for (const key of sortedKeys) {
    sortedObj[key] = canonicalizeJson(obj[key]);
  }
  return sortedObj;
}

/**
 * Base64URL decoding helper
 */
function base64urlDecode(str) {
  let base64 = str.replace(/-/g, "+").replace(/_/g, "/");
  while (base64.length % 4) {
    base64 += "=";
  }
  return Buffer.from(base64, "base64");
}

/**
 * Base64URL encoding helper
 */
function base64urlEncode(buf) {
  return buf.toString("base64")
    .replace(/\+/g, "-")
    .replace(/\//g, "_")
    .replace(/=+$/, "");
}

/**
 * Checks whether the current Node.js / OpenSSL runtime natively supports ML-DSA-87 (FIPS 204).
 *
 * @returns {boolean}
 */
function supportsMlDsa87() {
  try {
    if (typeof crypto.getCurves === "function") {
      // Node 24+ with OpenSSL 3.5+ supports ml-dsa-87 via generateKeyPairSync / sign / verify
    }
    const probe = crypto.generateKeyPairSync("ml-dsa-87");
    return Boolean(probe && probe.publicKey && probe.privateKey);
  } catch (_) {
    return false;
  }
}

/**
 * Resolves a PEM string or filesystem path into a PEM string.
 */
function resolvePemSource(pemOrPath) {
  if (!pemOrPath || typeof pemOrPath !== "string") return null;
  if (pemOrPath.includes("BEGIN PUBLIC KEY")) {
    return pemOrPath;
  }
  try {
    if (fs.existsSync(pemOrPath)) {
      return fs.readFileSync(pemOrPath, "utf8");
    }
  } catch (_) {}
  return pemOrPath;
}

/**
 * Parses and verifies a ZTDS 3-part (v1 Ed25519) or 4-part (v2 Ed25519 + ML-DSA-87 hybrid) license token.
 * 
 * @param {string} tokenString - Format: ZTDS-LIC-v1.{payload}.{ed25519_sig} or ZTDS-LIC-v2.{payload}.{ed25519_sig}.{mldsa87_sig}
 * @param {Object} options - Validation options
 * @param {string} [options.publicKeyPem] - Optional custom Ed25519 public key PEM
 * @param {string} [options.mlDsaPublicKeyPem] - Required ML-DSA-87 public key PEM for ZTDS-LIC-v2 tokens
 * @param {Date} [options.currentTime] - Optional time override for testing
 * @returns {Object} Validated license payload with active status metadata
 */
function verifyLicense(tokenString, options = {}) {
  if (!tokenString || typeof tokenString !== "string") {
    throw new LicenseMalformedError("License token must be a non-empty string.");
  }

  const parts = tokenString.trim().split(".");
  const versionPrefix = parts[0];
  const isV1 = versionPrefix === "ZTDS-LIC-v1" && parts.length === 3;
  const isV2 = versionPrefix === "ZTDS-LIC-v2" && parts.length === 4;

  if (!isV1 && !isV2) {
    throw new LicenseMalformedError(
      "Invalid license token format. Expected 'ZTDS-LIC-v1' (3 segments) or 'ZTDS-LIC-v2' (4 segments)."
    );
  }

  const payloadB64 = parts[1];
  const ed25519SigB64 = parts[2];
  const mlDsaSigB64 = isV2 ? parts[3] : null;

  let rawPayloadJson;
  let payload;
  let signatureBuffer;
  let mlDsaSignatureBuffer = null;

  try {
    rawPayloadJson = base64urlDecode(payloadB64).toString("utf8");
    payload = JSON.parse(rawPayloadJson);
    signatureBuffer = base64urlDecode(ed25519SigB64);
    if (isV2) {
      mlDsaSignatureBuffer = base64urlDecode(mlDsaSigB64);
    }
  } catch (err) {
    throw new LicenseMalformedError("Failed to decode token payload or signature: " + err.message);
  }

  // Payload domain guard & v2 -> v1 downgrade protection
  if (!payload || typeof payload !== "object" || Array.isArray(payload) || typeof payload.license_id !== "string" || !payload.license_id || payload.certificate_id) {
    throw new LicenseMalformedError("License payload must include license_id and must not contain certificate_id.");
  }
  const suiteStr = typeof payload.crypto_suite === "string" ? payload.crypto_suite : "";
  const algStr = typeof payload.alg === "string" ? payload.alg : "";
  if (
    isV1 &&
    (/ML-DSA|FIPS\s*204/i.test(suiteStr) || /ML-DSA|FIPS\s*204/i.test(algStr) || payload.token_version === 2)
  ) {
    throw new LicenseTamperedError("Downgrade rejected: ZTDS-LIC-v1 cannot carry ML-DSA / FIPS 204 or token_version 2 metadata.");
  }

  // Canonicalize payload for cryptographic verification (v2 uses domain-separated prefix)
  const canonicalPayload = canonicalizeJson(payload);
  const canonicalBytes = Buffer.from(JSON.stringify(canonicalPayload), "utf8");
  const signingBytes = isV2
    ? Buffer.concat([Buffer.from("ZTDS-LIC-v2:", "utf8"), canonicalBytes])
    : canonicalBytes;

  // Load Ed25519 license public keys (supports both Commercial and Eval roots)
  const candidates = [];
  if (options.publicKeyPem) {
    const explicitPem = resolvePemSource(options.publicKeyPem);
    const norm = explicitPem ? explicitPem.trim() : "";
    const envComm = resolvePemSource(process.env.ZTDS_LICENSE_PUBLIC_KEY);
    const envEval = resolvePemSource(process.env.ZTDS_EVAL_LICENSE_PUBLIC_KEY);
    let inferredScope;
    if (norm === DEFAULT_COMMERCIAL_PUBLIC_KEY.trim() || (envComm && norm === envComm.trim())) {
      inferredScope = "commercial";
    } else if (norm === DEFAULT_PUBLIC_KEY.trim() || (envEval && norm === envEval.trim())) {
      inferredScope = "eval";
    } else {
      inferredScope = String(payload.tier || "").toLowerCase().includes("eval") ? "eval" : "commercial";
    }
    candidates.push({ scope: inferredScope, pem: explicitPem });
  } else {
    const rawCandidates = [
      { scope: "commercial", pem: resolvePemSource(process.env.ZTDS_LICENSE_PUBLIC_KEY) },
      { scope: "commercial", pem: DEFAULT_COMMERCIAL_PUBLIC_KEY },
      { scope: "eval", pem: resolvePemSource(process.env.ZTDS_EVAL_LICENSE_PUBLIC_KEY) },
      { scope: "eval", pem: DEFAULT_PUBLIC_KEY }
    ];
    const seen = new Set();
    for (const c of rawCandidates) {
      if (c.pem && !seen.has(c.pem.trim())) {
        seen.add(c.pem.trim());
        candidates.push(c);
      }
    }
  }

  // Cryptographic Ed25519 signature verification
  let isSignatureValid = false;
  let matchedKeyScope = null;
  let lastCryptoErr = null;
  for (const candidate of candidates) {
    try {
      if (crypto.verify(null, signingBytes, candidate.pem, signatureBuffer)) {
        isSignatureValid = true;
        matchedKeyScope = candidate.scope;
        break;
      }
    } catch (err) {
      lastCryptoErr = err;
    }
  }

  if (!isSignatureValid) {
    if (lastCryptoErr && candidates.length === 1) {
      throw new LicenseTamperedError("Cryptographic verification failed: " + lastCryptoErr.message);
    }
    throw new LicenseTamperedError();
  }

  // Hybrid Post-Quantum ML-DSA-87 (FIPS 204 / CNSA 2.0) dual-signature enforcement for ZTDS-LIC-v2
  if (isV2) {
    const mlDsaPublicKeyPem = resolvePemSource(
      options.mlDsaPublicKeyPem || process.env.ZTDS_LICENSE_MLDSA_PUBLIC_KEY || DEFAULT_MLDSA_PUBLIC_KEY
    );
    if (!mlDsaPublicKeyPem || !mlDsaPublicKeyPem.includes("BEGIN PUBLIC KEY")) {
      throw new LicenseTamperedError(
        "ML-DSA-87 public key is required to verify ZTDS-LIC-v2 hybrid post-quantum license tokens."
      );
    }
    let isMlDsaValid = false;
    try {
      isMlDsaValid = crypto.verify(
        null,
        signingBytes,
        mlDsaPublicKeyPem,
        mlDsaSignatureBuffer
      );
    } catch (err) {
      throw new LicenseTamperedError("ML-DSA-87 verification failed: " + err.message);
    }
    if (!isMlDsaValid) {
      throw new LicenseTamperedError("Hybrid ML-DSA-87 signature validation failed.");
    }
  }

  // Strict fail-closed expires_at validation
  if (typeof payload.expires_at !== "string" || !Number.isFinite(Date.parse(payload.expires_at))) {
    throw new LicenseMalformedError("License payload is missing a valid ISO-8601 expires_at timestamp.");
  }

  // Offline Key Revocation List (KRL) enforcement (raw token, lid:<license_id>, sub:<subscription_id>)
  const revokedDigests = collectRevokedDigests(options);
  if (isLicenseRevoked(tokenString.trim(), payload, revokedDigests)) {
    throw new LicenseRevokedError(
      `License '${payload.license_id}' has been revoked via the Key Revocation List (KRL).`
    );
  }

  // Validate expiration and grace period
  const now = options.currentTime || new Date();
  const expiresAt = new Date(Date.parse(payload.expires_at));
  const parsedGrace = Number(payload.grace_period_days);
  const graceDays = Number.isFinite(parsedGrace) && parsedGrace >= 0 ? parsedGrace : 0;
  const graceExpiresAt = new Date(expiresAt.getTime() + graceDays * 24 * 60 * 60 * 1000);

  const isExpired = now > expiresAt;
  const isGracePeriodActive = isExpired && now <= graceExpiresAt;

  if (now > graceExpiresAt) {
    throw new LicenseExpiredError(
      `License expired on ${expiresAt.toISOString()} and exceeded the ${graceDays}-day grace period.`
    );
  }

  // Enforce Eval key-scope isolation: Eval root keys can NEVER escalate to commercial tiers or wildcard profiles
  const isEvalScope = matchedKeyScope === "eval" || String(payload.tier || "").toLowerCase().includes("eval");
  const effectiveKeyScope = isEvalScope ? "eval" : matchedKeyScope;
  const effectiveTier = isEvalScope ? "eval" : payload.tier;
  const effectiveFeatures = isEvalScope
    ? {
        ...(payload.features || {}),
        universal_pii: true,
        specialized_profiles: false,
        allowed_profiles: ["universal"],
        evidence_binder: false
      }
    : (payload.features || {});

  return {
    valid: true,
    format: versionPrefix,
    key_scope: effectiveKeyScope,
    cryptoSuite: isV2 ? "Ed25519+ML-DSA-87 (FIPS 204 / CNSA 2.0)" : "Ed25519 (RFC 8032)",
    inGracePeriod: isGracePeriodActive,
    graceDaysRemaining: isGracePeriodActive 
      ? Math.max(0, Math.ceil((graceExpiresAt - now) / (1000 * 60 * 60 * 24)))
      : 0,
    licenseId: payload.license_id,
    customerName: payload.customer_name,
    tier: effectiveTier,
    ...(isEvalScope && payload.tier && String(payload.tier).toLowerCase() !== "eval"
      ? { clampedFromTier: payload.tier }
      : {}),
    maxNodes: isEvalScope ? Math.min(2, Number(payload.max_nodes) || 2) : payload.max_nodes,
    expiresAt: payload.expires_at,
    features: effectiveFeatures,
    payload
  };
}

/**
 * Asserts whether a specific industry profile is authorized under the active license.
 * Enforces the Domain Isolation Mandate programmatically.
 * 
 * @param {Object} licenseData - Result from verifyLicense()
 * @param {string} profileName - Profile identifier (e.g., 'healthcare', 'financial', 'legal')
 */
function assertProfileAllowed(licenseData, profileName) {
  const normProfile = typeof profileName === "string" ? profileName.trim().toLowerCase() : "";
  if (!normProfile || normProfile === "universal" || normProfile === "general") {
    return true; // Universal consumer PII is always permitted
  }

  if (
    !licenseData ||
    !licenseData.features ||
    licenseData.key_scope === "eval" ||
    String(licenseData.tier || "").toLowerCase().includes("eval")
  ) {
    throw new FeatureUnauthorizedError(
      `Specialized profile '${profileName}' requires an active commercial license (eval key scope is restricted to universal baseline).`
    );
  }

  const features = licenseData.features;

  // Global enterprise tier has wildcard access
  if (features.allowed_profiles && features.allowed_profiles.includes("*")) {
    return true;
  }

  // Check explicit allowed profiles array
  if (Array.isArray(features.allowed_profiles) && features.allowed_profiles.includes(normProfile)) {
    return true;
  }

  throw new FeatureUnauthorizedError(
    `Specialized profile '${profileName}' is not authorized under tier '${licenseData.tier}'. ` +
    `Upgrade to a certified commercial tier to unlock vertical profiles (https://privacyscrubber.com/pricing/).`
  );
}

/**
 * Returns a human-readable, safe summary of the license for startup logs.
 */
function getLicenseSummary(tokenString, options = {}) {
  try {
    const res = verifyLicense(tokenString, options);
    return {
      status: res.inGracePeriod ? "GRACE_PERIOD" : "ACTIVE",
      tier: res.tier,
      customer: res.customerName,
      maxNodes: res.maxNodes,
      expiresAt: res.expiresAt,
      allowedProfilesCount: (res.features.allowed_profiles && res.features.allowed_profiles[0] === "*") ? 30 : (res.features.allowed_profiles || []).length
    };
  } catch (err) {
    return {
      status: "INVALID",
      error: err.message,
      code: err.code
    };
  }
}

module.exports = {
  verifyLicense,
  assertProfileAllowed,
  getLicenseSummary,
  isLicenseRevoked,
  collectRevokedDigests,
  supportsMlDsa87,
  canonicalizeJson,
  base64urlEncode,
  base64urlDecode,
  DEFAULT_PUBLIC_KEY,
  DEFAULT_COMMERCIAL_PUBLIC_KEY,
  DEFAULT_MLDSA_PUBLIC_KEY,
  DEFAULT_REVOKED_KEY_DIGESTS,
  LicenseError,
  LicenseMalformedError,
  LicenseTamperedError,
  LicenseExpiredError,
  LicenseRevokedError,
  FeatureUnauthorizedError
};
