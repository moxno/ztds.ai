# ZTDS Technical Note: Pre-Transit Data Elimination for Post-AI Cryptanalysis & Harvest Now, Decrypt Later (HNDL) Defense-in-Depth

> **Document ID**: ZTDS-TN-2026-PQC-01 | **Date**: December 3, 2026 | **Status**: Informative Addendum to ZTDS RFC v1.0
> **Author**: Ilya Sibiryakov (Chief Architect & Lead Author, ZTDS AI Consortium)
> **License**: Creative Commons Attribution 4.0 International (CC BY 4.0)
> **Statutory Notice**: U.S. & International Patents Pending (Paris Convention Art. 4 & 35 U.S.C. § 119 Priority)

---

## 1. Regulatory & Threat Context (December 2, 2026 Advisories)

On December 2, 2026, the U.S. National Security Agency (NSA), Cybersecurity and Infrastructure Security Agency (CISA), and Office of the National Cyber Director (ONCD) issued urgent migration guidance (*"Immediate Actions to Push Toward Post-Quantum"*), aligned with Executive Order 14412 (June 22, 2026) and the Commercial National Security Algorithm Suite 2.0 (CNSA 2.0). Simultaneously, Amazon, Anthropic, Apple, Cloudflare, Google, Microsoft, OpenAI, and Oracle issued a joint statement endorsing accelerated migration to NIST Post-Quantum Cryptography (PQC) standards—specifically **ML-KEM (FIPS 203)** and **ML-DSA (FIPS 204)**.

Three verified technical facts frame this advisory:

1. **No Immediate Collapse of Deployed Web Encryption**: The joint NSA/CISA/ONCD statement explicitly confirmed that recent AI-assisted mathematical disclosures do not present an immediate, widespread failure of live internet cryptography.
2. **Accelerated Pressure on Classical Asymmetric Primitives**: Classical 256-bit elliptic curves (P-256, secp256k1, Curve25519/Ed25519) and RSA key exchange face compressed migration timelines under CNSA 2.0, while symmetric encryption (AES-256) and cryptographic hashes (SHA-256 / SHA-384) remain approved under CNSA 2.0.
3. **Harvest Now, Decrypt Later (HNDL) on AI Traffic**: Adversaries capture and archive encrypted network sessions today to decrypt payloads retroactively once cryptanalytic or quantum capabilities mature. Enterprise LLM prompts containing source code, personal data, clinical notes, and trade secrets carry confidentiality lifespans exceeding classical key lifetimes.
4. **EU Coordinated PQC Roadmap, EU Quantum Act & NIST IR 8547 Convergence**: The EU Coordinated Implementation Roadmap for Post-Quantum Cryptography (alongside the late-2026 EU Quantum Act proposal) sets end-2026 milestones for national cryptographic inventories and pilots, end-2030 transitions for high-risk systems and default quantum-safe software/firmware updates, and a 2035 completion horizon. These milestones align with **NIST IR 8547**, which designates quantum-vulnerable asymmetric algorithms (RSA, ECDSA, ECDH) as deprecated after 2030 and disallowed by 2035.

---

## 2. The Cloud DLP Paradox Under HNDL

Upgrading transport layers from classical ECDHE to hybrid TLS 1.3 (`X25519 + ML-KEM`) protects bytes while crossing a public network link, yet most enterprise AI security architectures still introduce an unnecessary cleartext exposure surface:

- **Cloud DLP & AI Proxy Gateways**: To inspect or mask prompts, cloud DLP proxies require the endpoint to transmit raw cleartext PII, PHI, and credentials across at least one network socket to a third-party inspection server.
- **Residual HNDL & Subprocessor Surface**: Even when transport encryption uses post-quantum key exchange, raw identifiers still traverse the initial network hop, enter third-party proxy memory and telemetry queues, and trigger GDPR Article 28 subprocessor obligations.

---

## 3. ZTDS Pre-Transit Elimination as Orthogonal Defense-in-Depth

**Zero-Trust Data Sanitization (ZTDS RFC v1.0)** does not replace TLS 1.3 or NIST FIPS 203/204 transport cryptography. Instead, it acts as an orthogonal **content-layer control** executed inside local host volatile RAM prior to network serialization:

