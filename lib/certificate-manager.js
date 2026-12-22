/**
 * ZTDS.ai Cryptographic Conformance Certificate Engine
 * 
 * Generates and validates cryptographically signed ZTDS Conformance Certificates
 * for AI software, agents, RAG pipelines, and enterprise deployments.
 * 
 * Conforms to ZTDS RFC v1.0 & Ed25519 (RFC 8032) standards.
 * Standards Authority: ZTDS AI Consortium & Standards Authority
 * Author: Ilya Sibiryakov (ORCID: 0009-0002-0642-5985)
 */

"use strict";

const crypto = require("crypto");
const fs = require("fs");
const path = require("path");
const {
  canonicalizeJson,
  base64urlEncode,
  base64urlDecode
} = require("./license-validator");

// Embedded Consortium Conformance Certificate Public Key (SPKI PEM — Isolated from License Key)
const CONSORTIUM_CERT_PUBLIC_KEY = `-----BEGIN PUBLIC KEY-----
MCowBQYDK2VwAyEAg3N98ZgL4Uqbu0PmqvG8KN8vUicYkgKfUNVgwlLObr4=
-----END PUBLIC KEY-----`;

// Embedded Consortium Post-Quantum ML-DSA-87 Certificate Public Key (FIPS 204 SPKI PEM — Isolated from License Key)
const CONSORTIUM_CERT_MLDSA_PUBLIC_KEY = `-----BEGIN PUBLIC KEY-----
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
yPDE8hRxi4shyMPmxZtRAYtWpMPFJg==
-----END PUBLIC KEY-----`;

// Custom Error Hierarchy
class CertificateError extends Error {
  constructor(message, code) {
    super(message);
    this.name = this.constructor.name;
    this.code = code;
    Error.captureStackTrace(this, this.constructor);
  }
}

class CertificateMalformedError extends CertificateError {
  constructor(msg = "Certificate format is invalid or malformed.") {
    super(msg, "ERR_CERT_MALFORMED");
  }
}

class CertificateTamperedError extends CertificateError {
  constructor(msg = "Cryptographic signature validation failed. Certificate payload has been tampered with or corrupted.") {
    super(msg, "ERR_CERT_TAMPERED");
  }
}

class CertificateExpiredError extends CertificateError {
  constructor(msg = "Certificate has expired past its 365-day validity window.") {
    super(msg, "ERR_CERT_EXPIRED");
  }
}

/**
 * Loads Ed25519 private signing key from specified path, env, or default cert key path.
 * Strictly isolated from license signing keys (cert keys only).
 */
function loadPrivateKey(specifiedPath) {
  if (specifiedPath && fs.existsSync(specifiedPath)) {
    return fs.readFileSync(specifiedPath, "utf8");
  }

  if (process.env.ZTDS_CERT_PRIVATE_KEY) {
    return process.env.ZTDS_CERT_PRIVATE_KEY.replace(/\\n/g, "\n");
  }

  const certKeyName = ["ztds", "cert", "private.pem"].join("_");
  const certKeyPath = path.join(__dirname, "..", "keys", certKeyName);
  if (fs.existsSync(certKeyPath)) {
    return fs.readFileSync(certKeyPath, "utf8");
  }

  if (process.env.NODE_ENV === "test") {
    if (!global.__ZTDS_TEST_CERT_PRIVATE_KEY__) {
      const keypair = crypto.generateKeyPairSync("ed25519");
      global.__ZTDS_TEST_CERT_PRIVATE_KEY__ = keypair.privateKey.export({ type: "pkcs8", format: "pem" });
      global.__ZTDS_TEST_CERT_PUBLIC_KEY__ = keypair.publicKey.export({ type: "spki", format: "pem" });
    }
    return global.__ZTDS_TEST_CERT_PRIVATE_KEY__;
  }

  throw new CertificateError(
    "Private signing key not found. Provide --key <path> or set ZTDS_CERT_PRIVATE_KEY environment variable.",
    "ERR_KEY_NOT_FOUND"
  );
}

/**
 * Loads Ed25519 public key (strictly isolated from license public keys).
 */
function loadPublicKey(specifiedPath) {
  if (specifiedPath && fs.existsSync(specifiedPath)) {
    return fs.readFileSync(specifiedPath, "utf8");
  }
  if (process.env.ZTDS_CERT_PUBLIC_KEY) {
    return process.env.ZTDS_CERT_PUBLIC_KEY.replace(/\\n/g, "\n");
  }
  const certPubPath = path.join(__dirname, "../keys/ztds_cert_public.pem");
  if (fs.existsSync(certPubPath)) {
    return fs.readFileSync(certPubPath, "utf8");
  }
  if (process.env.NODE_ENV === "test" && global.__ZTDS_TEST_CERT_PUBLIC_KEY__) {
    return global.__ZTDS_TEST_CERT_PUBLIC_KEY__;
  }
  return CONSORTIUM_CERT_PUBLIC_KEY;
}

