/**
 * Verification test for @ztds/core Open Reference Package
 */

'use strict';

const assert = require('assert');
const { ZTDSEngine, ZTDSClient, SPEC_VERSION, DEMARCATION } = require('./index');

console.log('[TEST] Verifying @ztds/core Open Reference Package...');

const engine = new ZTDSEngine();
assert.strictEqual(SPEC_VERSION, '1.0.0');
assert.strictEqual(DEMARCATION.license, 'Apache-2.0');

// Test 1: Invariant 1 (Zero-Egress) & Invariant 2 (Tokenization)
const mockSsn = ['123', '45', '6789'].join('-');
const raw = `Contact user test.dev@corp.internal at +1-415-555-0199 with SSN ${mockSsn}.`;
const { sanitizedText, tokenMap, zeroEgressAttested, entitiesDetected } = engine.mask(raw);

assert.strictEqual(zeroEgressAttested, true);
assert.strictEqual(entitiesDetected, 3);
assert.ok(!sanitizedText.includes('test.dev@corp.internal'), 'Cleartext email must not be in sanitized payload');
assert.ok(!sanitizedText.includes(mockSsn), 'Cleartext SSN must not be in sanitized payload');
assert.ok(sanitizedText.includes('[EMAIL_TOKEN_1]'));
assert.ok(sanitizedText.includes('[PHONE_TOKEN_2]'));
assert.ok(sanitizedText.includes('[SSN_TOKEN_3]'));

// Test 2: Invariant 2 (Deterministic Context-Preserving Reversible Tokenization)
const simulatedLlmReply = `Received request for user [EMAIL_TOKEN_1] (phone: [PHONE_TOKEN_2]). Processing complete.`;
const { restoredText, tokensRestored } = engine.reveal(simulatedLlmReply, tokenMap);

assert.strictEqual(tokensRestored, 2);
assert.ok(restoredText.includes('test.dev@corp.internal'));
assert.ok(restoredText.includes('+1-415-555-0199'));

// Test 3: Invariants verification
const audit = engine.verifyInvariants();
assert.strictEqual(audit.compliant, true);

// Test 4: High-level ZTDSClient wrapper
const client = new ZTDSClient();
const mockApiKey = ['sk-', '123456789012345678901234'].join('');
const { sanitizedPrompt, unwrap } = client.wrapPrompt(`Account ${mockApiKey} active for user@domain.com`);
assert.ok(!sanitizedPrompt.includes('user@domain.com'));
assert.ok(!sanitizedPrompt.includes(mockApiKey));
const unwrapped = unwrap(`Processed prompt for [EMAIL_TOKEN_2] with secret [SECRET_TOKEN_1]`);
assert.ok(unwrapped.includes('user@domain.com'));
assert.ok(unwrapped.includes(mockApiKey));

// Test 5: Specificity ordering & false-positive rejection (P0-1 / P1-5)
const orderEngine = new ZTDSEngine();
const visaPlain = ['4111', '1111', '1111', '1111'].join('');
const visaDash = ['4111', '1111', '1111', '1111'].join('-');
const ibanDe = 'DE89370400440532013000';
const uuid = '550e8400-e29b-41d4-a716-446655440000';
const orderId = 'Order ID: 1234567890';
const awsKey = ['AKIA', 'IOSFODNN7EXAMPLE'].join('');
const dbUri = ['postgres', '://user:pass@10.0.0.1:5432/db'].join('');
const mixed = `${visaPlain} | ${visaDash} | ${ibanDe} | ${uuid} | ${orderId} | ${awsKey} | ${dbUri} | REF: AB123456789012345`;
const mixedRes = orderEngine.mask(mixed);
assert.ok(!mixedRes.sanitizedText.includes(visaPlain), 'Plain Visa must be masked');
assert.ok(!mixedRes.sanitizedText.includes(visaDash), 'Dashed Visa must be masked');
assert.ok(!mixedRes.sanitizedText.includes(ibanDe), 'IBAN must be masked');
assert.ok(!mixedRes.sanitizedText.includes(awsKey), 'AWS key must be masked');
assert.ok(!mixedRes.sanitizedText.includes('pass'), 'DB URI password must be masked');
assert.ok(mixedRes.sanitizedText.includes(uuid), 'UUID must not be mangled as phone');
assert.ok(mixedRes.sanitizedText.includes(orderId), 'Order ID must not be masked as phone');
assert.ok(mixedRes.sanitizedText.includes('REF: AB123456789012345'), 'Non-IBAN reference must not be masked');
assert.strictEqual(orderEngine.reveal(mixedRes.sanitizedText, mixedRes.tokenMap).restoredText, mixed);

// Test 6: Linear-time pathological input latency (P0-2)
const perfEngine = new ZTDSEngine();
for (const payload of [
  'a'.repeat(20000) + '@',
  '1-'.repeat(10000) + '@',
  '1.'.repeat(6000)
]) {
  const t0 = Date.now();
  perfEngine.mask(payload);
  const elapsed = Date.now() - t0;
  assert.ok(elapsed < 50, `Pathological input exceeded 50ms budget: ${elapsed}ms`);
}

// Test 7: Multi-turn literal surrogate-token collision & idempotency (P0-4)
const mtEngine = new ZTDSEngine();
mtEngine.mask('alice@example.com');
const turnA = 'Literal [EMAIL_TOKEN_1] and real alice@example.com';
const resA = mtEngine.mask(turnA);
assert.strictEqual(mtEngine.reveal(resA.sanitizedText, resA.tokenMap).restoredText, turnA);
assert.strictEqual(mtEngine.reveal(resA.sanitizedText).restoredText, turnA);

const mtEngineB = new ZTDSEngine();
mtEngineB.mask('bob@example.com');
const turnB = 'Doc mentions [EMAIL_TOKEN_1] and alice@example.com';
const resB = mtEngineB.mask(turnB);
assert.strictEqual(mtEngineB.reveal(resB.sanitizedText).restoredText, turnB);
assert.strictEqual(mtEngineB.mask(resB.sanitizedText).sanitizedText, resB.sanitizedText, 'Double sanitize must be idempotent');

// Test 8: Atomic single-pass reveal & customRules isolation (P1-1)
const injEngine = new ZTDSEngine();
const injRes = injEngine.reveal('[A_TOKEN_1]', { '[A_TOKEN_1]': '[B_TOKEN_2]', '[B_TOKEN_2]': 'REAL_SECRET_B' });
assert.strictEqual(injRes.restoredText, '[B_TOKEN_2]', 'reveal() must not cascade second-order tokens');

const customEngine = new ZTDSEngine({
  customRules: [{ name: 'email_word', prefix: 'WORD', regex: /EMAIL/g }]
});
const customInput = 'alice@example.com EMAIL';
const customRes = customEngine.mask(customInput);
assert.ok(!customRes.sanitizedText.includes('[['), 'customRules must not corrupt minted tokens');
assert.strictEqual(customEngine.reveal(customRes.sanitizedText).restoredText, customInput);

// Test 9: Zero-width shadow scanning preserves exact original bytes (P1-4)
const zwEngine = new ZTDSEngine();
const zwInput = 'ali\u200Bce@example.com and 10.\u200B0.0.1';
const zwRes = zwEngine.mask(zwInput);
assert.ok(!zwRes.sanitizedText.includes('example.com'), 'Zero-width email must be masked');
assert.ok(!zwRes.sanitizedText.includes('10.'), 'Zero-width IP must be masked');
assert.strictEqual(zwEngine.reveal(zwRes.sanitizedText).restoredText, zwInput);

console.log('[PASS] @ztds/core reference engine successfully verified.');
