# ZTDS.ai — Technical API, CLI & GitHub Action Specification (2026 SSOT)

## 1. Headless Developer SDK: TypeScript / WASM API Reference

Package Name: `@privacyscrubber/sdk`  
Runtimes: Node.js (>=18), Next.js, Cloudflare Workers (Node compat), Bun, Deno, WebAssembly.  
License: Commercial B2B Developer License via PrivacyScrubber.com.  

### 1.1 Type Definitions
```typescript
export type IndustryProfile = 
  | "general" 
  | "healthcare" 
  | "financial" 
  | "legal" 
  | "hr" 
  | "devops" 
  | "realestate" 
  | "custom";

export interface PrivacyScrubberConfig {
  profile?: IndustryProfile;
  licenseKey?: string;
}

export interface TokenMap {
  [surrogateToken: string]: string; // e.g. { "[NAME_1]": "John Doe" }
}

export interface SanitizeResult {
  scrubbedText: string;
  tokenMap: TokenMap;
  count: number;
  telemetry?: { totalCount: number; riskLevel: string; entities: Record<string, number> };
  auditReceipt?: AuditReceipt;
}

export interface RestoreResult {
  restoredText: string;
  tokensRestored: number;
}

export interface AuditReceipt {
  version: string;
  timestamp: string;
  auditHash: string;
  tokensIsolated: number;
  networkEgressBytes: 0;
}
```

### 1.2 Core Class Methods
```typescript
export class PrivacyScrubberEngine {
  constructor(config?: PrivacyScrubberConfig);

  // 1. Forward In-Memory Sanitization (Egress: 0 bytes, Latency: <2ms)
  public sanitize(rawText: string, options?: { profile?: IndustryProfile; detectSecrets?: boolean }): SanitizeResult;

  // 2. Reverse Lossless De-tokenization (Restores cleartext in local RAM)
  public restore(scrubbedText: string, tokenMap: TokenMap): RestoreResult;
}
```

---

## 2. CLI Tool Specification: `ztds-audit`

The standalone open-source CLI scanner allows developers and DevSecOps teams to lint code repositories, system prompts, and RAG ingestion scripts before deployment.

### 2.1 Command Line Invocation
```bash
npx ztds-audit [path] [flags]
```

### 2.2 CLI Flags & Options
| Flag | Type | Default | Description |
| :--- | :--- | :--- | :--- |
| `--profile` | String | `general` | Regulatory profile (`healthcare`, `financial`, `legal`, `devops`). |
| `--fail-on-leak`| Boolean | `true` | Return non-zero exit code if unmasked PII or secrets are detected. |
| `--strict` | Boolean | `false` | Enforce Invariant 1 (fail if `localStorage` or disk caching detected). |
| `--json` | Boolean | `false` | Output structured machine-readable JSON report. |
| `--output` | String | `stdout` | Path to write audit receipt file. |
| `--exclude` | Array | `node_modules,dist` | Glob patterns to ignore during scan. |

### 2.3 Process Exit Codes (CI/CD Determinism)
- **Exit Code 0:** All scanned files conform with ZTDS v1.0 checks. Zero direct leaks detected.
- **Exit Code 1:** Unmasked PII, unredacted API secrets, or unshielded LLM calls detected.
- **Exit Code 2:** Execution error (invalid CLI arguments, missing files, or syntax error).

---

## 3. GitHub Action CI/CD Specification

Automate zero-trust compliance on every Pull Request to prevent sensitive data or unmasked prompts from entering production.

### Official Action: `moxno/ztds.ai@main`

### Ready-to-Use Workflow Template: `.github/workflows/ztds-audit.yml`
```yaml
name: ZTDS Zero-Trust Pipeline Audit

on:
  push:
    branches: [ main, master ]
  pull_request:
    branches: [ main, master ]

jobs:
  ztds-security-scan:
    name: Verify In-Memory Sanitization & Zero-Egress
    runs-on: ubuntu-latest

    steps:
      - name: Checkout Repository
        uses: actions/checkout@v4

      - name: Run ZTDS Pipeline Audit
        uses: moxno/ztds.ai@main
        with:
          dir: "./src"
          profile: "healthcare"
          strict: "true"
          cert: "true"

      - name: Upload Audit Receipt Artifact
        if: always()
        uses: actions/upload-artifact@v4
        with:
          name: ztds-audit-receipt
          path: ztds-audit-receipt.json
```

---

## 4. Model Context Protocol (MCP) Tool Contracts

The official MCP server (`@privacyscrubber/mcp-server`) communicates over stdio via JSON-RPC 2.0 for Cursor, Windsurf, and Claude Desktop.

### Tool 1: `mask_text` / `sanitize_text`
- **Input Schema:**
  ```json
  {
    "type": "object",
    "properties": {
      "text": { "type": "string", "description": "Raw prompt text containing potential PII or code secrets" },
      "profile": { "type": "string", "enum": ["General", "Dev", "Medical", "Finance", "Legal", "auto"], "default": "General" },
      "session_id": { "type": "string", "description": "Optional agent session scope identifier" }
    },
    "required": ["text"]
  }
  ```
- **Output:** Tokenized text (`[NAME_1]`, `[EMAIL_1]`, `[SECRET_1]`) with a one-line SHA-256 receipt; originals stay in local volatile process memory.

### Tool 2: `restore_text` / `reveal_text`
- **Input Schema:**
  ```json
  {
    "type": "object",
    "properties": {
      "text": { "type": "string", "description": "AI completion containing surrogate tokens" },
      "session_id": { "type": "string", "description": "Matching session identifier" }
    },
    "required": ["text"]
  }
  ```
- **Output:** Restored plaintext in local memory with zero network egress.

Additional tools include `mask_path`, `guard_read_file`, `guard_exec`, `guard_git_diff`, `guard_apply_patch`, `check_status` (renders `ui://ztds/dashboard.html`), and `export_audit_log` (under `--toolset=full`).
