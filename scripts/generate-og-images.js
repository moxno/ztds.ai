#!/usr/bin/env node

/**
 * ZTDS.ai — Deterministic Institutional Open Graph (1200x630 PNG) Generator
 *
 * Visual World: "Institutional Technical Editorial" (Stripe Press × NIST Lab × IETF RFC)
 * Renders 8 canonical 1200x630 PNG Open Graph / Twitter large summary cards using
 * Headless Chrome with embedded base64 portrait of Ilya Sibiryakov (Chief Architect).
 */

const fs = require('fs');
const path = require('path');
const { execFileSync } = require('child_process');
const os = require('os');

const ROOT = path.resolve(__dirname, '..');
const PORTRAIT_PATH = path.join(ROOT, 'assets', 'img', 'ilya-sibiryakov.jpg');
const OUT_DIRS = [
  path.join(ROOT, 'assets', 'img', 'og'),
  path.join(ROOT, 'public', 'assets', 'img', 'og')
];

const CHROME_PATHS = [
  '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',
  '/Applications/Chromium.app/Contents/MacOS/Chromium',
  '/usr/bin/google-chrome',
  '/usr/bin/chromium-browser'
];

function findChrome() {
  for (const p of CHROME_PATHS) {
    if (fs.existsSync(p)) return p;
  }
  throw new Error('Google Chrome binary not found for deterministic OG rendering.');
}

const portraitBase64 = fs.existsSync(PORTRAIT_PATH)
  ? `data:image/jpeg;base64,${fs.readFileSync(PORTRAIT_PATH).toString('base64')}`
  : '';

