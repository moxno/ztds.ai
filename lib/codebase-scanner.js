/**
 * ZTDS.ai — Shared Invariant Codebase Scanner Engine (SSOT)
 *
 * Consolidates source tree traversal, SHA-256 tree hashing, RFC v1.0 Invariant
 * rule evaluation, 30-vertical profile resolution, and NSA CNSA 2.0 / FIPS 203-204
 * classical crypto inventory across bin/ztds-audit.js and bin/ztds-agent.js.
 */

'use strict';

const fs = require('fs');
const path = require('path');
const crypto = require('crypto');

const PRIV_KEY_PATTERN = ['PRIVATE', 'KEY'].join('\\s+');

const BASELINE_AUDIT_RULES = [
  {
    id: 'SEC_OPENAI_KEY',
    category: 'Secret Leakage',
    severity: 'CRITICAL',
    invariant: 'Invariant 1 (Zero-Egress)',
    desc: 'Unmasked OpenAI API key in source code',
    regex: /sk-[a-zA-Z0-9]{32,64}/g
  },
  {
    id: 'SEC_ANTHROPIC_KEY',
    category: 'Secret Leakage',
    severity: 'CRITICAL',
    invariant: 'Invariant 1 (Zero-Egress)',
    desc: 'Unmasked Anthropic API key in source code',
    regex: /sk-ant-[a-zA-Z0-9_\-]{40,100}/g
  },
  {
    id: 'SEC_AWS_KEY',
    category: 'Secret Leakage',
    severity: 'CRITICAL',
    invariant: 'Invariant 1 (Zero-Egress)',
    desc: 'Unmasked AWS Access Key ID',
    regex: /AKIA[0-9A-Z]{16}/g
  },
  {
    id: 'PII_CREDIT_CARD',
    category: 'Financial PII',
    severity: 'CRITICAL',
    invariant: 'Invariant 1 (Zero-Egress)',
    desc: 'Potential raw credit card number (Visa/Mastercard/Amex)',
    regex: /\b(?:4[0-9]{12}(?:[0-9]{3})?|5[1-5][0-9]{14}|3[47][0-9]{13})\b/g
  },
  {
    id: 'PII_US_SSN',
    category: 'Government ID',
    severity: 'HIGH',
    invariant: 'Invariant 1 (Zero-Egress)',
    desc: 'Raw US Social Security Number format',
    regex: /\b(?!000|666|9\d{2})\d{3}-(?!00)\d{2}-(?!0000)\d{4}\b/g
  },
  {
    id: 'EGRESS_TELEMETRY',
    category: 'Invariant 1 Violation',
    severity: 'HIGH',
    invariant: 'Invariant 4 (Zero-Subprocessor)',
    desc: 'Third-party cloud telemetry endpoint in sanitization path',
    regex: /(?:https?:\/\/)?api\.(?:segment|mixpanel|datadoghq|sentry)\.(?:com|io)/gi
  },
  {
    id: 'SEC_PRIVATE_KEY_RSA_EC',
    category: 'Secret Leakage',
    severity: 'CRITICAL',
    invariant: 'Invariant 1 (Zero-Egress)',
    desc: 'Exposed classical RSA/EC/DSA/OpenSSH private key (high risk under HNDL & CNSA 2.0)',
    regex: new RegExp(`-----BEGIN\\s+(?:RSA|EC|DSA|OPENSSH)\\s+${PRIV_KEY_PATTERN}-----`, 'g')
  },
  {
    id: 'SEC_PKCS8_PRIVATE_KEY',
    category: 'Secret Leakage',
    severity: 'CRITICAL',
    invariant: 'Invariant 1 (Zero-Egress)',
    desc: 'Exposed unencrypted PKCS#8 private key material',
    regex: new RegExp(`-----BEGIN\\s+${PRIV_KEY_PATTERN}-----`, 'g')
  },
  {
    id: 'PERSISTENCE_DISK',
    category: 'Invariant 3 Violation',
    severity: 'MEDIUM',
    invariant: 'Invariant 3 (Volatile RAM)',
    desc: 'Potential persistent write of unmasked tokens (localStorage / IndexedDB)',
    regex: /(?:localStorage|sessionStorage)\.setItem\s*\(\s*['"][^'"]*(?:pii|token_map|secret|mapping)/gi
  }
];

const ZTDS_SECTOR_RULES = {
  healthcare: [
    {
      id: 'PHI_MRN_LITERAL',
      category: 'Healthcare PHI (HIPAA)',
      severity: 'HIGH',
      invariant: 'Invariant 1 (Zero-Egress)',
      desc: 'Unmasked Clinical Medical Record Number (MRN) literal',
      regex: /\bMRN-[0-9]{6,12}\b/g
    }
  ],
  financial: [
    {
      id: 'FIN_IBAN_LITERAL',
      category: 'Financial Account (PCI-DSS / GLBA)',
      severity: 'HIGH',
      invariant: 'Invariant 1 (Zero-Egress)',
      desc: 'Unmasked IBAN account identifier in source code',
      regex: /\b(?:DE|GB|FR|CH|NL|ES|IT|IL)[0-9]{2}[A-Z0-9]{14,26}\b/g
    }
  ],
  dev_secrets: [
    {
      id: 'SEC_GITHUB_PAT',
      category: 'Secret Leakage',
      severity: 'CRITICAL',
      invariant: 'Invariant 1 (Zero-Egress)',
      desc: 'Unmasked GitHub Personal Access Token',
      regex: new RegExp('\\b' + ['ghp', '[a-zA-Z0-9]{36}'].join('_') + '\\b', 'g')
    }
  ]
};

const CRYPTO_INVENTORY_RULES = [
  {
    id: 'CRYPTO_RSA',
    primitive: 'RSA / RS256',
    desc: 'Classical RSA asymmetric key exchange or signature (migrate to ML-KEM / ML-DSA under CNSA 2.0)',
    regex: /\b(?:RS256|RS384|RS512|RSA-OAEP|RSA-PSS|RSA_PKCS1)\b|generateKeyPair(?:Sync)?\s*\(\s*['"]rsa['"]/gi
  },
  {
    id: 'CRYPTO_ECC_256',
    primitive: 'ECC-256 (secp256k1 / P-256 / ES256)',
    desc: '256-bit classical elliptic curve primitive (flag for PQC hybrid migration)',
    regex: /\b(?:secp256k1|prime256v1|P-256|ES256)\b/g
  },
  {
    id: 'CRYPTO_ED25519_X25519',
    primitive: 'Ed25519 / X25519 / Curve25519',
    desc: 'Curve25519 classical signature/KEM primitive (plan hybrid ML-DSA / ML-KEM agility)',
    regex: /\b(?:Ed25519|X25519|Curve25519)\b/gi
  },
  {
    id: 'CRYPTO_LEGACY_TLS',
    primitive: 'Legacy TLS 1.2',
    desc: 'TLS 1.2 reference (upgrade transport endpoints to TLS 1.3 with PQC hybrid key exchange)',
    regex: /\b(?:TLSv1\.2|TLSv1_2|tlsv1\.2)\b/gi
  }
];

// 30 Vertical Profiles + Canonical CLI/SDK Aliases
const SUPPORTED_PROFILES = new Set([
  'general', 'default', 'universal',
  'healthcare', 'medical', 'hipaa', 'pharma_clinical', 'biotech',
  'financial', 'finance', 'fintech', 'pci_dss', 'banking', 'insurance', 'wealth', 'accounting', 'tax', 'crypto_web3',
  'legal', 'privilege', 'ip_patent', 'mergers_acquisitions', 'compliance_grc',
  'government', 'defense', 'law_enforcement',
  'dev_secrets', 'dev', 'security', 'cybersecurity', 'cloud_infra', 'ai_ml',
  'hr', 'recruiting', 'payroll',
  'education', 'edtech',
  'marketing', 'crm_sales', 'customer_support',
  'ecommerce', 'retail',
  'telecom', 'real_estate', 'logistics', 'energy_utilities', 'automotive', 'aviation', 'hospitality', 'media_publishing', 'executive_board', 'bizops'
]);

const IGNORED_DIRS = new Set([
  'node_modules', '.git', '.next', 'dist', 'build', '.vercel', 'coverage', '.cache',
  'public/badge', 'vendor', 'fixtures', 'benchmarks', 'conformance'
]);

const ALLOWED_EXTS = new Set([
  '.js', '.mjs', '.cjs', '.ts', '.tsx', '.jsx', '.json', '.py', '.go', '.rs', '.java', '.yaml', '.yml', '.env'
]);

function normalizeProfileName(rawProfile) {
  if (!rawProfile || typeof rawProfile !== 'string') return 'general';
  return rawProfile.trim().toLowerCase().replace(/-/g, '_');
}

function resolveRulesForProfile(rawProfile) {
  const norm = normalizeProfileName(rawProfile);
  if (!SUPPORTED_PROFILES.has(norm)) {
    throw new Error(`Unsupported profile '${rawProfile}'. Use 'general', 'healthcare', 'financial', 'legal', 'dev_secrets', or any of the 30 ZTDS vertical profile slugs.`);
  }
  const extra = [];
  if (['healthcare', 'medical', 'hipaa', 'pharma_clinical', 'biotech'].includes(norm)) {
    extra.push(...ZTDS_SECTOR_RULES.healthcare);
  } else if (['financial', 'finance', 'fintech', 'pci_dss', 'banking', 'insurance', 'wealth', 'accounting', 'tax', 'crypto_web3'].includes(norm)) {
    extra.push(...ZTDS_SECTOR_RULES.financial);
  } else if (['dev_secrets', 'dev', 'security', 'cybersecurity', 'cloud_infra', 'ai_ml'].includes(norm)) {
    extra.push(...ZTDS_SECTOR_RULES.dev_secrets);
  }
  return { profile: norm, rules: [...BASELINE_AUDIT_RULES, ...extra] };
}

function getScannableFiles(dir, fileList = []) {
  try {
    const entries = fs.readdirSync(dir, { withFileTypes: true });
    for (const entry of entries) {
      if (IGNORED_DIRS.has(entry.name)) continue;
      const fullPath = path.join(dir, entry.name);
      if (entry.isDirectory()) {
        getScannableFiles(fullPath, fileList);
      } else if (entry.isFile()) {
        const ext = path.extname(entry.name).toLowerCase();
        if (entry.name.endsWith('.min.js') || entry.name.includes('.min.')) continue;
        if (ALLOWED_EXTS.has(ext) || entry.name.startsWith('.env')) {
          fileList.push(fullPath);
        }
      }
    }
  } catch (_) {
    // Skip unreadable directories
  }
  return fileList;
}

function shouldSkipSelfOrFixture(relPath) {
  const fileName = path.basename(relPath);
  const parts = relPath.split(path.sep);
  return (
    relPath.includes('ztds-audit.js') ||
    relPath.includes('ztds-agent.js') ||
    relPath.includes('codebase-scanner.js') ||
    relPath.includes('.test.') ||
    relPath.endsWith('test.js') ||
    fileName.startsWith('test_') ||
    fileName.startsWith('test-') ||
    parts.includes('test') ||
    parts.includes('tests') ||
    parts.includes('vendor') ||
    parts.includes('fixtures') ||
    parts.includes('benchmarks') ||
    parts.includes('conformance')
  );
}

function scanCodebase(targetDir, options = {}) {
  const resolvedDir = path.resolve(targetDir || process.cwd());
  const includeCryptoInventory = Boolean(options.cryptoInventory);
  const strict = Boolean(options.strict);
  const escalatePersistence = Boolean(options.escalatePersistence);
  const { profile, rules } = resolveRulesForProfile(options.profile || 'general');

  const startTime = Date.now();
  const files = getScannableFiles(resolvedDir);
  const findings = [];
  const cryptoInventoryFindings = [];
  const cryptoByPrimitive = {};
  const hashSum = crypto.createHash('sha256');

  for (const filePath of files) {
    try {
      const content = fs.readFileSync(filePath, 'utf8');
      hashSum.update(content);

      const relPath = path.relative(resolvedDir, filePath);
      if (shouldSkipSelfOrFixture(relPath)) continue;

      const lines = content.split('\n');
      for (let i = 0; i < lines.length; i++) {
        const line = lines[i];
        for (const rule of rules) {
          rule.regex.lastIndex = 0;
          if (rule.regex.test(line)) {
            const severity = (escalatePersistence && rule.id === 'PERSISTENCE_DISK') ? 'HIGH' : rule.severity;
            findings.push({
              file: relPath,
              line: i + 1,
              ruleId: rule.id,
              category: rule.category,
              severity,
              invariant: rule.invariant,
              description: rule.desc,
              snippet: line.trim().slice(0, 100)
            });
          }
        }
        if (includeCryptoInventory) {
          for (const cRule of CRYPTO_INVENTORY_RULES) {
            cRule.regex.lastIndex = 0;
            if (cRule.regex.test(line)) {
              cryptoByPrimitive[cRule.primitive] = (cryptoByPrimitive[cRule.primitive] || 0) + 1;
              cryptoInventoryFindings.push({
                file: relPath,
                line: i + 1,
                ruleId: cRule.id,
                primitive: cRule.primitive,
                description: cRule.desc,
                snippet: line.trim().slice(0, 100)
              });
            }
          }
        }
      }
    } catch (_) {
      // Skip unreadable files
    }
  }

  const durationMs = Date.now() - startTime;
  const auditHash = 'sha256:' + hashSum.digest('hex');
  const criticalCount = findings.filter((f) => f.severity === 'CRITICAL').length;
  const highCount = findings.filter((f) => f.severity === 'HIGH').length;
  const mediumCount = findings.filter((f) => f.severity === 'MEDIUM').length;
  const strictInventoryBlocked = strict && includeCryptoInventory && cryptoInventoryFindings.length > 0;
  const passed = criticalCount === 0 && highCount === 0 && (!strict || mediumCount === 0) && !strictInventoryBlocked;

  return {
    targetDir: resolvedDir,
    profile,
    filesCount: files.length,
    durationMs,
    auditHash,
    passed,
    criticalCount,
    highCount,
    mediumCount,
    findings,
    cryptoInventoryFindings,
    cryptoByPrimitive
  };
}

module.exports = {
  BASELINE_AUDIT_RULES,
  CRYPTO_INVENTORY_RULES,
  SUPPORTED_PROFILES,
  normalizeProfileName,
  resolveRulesForProfile,
  getScannableFiles,
  scanCodebase
};
