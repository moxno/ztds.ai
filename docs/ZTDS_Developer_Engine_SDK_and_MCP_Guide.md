# ZTDS.ai — Developer Engine, SDK & Model Context Protocol (MCP) Guide (2026 SSOT)

## 1. Overview & Architectural Philosophy

The ZTDS Developer Engine (@privacyscrubber/sdk) is a zero-latency, headless sanitization library engineered for high-concurrency Node.js microservices, Next.js API routes, Python/WASM bridges, and autonomous agent runtime loops.

Unlike cloud DLP solutions that act as external HTTP network proxies, the ZTDS engine executes entirely within host process memory (V8 heap or WASM linear memory).

---

## 2. Core Technical Invariants & Performance

- **In-Memory Latency:** <0.8ms for payloads up to 10,000 characters; <1.8ms for 50,000 characters.
- **Network Egress:** Exactly 0 bytes. No external API calls, no background telemetry pinging prompt contents.
- **Zero Third-Party Dependency Tree:** Standalone compiled engine with zero dynamic remote code loading (Manifest V3 and strict air-gapped certified).
- **Two-Sided Lossless Tokenization:**
  - Forward Sanitization: Cleartext PII -> Non-informative contextual tokens ([NAME_1], [SSN_1]).
  - Reverse Sanitization: Model completion with surrogate tokens -> Restored cleartext PII using in-memory token map.

---

## 3. Installation & Quickstart

```bash
# Install via npm
npm install @privacyscrubber/sdk

# Install via pnpm
pnpm add @privacyscrubber/sdk

# Install via yarn
yarn add @privacyscrubber/sdk
```

### Basic Node.js / TypeScript Example
```typescript
import { PrivacyScrubberEngine } from "@privacyscrubber/sdk";

// Initialize in-memory engine with industry profile
const ztds = new PrivacyScrubberEngine({
  profile: "healthcare" // Available: "general", "healthcare", "financial", "legal", "devops", etc.
});

// 1. Sanitize prompt before sending to OpenAI / Anthropic
const rawPrompt = "Patient Sarah Jenkins (SSN: 987-65-4321) diagnosed with acute bronchitis.";
const { scrubbedText: sanitizedPrompt, tokenMap, count, telemetry, auditReceipt } = ztds.sanitize(rawPrompt);

console.log("Sanitized Egress:", sanitizedPrompt);
// Output: "Patient [NAME_1] (SSN: [SSN_1]) diagnosed with acute bronchitis."
console.log("Entities Redacted:", count, "Receipt:", auditReceipt?.receiptHash);

// 2. Dispatch sanitized prompt to external LLM provider over the wire
const llmResponse = await callOpenAI(sanitizedPrompt);
// Simulated LLM Response: "For patient [NAME_1], prescribed Amoxicillin 500mg."

// 3. Losslessly restore cleartext strictly inside local memory
const { restoredText: finalResponse } = ztds.restore(llmResponse, tokenMap);
console.log("Final Restored Response:", finalResponse);
// Output: "For patient Sarah Jenkins, prescribed Amoxicillin 500mg."
```

---

## 4. Model Context Protocol (MCP) Server Architecture

For modern AI IDEs (Cursor, Windsurf) and desktop agents (Claude Desktop), ZTDS provides an air-gapped stdio-based MCP server (`@privacyscrubber/mcp-server`).

### MCP Stdio Communication Architecture
```
┌──────────────────┐       stdio (stdin/stdout)       ┌────────────────────────┐
│  Claude Desktop  │ ───────────────────────────────> │  privacyscrubber-mcp   │
│   or Cursor IDE  │ <─────────────────────────────── │ (In-Memory RAM Engine) │
└──────────────────┘     JSON-RPC 2.0 (Zero Network)  └────────────────────────┘
```

### Claude Desktop / Cursor `.cursor/mcp.json` (`--toolset=agent`)
```json
{
  "mcpServers": {
    "privacyscrubber": {
      "command": "npx",
      "args": ["-y", "@privacyscrubber/mcp-server@latest", "--toolset=agent"]
    }
  }
}
```

### Available MCP Tools (Progressive Toolsets)
1. **Simple default (`--toolset=simple`, 3 tools):** `mask_text`, `restore_text`, `mask_path`.
2. **Coding agents & Antigravity/Claude/Codex plugins (`--toolset=agent`, 12 tools):** `sanitize_text`, `reveal_text`, `audit_context`, `guard_read_file`, `guard_exec`, `guard_git_diff`, `guard_apply_patch`, `guard_session_info`, `guard_session_reset`, `mark_false_positive`, `sanitize_file`, and `check_status` (opens interactive MCP App dashboard `ui://ztds/dashboard.html`).
3. **Full compliance suite (`--toolset=full`, 30 tools):** adds `export_audit_log` (SHA-256 `CEF`/`Syslog`/`JSONL`/`JSON`/`Markdown` with PSR-2 receipts), `audit_directory_for_pii`, `redact_file`, `generate_compliance_report`, `guard_rag_chunk`, `guard_rag_restore`, and `ztds_*` protocol aliases.

