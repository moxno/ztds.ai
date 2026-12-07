# ZTDS.ai — CISO Procurement, Legal Defense & Enterprise Licensing Pack (2026 SSOT)

## 1. Official 1-Page CISO Data Protection & Exemption Memo

**MEMORANDUM**

**TO:** Chief Information Security Officer (CISO), Data Protection Officer (DPO), Enterprise Procurement  
**FROM:** Ilya Sibiryakov, Founder & Chief Architect (BrandMeWeb & PrivacyScrubber)  
**DATE:** 2026-09-16  
**SUBJECT:** Legal Basis for Zero-Trust Data Sanitization (ZTDS) Architecture & Exemption from Data Processor (DPA) Requirements  

---

### Executive Summary
This memorandum establishes the formal technical and regulatory basis under which software adhering to the Zero-Trust Data Sanitization (ZTDS v1.0) specification—including PrivacyScrubber Web, Chrome Extension, and the @privacyscrubber/sdk developer engine—operates as a 100% client-side computational utility. 

Because ZTDS executes de-identification and re-identification strictly within the volatile RAM of the user workstation or private internal host node, **zero bytes of cleartext sensitive data are transmitted to or processed by external vendor servers**. 

Consequently, local ZTDS utilities support **GDPR Article 28 Subprocessor Scope Exclusion (local utility doctrine)**, **HIPAA 45 CFR § 164.514(b) Safe Harbor direct-identifier removal**, and reduced sanitization-vendor onboarding risk (subject to deploying organization legal/DPO review and required cloud AI provider agreements).

---

### Regulatory Defense & Legal Citations

#### 1. European Union GDPR (Regulation 2016/679) — Article 28 Subprocessor Scope Exclusion
- **Statutory Requirement:** Article 28(3) mandates a binding contract (DPA) whenever personal data is processed by a third party on behalf of the controller.
- **ZTDS Architectural Basis:** In a ZTDS architecture, the sanitization software provider maintains zero processing infrastructure, zero data ingress endpoints, and zero storage mechanisms. Cleartext data never leaves the client endpoint. The transformation occurs strictly in local host memory prior to network transmission. Under European Data Protection Board (EDPB) Guidelines 07/2020, the provision of local client software that does not transmit personal data to the vendor does not qualify as processing by a processor.
- **Conclusion:** No sanitization-vendor GDPR Data Processing Agreement (DPA) is triggered for the local utility (controller agreements with downstream external cloud LLM providers remain separate).

#### 2. GDPR Article 17 — Prevention of RAG Vector Poisoning
- **Statutory Requirement:** Article 17 grants data subjects the unconditional Right to Erasure ("Right to be Forgotten").
- **ZTDS Architectural Basis:** When cleartext PII is embedded into high-dimensional vector embeddings, the data cannot be isolated or deleted without costly full vector index rebuilds. By substituting detected direct PII with surrogate tokens ([NAME_1], [SSN_1]) before embedding generation, vector indices avoid direct personal data ingestion, supporting GDPR Art. 17 erasure workflows.

#### 3. United States HIPAA (45 CFR § 164.514) — Safe Harbor Direct-Identifier Removal
- **Statutory Requirement:** 45 CFR § 164.502(e) requires a Business Associate Agreement (BAA) when Protected Health Information (PHI) is disclosed to a vendor.
- **ZTDS Architectural Basis:** Under the Safe Harbor method (45 CFR § 164.514(b)(2)), clinical text stripped of all 18 designated identifiers satisfies the Safe Harbor removal step when the covered entity lacks actual knowledge of residual re-identification risk. Because local sanitization strips the 18 designated identifiers inside client RAM prior to transmission, it provides defense-in-depth technical Safe Harbor support.
- **Conclusion:** The local sanitization utility does not receive PHI on vendor servers; covered entities retain legal responsibility for contextual re-identification review and required cloud endpoint BAAs where applicable.