| Control Dimension | Hybrid PQC Transport (TLS 1.3 + ML-KEM) | Cloud DLP / Proxy Gateway | ZTDS Pre-Transit Local RAM + PQC Transport |
| :--- | :--- | :--- | :--- |
| **Sensitive Cleartext on Wire** | Raw PII/secrets encrypted in transit | Raw PII/secrets sent to proxy over WAN | `0.00 B` raw PII/secrets on wire |
| **HNDL Retroactive Value** | Recorded ciphertext holds original secrets | Recorded initial hop + proxy logs hold secrets | Recorded traffic holds non-sensitive surrogates (`[EMAIL_1]`) |
| **Cryptographic Receipt Resistance** | Depends on transport signature scheme | Vendor log storage | Canonical SHA-256 digests (CNSA 2.0 compliant) |
| **GDPR Art. 28 Sanitization Subprocessor** | Not applicable (transport only) | Required for cloud DLP proxy | Eliminated (local in-situ utility) |

### Key Protocol Guarantees

1. **Architectural HNDL Elimination for Sensitive Identifiers**: An adversary capturing encrypted traffic cannot retroactively recover personal identifiers, payment cards, or API credentials that never exited host volatile memory (`Invariant 1` & `Invariant 3`).
2. **Quantum-Resistant Compliance Receipts (CNSA 2.0)**: Local audit digests use canonical RFC 8785 JSON serialization hashed with SHA-256, preserving long-term integrity without transmitting payload values.
3. **Hybrid Post-Quantum Token & Attestation Agility (`ZTDS-LIC-v2`, `ZTDS-CERT-v2`, and `NAR v1.0`)**: Offline conformance certificates (`lib/certificate-manager.js`), offline license tokens (`lib/license-validator.js`), and air-gapped Network Attestation Receipts ([`https://ztds.ai/schemas/network-attestation/v1.json`](https://ztds.ai/schemas/network-attestation/v1.json)) support dual-signature hybrid verification combining **Ed25519 (RFC 8032) + ML-DSA-87 (NIST FIPS 204 / CNSA 2.0)** with fail-closed validation on both signatures and explicit downgrade rejection.
4. **Automated Cryptographic Inventory (`npx ztds-audit --crypto-inventory`)**: Alongside Invariant 1 secret detection (including exposed classical `RSA`, `EC`, `DSA`, `OpenSSH`, and `PKCS#8` private keys), `ztds-audit` maps classical asymmetric dependencies (`RSA`/`RS256`, `secp256k1`/`P-256`, `Ed25519`/`X25519`, legacy `TLS 1.2`) to guide CNSA 2.0 migration.

---

## 4. Explicit Control Boundaries

ZTDS pre-transit sanitization is a **Technical Safe Harbor and Statutory Risk Minimization measure** (GDPR Article 32; Israel Protection of Privacy Law Amendment 13 Section 17), not legal immunity or a full cryptographic replacement:

- **Transport Still Requires PQC**: Free-text prompt structure and non-PII business logic still travel over the wire and require TLS 1.3 with NIST ML-KEM hybrid key exchange.
- **Hardware Roots of Trust**: Firmware signing, HSMs, and code-signing PKI must still migrate independently to ML-DSA / CNSA 2.0 per NSA timelines.
- **Exposed Keys Must Be Rotated**: Detecting a classical private key or credential in source code requires immediate revocation and rotation in addition to pre-egress blocking.

---

## 5. Verification & Commercial Handoff

- **Open Standard Specification**: [ZTDS RFC v1.0](https://ztds.ai/standard/) | [Framework Mapping](https://ztds.ai/frameworks/post-quantum-hndl-pre-transit-sanitization/)
- **CLI Inventory & Attestation**: Run `npx ztds-audit --dir ./src --crypto-inventory` and inspect conformance tokens via [https://ztds.ai/verify/](https://ztds.ai/verify/).
- **Commercial 30-Profile Implementations**: Air-gapped Enterprise deployments, Developer SDK, and Team workspaces enforcing ZTDS RFC v1.0 are available via [https://privacyscrubber.com/pricing/](https://privacyscrubber.com/pricing/), with architecture governance via [https://brandmeweb.com](https://brandmeweb.com).