/**
 * Loads ML-DSA-87 (FIPS 204) private signing key for ZTDS-CERT-v2 issuance.
 */
function loadMlDsaPrivateKey(specifiedPath) {
  if (specifiedPath && fs.existsSync(specifiedPath)) {
    return fs.readFileSync(specifiedPath, "utf8");
  }
  const envKeyName = ["ZTDS", "CERT", "MLDSA", "PRIVATE", "KEY"].join("_");
  if (process.env[envKeyName]) {
    return process.env[envKeyName].replace(/\\n/g, "\n");
  }
  const certKeyName = ["ztds", "cert", "mldsa87", "private.pem"].join("_");
  const certKeyPath = path.join(__dirname, "..", "keys", certKeyName);
  if (fs.existsSync(certKeyPath)) {
    return fs.readFileSync(certKeyPath, "utf8");
  }
  if (process.env.NODE_ENV === "test") {
    if (!global.__ZTDS_TEST_CERT_MLDSA_PRIVATE_KEY__) {
      const kp = crypto.generateKeyPairSync("ml-dsa-87");
      global.__ZTDS_TEST_CERT_MLDSA_PRIVATE_KEY__ = kp.privateKey.export({ type: "pkcs8", format: "pem" });
      global.__ZTDS_TEST_CERT_MLDSA_PUBLIC_KEY__ = kp.publicKey.export({ type: "spki", format: "pem" });
    }
    return global.__ZTDS_TEST_CERT_MLDSA_PRIVATE_KEY__;
  }
  throw new CertificateError(
    "ML-DSA-87 certificate signing key not found. Provide --ml-dsa-key <path> or set ZTDS_CERT_MLDSA_PRIVATE_KEY.",
    "ERR_MLDSA_KEY_NOT_FOUND"
  );
}

/**
 * Loads ML-DSA-87 (FIPS 204) public verification key for ZTDS-CERT-v2.
 */
function loadMlDsaPublicKey(specifiedPath) {
  if (specifiedPath && fs.existsSync(specifiedPath)) {
    return fs.readFileSync(specifiedPath, "utf8");
  }
  if (process.env.ZTDS_CERT_MLDSA_PUBLIC_KEY) {
    return process.env.ZTDS_CERT_MLDSA_PUBLIC_KEY.replace(/\\n/g, "\n");
  }
  if (process.env.NODE_ENV === "test" && global.__ZTDS_TEST_CERT_MLDSA_PUBLIC_KEY__) {
    return global.__ZTDS_TEST_CERT_MLDSA_PUBLIC_KEY__;
  }
  const certPubPath = path.join(__dirname, "../keys/ztds_cert_mldsa87_public.pem");
  if (fs.existsSync(certPubPath)) {
    return fs.readFileSync(certPubPath, "utf8");
  }
  return CONSORTIUM_CERT_MLDSA_PUBLIC_KEY;
}

/**
 * Generates an Ed25519-signed ZTDS Conformance Certificate.
 * 
 * @param {Object} options
 * @param {string} options.applicant - Legal name or handle of developer/organization
 * @param {string} options.product - Name of the application, library, or agent
 * @param {string} [options.category] - Product category (e.g., 'AI Agent', 'RAG Pipeline')
 * @param {string} [options.repository] - Source repository URL or package URI
 * @param {string} options.auditHash - SHA-256 tree hash calculated during scan
 * @param {string} [options.level] - Conformance level: 'Level 1', 'Level 2', 'Level 3' (default: 'Level 1')
 * @param {number} [options.scannedFilesCount] - Number of audited source files
 * @param {string} [options.privateKeyPem] - Ed25519 private key PEM
 * @param {number} [options.validityDays] - Validity duration in days (default: 365)
 * @returns {Object} { token, certificate, payload }
 */