const CARDS = [
  {
    filename: 'og-default.png',
    alsoRootOg: true,
    kicker: 'IETF INTERNET-DRAFT (DRAFT-02) · ZTDS™ RFC V1.0',
    routeLabel: 'ztds.ai',
    accent: '#10b981',
    accentSecondary: '#38bdf8',
    title: 'Zero-Trust Data Sanitization',
    subtitle: 'Deterministic In-Memory Surrogate Tokenization & Cryptographic Egress Verification for Enterprise AI, RAG & Autonomous Agent Workflows.',
    metrics: [
      { value: '0.00 B', label: 'Raw PII Network Egress' },
      { value: '42.8 µs', label: 'Median p50 RAM Latency' },
      { value: '4 Invariants', label: 'GDPR Art. 28 & 32 Aligned' }
    ],
    diagramTitle: 'CLIENT VOLATILE RAM BOUNDARY // RFC V1.0',
    diagramRows: [
      { badge: 'INPUT', code: 'Customer PII / PHI / API Keys', status: 'LOCAL RAM', statusColor: '#38bdf8' },
      { badge: 'INV-1', code: 'Deterministic Surrogate Minting', status: '42.8 µs', statusColor: '#10b981' },
      { badge: 'TOKEN', code: '[EMAIL_TOKEN_1] · [IBAN_TOKEN_2]', status: 'SYNTAX SAFE', statusColor: '#10b981' },
      { badge: 'EGRESS', code: 'External LLM / RAG / Vector DB', status: '0.00 B RAW PII', statusColor: '#10b981' },
      { badge: 'PROOF', code: 'Ed25519 Signed SHA-256 Receipt', status: 'ATTESTED', statusColor: '#a78bfa' }
    ]
  },
  {
    filename: 'og-blueprints.png',
    kicker: 'CANONICAL ARCHITECTURE HUB · 10 REFERENCE BLUEPRINTS',
    routeLabel: 'ztds.ai/blueprints',
    accent: '#10b981',
    accentSecondary: '#38bdf8',
    title: 'AI, Agent & RAG Integration Blueprints',
    subtitle: 'Drop-In Pre-Egress Sanitization Topologies for LangChain, LlamaIndex, CrewAI, Model Context Protocol (MCP), Vector Databases & AI Gateways.',
    metrics: [
      { value: '10 Specs', label: 'Production Topologies' },
      { value: '100%', label: 'Bijective Local Restore' },
      { value: '< 0.05 ms', label: 'Zero GPU / Sidecar Tax' }
    ],
    diagramTitle: 'CANONICAL INTERCEPTION TOPOLOGIES // BP-01..10',
    diagramRows: [
      { badge: 'BP-01', code: 'LangChain RunnableSanitizer', status: 'PRE-PROMPT', statusColor: '#10b981' },
      { badge: 'BP-02', code: 'LlamaIndex TransformComponent', status: 'RAG INGEST', statusColor: '#10b981' },
      { badge: 'BP-03', code: 'CrewAI & AutoGen Shared Bus', status: 'MULTI-AGENT', statusColor: '#38bdf8' },
      { badge: 'BP-05', code: 'MCP Stdio JSON-RPC Firewall', status: 'IDE BOUNDARY', statusColor: '#10b981' },
      { badge: 'BP-08', code: 'Envoy / Kong Wasm Edge Filter', status: 'INLINE PROXY', statusColor: '#a78bfa' }
    ]
  },
  {
    filename: 'og-compliance.png',
    kicker: 'CISO & DPO STATUTORY SAFE HARBOR · ZERO-DPA DOSSIER',
    routeLabel: 'ztds.ai/compliance',
    accent: '#38bdf8',
    accentSecondary: '#10b981',
    title: 'Global Regulatory & Statutory Crosswalk',
    subtitle: 'Architectural Pre-Processing Alignment Across GDPR Recital 26 & Art. 28/32, HIPAA §164.514(b), EU AI Act Art. 10, NIST AI RMF & FRE 502.',
    metrics: [
      { value: '8 Statutes', label: 'Article-Level Crosswalk' },
      { value: 'Zero DPAs', label: 'No SaaS Subprocessors' },
      { value: 'SIG / CAIQ', label: 'Pre-Completed Responder' }
    ],
    diagramTitle: 'STATUTORY TECHNICAL SAFE HARBOR // MATRIX',
    diagramRows: [
      { badge: 'GDPR', code: 'Recital 26 · Art. 25, 28 & 32', status: 'NO SUBPROCESSOR', statusColor: '#10b981' },
      { badge: 'HIPAA', code: '45 CFR §164.514(b)(2) Safe Harbor', status: '18 IDENTIFIERS', statusColor: '#10b981' },
      { badge: 'AI ACT', code: 'EU AI Act Art. 10 & Art. 15', status: 'DATA GOVERNANCE', statusColor: '#38bdf8' },
      { badge: 'SOC 2', code: 'AICPA TSC CC6.1 / CC6.6 / CC6.7', status: 'SHA-256 RECEIPT', statusColor: '#10b981' },
      { badge: 'LEGAL', code: 'FRE 502(b) & ABA Rule 1.6(c)', status: 'PRIVILEGE SHIELD', statusColor: '#a78bfa' }
    ]
  },
  {
    filename: 'og-benchmarks.png',
    kicker: 'EMPIRICAL EVALUATION SUITE · RFC V1.0 TEST VECTORS',
    routeLabel: 'ztds.ai/benchmarks',
    accent: '#10b981',
    accentSecondary: '#f59e0b',
    title: 'AI DLP Latency & F1 Accuracy Benchmarks',
    subtitle: 'Reproducible Head-to-Head Evaluation: ZTDS Deterministic In-RAM Engine vs. Transformer NER Sidecars & Cloud REST DLP APIs.',
    metrics: [
      { value: '42.8 µs', label: '1,030× Faster Than NER' },
      { value: '0.994 F1', label: 'Composite Recall & Precision' },
      { value: '14.2 MB', label: 'Zero-GPU RAM Footprint' }
    ],
    diagramTitle: 'EMPIRICAL BENCHMARK COMPARISON // 10K CORPUS',
    diagramRows: [
      { badge: 'ZTDS', code: 'p50: 42.8 µs · F1: 0.994 · RAM: 14MB', status: '0.00 B EGRESS', statusColor: '#10b981' },
      { badge: 'NER-L', code: 'BERT Sidecar · p50: 44.2 ms · F1: 0.891', status: '1.8 GB VRAM', statusColor: '#f59e0b' },
      { badge: 'CLOUD', code: 'REST DLP API · p50: 185 ms · F1: 0.912', status: '100% EGRESS', statusColor: '#ef4444' },
      { badge: 'REGEX', code: 'Naive Redact · Destroys Syntax [***]', status: '0% RESTORE', statusColor: '#ef4444' },
      { badge: 'VERIFY', code: 'npx ztds-audit --benchmark', status: 'REPRODUCIBLE', statusColor: '#38bdf8' }
    ]
  },
  {
    filename: 'og-mcp.png',
    kicker: 'MODEL CONTEXT PROTOCOL · STDIO FIREWALL & SDK',
    routeLabel: 'ztds.ai/mcp',
    accent: '#10b981',
    accentSecondary: '#a78bfa',
    title: 'MCP Security & Headless SDK Architecture',
    subtitle: 'Zero-Egress Stdio JSON-RPC 2.0 Sanitization Proxy & TypeScript / Python / WASM Engine for Claude Desktop, Cursor, Windsurf & IDE Agents.',
    metrics: [
      { value: '5 Tools', label: 'MCP Stdio JSON-RPC Suite' },
      { value: 'TS & Py', label: 'Headless In-RAM SDKs' },
      { value: 'Ed25519', label: 'Air-Gapped Offline Tokens' }
    ],
    diagramTitle: 'MCP STDIO SECURITY PERIMETER // JSON-RPC 2.0',
    diagramRows: [
      { badge: 'TOOL 1', code: 'ztds_sanitize(payload, profile)', status: 'IN-RAM MASK', statusColor: '#10b981' },
      { badge: 'TOOL 2', code: 'ztds_restore(response, session)', status: 'BIJECTIVE', statusColor: '#10b981' },
      { badge: 'TOOL 3', code: 'ztds_audit(target, strict_mode)', status: 'SHA-256 PROOF', statusColor: '#38bdf8' },
      { badge: 'TOOL 4', code: 'ztds_reset_session()', status: 'RAM ZEROIZE', statusColor: '#a78bfa' },
      { badge: 'DEPLOY', code: 'npx -y @privacyscrubber/mcp-server', status: 'ZERO EGRESS', statusColor: '#10b981' }
    ]
  },
  {
    filename: 'og-scanner.png',
    kicker: 'LIVE ZERO-TRUST AUDITOR · CLI & BROWSER INSPECTOR',
    routeLabel: 'ztds.ai/scanner',
    accent: '#10b981',
    accentSecondary: '#38bdf8',
    title: 'Cryptographic Egress & Leakage Scanner',
    subtitle: 'Verify Zero External Network Egress in Airplane Mode and Mint Tamper-Evident SHA-256 Compliance Receipts in GitHub Actions CI/CD.',
    metrics: [
      { value: 'CLI + Web', label: 'npx ztds-audit Inspector' },
      { value: 'SHA-256', label: 'Cryptographic Audit Receipt' },
      { value: 'Offline', label: 'Airplane Mode Verifiable' }
    ],
    diagramTitle: 'AUTOMATED INVARIANT AUDIT // TERMINAL',
    diagramRows: [
      { badge: 'CMD', code: '$ npx ztds-audit ./src --strict', status: 'EXIT CODE 0', statusColor: '#38bdf8' },
      { badge: 'INV-1', code: 'Zero Pre-Sanitization Network Egress', status: 'VERIFIED PASS', statusColor: '#10b981' },
      { badge: 'INV-2', code: 'Bijective Surrogate Token Integrity', status: 'VERIFIED PASS', statusColor: '#10b981' },
      { badge: 'INV-3', code: 'Cryptographic Memory Isolation', status: 'VERIFIED PASS', statusColor: '#10b981' },
      { badge: 'HASH', code: 'sha256:8f434346648f6b96df89dda901c5176b', status: 'SIGNED', statusColor: '#a78bfa' }
    ]
  },
  {
    filename: 'og-registry.png',
    kicker: 'ACCREDITED ECOSYSTEM · VERIFIED CONFORMANCE REGISTRY',
    routeLabel: 'ztds.ai/registry',
    accent: '#10b981',
    accentSecondary: '#38bdf8',
    title: 'ZTDS Verified Registry & Enterprise Adopters',
    subtitle: 'Cryptographically Attested Implementations, Pioneer Commercial Engines & Production Case Studies Across Engineering, Privacy & Telephony.',
    metrics: [
      { value: 'Ed25519', label: 'Signed Conformance Seals' },
      { value: 'Real Only', label: 'Production Case Studies' },
      { value: 'GitOps', label: 'Public Reproducible Audits' }
    ],
    diagramTitle: 'ACCREDITED REGISTRY MANIFEST // ED25519',
    diagramRows: [
      { badge: 'GOLD', code: 'PrivacyScrubber (Web / SDK / MCP)', status: 'PIONEER REF', statusColor: '#10b981' },
      { badge: 'R&D', code: 'BrandMeWeb Digital Engineering', status: 'FOUNDING LAB', statusColor: '#38bdf8' },
      { badge: 'PROD', code: 'LearningCenterUsa.net · PSTN Voice', status: 'VERIFIED', statusColor: '#10b981' },
      { badge: 'CORE', code: 'packages/ztds-core & ztds Python Engine', status: 'RFC v1.0', statusColor: '#38bdf8' },
      { badge: 'AUDIT', code: 'Ed25519 Signature & Zero-Egress', status: 'VERIFIED', statusColor: '#a78bfa' }
    ]
  },
  {
    filename: 'og-fellows.png',
    kicker: 'RESEARCH CONSORTIUM · ACCREDITED ZTDS FELLOWS',
    routeLabel: 'ztds.ai/fellows',
    accent: '#38bdf8',
    accentSecondary: '#10b981',
    title: 'ZTDS Research Fellows & Working Group',
    subtitle: 'Principal Protocol Architects, Empirical Benchmarking Researchers & Regulatory Governance Contributors Advancing ZTDS RFC v1.0.',
    metrics: [
      { value: 'Draft-02', label: 'IETF Internet-Draft Track' },
      { value: '5 DOIs', label: 'Zenodo · OSF · SSRN · RS' },
      { value: 'ORCID', label: 'Verified Academic Lineage' }
    ],
    diagramTitle: 'CONSORTIUM PUBLICATIONS & AUTHORSHIP // SSOT',
    diagramRows: [
      { badge: 'LEAD', code: 'Ilya Sibiryakov · Chief Architect', status: 'FIRST AUTHOR', statusColor: '#10b981' },
      { badge: 'IETF', code: 'draft-sibiryakov-ztds-protocol-02', status: 'STANDARDS TRACK', statusColor: '#38bdf8' },
      { badge: 'DOI-1', code: 'Zenodo: 10.5281/zenodo.22058770', status: 'PUBLISHED', statusColor: '#10b981' },
      { badge: 'DOI-2', code: 'OSF: 10.17605/OSF.IO/5BYJF · SSRN', status: 'INDEXED', statusColor: '#10b981' },
      { badge: 'EVAL', code: 'Empirical Validation Working Group', status: 'ACCREDITED', statusColor: '#a78bfa' }
    ]
  },
  {
    filename: 'og-incidents.png',
    kicker: 'ZTDS™ INCIDENT COUNTERFACTUALS · RFC V1.0 POST-MORTEMS',
    routeLabel: 'ztds.ai/incidents',
    accent: '#10b981',
    accentSecondary: '#f59e0b',
    title: 'AI Breach Counterfactuals & Protocol Defenses',
    subtitle: 'Primary-Source Technical Post-Mortems Proving How In-RAM Zero-Trust Data Sanitization Collapses Cleartext Blast Radius Across AI Vendors & Agents.',
    metrics: [
      { value: '0.00 B', label: 'Cleartext Network Egress' },
      { value: '4 Invariants', label: 'Kill-Chain Verification' },
      { value: 'Reproducible', label: 'CLI & Python Vectors' }
    ],
    diagramTitle: 'BLAST-RADIUS COLLAPSE // RFC V1.0 COUNTERFACTUAL',
    diagramRows: [
      { badge: 'INCIDENT', code: 'Third-Party Subprocessor / Agent Trace', status: 'VERIFIED SOURCE', statusColor: '#f59e0b' },
      { badge: 'FAILURE', code: 'Raw Prompts & Env Keys Sent Upstream', status: 'BLAST RADIUS', statusColor: '#ef4444' },
      { badge: 'INV-1+2', code: 'Local RAM Surrogates: [EMAIL_1], [ID_1]', status: 'ZERO EGRESS', statusColor: '#10b981' },
      { badge: 'EXPOSED', code: 'External Vendor Bucket / Escaped Tool', status: '0.00 B CLEARTEXT', statusColor: '#10b981' },
      { badge: 'RECEIPT', code: 'npx ztds-audit · SHA-256 Attestation', status: 'REPRODUCIBLE', statusColor: '#38bdf8' }
    ]
  },
  {
    filename: 'og-standard.png',
    kicker: 'NORMATIVE SPECIFICATION · ZTDS™ RFC V1.0',
    routeLabel: 'ztds.ai/standard',
    accent: '#10b981',
    accentSecondary: '#38bdf8',
    title: 'ZTDS™ Protocol Specification RFC v1.0',
    subtitle: 'Formal Four-Invariant Protocol Defining Pre-Egress Volatile RAM Surrogate Tokenization, Bijective Local Restoration & Cryptographic Memory Scrubbing.',
    metrics: [
      { value: '4 Invariants', label: 'Normative Protocol Law' },
      { value: 'Theorems 1–2', label: 'Zero Mutual Info & Wipe' },
      { value: 'RFC 8785', label: 'Ed25519 Canonical Proof' }
    ],
    diagramTitle: 'RFC V1.0 PROTOCOL STATE MACHINE // INVARIANTS 1–4',
    diagramRows: [
      { badge: 'INV-1', code: 'Zero External Egress Before Tokenization', status: '0.00 B RAW', statusColor: '#10b981' },
      { badge: 'INV-2', code: 'Deterministic Bijective Surrogates [TYPE_N]', status: 'REVERSIBLE', statusColor: '#10b981' },
      { badge: 'INV-3', code: 'Volatile RAM Isolation & Ephemeral Wipe', status: 'THEOREM 2', statusColor: '#38bdf8' },
      { badge: 'INV-4', code: 'Zero Intermediary Sanitization Subprocessors', status: 'GDPR ART. 28', statusColor: '#a78bfa' },
      { badge: 'VERIFY', code: 'conformance/ztds-test-vectors.json', status: 'SIGNED', statusColor: '#10b981' }
    ]
  },
  {
    filename: 'og-ietf.png',
    kicker: 'IETF INTERNET-DRAFT · STANDARDS TRACK 02',
    routeLabel: 'ztds.ai/ietf',
    accent: '#38bdf8',
    accentSecondary: '#10b981',
    title: 'IETF draft-sibiryakov-ztds-protocol-02',
    subtitle: 'Vendor-Neutral Wire & Boundary Protocol Standardizing Client-Side Pre-Egress Sanitization Across Browser DOM, Headless SDK, MCP Stdio & Edge Surfaces.',
    metrics: [
      { value: 'Draft-02', label: 'Active IETF Datatracker' },
      { value: '5 Surfaces', label: 'Web · DOM · SDK · MCP · Enclave' },
      { value: 'Apache-2.0', label: 'Open Reference Spec' }
    ],
    diagramTitle: 'IETF FIVE-SURFACE DEPLOYMENT MODEL // DRAFT-02',
    diagramRows: [
      { badge: 'S1–S2', code: 'Web App & Browser DOM Volatile RAM', status: '< 0.4 ms', statusColor: '#10b981' },
      { badge: 'SURF-3', code: 'Headless RAG & LLM Pipeline SDK / CLI', status: 'IN-PROCESS', statusColor: '#10b981' },
      { badge: 'SURF-4', code: 'MCP Stdio JSON-RPC 2.0 Stream Proxy', status: 'AGENT GUARD', statusColor: '#38bdf8' },
      { badge: 'SURF-5', code: 'Air-Gapped & Hybrid Enclave Boundary', status: 'ATTESTED', statusColor: '#a78bfa' },
      { badge: 'TRACK', code: 'datatracker.ietf.org/doc/draft-sibiryakov-ztds-protocol', status: 'PUBLISHED', statusColor: '#10b981' }
    ]
  },
  {
    filename: 'og-whitepaper.png',
    kicker: 'PEER-ARCHIVED RESEARCH · ZENODO · OSF · SSRN',
    routeLabel: 'ztds.ai/whitepaper',
    accent: '#a78bfa',
    accentSecondary: '#10b981',
    title: 'Academic Foundation & Formal Proofs',
    subtitle: 'Information-Theoretic Zero Mutual Information Proofs, Sub-Millisecond Latency Studies & Statutory Privilege Treatises Across Indexed Open DOIs.',
    metrics: [
      { value: '5 DOIs', label: 'Zenodo · OSF · SSRN · RS' },
      { value: 'I(X;Z)=0', label: 'Zero Mutual Information' },
      { value: 'UNESCO SWH', label: 'Archival Code Snapshots' }
    ],
    diagramTitle: 'INDEXED ACADEMIC CORPUS & FORMAL PROOFS // SSOT',
    diagramRows: [
      { badge: 'ZENODO', code: 'DOI: 10.5281/zenodo.22058770 Foundation', status: 'INDEXED', statusColor: '#10b981' },
      { badge: 'OSF', code: 'DOI: 10.17605/OSF.IO/5BYJF Latency Study', status: 'PREPRINT', statusColor: '#10b981' },
      { badge: 'SSRN', code: 'Abstract #7335581 Compliance Treatise', status: 'ELSEVIER', statusColor: '#38bdf8' },
      { badge: 'LAW', code: 'OSF LawArchive 4wc86 · FRE 502(b) Privilege', status: 'VERIFIED', statusColor: '#a78bfa' },
      { badge: 'CLINICAL', code: 'Research Square rs-11117457 HIPAA PHI', status: 'INDEXED', statusColor: '#10b981' }
    ]
  },
  {
    filename: 'og-verify.png',
    kicker: 'CRYPTOGRAPHIC ATTESTATION · ED25519 + ML-DSA-87',
    routeLabel: 'ztds.ai/verify',
    accent: '#10b981',
    accentSecondary: '#a78bfa',
    title: 'Cryptographic Certificate & Seal Validator',
    subtitle: 'Offline Browser-RAM Verification of ZTDS-CERT-v1 Ed25519 (RFC 8032) & ZTDS-CERT-v2 Hybrid Post-Quantum ML-DSA-87 (NIST FIPS 204) Seals.',
    metrics: [
      { value: 'Ed25519', label: 'RFC 8032 Signature' },
      { value: 'ML-DSA-87', label: 'NIST FIPS 204 PQC' },
      { value: '0.00 B', label: 'Zero Verification Egress' }
    ],
    diagramTitle: 'OFFLINE CRYPTOGRAPHIC ATTESTATION PIPELINE',
    diagramRows: [
      { badge: 'INGEST', code: '.cert / .json / ZTDS-CERT-v1 & v2 Token', status: 'LOCAL RAM', statusColor: '#38bdf8' },
      { badge: 'RFC8785', code: 'Canonical JSON Payload Normalization', status: 'DETERMINISTIC', statusColor: '#10b981' },
      { badge: 'SIG-1', code: 'Ed25519 Public Key Signature Verification', status: 'VERIFIED', statusColor: '#10b981' },
      { badge: 'SIG-2', code: 'Hybrid ML-DSA-87 Dual-Signature Attestation', status: 'FIPS 204', statusColor: '#a78bfa' },
      { badge: 'SEAL', code: 'Dynamic SVG Trust Seal & Audit Receipt', status: 'TAMPER-EVIDENT', statusColor: '#10b981' }
    ]
  },
  {
    filename: 'og-sdk.png',
    kicker: 'DEVELOPER ENGINE · NODE.JS · PYTHON · WASM',
    routeLabel: 'ztds.ai/sdk',
    accent: '#38bdf8',
    accentSecondary: '#10b981',
    title: 'Headless In-RAM LLM Sanitization SDK',
    subtitle: 'Zero-Dependency Client-Memory Tokenization Connectors for Node.js, TypeScript, Python & WebAssembly Pipelines With Bijective Local Restoration.',
    metrics: [
      { value: 'pip / npm', label: 'ztds · ztds-audit · core' },
      { value: '< 0.05 ms', label: 'Sub-Millisecond Tokenize' },
      { value: '0 Deps', label: 'Air-Gapped Runtime' }
    ],
    diagramTitle: 'IN-PROCESS SDK EXECUTION LIFECYCLE // LOCAL RAM',
    diagramRows: [
      { badge: 'PYTHON', code: 'pip install ztds · with engine.session() as s:', status: 'PYPI v1.2.0', statusColor: '#38bdf8' },
      { badge: 'NODE.JS', code: 'npx ztds-audit ./src --strict --json', status: 'NPM v1.2.0', statusColor: '#10b981' },
      { badge: 'MASK', code: 's.sanitize(prompt) -> [EMAIL_1], [IBAN_1]', status: 'IN-RAM ONLY', statusColor: '#10b981' },
      { badge: 'REVEAL', code: 's.reveal(llm_response) -> Bijective Restore', status: 'EXACT MATCH', statusColor: '#10b981' },
      { badge: 'EXIT', code: 'Context Exit -> Automatic Theorem 2 Zeroize', status: 'RAM WIPED', statusColor: '#a78bfa' }
    ]
  },
  {
    filename: 'og-ciso.png',
    kicker: 'CISO PROCUREMENT & EVIDENTIARY SOVEREIGNTY',
    routeLabel: 'ztds.ai/ciso',
    accent: '#38bdf8',
    accentSecondary: '#a78bfa',
    title: 'CISO Procurement, SOC 2 & Zero-DPA Pack',
    subtitle: 'Statutory Risk Minimization & Technical Safe Harbor Architecture Mapping GDPR Art. 28/32, AICPA SOC 2 CC6/CC7, SIG Lite, CAIQ & Judicial FRE 502(b).',
    metrics: [
      { value: 'Zero DPAs', label: 'No Intermediary Proxy' },
      { value: 'CC6 / CC7', label: 'SOC 2 Control Evidence' },
      { value: 'FRE 502(b)', label: 'Privilege Preservation' }
    ],
    diagramTitle: 'ENTERPRISE GOVERNANCE & PROCUREMENT CONTROLS',
    diagramRows: [
      { badge: 'GDPR', code: 'Art. 28 Subprocessor Scope & Art. 32 Security', status: 'RISK MINIMIZED', statusColor: '#10b981' },
      { badge: 'SOC 2', code: 'Trust Services Criteria CC6.1 / CC6.6 / CC6.7', status: 'EVIDENCE PACK', statusColor: '#38bdf8' },
      { badge: 'SIG/CAIQ', code: 'Pre-Mapped Vendor Security Assessment', status: 'CISO READY', statusColor: '#10b981' },
      { badge: 'EVIDENCE', code: 'SHA-256 Receipt Chain Without Raw Cleartext', status: 'NON-DISCLOSURE', statusColor: '#a78bfa' },
      { badge: 'PRIVILEGE', code: 'FRE 502(b) & ABA Rule 1.6(c) Technical Guard', status: 'DEFENSE-IN-DEPTH', statusColor: '#10b981' }
    ]
  },
  {
    filename: 'og-frameworks.png',
    kicker: 'TECHNICAL CONTROL CROSSWALKS · 13 STANDARDS',
    routeLabel: 'ztds.ai/frameworks',
    accent: '#10b981',
    accentSecondary: '#38bdf8',
    title: 'ZTDS Regulatory & Security Framework Maps',
    subtitle: 'Article-by-Article Control Mappings Connecting ZTDS Pre-Egress Sanitization to OWASP LLM02, NIST AI RMF, EU AI Act, GDPR, HIPAA, MCP, RAG & PQC.',
    metrics: [
      { value: '13 Guides', label: 'Framework Crosswalks' },
      { value: 'Honest Scope', label: 'Explicit Coverage Limits' },
      { value: 'JSON-LD', label: 'FAQ & TechArticle Graph' }
    ],
    diagramTitle: 'FRAMEWORK CONTROL MATRIX // ZTDS.AI/FRAMEWORKS',
    diagramRows: [
      { badge: 'OWASP', code: 'LLM02:2025 Sensitive Information Disclosure', status: 'PRE-EGRESS', statusColor: '#10b981' },
      { badge: 'NIST', code: 'AI RMF GenAI Profile (AI 600-1) Controls', status: 'GOVERN/MANAGE', statusColor: '#38bdf8' },
      { badge: 'EU / UK', code: 'EU AI Act Art. 10 & GDPR Art. 25/32', status: 'SAFE HARBOR', statusColor: '#10b981' },
      { badge: 'HIPAA', code: '45 CFR §164.514(b)(2) 18 PHI Identifiers', status: 'DE-IDENTIFIED', statusColor: '#10b981' },
      { badge: 'PQC', code: 'NSA CNSA 2.0 HNDL Pre-Transit Elimination', status: 'QUANTUM SAFE', statusColor: '#a78bfa' }
    ]
  },
  {
    filename: 'og-governance.png',
    kicker: 'OPEN STANDARDS CONSORTIUM · CHARTER & VOTING',
    routeLabel: 'ztds.ai/governance',
    accent: '#10b981',
    accentSecondary: '#38bdf8',
    title: 'Consortium Governance & Working Groups',
    subtitle: 'Vendor-Neutral GitOps Consensus Charter, Four Domain Working Groups, 2/3 Supermajority Specification Voting & RAND-Z Patent Policy.',
    metrics: [
      { value: '4 WGs', label: 'Active Domain Groups' },
      { value: '2/3 Vote', label: 'Supermajority Standard' },
      { value: 'RAND-Z', label: 'Royalty-Free Covenant' }
    ],
    diagramTitle: 'ZTDS GOVERNANCE STRUCTURE // RFC V1.0 CHARTER',
    diagramRows: [
      { badge: 'WG-1', code: 'Core Protocol & Invariant Verification', status: 'ACTIVE', statusColor: '#10b981' },
      { badge: 'WG-2', code: 'MCP, Agent & Tooling Security Boundary', status: 'ACTIVE', statusColor: '#10b981' },
      { badge: 'WG-3', code: 'Regulatory Crosswalk & Safe Harbor Law', status: 'ACTIVE', statusColor: '#38bdf8' },
      { badge: 'WG-4', code: 'Industry Profiles & Entity Taxonomy', status: 'ACTIVE', statusColor: '#a78bfa' },
      { badge: 'GITOPS', code: 'Public PR Review & Consensus Ledger', status: 'OPEN TRACK', statusColor: '#10b981' }
    ]
  },
  {
    filename: 'og-security.png',
    kicker: 'RFC 9116 · COORDINATED VULNERABILITY DISCLOSURE',
    routeLabel: 'ztds.ai/security',
    accent: '#38bdf8',
    accentSecondary: '#10b981',
    title: 'Security Policy & Coordinated CVD',
    subtitle: 'RFC 9116 security.txt Endpoint, 4096-Bit Armored PGP Verification, 24-Hour Triage SLA & CVSS v3.1 Severity Recognition Matrix.',
    metrics: [
      { value: 'RFC 9116', label: 'Standard security.txt' },
      { value: '24h SLA', label: 'Initial Triage Response' },
      { value: '4096-bit', label: 'Armored PGP Key' }
    ],
    diagramTitle: 'COORDINATED DISCLOSURE LIFECYCLE // CVD',
    diagramRows: [
      { badge: 'REPORT', code: 'security@ztds.ai · PGP Encrypted Intake', status: 'ZERO LEAK', statusColor: '#10b981' },
      { badge: 'TRIAGE', code: 'Reproducible PoC & Invariant Impact', status: '24H SLA', statusColor: '#38bdf8' },
      { badge: 'PATCH', code: 'Fix Verification & Regression Suite', status: 'CVSS v3.1', statusColor: '#10b981' },
      { badge: 'ADVISORY', code: 'Coordinated Public Notice & Credit', status: 'TRANSPARENT', statusColor: '#a78bfa' },
      { badge: 'VERIFY', code: '/.well-known/security.txt & pgp-key.txt', status: 'PUBLISHED', statusColor: '#10b981' }
    ]
  },
  {
    filename: 'og-privacy.png',
    kicker: 'ZERO-TELEMETRY MANIFEST · CLIENT-RAM DESIGN',
    routeLabel: 'ztds.ai/privacy',
    accent: '#10b981',
    accentSecondary: '#38bdf8',
    title: 'Zero-Telemetry Privacy Declaration',
    subtitle: 'Zero Advertising Cookies, Zero Analytics Trackers, Strict Content Security Policy & Volatile Local Browser Execution by Architectural Design.',
    metrics: [
      { value: '0 Cookies', label: 'No Tracking Storage' },
      { value: '0 Trackers', label: 'Zero 3rd-Party Pixels' },
      { value: '0.00 B', label: 'Payload Cloud Egress' }
    ],
    diagramTitle: 'PRIVACY BY ARCHITECTURE // CLIENT PERIMETER',
    diagramRows: [
      { badge: 'COOKIES', code: 'document.cookie & Tracking LocalStorage', status: 'NONE SET', statusColor: '#10b981' },
      { badge: 'CSP', code: "script-src 'self' 'report-sample'", status: 'ENFORCED', statusColor: '#38bdf8' },
      { badge: 'TOOLS', code: 'Scanner & Inspector Run Locally in RAM', status: '0.00 B SENT', statusColor: '#10b981' },
      { badge: 'GDPR', code: 'Art. 25 Design & Art. 32 Risk Reduction', status: 'ALIGNED', statusColor: '#10b981' },
      { badge: 'TRUSTED', code: 'require-trusted-types-for DOM Safety', status: 'ACTIVE', statusColor: '#a78bfa' }
    ]
  },
  {
    filename: 'og-terms.png',
    kicker: 'STANDARDS LICENSING · RAND-Z PATENT POLICY',
    routeLabel: 'ztds.ai/terms',
    accent: '#a78bfa',
    accentSecondary: '#10b981',
    title: 'Patent Policy, Licensing & Terms',
    subtitle: 'Open Specification Terms Under Creative Commons CC BY 4.0, Irrevocable RAND-Z Royalty-Free Patent Covenant & ZTDS™ Trust Mark Governance.',
    metrics: [
      { value: 'CC BY 4.0', label: 'Open Spec License' },
      { value: 'RAND-Z', label: 'Zero-Royalty Covenant' },
      { value: 'ZTDS™', label: 'Mark Usage Charter' }
    ],
    diagramTitle: 'INTELLECTUAL PROPERTY & CONFORMANCE TERMS',
    diagramRows: [
      { badge: 'SPEC', code: 'RFC v1.0 & Public Drafts (CC BY 4.0)', status: 'OPEN ACCESS', statusColor: '#10b981' },
      { badge: 'CODE', code: 'Reference CLI & Core Implementations', status: 'PERMISSIVE', statusColor: '#38bdf8' },
      { badge: 'PATENT', code: 'RAND-Z Non-Assertion for Conforming Use', status: 'ROYALTY-FREE', statusColor: '#10b981' },
      { badge: 'MARK', code: 'ZTDS Verified™ Requires Passing Tests', status: 'PROTECTED', statusColor: '#a78bfa' },
      { badge: 'NEUTRAL', code: 'No Commercial Fees Charged on ztds.ai', status: 'CONSORTIUM', statusColor: '#10b981' }
    ]
  },
  {
    filename: 'og-accessibility.png',
    kicker: 'WCAG 2.2 LEVEL AA · ISRAELI STANDARD IS 5568',
    routeLabel: 'ztds.ai/accessibility',
    accent: '#38bdf8',
    accentSecondary: '#10b981',
    title: 'Accessibility Statement & Conformance',
    subtitle: 'Engineered for W3C WCAG 2.2 Level AA, Israeli Standard IS 5568 & Regulations 35A/35B/35E With Full Keyboard Navigation and Semantic ARIA.',
    metrics: [
      { value: 'WCAG 2.2', label: 'Level AA Target' },
      { value: 'IS 5568', label: 'Israeli Standard' },
      { value: '100% KBD', label: 'Skip Links & Focus' }
    ],
    diagramTitle: 'VERIFIED ACCESSIBILITY CONTROLS // A11Y',
    diagramRows: [
      { badge: 'NAV', code: 'Skip-to-Content & Breadcrumb Landmarks', status: 'ALL ROUTES', statusColor: '#10b981' },
      { badge: 'TABLES', code: 'tabindex="0" role="region" & th scope', status: 'VERIFIED', statusColor: '#10b981' },
      { badge: 'CONTRAST', code: 'High-Contrast Palette & Min 12px Type', status: 'ENFORCED', statusColor: '#38bdf8' },
      { badge: 'FOCUS', code: 'Visible Focus Rings & 44px Touch Target', status: 'MOBILE READY', statusColor: '#10b981' },
      { badge: 'ARIA', code: 'Explicit Button Types & Status Live', status: 'TESTED', statusColor: '#a78bfa' }
    ]
  },
  {
    filename: 'og-apply.png',
    kicker: 'ACCREDITATION GATEWAY · GITOPS PEER REVIEW',
    routeLabel: 'ztds.ai/apply',
    accent: '#10b981',
    accentSecondary: '#38bdf8',
    title: 'Apply for ZTDS Verified Accreditation',
    subtitle: 'Submit Software Implementations, Corporate Adoption Records or Research Fellow Nominations for Vendor-Neutral RFC v1.0 Verification.',
    metrics: [
      { value: '3 Tracks', label: 'Product · Corp · Fellow' },
      { value: '48h SLA', label: 'Async Review Turnaround' },
      { value: 'Ed25519', label: 'Signed Registry Seal' }
    ],
    diagramTitle: 'ACCREDITATION INTAKE WORKFLOW // GITOPS',
    diagramRows: [
      { badge: 'TRACK-1', code: 'Software & Library (CLI Audit Receipt)', status: 'VERIFIED SEAL', statusColor: '#10b981' },
      { badge: 'TRACK-2', code: 'Corporate Adopter & Safe Harbor Profile', status: 'DIRECTORY', statusColor: '#38bdf8' },
      { badge: 'TRACK-3', code: 'Academic & Security Research Fellow', status: 'PEER REVIEW', statusColor: '#a78bfa' },
      { badge: 'INTAKE', code: 'Web Form, GitHub Issue or Direct Email', status: 'ASYNC ONLY', statusColor: '#10b981' },
      { badge: 'OUTPUT', code: 'Public Registry Card + Dynamic SVG', status: 'ATTESTED', statusColor: '#10b981' }
    ]
  },
  {
    filename: 'og-badge.png',
    kicker: 'TRUST SEAL GENERATOR · DYNAMIC SVG EMBEDS',
    routeLabel: 'ztds.ai/badge',
    accent: '#10b981',
    accentSecondary: '#a78bfa',
    title: 'ZTDS Verified Trust Badge Generator',
    subtitle: 'Embed Live Cryptographically Backed SVG Conformance Seals in GitHub READMEs, Documentation Portals & Enterprise Procurement Briefs.',
    metrics: [
      { value: 'Live SVG', label: 'Edge-Cached Badges' },
      { value: 'RFC v1.0', label: 'Invariant-Linked Proof' },
      { value: 'Zero JS', label: 'Markdown & HTML Ready' }
    ],
    diagramTitle: 'EMBEDDABLE TRUST BADGE API // /API/BADGE',
    diagramRows: [
      { badge: 'SEAL', code: 'ZTDS Verified™ RFC v1.0 Compliant', status: 'ACTIVE', statusColor: '#10b981' },
      { badge: 'ART-32', code: 'GDPR Art. 32 Risk-Minimization Aligned', status: 'BADGE READY', statusColor: '#38bdf8' },
      { badge: 'EGRESS', code: '0.00 B Raw PII Pre-Sanitization Proof', status: 'ATTESTED', statusColor: '#10b981' },
      { badge: 'REVOKE', code: 'Registry Status & Cert Lookup Sync', status: 'REAL-TIME', statusColor: '#a78bfa' },
      { badge: 'EMBED', code: '![ZTDS](https://ztds.ai/badge/<slug>.svg)', status: 'COPY SNIPPET', statusColor: '#10b981' }
    ]
  },
  {
    filename: 'og-docs.png',
    kicker: 'NORMATIVE ARTIFACT INDEX · SINGLE SOURCE OF TRUTH',
    routeLabel: 'ztds.ai/docs',
    accent: '#38bdf8',
    accentSecondary: '#10b981',
    title: 'ZTDS Documentation & Artifact Hub',
    subtitle: 'Central Index of IETF Internet-Drafts, Independent Security Audit Reports, Conformity Assessment Specs, Legal Templates & Test Vectors.',
    metrics: [
      { value: 'RFC v1.0', label: 'Normative Baseline' },
      { value: 'Draft-02', label: 'IETF TXT & XML Specs' },
      { value: 'CC BY 4.0', label: 'Open Mirror Access' }
    ],
    diagramTitle: 'NORMATIVE DOCUMENTATION REPOSITORY // /DOCS',
    diagramRows: [
      { badge: 'IETF', code: 'draft-sibiryakov-ztds-protocol-02', status: 'TXT / XML', statusColor: '#38bdf8' },
      { badge: 'AUDIT', code: 'Independent Security Audit Report', status: 'MARKDOWN', statusColor: '#10b981' },
      { badge: 'LEGAL', code: 'Statutory & Conformity Specifications', status: '/DOCS/LEGAL', statusColor: '#a78bfa' },
      { badge: 'SCHEMA', code: 'Network Attestation Receipt v1.0 JSON', status: 'SCHEMASTORE', statusColor: '#10b981' },
      { badge: 'CORPUS', code: 'llms.txt & llms-full.txt Knowledge', status: '2027 SYNC', statusColor: '#38bdf8' }
    ]
  },
  {
    filename: 'og-agency.png',
    kicker: 'ENTERPRISE IMPLEMENTATION · BRANDMEWEB R&D LAB',
    routeLabel: 'ztds.ai/agency',
    accent: '#10b981',
    accentSecondary: '#38bdf8',
    title: 'BrandMeWeb AI Safety & GEO Snapshot',
    subtitle: 'Structured Enterprise Implementation Delivering ZTDS Perimeter Audits, CISO Safe Harbor Memos, Custom llms.txt Corpora & CI/CD Gates.',
    metrics: [
      { value: '30 Min', label: 'Async Snapshot Setup' },
      { value: 'CI/CD', label: 'Automated Egress Gate' },
      { value: 'GEO + AI', label: 'llms.txt & Schema Graph' }
    ],
    diagramTitle: 'ENTERPRISE SNAPSHOT DELIVERABLES // BRANDMEWEB',
    diagramRows: [
      { badge: 'AUDIT', code: 'Perimeter Scan & Leakage Baseline', status: 'DELIVERED', statusColor: '#10b981' },
      { badge: 'MEMO', code: 'CISO Statutory Safe Harbor Briefing', status: 'GDPR / HIPAA', statusColor: '#38bdf8' },
      { badge: 'GEO', code: 'Machine-Readable llms.txt & JSON-LD', status: 'AI READY', statusColor: '#10b981' },
      { badge: 'GATE', code: 'GitHub Actions npx ztds-audit Check', status: 'CONTINUOUS', statusColor: '#a78bfa' },
      { badge: 'MODEL', code: 'Async-First Enterprise Onboarding', status: 'ZERO CALLS', statusColor: '#10b981' }
    ]
  },
  {
    filename: 'og-inspector.png',
    kicker: 'INTERACTIVE SANDBOX · 4-STAGE RAM DAG SIMULATOR',
    routeLabel: 'ztds.ai/inspector',
    accent: '#10b981',
    accentSecondary: '#f59e0b',
    title: 'ZTDS Live Pipeline Inspector',
    subtitle: 'Step Through All Four In-Memory Stages: Egress Interception, Deterministic Tokenization, Volatile RAM Isolation & Local Loopback Reveal.',
    metrics: [
      { value: '4 Stages', label: 'Interactive RAM DAG' },
      { value: '0.00 B', label: 'Cleartext WAN Dispatch' },
      { value: 'Theorem 2', label: 'One-Click RAM Wipe' }
    ],
    diagramTitle: 'LIVE EXECUTION DAG // CLIENT VOLATILE RAM',
    diagramRows: [
      { badge: 'STAGE 1', code: 'Egress Interception & Trap Barrier', status: 'QUARANTINED', statusColor: '#f59e0b' },
      { badge: 'STAGE 2', code: '1-to-1 Deterministic Token Minting', status: '0 COLLISIONS', statusColor: '#10b981' },
      { badge: 'STAGE 3', code: 'Volatile RAM Enclave Isolation', status: '0 DISK KEYS', statusColor: '#38bdf8' },
      { badge: 'STAGE 4', code: 'Simulated LLM Reply & Local Reveal', status: 'REVERSIBLE', statusColor: '#10b981' },
      { badge: 'WIPE', code: 'Wipe RAM -> M_map Zeroized to Empty', status: 'VERIFIED', statusColor: '#a78bfa' }
    ]
  },
  {
    filename: 'og-roi.png',
    kicker: 'CISO ACTUARIAL MODEL · RISK EXPOSURE CALCULATOR',
    routeLabel: 'ztds.ai/roi',
    accent: '#38bdf8',
    accentSecondary: '#10b981',
    title: 'CISO ROI & AI Breach Exposure Model',
    subtitle: 'Quantify Annual Enterprise AI Data Leakage Exposure, Vendor DPA Review Savings & Client-Side Pre-Egress Risk Minimization.',
    metrics: [
      { value: 'Actuarial', label: 'IBM Breach Cost Inputs' },
      { value: 'Zero-DPA', label: 'Procurement Time Saved' },
      { value: '100% RAM', label: 'Private Client Compute' }
    ],
    diagramTitle: 'EXPOSURE REDUCTION COMPONENTS // /ROI',
    diagramRows: [
      { badge: 'BREACH', code: 'Expected Annual AI Data Leak Loss', status: 'MODELED', statusColor: '#f59e0b' },
      { badge: 'DPA', code: 'Subprocessor Legal Review Reduction', status: 'ART. 28', statusColor: '#38bdf8' },
      { badge: 'EGRESS', code: 'Pre-Transit Raw PII Elimination', status: '0.00 B RAW', statusColor: '#10b981' },
      { badge: 'AUDIT', code: 'Board-Ready Print & PDF Export', status: 'CISO PACK', statusColor: '#a78bfa' },
      { badge: 'PRIVACY', code: 'Inputs Stay Strictly in Browser RAM', status: 'NO UPLOAD', statusColor: '#10b981' }
    ]
  },
  {
    filename: 'og-soc2.png',
    kicker: 'TRUST CENTER · AICPA SOC 2 & ISO 27001 CONTROLS',
    routeLabel: 'ztds.ai/soc2',
    accent: '#38bdf8',
    accentSecondary: '#10b981',
    title: 'Trust Center & Security Controls',
    subtitle: 'Continuous Control Mapping for AICPA SOC 2 Trust Services Criteria (CC6/CC7) and ISO/IEC 27001 With Verifiable Cryptographic Evidence.',
    metrics: [
      { value: 'CC6 / CC7', label: 'SOC 2 Control Map' },
      { value: 'ISO 27001', label: 'Annex A Alignment' },
      { value: 'SHA-256', label: 'Tamper-Evident Logs' }
    ],
    diagramTitle: 'CONTINUOUS CONTROL EVIDENCE // TRUST CENTER',
    diagramRows: [
      { badge: 'CC6.1', code: 'Logical Access & Local Key Isolation', status: 'IN-RAM ONLY', statusColor: '#10b981' },
      { badge: 'CC6.6', code: 'Outbound Network Boundary Controls', status: '0.00 B RAW', statusColor: '#10b981' },
      { badge: 'CC6.7', code: 'Data Transmission Integrity Protection', status: 'TOKENIZED', statusColor: '#38bdf8' },
      { badge: 'CC7.2', code: 'Anomaly & CI/CD Egress Monitoring', status: 'CLI GATE', statusColor: '#a78bfa' },
      { badge: 'EXPORT', code: 'Machine-Readable Evidence Artifacts', status: 'AUDITOR READY', statusColor: '#10b981' }
    ]
  },
  {
    filename: 'og-evidentiary-sovereignty.png',
    kicker: 'FORENSIC ARCHITECTURE · FRE 902 & BSA ALIGNED',
    routeLabel: 'ztds.ai/evidentiary-sovereignty',
    accent: '#a78bfa',
    accentSecondary: '#38bdf8',
    title: 'Evidentiary Sovereignty & Custody',
    subtitle: 'Cryptographic Chain-of-Custody Specification for Crypto Investigations, Blockchain Forensics & AI-Assisted Legal Workflows Under FRE 902.',
    metrics: [
      { value: 'FRE 902', label: 'Self-Authentication Aid' },
      { value: 'BSA / AML', label: 'Investigation Scope' },
      { value: 'RFC 8785', label: 'Canonical Hash Chain' }
    ],
    diagramTitle: 'FORENSIC CHAIN OF CUSTODY // ATTESTATION',
    diagramRows: [
      { badge: 'INGEST', code: 'Local Evidence Intake in Volatile RAM', status: 'AIR-GAPPED', statusColor: '#10b981' },
      { badge: 'MASK', code: 'Subject & Wallet Identifier Surrogates', status: 'REVERSIBLE', statusColor: '#38bdf8' },
      { badge: 'HASH', code: 'SHA-256 Digest Over Canonical Payload', status: 'IMMUTABLE', statusColor: '#10b981' },
      { badge: 'SIGN', code: 'Ed25519 + ML-DSA-87 Receipt Signing', status: 'TAMPER-PROOF', statusColor: '#a78bfa' },
      { badge: 'COURT', code: 'FRE 902(13)/(14) & FRE 502(b) Support', status: 'VERIFIABLE', statusColor: '#10b981' }
    ]
  },
  {
    filename: 'og-certification.png',
    kicker: 'CONFORMITY AUTHORITY · RFC V1.0 TESTING',
    routeLabel: 'ztds.ai/certification',
    accent: '#10b981',
    accentSecondary: '#a78bfa',
    title: 'Standardization & Certification Lab',
    subtitle: 'Vendor-Neutral Conformity Assessment Authority Testing AI Tools Against All Four ZTDS RFC v1.0 Invariants Before Issuing Trust Marks.',
    metrics: [
      { value: '4 Gates', label: 'Normative Invariant QA' },
      { value: 'Ed25519', label: 'Signed Conformance Seal' },
      { value: 'Public', label: 'Revocable Trust Ledger' }
    ],
    diagramTitle: 'CONFORMITY ASSESSMENT LIFECYCLE // ZTDS',
    diagramRows: [
      { badge: 'TEST-1', code: 'Airplane Mode Zero-Egress Verification', status: 'MANDATORY', statusColor: '#10b981' },
      { badge: 'TEST-2', code: 'Deterministic Surrogate Roundtrip QA', status: 'CONFORMANCE', statusColor: '#10b981' },
      { badge: 'TEST-3', code: 'Volatile RAM Scope & Disk Absence', status: 'VERIFIED', statusColor: '#38bdf8' },
      { badge: 'TEST-4', code: 'Subprocessor & Telemetry Elimination', status: 'ZERO CHAIN', statusColor: '#a78bfa' },
      { badge: 'ISSUE', code: 'ZTDS Verified™ Certificate + SVG Seal', status: 'SIGNED', statusColor: '#10b981' }
    ]
  },
  {
    filename: 'og-case-studies.png',
    kicker: 'FIELD REPORTS · PRODUCTION AI EVALUATIONS',
    routeLabel: 'ztds.ai/case-studies',
    accent: '#10b981',
    accentSecondary: '#38bdf8',
    title: 'ZTDS Case Studies & Field Reports',
    subtitle: 'Verified Production Evaluations of Client-Side Zero-Trust Data Sanitization Across Voice Telephony, Legal RAG & Enterprise Engineering.',
    metrics: [
      { value: 'Real Only', label: 'No Synthetic Cases' },
      { value: '0.00 B', label: 'Raw PII Exposure' },
      { value: 'Verified', label: 'Signed Field Receipts' }
    ],
    diagramTitle: 'DOCUMENTED PRODUCTION DEPLOYMENTS // 2027',
    diagramRows: [
      { badge: 'VOICE', code: 'LearningCenterUsa.net · PSTN Voice AI', status: 'VERIFIED', statusColor: '#10b981' },
      { badge: 'REF', code: 'PrivacyScrubber · Web, SDK & MCP', status: 'PIONEER', statusColor: '#10b981' },
      { badge: 'LAB', code: 'BrandMeWeb · Agency & GEO Pipelines', status: 'FOUNDING', statusColor: '#38bdf8' },
      { badge: 'AUDIT', code: 'Independent CLI & Airplane Mode Proof', status: 'SIGNED', statusColor: '#a78bfa' },
      { badge: 'APPLY', code: 'Submit Your Production Field Report', status: 'OPEN TRACK', statusColor: '#10b981' }
    ]
  },
  {
    filename: 'og-companies.png',
    kicker: 'CORPORATE ADOPTERS · ENTERPRISE DIRECTORY',
    routeLabel: 'ztds.ai/companies',
    accent: '#38bdf8',
    accentSecondary: '#10b981',
    title: 'Corporate Adopters & Founding Members',
    subtitle: 'Verified Enterprises & Engineering Studios Enforcing Client-Side In-RAM PII Sanitization Across Production AI, Voice & RAG Workflows.',
    metrics: [
      { value: 'Ed25519', label: 'Attested Member Seals' },
      { value: 'Zero-DPA', label: 'Client-RAM Boundary' },
      { value: 'Open List', label: 'GitOps Verified Index' }
    ],
    diagramTitle: 'VERIFIED CORPORATE MEMBERS // /COMPANIES',
    diagramRows: [
      { badge: 'FOUNDER', code: 'BrandMeWeb Digital Engineering Studio', status: 'VERIFIED', statusColor: '#38bdf8' },
      { badge: 'PIONEER', code: 'PrivacyScrubber Commercial Engine', status: 'CERTIFIED', statusColor: '#10b981' },
      { badge: 'ADOPTER', code: 'LearningCenterUsa.net Voice AI', status: 'VERIFIED', statusColor: '#10b981' },
      { badge: 'SEAL', code: 'Signed Conformance Certificate (.cert)', status: 'PUBLIC KEY', statusColor: '#a78bfa' },
      { badge: 'JOIN', code: 'Register Corporate Adoption at /apply', status: 'OPEN TRACK', statusColor: '#10b981' }
    ]
  }
];