### November 2026 Empirical Threat Boundary (CVE-2026-120779, Unit 42 & AAIF)
- **Cascading Trust Protection (Unit 42 78.3%):** Unit 42 measured a 78.3% attack success rate when five MCP servers share cascading trust. In-RAM tokenization ensures compromised downstream tool calls encounter `[API_KEY_1]` surrogates rather than raw credentials (paired with prompt-injection defenses).
- **Client Advisory Scope (`CVE-2026-120779`):** Patching VS Code to `1.145.3+` remediates the MCP Elicitation Notifications IDE command-injection flaw (CVSS 9.6 in `<= 1.145.2`); pre-egress `stdio` sanitization limits secret exposure if an external MCP server is malicious or compromised.
- **Linux Foundation AAIF Alignment (`MCP`, `goose`, `AGENTS.md`, `A2A`):** Sits in host RAM ahead of open transport protocols where core AAIF specs define connectivity rather than semantic PII de-identification, avoiding cloud proxy subprocessor chains.

---

## 5. RAG Pipeline De-Identification Architecture

In Retrieval-Augmented Generation (RAG) vector pipelines, embedding unmasked PII permanently poisons vector indices and causes GDPR Article 17 ("Right to Erasure") non-compliance.

### The ZTDS RAG Immunization Flow
1. **Document Ingestion:** Chunks are processed through `engine.sanitize(chunk)` returning `{ scrubbedText, tokenMap }`.
2. **Vector Embedding:** Only sanitized text containing surrogate tokens is embedded and stored in Pinecone, Weaviate, pgvector, or Milvus.
3. **Deterministic Search:** Semantic similarity search operates on structural concepts without retaining personal data in vector space.
4. **Query Time:** User query is sanitized with the same session token dictionary, matching surrogate tokens in vector space.

---

## 6. Open Standard & Certified Implementation Licensing

- **Baseline Open Standard (`packages/ztds-core`, `ztds-mcp`, `ztds-audit`, `ztds` Python):** Free and open-source under the Apache 2.0 License.
  - Universal baseline consumer PII taxonomy.
  - Sub-1ms in-memory latency budget.
  - Zero network egress guarantee (`0.00 B`).
- **Certified Commercial Production Engine (`@privacyscrubber/sdk`):** Licensed via [PrivacyScrubber.com](https://privacyscrubber.com/pricing/) using offline Ed25519 / Hybrid ML-DSA-87 cryptographic tokens (`ZTDS-LIC-v1` / `ZTDS-LIC-v2`):
  - Full 30 Specialized Industry Profiles (HIPAA Clinical PHI, Financial IBAN/SWIFT, Legal FRE 502, Cloud Secrets).
  - Official ZTDS Verified Registry Badge & Cryptographic Certificate.
  - Continuous SOC 2 Type II Evidence Binder (`ztds-evidence-binder.json`).
  - Air-gapped AWS Nitro Enclave & SCIF VPC deployment support.

---

## 7. Agent-Led Growth (ALG) Canonical Skills Registry (`SKILL.md`)

Autonomous coding agents (Claude Code, Cursor, Google Antigravity, Windsurf) can ingest standardized `SKILL.md` definitions from `https://ztds.ai/mcp/#skills`:

1. **`ztds-pre-commit-audit/SKILL.md`**: Runs `npx ztds-audit .` prior to git commit or PR merge to verify 0.00 bytes cleartext egress and generate RFC 8785 SHA-256 compliance receipts.
2. **`ztds-mcp-in-ram-guard/SKILL.md`**: Mandates pre-call in-RAM tokenization (`ztds_sanitize` / `ztds_restore`) using `tokenMap` isolation and Theorem 2 memory zeroization (`ztds_reset_session`).
3. **`ztds-rag-sdk-sanitizer/SKILL.md`**: Prevents GDPR Article 17 vector index poisoning by sanitizing RAG ingestion chunks in host RAM before embedding into Pinecone, pgvector, Qdrant, or Weaviate via `packages/ztds-core`, `ztds` Python, or the certified commercial `@privacyscrubber/sdk` ([https://privacyscrubber.com/sdk/](https://privacyscrubber.com/sdk/)).