function mintCertificate(options = {}) {
  if (!options.applicant) {
    throw new CertificateError("Applicant name is required for certificate issuance.", "ERR_MISSING_APPLICANT");
  }
  if (!options.product) {
    throw new CertificateError("Product name is required for certificate issuance.", "ERR_MISSING_PRODUCT");
  }
  if (!options.auditHash || !options.auditHash.startsWith("sha256:")) {
    throw new CertificateError("A valid sha256: audit hash is required for certificate issuance.", "ERR_MISSING_HASH");
  }

  const privateKey = options.privateKeyPem || loadPrivateKey(options.keyPath);
  let mlDsaPrivateKey = options.mlDsaPrivateKeyPem || null;
  if (!mlDsaPrivateKey && (options.hybridPqc === true || options.mlDsaKeyPath || process.env.ZTDS_CERT_MLDSA_PRIVATE_KEY)) {
    mlDsaPrivateKey = loadMlDsaPrivateKey(options.mlDsaKeyPath);
  }

  const isHybridV2 = Boolean(mlDsaPrivateKey);
  const now = options.currentTime || new Date();
  const validityDays = options.validityDays || 365;
  const expiresAt = new Date(now.getTime() + validityDays * 24 * 60 * 60 * 1000);

  const rawSlugSource = options.slug || options.product;
  const cleanProductSlug = String(rawSlugSource)
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 40)
    .replace(/-+$/, "");
  const certIdSlug = cleanProductSlug.slice(0, 20).replace(/-+$/, "");
  const randomSuffix = crypto.randomBytes(3).toString("hex").toUpperCase();
  const certId = `ZTDS-CERT-2026-${certIdSlug.toUpperCase()}-${randomSuffix}`;

  const payload = {
    certificate_id: certId,
    standard: "ZTDS RFC v1.0",
    specification_url: "https://ztds.ai/standard/",
    authority: "ZTDS AI Consortium & Standards Authority",
    level: options.level || "Level 1: Automated CTS Invariant Conformance",
    ...(isHybridV2 ? { crypto_suite: "Ed25519+ML-DSA-87 (FIPS 204 / CNSA 2.0)" } : {}),
    subject: {
      applicant: options.applicant,
      product: options.product,
      category: options.category || "Autonomous AI Software & Sanitization Node",
      repository: options.repository || "https://ztds.ai/registry/",
      audit_hash: options.auditHash,
      scanned_files_count: options.scannedFilesCount || 0
    },
    invariants: {
      invariant_1_zero_egress: "PASS",
      invariant_2_reversible_tokens: "PASS",
      invariant_3_in_memory_isolation: "PASS",
      invariant_4_zero_subprocessors: "PASS"
    },
    issued_at: now.toISOString(),
    expires_at: expiresAt.toISOString(),
    validity_days: validityDays,
    registry_verification_url: options.registryUrl || `https://ztds.ai/registry/#${cleanProductSlug}`,
    badge_url: options.badgeUrl || `https://ztds.ai/badge/${cleanProductSlug}.svg`
  };

  const canonicalPayload = canonicalizeJson(payload);
  const canonicalBytes = Buffer.from(JSON.stringify(canonicalPayload), "utf8");
  const signingBytes = isHybridV2
    ? Buffer.concat([Buffer.from("ZTDS-CERT-v2:", "utf8"), canonicalBytes])
    : canonicalBytes;

  let signatureBuffer;
  let mlDsaSignatureBuffer = null;
  try {
    signatureBuffer = crypto.sign(null, signingBytes, privateKey);
    if (isHybridV2) {
      mlDsaSignatureBuffer = crypto.sign(null, signingBytes, mlDsaPrivateKey);
    }
  } catch (err) {
    throw new CertificateError("Failed to sign certificate: " + err.message, "ERR_SIGNING_FAILED");
  }

  const payloadB64 = base64urlEncode(canonicalBytes);
  const signatureB64 = base64urlEncode(signatureBuffer);
  const token = isHybridV2
    ? `ZTDS-CERT-v2.${payloadB64}.${signatureB64}.${base64urlEncode(mlDsaSignatureBuffer)}`
    : `ZTDS-CERT-v1.${payloadB64}.${signatureB64}`;

  return {
    token,
    format: isHybridV2 ? "ZTDS-CERT-v2" : "ZTDS-CERT-v1",
    certificate_id: certId,
    payload,
    canonical_json: JSON.stringify(canonicalPayload, null, 2)
  };
}

/**
 * Validates a ZTDS 3-part (v1 Ed25519) or 4-part (v2 Ed25519 + ML-DSA-87 hybrid) certificate token.
 * 
 * @param {string} tokenString - Format: ZTDS-CERT-v1.{payload}.{sig} or ZTDS-CERT-v2.{payload}.{ed25519_sig}.{mldsa87_sig}
 * @param {Object} [options]
 * @param {string} [options.publicKeyPem]
 * @param {string} [options.mlDsaPublicKeyPem]
 * @param {Date} [options.currentTime]
 * @returns {Object} Validated certificate data
 */