function buildCardHtml(card) {
  const metricsHtml = card.metrics
    .map(
      (m) => `
      <div class="metric-card">
        <div class="metric-val">${m.value}</div>
        <div class="metric-lbl">${m.label}</div>
      </div>`
    )
    .join('');

  const rowsHtml = card.diagramRows
    .map(
      (r) => `
      <div class="diag-row">
        <span class="diag-badge">${r.badge}</span>
        <span class="diag-code">${r.code}</span>
        <span class="diag-status" style="color:${r.statusColor};border-color:${r.statusColor}44;background:${r.statusColor}14">${r.status}</span>
      </div>`
    )
    .join('');

  return `<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="utf-8">
<style>
  * { box-sizing: border-box; margin: 0; padding: 0; }
  html, body {
    width: 1200px;
    height: 630px;
    overflow: hidden;
    background: #070b12;
    color: #f8fafc;
    font-family: -apple-system, BlinkMacSystemFont, 'Inter', 'Segoe UI', Roboto, Helvetica, Arial, sans-serif;
    -webkit-font-smoothing: antialiased;
  }
  .canvas {
    position: relative;
    width: 1200px;
    height: 630px;
    background:
      radial-gradient(circle at 14% 18%, ${card.accent}22 0%, transparent 42%),
      radial-gradient(circle at 86% 78%, ${card.accentSecondary}1c 0%, transparent 45%),
      linear-gradient(180deg, #070b12 0%, #0b111e 60%, #070b12 100%);
    display: flex;
    flex-direction: column;
    justify-content: space-between;
    padding: 38px 48px 32px 48px;
    border: 1px solid rgba(148, 163, 184, 0.18);
  }
  /* Subtle technical blueprint grid */
  .grid-overlay {
    position: absolute;
    inset: 0;
    background-image:
      linear-gradient(to right, rgba(148, 163, 184, 0.045) 1px, transparent 1px),
      linear-gradient(to bottom, rgba(148, 163, 184, 0.045) 1px, transparent 1px);
    background-size: 40px 40px;
    pointer-events: none;
    z-index: 0;
  }
  .top-accent-line {
    position: absolute;
    top: 0;
    left: 0;
    right: 0;
    height: 4px;
    background: linear-gradient(90deg, ${card.accent} 0%, ${card.accentSecondary} 55%, #10b981 100%);
    z-index: 2;
  }
  /* Header Bar */
  .header {
    position: relative;
    z-index: 1;
    display: flex;
    align-items: center;
    justify-content: space-between;
    padding-bottom: 20px;
    border-bottom: 1px solid rgba(148, 163, 184, 0.14);
  }
  .brand {
    display: flex;
    align-items: center;
    gap: 14px;
  }
  .shield-box {
    width: 38px;
    height: 38px;
    border-radius: 9px;
    background: rgba(16, 185, 129, 0.12);
    border: 1px solid rgba(16, 185, 129, 0.45);
    display: flex;
    align-items: center;
    justify-content: center;
  }
  .brand-name {
    font-size: 21px;
    font-weight: 800;
    letter-spacing: -0.02em;
    color: #ffffff;
  }
  .brand-name span {
    color: #10b981;
  }
  .brand-sep {
    color: rgba(148, 163, 184, 0.35);
    font-weight: 400;
    margin: 0 4px;
  }
  .kicker-pill {
    font-family: 'SF Mono', 'JetBrains Mono', Menlo, Monaco, Consolas, monospace;
    font-size: 11.5px;
    font-weight: 600;
    letter-spacing: 0.06em;
    color: #cbd5e1;
    background: rgba(15, 23, 42, 0.85);
    border: 1px solid rgba(148, 163, 184, 0.25);
    padding: 6px 12px;
    border-radius: 6px;
  }
  .spec-coord {
    font-family: 'SF Mono', 'JetBrains Mono', Menlo, Monaco, Consolas, monospace;
    font-size: 11.5px;
    font-weight: 600;
    color: #10b981;
    background: rgba(16, 185, 129, 0.1);
    border: 1px solid rgba(16, 185, 129, 0.35);
    padding: 6px 12px;
    border-radius: 6px;
    letter-spacing: 0.05em;
  }

  /* Main Split Body */
  .main {
    position: relative;
    z-index: 1;
    display: grid;
    grid-template-columns: 1.15fr 0.95fr;
    gap: 34px;
    align-items: center;
    margin: auto 0;
  }
  .left-col {
    display: flex;
    flex-direction: column;
    gap: 18px;
  }
  .title {
    font-size: 44px;
    line-height: 1.08;
    font-weight: 800;
    letter-spacing: -0.03em;
    color: #ffffff;
  }
  .subtitle {
    font-size: 17px;
    line-height: 1.48;
    font-weight: 400;
    color: #94a3b8;
    max-width: 600px;
  }
  .metrics-row {
    display: grid;
    grid-template-columns: repeat(3, 1fr);
    gap: 12px;
    margin-top: 6px;
  }
  .metric-card {
    background: rgba(15, 23, 42, 0.82);
    border: 1px solid rgba(148, 163, 184, 0.18);
    border-left: 3px solid ${card.accent};
    border-radius: 8px;
    padding: 12px 14px;
  }
  .metric-val {
    font-family: 'SF Mono', 'JetBrains Mono', Menlo, Monaco, Consolas, monospace;
    font-size: 20px;
    font-weight: 800;
    color: #ffffff;
    letter-spacing: -0.02em;
  }
  .metric-lbl {
    font-size: 11.5px;
    font-weight: 500;
    color: #94a3b8;
    margin-top: 3px;
  }

  /* Right Column Technical Schematic */
  .right-col {
    background: rgba(11, 17, 30, 0.92);
    border: 1px solid rgba(148, 163, 184, 0.22);
    border-radius: 12px;
    padding: 18px 20px;
    box-shadow: 0 20px 45px rgba(0, 0, 0, 0.55);
  }
  .diag-header {
    display: flex;
    align-items: center;
    justify-content: space-between;
    padding-bottom: 12px;
    margin-bottom: 12px;
    border-bottom: 1px solid rgba(148, 163, 184, 0.15);
  }
  .diag-dots {
    display: flex;
    gap: 6px;
  }
  .diag-dot {
    width: 8px;
    height: 8px;
    border-radius: 50%;
    background: rgba(148, 163, 184, 0.35);
  }
  .diag-dot.active {
    background: #10b981;
  }
  .diag-title {
    font-family: 'SF Mono', 'JetBrains Mono', Menlo, Monaco, Consolas, monospace;
    font-size: 10.5px;
    font-weight: 700;
    letter-spacing: 0.06em;
    color: #94a3b8;
  }
  .diag-rows {
    display: flex;
    flex-direction: column;
    gap: 9px;
  }
  .diag-row {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 10px;
    background: rgba(15, 23, 42, 0.9);
    border: 1px solid rgba(148, 163, 184, 0.14);
    border-radius: 7px;
    padding: 9px 11px;
    font-family: 'SF Mono', 'JetBrains Mono', Menlo, Monaco, Consolas, monospace;
  }
  .diag-badge {
    font-size: 10px;
    font-weight: 700;
    color: #e2e8f0;
    background: rgba(51, 65, 85, 0.65);
    padding: 3px 7px;
    border-radius: 4px;
    min-width: 54px;
    text-align: center;
  }
  .diag-code {
    font-size: 11.5px;
    color: #cbd5e1;
    flex: 1;
    white-space: nowrap;
    overflow: hidden;
    text-overflow: ellipsis;
  }
  .diag-status {
    font-size: 10px;
    font-weight: 700;
    padding: 3px 8px;
    border-radius: 4px;
    border: 1px solid transparent;
    letter-spacing: 0.04em;
    white-space: nowrap;
  }

  /* Footer Bar with Author Portrait */
  .footer {
    position: relative;
    z-index: 1;
    display: flex;
    align-items: center;
    justify-content: space-between;
    padding-top: 18px;
    border-top: 1px solid rgba(148, 163, 184, 0.14);
  }
  .author-block {
    display: flex;
    align-items: center;
    gap: 12px;
  }
  .author-avatar {
    width: 40px;
    height: 40px;
    border-radius: 50%;
    object-fit: cover;
    border: 2px solid #10b981;
  }
  .author-meta {
    display: flex;
    flex-direction: column;
    gap: 2px;
  }
  .author-name {
    font-size: 14px;
    font-weight: 700;
    color: #f8fafc;
  }
  .author-role {
    font-size: 12px;
    color: #94a3b8;
  }
  .footer-right {
    display: flex;
    align-items: center;
    gap: 14px;
  }
  .route-tag {
    font-family: 'SF Mono', 'JetBrains Mono', Menlo, Monaco, Consolas, monospace;
    font-size: 13px;
    font-weight: 700;
    color: #f8fafc;
    background: rgba(30, 41, 59, 0.85);
    border: 1px solid rgba(148, 163, 184, 0.25);
    padding: 6px 14px;
    border-radius: 6px;
  }
  .consortium-tag {
    font-family: 'SF Mono', 'JetBrains Mono', Menlo, Monaco, Consolas, monospace;
    font-size: 11px;
    color: #64748b;
    letter-spacing: 0.05em;
  }
</style>
</head>
<body>
  <div class="canvas">
    <div class="top-accent-line"></div>
    <div class="grid-overlay"></div>

    <div class="header">
      <div class="brand">
        <div class="shield-box">
          <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="#10b981" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round">
            <path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"/>
            <path d="m9 12 2 2 4-4"/>
          </svg>
        </div>
        <div class="brand-name">ZTDS<span>.ai</span></div>
        <span class="brand-sep">//</span>
        <div class="kicker-pill">${card.kicker}</div>
      </div>
      <div class="spec-coord">SPEC REV 1.0 · VERIFIED</div>
    </div>

    <div class="main">
      <div class="left-col">
        <h1 class="title">${card.title}</h1>
        <p class="subtitle">${card.subtitle}</p>
        <div class="metrics-row">
          ${metricsHtml}
        </div>
      </div>

      <div class="right-col">
        <div class="diag-header">
          <div class="diag-dots">
            <div class="diag-dot active"></div>
            <div class="diag-dot"></div>
            <div class="diag-dot"></div>
          </div>
          <div class="diag-title">${card.diagramTitle}</div>
        </div>
        <div class="diag-rows">
          ${rowsHtml}
        </div>
      </div>
    </div>

    <div class="footer">
      <div class="author-block">
        ${portraitBase64 ? `<img class="author-avatar" src="${portraitBase64}" alt="Ilya Sibiryakov" />` : ''}
        <div class="author-meta">
          <div class="author-name">Ilya Sibiryakov · Chief Architect &amp; Lead Author</div>
          <div class="author-role">IETF draft-sibiryakov-ztds-protocol · ORCID 0009-0002-0642-5985</div>
        </div>
      </div>
      <div class="footer-right">
        <div class="consortium-tag">ZERO-TRUST DATA SANITIZATION STANDARD</div>
        <div class="route-tag">${card.routeLabel}</div>
      </div>
    </div>
  </div>
</body>
</html>`;
}

