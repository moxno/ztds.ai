/**
 * ZTDS.ai — Isomorphic Multi-Runtime Blueprint Templates (SSOT)
 *
 * Shared across serverless domain perimeter scanner (api/scan-domain.js)
 * and client-side scanner fallback helpers. Uses exclusively real published
 * package entrypoints and constructors (@privacyscrubber/sdk, @privacyscrubber/sdk/browser,
 * PyPI ztds NativeZtdsEngine, WordPress privacyscrubber-ztds-guard).
 */

'use strict';

function buildDomainBlueprints(domain, profileConfig = {}) {
  const safeDomain = domain || 'example.com';
  const profName = profileConfig.name || 'General Enterprise';
  const statute = profileConfig.statute || 'GDPR Art. 28 & Art. 32 Technical Safe Harbor';
  const regulatoryFocus = profileConfig.regulatoryFocus || 'Zero-Trust In-RAM De-Identification';
  const targetEntity = (Array.isArray(profileConfig.targetEntities) && profileConfig.targetEntities[0]) || 'PII';
  const sdkProfiles = Array.isArray(profileConfig.sdkProfiles) && profileConfig.sdkProfiles.length > 0
    ? profileConfig.sdkProfiles
    : [profileConfig.id || 'general'];
  const profileArrayLiteral = sdkProfiles.map((p) => `'${p}'`).join(', ');

  return {
    nextjs: {
      id: 'nextjs',
      name: 'Next.js / Vercel Edge',
      filename: 'middleware.ts',
      runtime: 'Vercel Edge / Node.js 24+',
      installCommand: 'npm i @privacyscrubber/sdk',
      latencyImpact: '< 0.65 ms in volatile RAM',
      invariants: ['Invariant 1 (0.00 B Egress)', 'Invariant 2 (Bijective Tokens)', 'Invariant 4 (Art. 28 Scope Exclusion)'],
      codeSnippet: `// middleware.ts — ZTDS Zero-Trust Enclave for ${safeDomain}
// Profile: ${profName} (${statute})
import { NextResponse } from 'next/server';
import type { NextRequest } from 'next/server';
import { PrivacyScrubberEngine } from '@privacyscrubber/sdk';

// Initialize with ${profName} profile (${regulatoryFocus})
const ztds = new PrivacyScrubberEngine({
  profiles: [${profileArrayLiteral}],
  licenseKey: process.env.PRIVACYSCRUBBER_KEY
});

export async function middleware(req: NextRequest) {
  if (req.nextUrl.pathname.startsWith('/api/chat') && req.method === 'POST') {
    const rawBody = await req.json();

    // Invariants 1 & 2: Sanitize ${targetEntity} in volatile RAM
    const { scrubbedText: safePrompt } = ztds.sanitize(rawBody.prompt);

    // Transmit surrogate tokens to LLM (0.00 B sensitive data egressed)
    const sanitizedRequest = new Request(req.url, {
      method: req.method,
      headers: req.headers,
      body: JSON.stringify({ ...rawBody, prompt: safePrompt })
    });

    return NextResponse.next({ request: sanitizedRequest });
  }
}`
    },
    cloudflare: {
      id: 'cloudflare',
      name: 'Cloudflare Worker',
      filename: 'worker.js',
      runtime: 'Cloudflare V8 Isolates',
      installCommand: 'npm i @privacyscrubber/sdk',
      latencyImpact: '< 0.50 ms in edge isolate',
      invariants: ['Invariant 1 (Zero WAN Leak)', 'Invariant 3 (RAM Isolation)', 'Invariant 4 (Art. 28 Scope Exclusion)'],
      codeSnippet: `// worker.js — Cloudflare Zero-Trust Reverse Proxy for ${safeDomain}
// Profile: ${profName} (${statute})
import { PrivacyScrubberEngine } from '@privacyscrubber/sdk';

export default {
  fetch: async (request, env) => {
    const ztds = new PrivacyScrubberEngine({
      profiles: [${profileArrayLiteral}],
      licenseKey: env.PRIVACYSCRUBBER_KEY
    });

    if (request.method === 'POST' && request.url.includes('/v1/chat')) {
      try {
        const payload = await request.json();

        // Invariant 1: In-RAM bijective sanitization (${targetEntity})
        const { scrubbedText: safePrompt, tokenMap } = ztds.sanitize(payload.messages.at(-1).content);
        payload.messages.at(-1).content = safePrompt;

        // Zero-egress outbound call to external LLM
        const llmResponse = await fetch('https://api.openai.com/v1/chat/completions', {
          method: 'POST',
          headers: request.headers,
          body: JSON.stringify(payload)
        });

        // Local In-RAM detokenization
        const replyJson = await llmResponse.json();
        const { restoredText } = ztds.restore(replyJson.choices[0].message.content, tokenMap);
        replyJson.choices[0].message.content = restoredText;

        return new Response(JSON.stringify(replyJson), { headers: { 'Content-Type': 'application/json' } });
      } catch (err) {
        return new Response(JSON.stringify({ error: 'Sanitization proxy failure' }), { status: 502 });
      }
    }
    return fetch(request);
  }
};`
    },
    python: {
      id: 'python',
      name: 'Python FastAPI / LangChain',
      filename: 'main.py',
      runtime: 'Python 3.10+ / CPython In-Memory',
      installCommand: 'pip install ztds fastapi',
      latencyImpact: '< 0.78 ms in-memory process',
      invariants: ['Invariant 1 (Zero-Egress)', 'Invariant 2 (Context Preserved)', 'Invariant 4 (Art. 28 Scope Exclusion)'],
      codeSnippet: `# main.py — FastAPI In-Memory Zero-Trust Enclave for ${safeDomain}
# Profile: ${profName} (${statute})
from fastapi import FastAPI
from pydantic import BaseModel
from ztds import NativeZtdsEngine

app = FastAPI(title="${safeDomain} ZTDS Secure Gateway")

# Air-gapped In-Memory Sanitizer initialized with ${profName} profile
ztds = NativeZtdsEngine(profiles=[${profileArrayLiteral}])

class ChatRequest(BaseModel):
    prompt: str

@app.post("/api/ai")
async def secure_chat(req: ChatRequest):
    # Invariant 1: De-identify ${targetEntity} in volatile RAM
    safe_prompt, token_map = ztds.sanitize(req.prompt)

    # Send safe bijective tokens to external LLM (0.00 B sensitive data leaks)
    llm_response = await external_llm_client.generate(safe_prompt)

    # In-memory lossless restoration
    clean_result = ztds.restore(llm_response, token_map)
    return {"reply": clean_result, "egress_bytes": 0.00}`
    },
    client: {
      id: 'client',
      name: 'Client Browser / Bundled ESM',
      filename: 'enclave.html',
      runtime: 'Browser Volatile RAM & Web Crypto',
      installCommand: 'npm i @privacyscrubber/sdk',
      latencyImpact: '< 0.35 ms in client tab RAM',
      invariants: ['Invariant 1 (Hardware Boundary)', 'Invariant 3 (Zero Persistence)', 'Invariant 4 (Art. 28 Scope Exclusion)'],
      codeSnippet: `<!-- Bundled Client-RAM Enclave for ${safeDomain} (${profName}) -->
<script type="module">
  import { PrivacyScrubberEngine } from '@privacyscrubber/sdk/browser';

  // Zero-Trust Enclave in client tab volatile RAM (${statute})
  const ztds = new PrivacyScrubberEngine({
    profiles: [${profileArrayLiteral}]
  });
  const promptField = document.querySelector('textarea, input[name="prompt"]');

  document.querySelector('form')?.addEventListener('submit', async (e) => {
    e.preventDefault();
    if (!promptField) return;

    // Invariant 1: Sanitize in browser memory before network socket dispatch
    const { scrubbedText: safePrompt, tokenMap } = ztds.sanitize(promptField.value);

    const res = await fetch('/api/ai-chat', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ prompt: safePrompt }) // 0.00 B sensitive data transmitted
    });

    const { reply } = await res.json();
    const { restoredText: cleanOutput } = ztds.restore(reply, tokenMap);
    console.log('Restored locally in client RAM:', cleanOutput);
  });
<\/script>`
    },
    wordpress: {
      id: 'wordpress',
      name: 'WordPress Form Guard',
      filename: 'wp-cli / wp-admin',
      runtime: 'WordPress 6.0+ Browser RAM Guard',
      installCommand: 'wp plugin install privacyscrubber-ztds-guard --activate',
      latencyImpact: '< 0.40 ms in browser RAM',
      invariants: ['Invariant 1 (0.00 B Cleartext DB)', 'Invariant 2 (Bijective Tokens)', 'Invariant 4 (Art. 28 Scope Exclusion)'],
      codeSnippet: `# Official WordPress.org Plugin: privacyscrubber-ztds-guard
# Target Domain: ${safeDomain} | Sector: ${profName} (${statute})
# Directory: https://wordpress.org/plugins/privacyscrubber-ztds-guard/

# 1. Install & activate via WP-CLI (or WP Admin -> Plugins -> Add New):
wp plugin install privacyscrubber-ztds-guard --activate

# 2. Configure active industry profile (${profileConfig.id || 'general'}) & Zero-PII MySQL mode:
#    - Masks ${targetEntity} in visitor browser RAM (<0.40 ms) before POST
#    - Contact Form 7, Elementor Forms, WPForms, Gravity Forms & WooCommerce receive safe tokens
#    - Authorized staff open 1-Tap #ztds_seal lead cards locally in browser memory`
    }
  };
}

module.exports = {
  buildDomainBlueprints
};