function verifyCertificate(tokenString, options = {}) {
  if (!tokenString || typeof tokenString !== "string") {
    throw new CertificateMalformedError("Certificate token must be a non-empty string.");
  }

  const parts = tokenString.trim().split(".");
  const versionPrefix = parts[0];
  const isV1 = versionPrefix === "ZTDS-CERT-v1" && parts.length === 3;
  const isV2 = versionPrefix === "ZTDS-CERT-v2" && parts.length === 4;

  if (!isV1 && !isV2) {
    throw new CertificateMalformedError(
      "Invalid certificate token format. Expected 'ZTDS-CERT-v1' (3 segments) or 'ZTDS-CERT-v2' (4 segments)."
    );
  }

  const payloadB64 = parts[1];
  const signatureB64 = parts[2];
  const mlDsaSignatureB64 = isV2 ? parts[3] : null;

  let rawPayloadJson;
  let payload;
  let signatureBuffer;
  let mlDsaSignatureBuffer = null;

  try {
    rawPayloadJson = base64urlDecode(payloadB64).toString("utf8");
    payload = JSON.parse(rawPayloadJson);
    signatureBuffer = base64urlDecode(signatureB64);
    if (isV2) {
      mlDsaSignatureBuffer = base64urlDecode(mlDsaSignatureB64);
    }
  } catch (err) {
    throw new CertificateMalformedError("Failed to decode certificate payload or signature: " + err.message);
  }

  // Payload domain guard & v2 -> v1 downgrade protection
  if (!payload || typeof payload !== "object" || Array.isArray(payload) || typeof payload.certificate_id !== "string" || !payload.certificate_id || payload.license_id) {
    throw new CertificateMalformedError("Certificate payload must include certificate_id and must not contain license_id.");
  }
  const suiteStr = typeof payload.crypto_suite === "string" ? payload.crypto_suite.toUpperCase() : "";
  if (isV1 && (suiteStr.includes("ML-DSA") || suiteStr.includes("FIPS 204") || payload.token_version === 2)) {
    throw new CertificateTamperedError("Downgrade rejected: ZTDS-CERT-v1 cannot carry ML-DSA / FIPS 204 or token_version 2 metadata.");
  }

  const canonicalPayload = canonicalizeJson(payload);
  const canonicalBytes = Buffer.from(JSON.stringify(canonicalPayload), "utf8");
  const signingBytes = isV2
    ? Buffer.concat([Buffer.from("ZTDS-CERT-v2:", "utf8"), canonicalBytes])
    : canonicalBytes;

  const publicKeyPem = options.publicKeyPem || loadPublicKey(options.keyPath);

  let isSignatureValid = false;
  try {
    isSignatureValid = crypto.verify(
      null,
      signingBytes,
      publicKeyPem,
      signatureBuffer
    );
  } catch (err) {
    throw new CertificateTamperedError("Cryptographic verification failed: " + err.message);
  }

  if (!isSignatureValid) {
    throw new CertificateTamperedError();
  }

  if (isV2) {
    const mlDsaPublicKeyPem = options.mlDsaPublicKeyPem || loadMlDsaPublicKey(options.mlDsaKeyPath);
    if (!mlDsaPublicKeyPem || typeof mlDsaPublicKeyPem !== "string" || !mlDsaPublicKeyPem.includes("BEGIN PUBLIC KEY")) {
      throw new CertificateTamperedError(
        "ML-DSA-87 public key is required to verify ZTDS-CERT-v2 hybrid post-quantum certificates."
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
      throw new CertificateTamperedError("ML-DSA-87 verification failed: " + err.message);
    }
    if (!isMlDsaValid) {
      throw new CertificateTamperedError("Hybrid ML-DSA-87 signature validation failed.");
    }
  }

  if (typeof payload.expires_at !== "string" || !Number.isFinite(Date.parse(payload.expires_at))) {
    throw new CertificateMalformedError("Certificate payload is missing a valid ISO-8601 expires_at timestamp.");
  }

  const now = options.currentTime || new Date();
  const expiresAt = new Date(Date.parse(payload.expires_at));

  if (now > expiresAt) {
    throw new CertificateExpiredError(
      `Certificate ${payload.certificate_id} expired on ${expiresAt.toISOString()}.`
    );
  }

  const daysRemaining = Math.max(0, Math.ceil((expiresAt - now) / (1000 * 60 * 60 * 24)));

  return {
    valid: true,
    format: versionPrefix,
    crypto_suite: isV2 ? "Ed25519+ML-DSA-87 (FIPS 204 / CNSA 2.0)" : "Ed25519 (RFC 8032)",
    certificate_id: payload.certificate_id,
    standard: payload.standard,
    level: payload.level,
    subject: payload.subject,
    invariants: payload.invariants,
    issued_at: payload.issued_at,
    expires_at: payload.expires_at,
    days_remaining: daysRemaining,
    payload
  };
}

module.exports = {
  mintCertificate,
  verifyCertificate,
  loadPrivateKey,
  loadPublicKey,
  loadMlDsaPrivateKey,
  loadMlDsaPublicKey,
  CONSORTIUM_CERT_PUBLIC_KEY,
  CONSORTIUM_CERT_MLDSA_PUBLIC_KEY,
  CertificateError,
  CertificateMalformedError,
  CertificateTamperedError,
  CertificateExpiredError
};