function resolveOgImageForFile(relPath) {
  const p = relPath.replace(/\\/g, '/');
  if (p.startsWith('standard/')) return 'https://ztds.ai/assets/img/og/og-standard.png';
  if (p.startsWith('ietf/')) return 'https://ztds.ai/assets/img/og/og-ietf.png';
  if (p.startsWith('whitepaper/')) return 'https://ztds.ai/assets/img/og/og-whitepaper.png';
  if (p.startsWith('verify/')) return 'https://ztds.ai/assets/img/og/og-verify.png';
  if (p.startsWith('sdk/')) return 'https://ztds.ai/assets/img/og/og-sdk.png';
  if (p.startsWith('ciso/')) {
    return 'https://ztds.ai/assets/img/og/og-ciso.png';
  }
  if (p === 'frameworks/index.html') return 'https://ztds.ai/assets/img/og/og-frameworks.png';
  const fwMatch = p.match(/^frameworks\/([^/]+)\/index\.html$/);
  if (fwMatch) {
    const fwCandidate = path.join(ROOT, 'assets', 'img', 'og', `og-framework-${fwMatch[1]}.png`);
    if (fs.existsSync(fwCandidate)) {
      return `https://ztds.ai/assets/img/og/og-framework-${fwMatch[1]}.png`;
    }
    return 'https://ztds.ai/assets/img/og/og-frameworks.png';
  }
  if (p.startsWith('frameworks/')) return 'https://ztds.ai/assets/img/og/og-frameworks.png';
  if (p.startsWith('blueprints/')) return 'https://ztds.ai/assets/img/og/og-blueprints.png';
  const incMatch = p.match(/^incidents\/([^/]+)\/index\.html$/);
  if (incMatch) {
    const candidate = path.join(ROOT, 'assets', 'img', 'og', `og-incident-${incMatch[1]}.png`);
    if (fs.existsSync(candidate)) {
      return `https://ztds.ai/assets/img/og/og-incident-${incMatch[1]}.png`;
    }
  }
  if (p.startsWith('incidents/')) return 'https://ztds.ai/assets/img/og/og-incidents.png';
  if (p.startsWith('compliance/') || p.includes('docs/legal/')) {
    return 'https://ztds.ai/assets/img/og/og-compliance.png';
  }
  if (p.startsWith('benchmarks/')) return 'https://ztds.ai/assets/img/og/og-benchmarks.png';
  if (p.startsWith('mcp/')) return 'https://ztds.ai/assets/img/og/og-mcp.png';
  if (p.startsWith('scanner/')) return 'https://ztds.ai/assets/img/og/og-scanner.png';
  if (p.startsWith('inspector/')) return 'https://ztds.ai/assets/img/og/og-inspector.png';
  if (p.startsWith('governance/')) return 'https://ztds.ai/assets/img/og/og-governance.png';
  if (p.startsWith('security/')) return 'https://ztds.ai/assets/img/og/og-security.png';
  if (p.startsWith('privacy/')) return 'https://ztds.ai/assets/img/og/og-privacy.png';
  if (p.startsWith('terms/')) return 'https://ztds.ai/assets/img/og/og-terms.png';
  if (p.startsWith('accessibility/')) return 'https://ztds.ai/assets/img/og/og-accessibility.png';
  if (p.startsWith('apply/')) return 'https://ztds.ai/assets/img/og/og-apply.png';
  if (p.startsWith('badge/')) return 'https://ztds.ai/assets/img/og/og-badge.png';
  if (p === 'docs/index.html') return 'https://ztds.ai/assets/img/og/og-docs.png';
  if (p.startsWith('agency/')) return 'https://ztds.ai/assets/img/og/og-agency.png';
  if (p.startsWith('roi/')) return 'https://ztds.ai/assets/img/og/og-roi.png';
  if (p.startsWith('soc2/')) return 'https://ztds.ai/assets/img/og/og-soc2.png';
  if (p.startsWith('evidentiary-sovereignty/')) return 'https://ztds.ai/assets/img/og/og-evidentiary-sovereignty.png';
  if (p.startsWith('certification/')) return 'https://ztds.ai/assets/img/og/og-certification.png';
  if (p.startsWith('case-studies/')) return 'https://ztds.ai/assets/img/og/og-case-studies.png';
  if (p.startsWith('companies/')) return 'https://ztds.ai/assets/img/og/og-companies.png';
  if (p.startsWith('registry/')) return 'https://ztds.ai/assets/img/og/og-registry.png';
  if (p.startsWith('fellows/')) return 'https://ztds.ai/assets/img/og/og-fellows.png';
  return 'https://ztds.ai/assets/img/og/og-default.png';
}

