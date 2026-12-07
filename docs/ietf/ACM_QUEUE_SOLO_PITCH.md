# Solo Practitioner Magazine Pitch: ACM Queue (`queue@acm.org`)

**Venue Check (`2026-12-05`)**:
- **USENIX *;login: Online*** concluded publication in **2025** and no longer accepts new article pitches `[verified via live search on usenix.org]`.
- **ACM Queue** (`queue@acm.org`) is active and serves as the strongest solo practitioner engineering magazine target (high credibility for software/security architects, zero marketing tolerance, external citation/Wikipedia secondary-press catalyst).

**ACM Queue Submission Rules**:
- Pitch an abstract/outline first to **`queue@acm.org`** rather than cold-uploading a full manuscript.
- Feature article length target: **~5,000 words** (~15 citations cap, **~40-word abstract**).
- Strictly practitioner-to-practitioner architecture, code/protocol mechanics, failure modes, and reproducible verification — **zero commercial product pitching** and **zero internal proprietary detection/crypto algorithms**.

---

## Ready-to-Send Editorial Pitch Email

```text
To: queue@acm.org
Subject: Article Pitch: Moving AI Data Loss Prevention from Cloud Proxies to Client RAM (~5,000 words)

Dear ACM Queue Editorial Team,

I am writing to propose a ~5,000-word feature article for ACM Queue examining why perimeter Cloud DLP proxies fail in modern generative AI workflows—and the systems architecture required to enforce deterministic, zero-egress PII sanitization inside volatile client memory instead.

### Working Title
Zero-Egress by Construction: Why AI Data Sanitization Belongs in Client RAM, Not Cloud Proxies

### Abstract (~40 words)
Enterprise Cloud DLP proxies add hundreds of milliseconds of WAN latency to streaming LLMs while acting as third-party data processors. Moving reversible surrogate tokenization into volatile client memory eliminates external custody and cuts sanitization overhead below one millisecond.

### Target Audience
Principal engineers, security architects, browser extension developers, and AI platform teams building or securing browser LLM interfaces, IDE coding agents, and Model Context Protocol (MCP) pipelines.

### Why It Matters Now (Non-Marketing Engineering Scope)
As engineering and enterprise teams shift from single HTTP request/response APIs to streaming Server-Sent Events (SSE), MCP JSON-RPC stdio streams, and browser-hosted frontier chat UIs, middlebox CASB/Cloud DLP proxies run into three structural walls:
1. Buffering vs. streaming impedance mismatch (holding streaming deltas inflates time-to-first-token by 150–350 ms).
2. Custody expansion (the inspection proxy itself ingests cleartext PII, PHI, and repository secrets).
3. Bypass ("Shadow AI") whenever latency or false-positive blocks degrade developer velocity.

The article walks engineers through the open Zero-Trust Data Sanitization (ZTDS) protocol invariants (RAM-only state, typed surrogate tokens preserving syntax/co-reference, offline "Airplane Mode" network auditability, and FIFO stream boundary re-identification across SSE/MCP chunks without splitting surrogate tokens mid-buffer).

### Proposed Article Outline (~5,000 words, ~12–15 references)
1. **The Middlebox Failure Mode (~800 words):** Latency math, streaming SSE buffering penalties, and custody paradox in CASB/Cloud DLP for LLM APIs.
2. **Design Constraints of Client-RAM Sanitization (~1,000 words):** Volatile state isolation (avoiding localStorage, IndexedDB, disk swap, and crash telemetry), deterministic session indexing for LLM coreference (`[NAME_1]`, `[EMAIL_1]`), and handling false positives without breaking prompt semantics.
3. **The Streaming Chunk-Boundary Problem in MCP & SSE (~1,200 words):** Designing a bounded tail-buffer state machine so a surrogate token split across two streamed JSON-RPC or SSE frames (`[EM` + `AIL_1]`) never leaks to the local presentation layer or blocks flush latency.
4. **Empirical Verification via Air-Gap Audits (~1,000 words):** How teams can verify zero external telemetry or custody leakage using automated network-cutoff ("Airplane Mode") harnesses and canonical source-tree SHA-256 attestation certificates—illustrated with the open CLI conformance auditor (`ztds-audit`).
5. **Architectural Limits & Honest Failure Modes (~1,000 words):** Where client-RAM boundaries end (compromised OS kernel/endpoint memory dumps, semantic context inference / indirect re-identification outside literal PII, and high-assurance mitigations via hardware enclave isolation).

### Planned Figures & Artifacts
- Figure 1: Sequence diagram comparing Cloud DLP middlebox hop vs. local-RAM pre-serialization boundary.
- Figure 2: Sliding-window FIFO buffer state diagram for incremental surrogate de-tokenization over streamed SSE/MCP tokens.
- Table 1: Threat model & failure-mode matrix across browser DOM interceptors, MCP stdio daemons, and SDK wrappers.

### About the Author
Ilya Sibiryakov is an independent security architect and author of the IETF `draft-sibiryakov-ztds-protocol` specification (`ztds.ai`), focusing on client-side privacy boundaries, browser runtime security, and AI agent protocols (ORCID: 0009-0002-0642-5985).

If this architectural focus fits an upcoming ACM Queue issue, I would be glad to prepare the full draft to your editorial schedule and ACM template.

Best regards,
Ilya Sibiryakov
ORCID: 0009-0002-0642-5985
Web: https://ztds.ai
Email: ilya@ztds.ai
```