#### 4. European Union AI Act (Regulation (EU) 2024/1689 & Digital Omnibus Regulation (EU) 2026/1744) — Article 10, Article 50 & Agentic Governance
- **Statutory Requirement:** Article 10 mandates strict data governance, bias prevention, and dataset protection for high-risk AI systems. Under the Digital Omnibus on AI (Regulation (EU) 2026/1744), stand-alone Annex III high-risk AI obligations (including Article 10 data governance and logging) apply from **December 2, 2027** (Annex I embedded regulated products from August 2, 2028), while prohibited practices (February 2025), GPAI duties (August 2025), and **Article 50 transparency** obligations remain active.
- **ZTDS Conformance Basis:** ZTDS acts as a client-side pre-egress boundary for autonomous AI agents and MCP tool loops. Contextual surrogates ensure that cleartext customer records, proprietary source code, and employee identifiers are physically stripped in volatile RAM before model dispatch, supporting Article 10 data minimization and Article 50 traceability without telemetry egress.

#### 5. NIST AI Risk Management Framework (NIST SP 600-1) — Generative AI Profile
- **Statutory Requirement:** NIST SP 600-1 establishes risk management standards for generative AI, designating Risk 12 (Sensitive Data Disclosure) as a critical enterprise vulnerability.
- **ZTDS Conformance Basis:** Fulfills NIST AI RMF core controls GOVERN-1.2, MAP-1.5, and MANAGE-2.4 by enforcing an in-process RAM boundary that eliminates cleartext prompt transmission, prompt injection data exfiltration, and model training set contamination.

#### 6. ISO/IEC 42001:2023 & ISO/IEC 27001:2022 — AI Management Systems (AIMS) & Control A.8.11
- **Statutory Requirement:** ISO/IEC 42001 Annex A.6 (AI Data Lifecycle), A.7 (AI Security), and A.8 (AI Supplier Risk) mandate strict control over third-party foundation model integrations. ISO/IEC 27001 Control A.8.11 mandates presentation-layer data masking.
- **ZTDS Conformance Basis:** Enforces deterministic client-side pseudonymization and reversible re-identification, satisfying ISO/IEC 42001 AIMS controls and eliminating third-party subprocessor risk in commercial LLM integration.

---

## 2. Standard Security Questionnaire Answers (SIG Lite / CAIQ / VSAQ)

| Question / Control Domain | ZTDS Standard Response | Verification Evidence |
| :--- | :--- | :--- |
| **Where is customer prompt data hosted or stored?** | **Nowhere.** Cleartext data and session mappings reside strictly in volatile RAM. No data is written to disk, database, cookies, or cloud storage. | 5-Step Airplane Mode Audit (DevTools Network tab = 0 requests). |
| **What data egresses to vendor servers during sanitization?** | **Exactly 0.00 bytes.** The sanitization engine is completely self-contained in local JavaScript / WebAssembly. | Static code audit; browser network inspection; air-gapped test. |
| **How are session token maps protected?** | Scoped strictly to the active browser tab or memory process. Automatically wiped on tab reload or process exit. | Isolated RAM boundary; zero persistence to localStorage or IndexedDB. |
| **How does collaborative unmasking work across teams?** | Token maps are encrypted client-side using Argon2id (RFC 9106) and XChaCha20-Poly1305 (24-byte CSPRNG nonce). | Cryptographic source audit (RFC 9106 / RFC 8439 compliance). |
| **Does the vendor have access to customer encryption keys?** | **No.** Keys are derived ephemeral passphrases held exclusively by authorized team members. | Zero-knowledge architecture; central relays act as blind conduits. |
| **What third-party sub-processors have access to customer data?** | **None.** Zero sub-processors are involved in data sanitization. | Art. 28 Subprocessor Scope Exclusion; self-contained engine. |
| **How does ZTDS satisfy EU AI Act Phase 2 AI Agent Governance?** | Enforces deterministic pre-egress sanitization across agentic tool loops and MCP servers, preventing unauthorized customer data extraction or unmasked LLM transmission. | Technical Invariants 1–3; SHA-256 verifiable receipts. |
| **How does ZTDS map to NIST AI RMF 600-1 (Generative AI)?** | Directly mitigates Risk 12 (Sensitive Data Disclosure) via RAM-only execution and context-preserving tokenization (GOVERN-1.2, MAP-1.5, MANAGE-2.4). | In-process execution telemetry; 0 byte WAN egress audit. |
| **How is ISO/IEC 42001 (AIMS) and ISO 27001 A.8.11 supported?** | Satisfies Annex A.6 (AI Data Lifecycle), A.7 (AI Security), and A.8 (AI Supplier Risk) by isolating external frontier model providers from cleartext data. | ISO/IEC 42001 cross-mapping matrix; Control A.8.11 presentation-layer masking. |