function generateWebpCompanions(pngPaths) {
  const targets = (pngPaths && pngPaths.length)
    ? pngPaths
    : fs.readdirSync(OUT_DIRS[0]).filter(f => f.endsWith('.png')).map(f => path.join(OUT_DIRS[0], f));

  if (targets.length === 0) return 0;

  const pyScript = [
    'import os, sys, shutil',
    'from PIL import Image',
    'pub_dir = sys.argv[1]',
    'count = 0',
    'for p in sys.argv[2:]:',
    '    if not p.endswith(".png") or not os.path.exists(p): continue',
    '    webp_path = p[:-4] + ".webp"',
    '    with Image.open(p) as im:',
    '        im.convert("RGB").save(webp_path, "WEBP", quality=88, method=6)',
    '    shutil.copy2(webp_path, os.path.join(pub_dir, os.path.basename(webp_path)))',
    '    count += 1',
    'print(count)'
  ].join('\n');

  const out = execFileSync('python3', ['-c', pyScript, OUT_DIRS[1], ...targets], { encoding: 'utf8' }).trim();
  const converted = parseInt(out, 10) || targets.length;
  console.log(`[OG Generator] Generated & mirrored ${converted} WebP companion images.`);
  return converted;
}

function decodeHtmlEntities(str) {
  return String(str || '')
    .replace(/&amp;/g, '&')
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'")
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&mdash;/g, '—')
    .replace(/&ndash;/g, '–')
    .replace(/&trade;/g, '™');
}

