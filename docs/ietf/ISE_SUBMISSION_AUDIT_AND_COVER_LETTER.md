# IETF Independent Submissions Editor (ISE) Audit & Submission Package

**Target Stream**: IETF Independent Submissions Stream (`rfc-ise@rfc-editor.org`) — Informational RFC
**Audited Source**: [`draft-sibiryakov-ztds-protocol-02.xml`](file:///Users/ilya/Desktop/ZTDS%20AI/docs/ietf/draft-sibiryakov-ztds-protocol-02.xml)
**Datatracker Status**: `HTTP/2 200` on `https://datatracker.ietf.org/doc/draft-sibiryakov-ztds-protocol/` (`-02` dated `2026-09-27`, expires `2027-03-31`)

---

## 1. Pre-`-03` Technical, Legal & Firewall Audit (7 Findings)

Before bumping `draft-sibiryakov-ztds-protocol-02.xml` to `-03` on IETF Datatracker and emailing `rfc-ise@rfc-editor.org`, resolve items 1–5 and clear item 7 with patent counsel:

| # | Lines (`-02`) | Severity | Verified Finding | Required Fix for `-03` |
| :--- | :--- | :--- | :--- | :--- |
| 1 | `204`, `333` | **CRITICAL** (Legal / Safe Harbor) | Overclaims legal immunity: *"relieves the deployment from third-party Data Processing Agreements under European Union GDPR Article 28"* (`204`) and *"satisfies European Union GDPR Article 28 exemption requirements, Article 17 ... and HIPAA 45 CFR Section 164.514(b) Safe Harbor"* (`333`). | Reframe strictly as **technical risk minimization / defense-in-depth** supporting organizational GDPR Art. 32 and data-minimization posture; explicitly note that legal compliance determination remains with qualified counsel and does not constitute formal legal advice. |
| 2 | `16`, `18`, `353`, `355`, `362–377` | **HIGH** (Two-Brand Firewall & Anti-RE) | Leaks agency identity (`BrandMeWeb` / `ilya@brandmeweb.com` at `16`, `18`, `355`), exposes internal commercial V5 binary framing & payload-limit details on line `353`, and cites stale package version `v2.3.3` (`362–377`). | Set author organization/email to `ZTDS.ai` (`ilya@ztds.ai`); remove internal V5 framing-byte and URL-length implementation details from Section `10.1` (`353`); update `Implementation Status` commercial refs to `v2.5.12` (keeping the RFC itself cleanly vendor-neutral). |
| 3 | `278` | **HIGH** (Crypto Reference Bug) | Specifies `XChaCha20-Poly1305 with a 24-byte (192-bit) cryptographically secure random nonce ... conforming to RFC 8439 principles`. **RFC 8439 strictly defines 96-bit nonce ChaCha20-Poly1305** — `XChaCha20` is an unstandardized extension (`draft-irtf-cfrg-xchacha`, never an RFC). IESG / SecDir conflict reviewers will flag this immediately. | Change the normative transport cipher to standard **ChaCha20-Poly1305** with a 96-bit nonce strictly per **RFC 8439** (or **AES-256-GCM** per **RFC 5116**). Keep any vendor-specific AEAD variant out of the normative RFC spec. |
| 4 | `183` | **MEDIUM** (RFC 2119 Normative Overreach) | States a hardware-dependent wall-clock threshold as a normative RFC 2119 requirement: `Latency(T) MUST execute with a deterministic latency bound: Latency(T) < 2.0 ms for standard payloads up to 15,000 characters on standard computing architectures`. An interoperable protocol RFC cannot mandate CPU timing via `MUST`. | Downgrade to informative / non-normative target or `SHOULD` (e.g., *"Implementations SHOULD avoid perceptible interactive blocking; client-side DFA engines typically process 15,000-character payloads in sub-millisecond time"*). |
| 5 | `23`, `24`, `4`, `13` | **MEDIUM** (ISE XML Hygiene) | Contains `<area>Security</area>` (line `24`) which is an IETF Working Group / Area header not used cleanly by Independent Submissions, plus stale date `2026-09-27` (line `23`) and `-02` identifiers (lines `4`, `13`). | Remove `<area>Security</area>`, bump `docName` and `seriesInfo` to `draft-sibiryakov-ztds-protocol-03`, and set `<date>` to the actual `-03` upload date. Note: RFC 7942 (`Implementation Status`) at `337–388` explicitly stays in the draft with its RFC-Editor removal note until RPC publication. |
| 6 | `299–304` | **PASS** | `This document has no IANA actions.` | Keep unchanged — satisfies ISE's rule prohibiting new IANA registries or improper IETF Review/Standards Action allocations. |
| 7 | `6`, Cover Letter | **GATE** (IPR & TM Clearance) | `ipr="trust200902"` grants derivative works (RFC 4846 / RFC 5744 rules) and triggers BCP 79 / RFC 8179 disclosure obligations if any normative text overlaps active patent claims, while open `ZTDS` naming warrants a TM genericide check. | **Mandatory pre-send gate**: clear patent BCP 79 / self-prior art scope with **JMB Davis Ben-David** (`Ref: 900/1.523`) and `ZTDS` trademark genericide notice with **Soroker Nordman Riba** (`SNR. 8497/1`) first (never cite filing numbers or dates inside the draft or ISE email). |

---

## 2. Ready-to-Send Cover Letter for `rfc-ise@rfc-editor.org`

*(Send only AFTER uploading `draft-sibiryakov-ztds-protocol-03` to IETF Datatracker and receiving patent clearance from **JMB Davis Ben-David (`Ref: 900/1.523`)** plus trademark genericide confirmation from **Soroker Nordman Riba (`SNR. 8497/1`)**. Fill in `[DATE]` and 1–2 independent technical reviewers in item 7.)*

```text
To: rfc-ise@rfc-editor.org
Subject: ISE Submission Request: draft-sibiryakov-ztds-protocol-03 (Informational)

Dear Independent Submissions Editor,

I would like to submit the following Internet-Draft for consideration in the Independent Submissions Stream as an Informational RFC:

1. Draft Filename and Version:
   draft-sibiryakov-ztds-protocol-03
   Datatracker URL: https://datatracker.ietf.org/doc/draft-sibiryakov-ztds-protocol/03/

2. Requested Publication Category:
   Informational

3. Prior IETF Working Group / IESG Discussions:
   A prior dispatch summary was prepared targeting the Security Dispatch (SECDISPATCH) process (without WG adoption or active Standards Track overlap in SEC/ART). Because the specification defines a vendor-neutral client-side sanitization architecture, surrogate token syntax, and conformance verification model alongside existing running code—rather than altering core IETF transport or TLS protocols—publishing as an Independent Submission Informational RFC is the appropriate venue.

4. IANA Considerations Assertion:
   This document requires no IANA actions, creates no new IANA registries, and requests no code point allocations requiring IETF Review or Standards Action (Section 8: "This document has no IANA actions.").

5. Purpose, Intended Audience, Merits, and Significance:
   - Purpose: Formalizes the Zero-Trust Data Sanitization (ZTDS) protocol for local, volatile-memory (RAM-only) PII/secret de-identification and local inverse re-identification before network serialization to external LLM APIs, RAG ingestion pipelines, and Model Context Protocol (MCP) tools.
   - Intended Audience: Protocol implementers, enterprise security architects, browser/IDE extension developers, and AI middleware authors.
   - Merits & Significance: Eliminates reliance on intermediate multi-tenant cloud DLP inspection proxies (reducing inspection latency and intermediary exposure risk) while defining an empirically auditable "Airplane Mode" zero-egress boundary, standardized surrogate notation ([NAME_N], [EMAIL_N], [SECRET_KEY_N], etc.), and Ed25519/SHA-256 conformance attestation formats. Multiple independent and open conformance tools (including the vendor-neutral `ztds-audit` CLI auditor) implement and test this specification.

6. Intellectual Property Rights (IPR) Acknowledgment:
   The author explicitly acknowledges and agrees that the IETF Trust IPR rules and the Independent Submissions Stream policies of RFC 4846 and RFC 5744 (including permission for the community to create derivative works outside the IETF standards process, and BCP 79 disclosure obligations where applicable) apply to this submission.

7. Suggested Independent Technical Reviewers:
   - [Reviewer 1 Full Name], [Affiliation], <[email]> — [Brief relevance: e.g., browser security / cryptography / IETF SecDir reviewer]
   - [Reviewer 2 Full Name], [Affiliation], <[email]> — [Brief relevance: e.g., distributed systems / AI security architect]

Thank you for your time and consideration.

Sincerely,

Ilya Sibiryakov
Chief Architect & Lead Author, ZTDS.ai
ORCID: 0009-0002-0642-5985
Email: ilya@ztds.ai
Web: https://ztds.ai
```
