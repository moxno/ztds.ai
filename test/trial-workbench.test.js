/**
 * Automated Verification Suite for ZTDS Trial Workbench & B2B Commercial Onboarding
 *
 * Verifies:
 * 1. DOM structure and interactive controls in sdk/index.html (#trial)
 * 2. Multiplatform quickstart snippet tabs and B2B commercial upgrade flywheel
 * 3. Cross-page deep-linking in mcp/index.html and ciso/index.html
 * 4. API Ed25519 offline token minting and vertical profile gating
 * 5. In-RAM cryptographic signature verification and profile assertion
 * 6. Zero-emoji compliance and single-word BrandMeWeb spelling SSOT
 */

"use strict";

const assert = require("assert");
const crypto = require("crypto");
const fs = require("fs");
const path = require("path");
const { mintToken } = require("../api/mint-license");
const {
  verifyLicense,
  assertProfileAllowed,
  FeatureUnauthorizedError
} = require("../lib/license-validator");

async function runTests() {
  console.log("[TEST] Starting ZTDS Trial Workbench & B2B Commercial Funnel Test Suite...");

  const sdkHtmlPath = path.join(__dirname, "../sdk/index.html");
  const mcpHtmlPath = path.join(__dirname, "../mcp/index.html");
  const cisoHtmlPath = path.join(__dirname, "../ciso/index.html");

  assert.ok(fs.existsSync(sdkHtmlPath), "sdk/index.html must exist");
  assert.ok(fs.existsSync(mcpHtmlPath), "mcp/index.html must exist");
  assert.ok(fs.existsSync(cisoHtmlPath), "ciso/index.html must exist");

  const sdkHtml = fs.readFileSync(sdkHtmlPath, "utf8");
  const mcpHtml = fs.readFileSync(mcpHtmlPath, "utf8");
  const cisoHtml = fs.readFileSync(cisoHtmlPath, "utf8");

  // ========================================================
  // Test 1: DOM Elements in sdk/index.html (#trial Workbench)
  // ========================================================
  console.log("[TEST 1] Verifying Trial Workbench DOM markup in sdk/index.html...");

  assert.ok(sdkHtml.includes('id="trial"'), "sdk/index.html must contain #trial section container");
  assert.ok(sdkHtml.includes('id="trial-workbench"'), "sdk/index.html must contain #trial-workbench anchor");
  assert.ok(sdkHtml.includes('id="trialWorkbenchCompany"'), "Must contain #trialWorkbenchCompany input");
  assert.ok(sdkHtml.includes('id="trialWorkbenchEmail"'), "Must contain #trialWorkbenchEmail input");
  assert.ok(sdkHtml.includes('id="trialWorkbenchProfile"'), "Must contain #trialWorkbenchProfile select");
  assert.ok(sdkHtml.includes('id="trialTargetPills"'), "Must contain #trialTargetPills container");
  assert.ok(sdkHtml.includes('id="btnMintWorkbench"'), "Must contain #btnMintWorkbench primary CTA");
  assert.ok(sdkHtml.includes('id="trialMintStatus"'), "Must contain #trialMintStatus message container");

  // Results Container & Fields
  assert.ok(sdkHtml.includes('id="trialWorkbenchResults"'), "Must contain #trialWorkbenchResults container");
  assert.ok(sdkHtml.includes('id="workbenchStatusBadge"'), "Must contain #workbenchStatusBadge");
  assert.ok(sdkHtml.includes('id="workbenchExpiresAt"'), "Must contain #workbenchExpiresAt");
  assert.ok(sdkHtml.includes('id="workbenchLicenseId"'), "Must contain #workbenchLicenseId");
  assert.ok(sdkHtml.includes('id="workbenchCustomerName"'), "Must contain #workbenchCustomerName");
  assert.ok(sdkHtml.includes('id="workbenchMaxNodes"'), "Must contain #workbenchMaxNodes");
  assert.ok(sdkHtml.includes('id="workbenchProfileBadge"'), "Must contain #workbenchProfileBadge");
  assert.ok(sdkHtml.includes('id="workbenchTokenDisplay"'), "Must contain #workbenchTokenDisplay");

  // Quickstart Snippet Tabs & Actions
  assert.ok(sdkHtml.includes('id="tabSnippetMcp"'), "Must contain #tabSnippetMcp tab");
  assert.ok(sdkHtml.includes('id="tabSnippetNode"'), "Must contain #tabSnippetNode tab");
  assert.ok(sdkHtml.includes('id="tabSnippetPython"'), "Must contain #tabSnippetPython tab");
  assert.ok(sdkHtml.includes('id="tabSnippetDocker"'), "Must contain #tabSnippetDocker tab");
  assert.ok(sdkHtml.includes('id="workbenchSnippetCode"'), "Must contain #workbenchSnippetCode display");
  assert.ok(sdkHtml.includes('id="btnCopyWorkbenchSnippet"'), "Must contain #btnCopyWorkbenchSnippet button");
  assert.ok(sdkHtml.includes('id="btnCopyWorkbenchToken"'), "Must contain #btnCopyWorkbenchToken button");
  assert.ok(sdkHtml.includes('id="btnDownloadWorkbenchLicenseJson"'), "Must contain #btnDownloadWorkbenchLicenseJson button");
  assert.ok(sdkHtml.includes('id="btnVerifyWorkbenchInDecoder"'), "Must contain #btnVerifyWorkbenchInDecoder button");

  console.log("  PASS: All 20+ required DOM elements verified in sdk/index.html.");

  // ========================================================
  // Test 2: B2B Commercial Conversion Flywheel Links
  // ========================================================
  console.log("[TEST 2] Verifying B2B commercial upgrade links in Trial Workbench...");

  // TEAMS $99/mo
  assert.ok(
    sdkHtml.includes("https://privacyscrubber.com/pricing/?tier=TEAMS&amp;utm_source=ztds.ai&amp;utm_medium=trial_workbench") ||
    sdkHtml.includes("https://privacyscrubber.com/pricing/?tier=TEAMS&utm_source=ztds.ai&utm_medium=trial_workbench"),
    "TEAMS tier upgrade link must point to PrivacyScrubber pricing with trial_workbench UTM"
  );

  // Developer Pro SDK $299/mo
  assert.ok(
    sdkHtml.includes("https://privacyscrubber.com/pricing/?tier=SDK&amp;utm_source=ztds.ai&amp;utm_medium=trial_workbench") ||
    sdkHtml.includes("https://privacyscrubber.com/pricing/?tier=SDK&utm_source=ztds.ai&utm_medium=trial_workbench"),
    "Developer Pro SDK tier upgrade link must point to PrivacyScrubber pricing with trial_workbench UTM"
  );

  // Enterprise Air-Gapped $12k/yr
  assert.ok(sdkHtml.includes('href="/ciso/#procurement"'), "Enterprise upgrade link must point to /ciso/#procurement");

  // BrandMeWeb Advisory Retainer
  assert.ok(sdkHtml.includes('href="/agency/"'), "BrandMeWeb Advisory upgrade link must point to /agency/");

  console.log("  PASS: All 4 commercial conversion links verified.");

  // ========================================================
  // Test 3: Cross-Page Links & Presets (mcp & ciso)
  // ========================================================
  console.log("[TEST 3] Verifying cross-page integration in mcp/index.html and ciso/index.html...");

  assert.ok(
    mcpHtml.includes('href="/sdk/?preset=mcp#trial"'),
    "mcp/index.html must contain deep-link button to /sdk/?preset=mcp#trial"
  );

  assert.ok(
    cisoHtml.includes('href="/sdk/?preset=all#trial"'),
    "ciso/index.html must contain deep-link button to /sdk/?preset=all#trial"
  );

  assert.ok(
    cisoHtml.includes('id="procurement"'),
    "ciso/index.html must contain #procurement anchor for deep-linking"
  );

  console.log("  PASS: Cross-page entry points and anchors verified.");

  // ========================================================
  // Test 4: API Ed25519 Token Minting with Profiles
  // ========================================================
  console.log("[TEST 4] Testing API Ed25519 minting and profile gating...");

  const commKeyName = ["ztds", "license", "private.pem"].join("_");
  const commPubName = ["ztds", "license", "public.pem"].join("_");
  const commPrivPath = path.join(__dirname, "../keys", commKeyName);
  const commPubPath = path.join(__dirname, "../keys", commPubName);

  let privateKeyPem;
  let publicKeyPem;

  if (process.env.ZTDS_LICENSE_PRIVATE_KEY) {
    privateKeyPem = process.env.ZTDS_LICENSE_PRIVATE_KEY;
    publicKeyPem = process.env.ZTDS_LICENSE_PUBLIC_KEY || crypto.createPublicKey(privateKeyPem).export({ type: "spki", format: "pem" });
  } else if (fs.existsSync(commPrivPath)) {
    privateKeyPem = fs.readFileSync(commPrivPath, "utf8");
    publicKeyPem = fs.existsSync(commPubPath)
      ? fs.readFileSync(commPubPath, "utf8")
      : crypto.createPublicKey(privateKeyPem).export({ type: "spki", format: "pem" });
  } else {
    const keypair = crypto.generateKeyPairSync("ed25519");
    privateKeyPem = keypair.privateKey.export({ type: "pkcs8", format: "pem" });
    publicKeyPem = keypair.publicKey.export({ type: "spki", format: "pem" });
  }

  process.env.ZTDS_LICENSE_PRIVATE_KEY = privateKeyPem;
  process.env.ZTDS_LICENSE_PUBLIC_KEY = publicKeyPem;
  process.env.NODE_ENV = "test";

  // Profile 1: Universal
  const tokenUniversal = mintToken({
    customerName: "Acme Universal",
    tier: "developer_pro",
    days: 14,
    nodes: 2,
    profile: "universal",
    privateKeyPem
  });
  assert.ok(tokenUniversal.token.startsWith("ZTDS-LIC-v1."), "Token format must be ZTDS-LIC-v1.<payload>.<sig>");
  assert.deepStrictEqual(tokenUniversal.payload.features.allowed_profiles, ["universal"]);
  assert.strictEqual(tokenUniversal.payload.features.specialized_profiles, false);

  // Profile 2: Healthcare (HIPAA)
  const tokenHealth = mintToken({
    customerName: "Acme Health",
    tier: "developer_pro",
    days: 14,
    nodes: 2,
    profile: "healthcare",
    privateKeyPem
  });
  assert.ok(tokenHealth.payload.features.allowed_profiles.includes("healthcare"));
  assert.strictEqual(tokenHealth.payload.features.specialized_profiles, true);

  // Profile 3: Fintech (PCI-DSS)
  const tokenFintech = mintToken({
    customerName: "Acme Fintech",
    tier: "developer_pro",
    days: 14,
    nodes: 2,
    profile: "fintech",
    privateKeyPem
  });
  assert.ok(tokenFintech.payload.features.allowed_profiles.includes("fintech"));
  assert.strictEqual(tokenFintech.payload.features.specialized_profiles, true);

  // Profile 4: Legal
  const tokenLegal = mintToken({
    customerName: "Acme Legal",
    tier: "developer_pro",
    days: 14,
    nodes: 2,
    profile: "legal",
    privateKeyPem
  });
  assert.ok(tokenLegal.payload.features.allowed_profiles.includes("legal"));

  // Profile 5: All (Enterprise Wildcard)
  const tokenAll = mintToken({
    customerName: "Acme Global Enterprise",
    tier: "developer_pro",
    days: 14,
    nodes: 2,
    profile: "all",
    privateKeyPem
  });
  assert.deepStrictEqual(tokenAll.payload.features.allowed_profiles, ["*"]);
  assert.strictEqual(tokenAll.payload.features.specialized_profiles, true);

  console.log("  PASS: API mintToken properly configures features across all 5 profiles.");

  // ========================================================
  // Test 5: In-RAM Offline Cryptographic Verification
  // ========================================================
  console.log("[TEST 5] Testing offline signature validation and profile gating...");

  const verifiedUniversal = verifyLicense(tokenUniversal.token, { publicKeyPem });
  assert.strictEqual(verifiedUniversal.valid, true);
  assert.strictEqual(verifiedUniversal.customerName, "Acme Universal");
  assert.strictEqual(verifiedUniversal.maxNodes, 2);

  const verifiedHealth = verifyLicense(tokenHealth.token, { publicKeyPem });
  assert.strictEqual(verifiedHealth.valid, true);
  assert.strictEqual(verifiedHealth.customerName, "Acme Health");

  const verifiedAll = verifyLicense(tokenAll.token, { publicKeyPem });
  assert.strictEqual(verifiedAll.valid, true);

  // Profile Assertion: Healthcare profile allows healthcare profile
  assert.doesNotThrow(() => {
    assertProfileAllowed(verifiedHealth, "healthcare");
  }, "Healthcare token must allow healthcare profile");

  // Profile Assertion: Universal token denies specialized healthcare profile
  assert.throws(() => {
    assertProfileAllowed(verifiedUniversal, "healthcare");
  }, FeatureUnauthorizedError, "Universal token must reject specialized healthcare profile");

  // Profile Assertion: All [*] token allows healthcare, fintech, and legal
  assert.doesNotThrow(() => {
    assertProfileAllowed(verifiedAll, "healthcare");
    assertProfileAllowed(verifiedAll, "fintech");
    assertProfileAllowed(verifiedAll, "legal");
  }, "Wildcard token must allow all regulatory profiles");

  console.log("  PASS: Offline Ed25519 signature and profile gating validated.");

  // ========================================================
  // Test 6: Zero-Emoji Compliance & BrandMeWeb Spelling SSOT
  // ========================================================
  console.log("[TEST 6] Auditing Zero-Emoji & BrandMeWeb single-word rule...");

  // Extract the #trial section
  const trialSectionMatch = sdkHtml.match(/<div class="ztds-card[^>]+id="trial"[\s\S]*?<!-- End 14-Day Evaluation Workbench -->/);
  assert.ok(trialSectionMatch, "Could not isolate #trial section in sdk/index.html");
  const trialContent = trialSectionMatch[0];

  const emojiRegex = /[\u{1F300}-\u{1F6FF}\u{1F900}-\u{1F9FF}\u{2600}-\u{26FF}\u{2700}-\u{27BF}]/u;
  assert.ok(!emojiRegex.test(trialContent), "Trial Workbench markup must contain strictly zero emojis");

  assert.ok(!trialContent.includes("Brand Me Web"), "Must never spell 'Brand Me Web'; must be 'BrandMeWeb'");
  assert.ok(trialContent.includes("BrandMeWeb"), "Must contain single-word BrandMeWeb spelling");

  assert.ok(
    !sdkHtml.includes(["github.com", "moxno", "PrivacyScrubber"].join("/")),
    "Must never link to confidential private product repository"
  );

  console.log("  PASS: Zero-emoji, BrandMeWeb spelling, and repository confidentiality verified.");

  // ========================================================
  // Test 7: Public HTTP POST /api/mint-license Escalation Guard
  // ========================================================
  console.log("[TEST 7] Verifying public HTTP POST /api/mint-license blocks unauthenticated escalation...");
  const mintHandler = require("../api/mint-license");
  function callHttp(body) {
    return new Promise((resolve) => {
      const res = {
        statusCode: 200,
        headers: {},
        setHeader(k, v) { this.headers[k] = v; },
        status(c) { this.statusCode = c; return this; },
        json(d) { resolve({ statusCode: this.statusCode, data: d }); return this; },
        end() { resolve({ statusCode: this.statusCode, data: null }); return this; }
      };
      mintHandler({ method: "POST", headers: {}, socket: { remoteAddress: "test-runner" }, body }, res);
    });
  }

  // 7a. Missing email rejected (400)
  const missingEmailRes = await callHttp({ customerName: "Acme Corp", profile: "all" });
  assert.strictEqual(missingEmailRes.statusCode, 400, "Missing corporate email must return 400");

  // 7a-bis. Non-string customerName/email rejected cleanly (400, never 500 TypeError)
  const badTypeRes = await callHttp({ customerName: 12345, email: ["bad"], profile: 99 });
  assert.strictEqual(badTypeRes.statusCode, 400, "Non-string JSON field types must return 400");

  // 7b. Consumer webmail rejected (400)
  const gmailRes = await callHttp({ customerName: "Acme Corp", email: "user@gmail.com", profile: "all" });
  assert.strictEqual(gmailRes.statusCode, 400, "Consumer webmail must return 400");

  // 7c. Unauthenticated attempt to mint enterprise wildcard / 365 days is clamped to developer_eval + universal + 14d
  const savedResend = process.env.RESEND_API_KEY;
  delete process.env.RESEND_API_KEY;
  const clampedRes = await callHttp({
    customerName: "Acme Corp",
    email: "security@acmecorp.io",
    tier: "enterprise_airgapped",
    profile: "all",
    days: 365,
    nodes: 99
  });
  if (savedResend) process.env.RESEND_API_KEY = savedResend;

  assert.strictEqual(clampedRes.statusCode, 200, "Valid corporate email must return 200");
  assert.strictEqual(clampedRes.data.tier, "developer_eval", "Public HTTP mint must hard-lock tier to developer_eval");
  assert.strictEqual(clampedRes.data.profile, "universal", "Public HTTP mint must hard-lock profile to universal");
  assert.deepStrictEqual(clampedRes.data.allowedProfiles, ["universal"], "Public HTTP mint must never grant wildcard [*]");
  assert.strictEqual(clampedRes.data.specializedProfiles, false, "Public HTTP mint must set specialized_profiles=false");
  assert.strictEqual(clampedRes.data.maxNodes, 2, "Public HTTP mint must cap nodes to 2");
  assert.ok(!clampedRes.data.quickstart.docker.includes("agent-gateway"), "Docker snippet must not reference nonexistent agent-gateway image");

  // 7d. Fail-closed in production when RESEND_API_KEY is missing (never leak raw signed tokens)
  const savedVercelEnv = process.env.VERCEL_ENV;
  const savedResendProd = process.env.RESEND_API_KEY;
  process.env.VERCEL_ENV = "production";
  delete process.env.RESEND_API_KEY;
  let prodNoResendRes;
  try {
    prodNoResendRes = await callHttp({
      customerName: "Acme Prod Corp",
      email: "security@acmeprod.io",
      profile: "universal"
    });
  } finally {
    if (savedVercelEnv === undefined) delete process.env.VERCEL_ENV;
    else process.env.VERCEL_ENV = savedVercelEnv;
    if (savedResendProd) process.env.RESEND_API_KEY = savedResendProd;
  }
  assert.strictEqual(prodNoResendRes.statusCode, 503, "Production mint without RESEND_API_KEY must fail closed with HTTP 503");
  assert.strictEqual(prodNoResendRes.data.token, undefined, "Production 503 response must never include a raw signed token");

  // 7e. Upper bounds on customerName/requestedProfile & strict admin days validation
  const oversizedNameRes = await callHttp({
    customerName: "A".repeat(121),
    email: "security@acmecorp.io",
    profile: "universal"
  });
  assert.strictEqual(oversizedNameRes.statusCode, 400, "Oversized customerName (>120 chars) must return 400");

  const oversizedProfileRes = await callHttp({
    customerName: "Acme Corp",
    email: "security@acmecorp.io",
    profile: "custom-" + "x".repeat(50)
  });
  assert.strictEqual(oversizedProfileRes.statusCode, 400, "Oversized profile must return 400");

  const badCharProfileRes = await callHttp({
    customerName: "Acme Corp",
    email: "security@acmecorp.io",
    profile: "universal;rm"
  });
  assert.strictEqual(badCharProfileRes.statusCode, 400, "Invalid characters in profile must return 400");

  const savedAdminSecret = process.env.ZTDS_ADMIN_MINT_SECRET;
  const ephemeralAdminToken = require("crypto").randomBytes(16).toString("hex");
  process.env.ZTDS_ADMIN_MINT_SECRET = ephemeralAdminToken;
  const badDaysRes = await new Promise((resolve) => {
    const res = {
      statusCode: 200,
      headers: {},
      setHeader(k, v) { this.headers[k] = v; },
      status(c) { this.statusCode = c; return this; },
      json(d) { resolve({ statusCode: this.statusCode, data: d }); return this; },
      end() { resolve({ statusCode: this.statusCode, data: null }); return this; }
    };
    mintHandler({
      method: "POST",
      headers: { authorization: `Bearer ${ephemeralAdminToken}` },
      socket: { remoteAddress: "test-runner" },
      body: { customerName: "Acme Admin", email: "admin@acmecorp.io", profile: "universal", days: "abc" }
    }, res);
  });
  if (savedAdminSecret === undefined) delete process.env.ZTDS_ADMIN_MINT_SECRET;
  else process.env.ZTDS_ADMIN_MINT_SECRET = savedAdminSecret;
  assert.strictEqual(badDaysRes.statusCode, 400, "Non-integer admin days must return 400 instead of 500");

  console.log("  PASS: Public HTTP mint escalation guard, input bounds, admin validation, production fail-closed 503, and valid Docker snippet verified.");

  // ========================================================
  // Test 8: Funnel Lift, Honeypot Forms, Appendices & JS Safety
  // ========================================================
  console.log("[TEST 8] Verifying Sticky Nav, collapsible reference, honeypots, and sdk.js runtime safety...");
  assert.ok(sdkHtml.includes('id="trialWorkbenchForm"') && sdkHtml.includes('id="modalTrialForm"'), "Must wrap trial controls in semantic <form> tags");
  assert.ok(sdkHtml.includes('id="trialWbWebsiteConfirm"') && sdkHtml.includes('id="modalTrialWebsiteConfirm"'), "Both trial forms must include H1/H6 website_url_confirm honeypots");
  assert.ok(sdkHtml.includes('name="website_url_confirm"') && sdkHtml.includes('name="org_fax_ext"') && sdkHtml.includes('name="botcheck"'), "Missing H1/H6 honeypot field names in sdk/index.html");
  assert.ok(!sdkHtml.includes('value="Acme AI Technologies"'), "Must not prefill #trialWorkbenchCompany with synthetic Acme value");
  assert.ok(sdkHtml.includes('aria-label="Page Sections"') && sdkHtml.includes('href="#sdk-reference-appendices"'), "Missing Sticky Section Nav in sdk/index.html");

  const sdkAppendixIds = [
    "sdk-appendix-architecture",
    "sdk-appendix-surfaces",
    "sdk-appendix-ip",
    "sdk-appendix-compatibility",
    "sdk-appendix-cicd"
  ];
  for (const id of sdkAppendixIds) {
    assert.ok(sdkHtml.includes(`id="${id}"`), `Missing collapsible reference appendix id="${id}"`);
  }
  assert.ok(sdkHtml.includes('id="btnToggleSdkAppendices"'), "Missing #btnToggleSdkAppendices control");
  assert.ok(sdkHtml.includes('/styles.css?v=20261122') && sdkHtml.includes('/assets/js/pages/sdk.js?v=20261122'), "Missing cache-busted ?v=20261122 assets");

  const trialPos = sdkHtml.indexOf('id="trial"');
  const connectorsPos = sdkHtml.indexOf('id="connectors"');
  assert.ok(trialPos > 0 && connectorsPos > trialPos, "#trial workbench must sit ahead of #connectors in funnel order");

  const sdkJs = fs.readFileSync(path.join(__dirname, "../assets/js/pages/sdk.js"), "utf8");
  assert.ok(!sdkJs.includes("alert("), "sdk.js must not use blocking browser alert() dialogs");
  assert.ok(!sdkJs.includes("innerHTML"), "Strict CSP forbids innerHTML in sdk.js");
  assert.ok(sdkJs.includes("website_url_confirm") && sdkJs.includes("org_fax_ext") && sdkJs.includes("botcheck"), "sdk.js must transmit H1/H6 honeypot fields");
  assert.ok(sdkJs.includes("window.ztdsCopy(copyVal, () =>"), "sdk.js must pass function callback to window.ztdsCopy");
  console.log("  PASS: Funnel lift, collapsible reference, honeypots, cache-busters, and sdk.js safety verified.");

  console.log("\n[SUCCESS] All Trial Workbench verification tests passed with 100% compliance.");
}

runTests().catch(err => {
  console.error("\n[FAIL] Test suite encountered an error:", err);
  process.exit(1);
});