function syncHtmlOgMeta() {
  const { execSync } = require('child_process');
  const files = execSync('git ls-files "*.html"', { cwd: ROOT, encoding: 'utf8' })
    .trim()
    .split('\n')
    .filter((f) => f && f !== 'public/logo-foundry.html' && !f.startsWith('docs/legal/internal/'));

  let updatedCount = 0;

  for (const relPath of files) {
    const absPath = path.join(ROOT, relPath);
    const orig = fs.readFileSync(absPath, 'utf8');
    let html = orig;
    const ogUrl = resolveOgImageForFile(relPath);
    const is404 = relPath === '404.html' || relPath.endsWith('/404.html');
    const NOINDEX_ROUTES = new Set([
      'deck/index.html',
      'ietf/draft-sibiryakov-ztds-protocol-01/index.html',
      'ietf/draft-sibiryakov-ztds-protocol-01.html',
      'docs/legal/order-form/index.html',
      'docs/legal/order-form.html'
    ]);
    const desiredRobots = (is404 || NOINDEX_ROUTES.has(relPath))
      ? 'noindex, follow'
      : 'index, follow, max-image-preview:large, max-snippet:-1, max-video-preview:-1';

    // 1. Ensure <meta name="robots"> is present and standardized
    if (/<meta[^>]+name=["']robots["'][^>]*>/i.test(html)) {
      html = html.replace(
        /^[ \t]*<meta[^>]+name=["']robots["'][^>]*>/im,
        `  <meta name="robots" content="${desiredRobots}">`
      );
    } else if (/<link[^>]+rel=["']canonical["'][^>]*>/i.test(html)) {
      html = html.replace(
        /(^[ \t]*<link[^>]+rel=["']canonical["'][^>]*>)/im,
        `$1\n  <meta name="robots" content="${desiredRobots}">`
      );
    }

    // 2. Ensure <meta name="theme-color"> is present (do not overwrite existing light #f8fafc)
    if (!/<meta[^>]+name=["']theme-color["'][^>]*>/i.test(html)) {
      html = html.replace(
        /(^[ \t]*<meta name="robots"[^>]*>)/im,
        `$1\n  <meta name="theme-color" content="#f8fafc">`
      );
    }

    // 3. Ensure raster favicon-48.png and apple-touch-icon.png exist if /favicon.svg is present
    if (/<link[^>]+href=["']\/favicon\.svg["'][^>]*>/i.test(html) && !/favicon-48\.png/i.test(html)) {
      html = html.replace(
        /^[ \t]*<link[^>]+href=["']\/favicon\.svg["'][^>]*>/im,
        [
          `  <link rel="icon" type="image/svg+xml" href="/favicon.svg">`,
          `  <link rel="icon" type="image/png" sizes="48x48" href="/assets/img/favicon-48.png">`,
          `  <link rel="apple-touch-icon" sizes="180x180" href="/assets/img/apple-touch-icon.png">`
        ].join('\n')
      );
    }

    // 4. Replace SVG Organization.logo in JSON-LD with 512x512 raster ImageObject
    html = html.replace(
      /(^[ \t]*)"logo":\s*"https:\/\/ztds\.ai\/favicon\.svg"/gm,
      (_, indent) =>
        `${indent}"logo": {\n${indent}  "@type": "ImageObject",\n${indent}  "url": "https://ztds.ai/assets/img/logo-512.png",\n${indent}  "width": 512,\n${indent}  "height": 512\n${indent}}`
    );

    // 5. Remove existing og:image:type, og:image:width, og:image:height to avoid duplicates
    html = html.replace(/^[ \t]*<meta[^>]+property=["']og:image:(type|width|height)["'][^>]*>\r?\n?/gim, '');

    const ogBlock = [
      `  <meta property="og:image" content="${ogUrl}">`,
      `  <meta property="og:image:type" content="image/png">`,
      `  <meta property="og:image:width" content="1200">`,
      `  <meta property="og:image:height" content="630">`
    ].join('\n');

    if (/<meta[^>]+property=["']og:image["'][^>]*>/i.test(html)) {
      html = html.replace(/^[ \t]*<meta[^>]+property=["']og:image["'][^>]*>/im, ogBlock);
    } else if (/<meta[^>]+property=["']og:description["'][^>]*>/i.test(html)) {
      html = html.replace(
        /(^[ \t]*<meta[^>]+property=["']og:description["'][^>]*>)/im,
        `$1\n${ogBlock}`
      );
    }

    // 6. Ensure twitter:image is present and updated
    if (/<meta[^>]+name=["']twitter:image["'][^>]*>/i.test(html)) {
      html = html.replace(
        /^[ \t]*<meta[^>]+name=["']twitter:image["'][^>]*>/im,
        `  <meta name="twitter:image" content="${ogUrl}">`
      );
    } else {
      const hasTwitterCard = /<meta[^>]+name=["']twitter:card["'][^>]*>/i.test(html);
      const twInsert = hasTwitterCard
        ? `  <meta name="twitter:image" content="${ogUrl}">`
        : `  <meta name="twitter:card" content="summary_large_image">\n  <meta name="twitter:image" content="${ogUrl}">`;
      html = html.replace(
        /(<meta property="og:image:height" content="630">)/i,
        `$1\n${twInsert}`
      );
    }

    // 7. Synchronize JSON-LD primaryImageOfPage (enriched ImageObject) and Article.image
    const ogAltMatch = html.match(/<meta[^>]+property=["']og:image:alt["'][^>]*content=["']([^"']+)["']/i);
    const titleMatch = html.match(/<title>([^<]+)<\/title>/i);
    const pageOgAlt = decodeHtmlEntities(ogAltMatch ? ogAltMatch[1] : (titleMatch ? titleMatch[1] : 'ZTDS.ai Zero-Trust Data Sanitization'));

    html = html.replace(
      /(<script\b[^>]*type=["']application\/ld\+json["'][^>]*>)([\s\S]*?)(<\/script>)/gi,
      (full, openTag, rawJson, closeTag) => {
        let parsed;
        try {
          parsed = JSON.parse(rawJson);
        } catch (_) {
          return full;
        }
        const nodes = parsed['@graph'] || [parsed];
        let changed = false;
        const enrichedImageObj = {
          '@type': 'ImageObject',
          url: ogUrl,
          contentUrl: ogUrl,
          encodingFormat: 'image/png',
          width: 1200,
          height: 630,
          caption: pageOgAlt,
          representativeOfPage: true,
          license: 'https://creativecommons.org/licenses/by/4.0/',
          acquireLicensePage: 'https://ztds.ai/terms/',
          copyrightNotice: '© 2027 ZTDS AI Consortium (ztds.ai). Licensed under CC BY 4.0.',
          creator: {
            '@type': 'Organization',
            name: 'ZTDS AI Consortium',
            url: 'https://ztds.ai'
          },
          creditText: 'ZTDS AI Consortium (https://ztds.ai)'
        };

        for (const node of nodes) {
          const types = Array.isArray(node['@type']) ? node['@type'] : [node['@type']];
          if (node.primaryImageOfPage) {
            node.primaryImageOfPage = Object.assign({}, enrichedImageObj);
            changed = true;
          }
          if (types.some((t) => ['Article', 'TechArticle', 'ScholarlyArticle'].includes(t))) {
            if (typeof node.image === 'string' || !node.image) {
              if (node.image !== ogUrl) {
                node.image = ogUrl;
                changed = true;
              }
            } else if (node.image && typeof node.image === 'object' && node.image['@type'] === 'ImageObject') {
              node.image = Object.assign({}, enrichedImageObj);
              changed = true;
            }
          }
        }
        if (!changed) return full;
        const indentMatch = rawJson.match(/\n([ \t]+)"@context"/);
        const baseIndent = indentMatch ? indentMatch[1] : '  ';
        const formatted = JSON.stringify(parsed, null, 2)
          .split('\n')
          .map((line) => (baseIndent ? baseIndent + line : line))
          .join('\n');
        return `${openTag}\n${formatted}\n  ${closeTag}`;
      }
    );

    if (html !== orig) {
      fs.writeFileSync(absPath, html, 'utf8');
      updatedCount++;
    }
  }

  console.log(`[OG Generator] Synchronized OG, robots, raster icons & JSON-LD ImageObjects across ${updatedCount} HTML files.`);
}

function main() {
  const syncOnly = process.argv.includes('--sync-only');
  if (!syncOnly) {
    const chromeBin = findChrome();
    for (const dir of OUT_DIRS) {
      fs.mkdirSync(dir, { recursive: true });
    }

    const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'ztds-og-'));
    const renderedPngs = [];

    try {
      for (const card of CARDS) {
        const htmlPath = path.join(tmpDir, `${card.filename}.html`);
        const outPrimary = path.join(OUT_DIRS[0], card.filename);
        const outPublic = path.join(OUT_DIRS[1], card.filename);

        fs.writeFileSync(htmlPath, buildCardHtml(card), 'utf8');

        execFileSync(
          chromeBin,
          [
            '--headless=new',
            '--disable-gpu',
            '--hide-scrollbars',
            '--force-device-scale-factor=1',
            '--window-size=1200,630',
            `--screenshot=${outPrimary}`,
            `file://${htmlPath}`
          ],
          { stdio: 'ignore' }
        );

        fs.copyFileSync(outPrimary, outPublic);
        renderedPngs.push(outPrimary);

        if (card.alsoRootOg) {
          fs.copyFileSync(outPrimary, path.join(ROOT, 'og-image.png'));
          fs.copyFileSync(outPrimary, path.join(ROOT, 'public', 'og-image.png'));
        }

        const stat = fs.statSync(outPrimary);
        console.log(`[OG Generator] Rendered ${card.filename} (${(stat.size / 1024).toFixed(1)} KB)`);
      }
    } finally {
      fs.rmSync(tmpDir, { recursive: true, force: true });
    }

    generateWebpCompanions();
  }

  syncHtmlOgMeta();
}

if (require.main === module) {
  main();
}

module.exports = { buildCardHtml, findChrome, resolveOgImageForFile, generateWebpCompanions };