---

## 3. On-Premise Air-Gapped Enterprise Source Code License Agreement

*Licensing Model:* Custom Enterprise Quote / Annual Subscription (Custom Pricing via Inquiry).  
*Licensor:* Ilya Sibiryakov (Founder & Chief Architect).  

### Core Licensing Terms
1. **Grant of License:** Licensor grants Customer a non-exclusive, non-transferable, perpetual (for the term of the agreement) license to inspect, compile, and execute the ZTDS PII Engine source code strictly within Customer's internal, air-gapped networks, microservices, and private cloud VPCs.
2. **Permitted Use:** Customer may embed the engine into internal backend microservices, RAG pipelines, internal agentic loops, and employee workstations.
3. **Restrictions:** Customer shall not reverse engineer to sell a competing standalone PII sanitization SaaS, sublicense, distribute, or make the source code publicly available.
4. **Air-Gapped Operation:** Customer is authorized to deploy the engine in 100% disconnected, SCIF, or classified environments with zero telemetry or licensing heartbeats required.
5. **Warranty & Support:** Licensor provides annual regulatory regex updates, security patches, and direct architectural advisory.

---

## 4. Enterprise Competitive Architecture Matrix & Cloud DLP Disclaimers

| Competitor Category | Vendor Examples | Architectural Flaw in AI Workflows | ZTDS RFC v1.0 Advantage |
| :--- | :--- | :--- | :--- |
| **Enterprise Cloud Gateways & Hyperscalers** | Microsoft Purview, AWS Macie, Google Cloud DLP | Coarse file-level boundaries or remote API calls adding 250ms–500ms latency per prompt; per-gigabyte cloud bills; destructive redaction breaks reasoning. | In-process volatile RAM execution (<1.2ms); reversible tokenization; zero marginal cloud API costs. |
| **Cloud Data Privacy Vaults** | Skyflow | Mandates double WAN network hops (prompt tokenization + response de-tokenization); creates a centralized third-party cloud vault honeypot and GDPR subprocessor liability. | Client-side in-memory mapping table; zero external network calls; avoids introducing an additional GDPR Article 28 sanitization subprocessor. |
| **Endpoint Lineage DLP** | Cyberhaven | Relies on OS-level kernel drivers to passively log leaks (after the fact) or hard-block AI interactions (paralyzing employee productivity and prompting shadow AI). | Preventive in-memory transformation: deterministically tokenizes sensitive data before socket creation and transparently restores it upon return. |
| **Cloud SaaS Proxies** | Nightfall AI, Netskope | Multi-tenant SaaS requires routing raw cleartext prompts to third-party cloud webhooks; concentrates corporate secrets in external SaaS infrastructure. | Zero external egress (0.00 bytes); 100% disconnected operation in Airplane Mode; zero third-party cloud dependencies. |
| **DSPM & Data Discovery** | BigID, Securiti.ai | Asynchronous scanning designed exclusively for Data at Rest (S3, Snowflake); lacks inline runtime data-plane interceptors for live streaming prompts. | Real-time runtime data-plane transformer for Data in Flight and Data in Use during active LLM inference and agent tool execution. |
| **Ad-Hoc Community MCP Scripts** | CloakLLM, MCP Conceal, mcp-pvp | Unverified regex wrappers; no formal specification; high false-negative rates on complex enterprise schemas; unauthenticated table state leaks between agent turns; zero GRC auditability. | Mathematically proven RFC v1.0 standard; automated Conformance Test Suite (CTS); cryptographic SHA-256 receipts; audited alignment with EU AI Act Phase 2, NIST AI RMF 600-1, and ISO/IEC 42001. |

*Nominative Fair Use Disclaimer:* All product names, logos, and brands are property of their respective owners. Mention of Microsoft Purview, AWS Macie, Google Cloud DLP, Skyflow, Cyberhaven, Nightfall AI, BigID, CloakLLM, and MCP Conceal is strictly for nominative architectural comparison based on publicly available documentation as of Q3 2026.

