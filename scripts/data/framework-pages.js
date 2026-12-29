'use strict';
/**
 * Content source for /frameworks/ hub + spokes.
 * Every factual external claim here was verified against primary sources on 2026-11-03
 * (OWASP GenAI LLM Top 10 2025 numbering, NIST AI 600-1 July 2024, MCP stdio transport,
 * HIPAA 45 CFR 164.514(b)(2)/(c), GDPR Arts. 5(1)(c), 25, 28, 32 and Recital 26).
 * Neutrality guard: no prices, no internal mechanism terms, no third-party library names.
 */

const REL_STD = { name: 'Zero-Trust Data Sanitization (ZTDS RFC v1.0)', url: '/standard/', note: 'The four invariants referenced on this page.' };
const REL_COMP = { name: 'Global Regulatory Compliance Matrix', url: '/compliance/', note: 'Cross-framework statutory mapping.' };
const REL_SCAN = { name: 'Perimeter Scanner', url: '/scanner/', note: 'Browser-based egress audit with local receipts.' };
const REL_MCP = { name: 'MCP Security Architecture', url: '/mcp/', note: 'In-RAM gateway for Model Context Protocol traffic.' };
const REL_BLUE = { name: 'LangChain PII Redaction & RAG Blueprints', url: '/blueprints/', note: 'Integration recipes for LangChain, agent, and retrieval stacks.' };
const REL_CISO = { name: 'Shadow AI Governance Framework & CISO Pack', url: '/ciso/', note: 'Vendor-questionnaire and safe harbor material.' };
const REL_BENCH = { name: 'AI DLP Latency Benchmark (2026)', url: '/benchmarks/', note: 'In-RAM surrogate latency vs. cloud DLP proxy benchmarks.' };
const REL_SDK = { name: 'LLM PII Tokenization SDK', url: '/sdk/', note: 'Node.js, Python, and WASM connectors for pre-egress tokenization.' };
const REL_WP = { name: 'Zero-Egress AI Architecture Whitepaper', url: '/whitepaper/', note: 'Formal data-plane proofs, entropy bounds, and breach analysis.' };

const INVARIANTS = [
  '<strong>Invariant 1 &mdash; Zero cleartext egress:</strong> identifiers are replaced before any network socket call leaves the host boundary.',
  '<strong>Invariant 2 &mdash; Deterministic reversible surrogates:</strong> tokens such as <code>[EMAIL_1]</code> preserve syntax and meaning so the model remains useful, and the mapping is restored locally.',
  '<strong>Invariant 3 &mdash; Volatile RAM isolation:</strong> the token map lives in host memory only and is zeroized at the end of the session.',
  '<strong>Invariant 4 &mdash; Zero external subprocessors:</strong> no third party participates in the sanitization step.'
];

const PAGES = [
  {
    slug: 'owasp-llm02-sensitive-information-disclosure',
    crumb: 'OWASP LLM02 Sensitive Information Disclosure',
    tag: 'OWASP LLM Top 10 2025',
    blurb: 'Maps pre-egress tokenization to OWASP LLM02:2025 and states what it does not cover.',
    title: 'OWASP LLM02 Sensitive Information Disclosure: PII Controls',
    desc: 'How client-side PII tokenization reduces exposure under OWASP LLM02:2025 Sensitive Information Disclosure, with a control map and explicit coverage limits.',
    keywords: 'OWASP LLM02, Sensitive Information Disclosure, LLM Top 10 2025, PII redaction LLM, prompt data leakage, client-side sanitization, ZTDS',
    headline: 'OWASP LLM02:2025 Sensitive Information Disclosure mapped to ZTDS pre-egress sanitization',
    badge: 'OWASP LLM TOP 10 2025 · LLM02',
    h1: 'OWASP LLM02 Sensitive Information Disclosure: <span class="block text-emerald-700 hero-display-line mt-0.5">Controlling PII Before It Reaches the Model</span>',
    lead: 'OWASP classifies Sensitive Information Disclosure as LLM02 (2025). ZTDS tokenizes personal data, secrets, and identifiers in volatile client memory before any prompt leaves the host.',
    summary: [
      'LLM02:2025 describes applications that expose confidential data, proprietary information, or private user details because sensitive content was not sanitized or filtered. In practice, much of that exposure begins upstream: employees and agents paste customer records, credentials, and case files into prompts that leave the organization.',
      'ZTDS RFC v1.0 places a deterministic sanitization step inside the client, so the provider only receives surrogate tokens. The original values never cross the network boundary and the token map is destroyed with the session.'
    ],
    mapTitle: 'Control Map: LLM02 Exposure Paths and ZTDS Position',
    mapHeaders: ['Exposure path', 'Risk', 'ZTDS position'],
    mapRows: [
      ['Pasted prompts', 'Customer or employee identifiers reach a third-party provider and its retention systems.', 'Directly addressed. Identifiers are tokenized in RAM before transmission (Invariants 1 and 2).'],
      ['Uploaded documents', 'Contracts, clinical notes, and spreadsheets carry structured identifiers into model context.', 'Directly addressed for structured identifiers; free-text context is reduced through specialized profiles.'],
      ['Agent tool output', 'Tool results returned to the model contain secrets or records.', 'Addressed when the tool call passes through the local gateway (see the MCP mapping).'],
      ['Model output', 'The model reveals memorized training data or prior session content.', 'Out of scope. This requires provider-side and application-side output controls.'],
      ['Provider logging', 'Prompts are retained by the provider and later exposed.', 'Reduced. The provider stores tokens rather than original values.']
    ],
    apply: [
      'ZTDS contributes four invariants to an LLM02 control set:',
      INVARIANTS,
      'Teams typically evidence the control with a local SHA-256 compliance receipt generated at sanitization time, which records entity categories and counts without recording the values themselves.'
    ],
    limits: [
      'It does not mitigate prompt injection (LLM01) or excessive agency (LLM06). Those require separate controls.',
      'It does not prevent a model from emitting sensitive data it learned during training.',
      'Free-text narratives can still carry contextual quasi-identifiers that no pattern-based method removes completely.',
      'It is a technical control, not an OWASP certification. OWASP does not certify products against its Top 10.'
    ],
    faq: [
      { q: 'Which OWASP item covers sensitive data leaving through prompts?', a: 'In the 2025 OWASP Top 10 for LLM Applications, Sensitive Information Disclosure is LLM02:2025. Pre-egress tokenization reduces the amount of sensitive data that reaches a provider, which narrows the input-side exposure that LLM02 describes.' },
      { q: 'Does ZTDS stop an LLM from leaking training data?', a: 'No. ZTDS operates before data leaves the client. It cannot control what a model memorized during training or what it generates; output filtering and provider assurances address that path.' },
      { q: 'How is the control evidenced to an auditor?', a: 'The sanitization step can emit a local SHA-256 compliance receipt listing entity categories and counts. The receipt contains no original values, so it can be shared with auditors without creating a new disclosure.' }
    ],
    related: [REL_STD, REL_BENCH, REL_WP, REL_SCAN, REL_COMP]
  },
  {
    slug: 'nist-ai-rmf-generative-ai-profile-pii',
    crumb: 'NIST AI RMF Generative AI Profile',
    tag: 'NIST AI 600-1',
    blurb: 'Places ZTDS across GOVERN, MAP, MEASURE, and MANAGE for generative AI data privacy risk.',
    title: 'NIST AI RMF Generative AI Profile: PII Sanitization Mapping',
    desc: 'Maps ZTDS client-side PII sanitization to the NIST AI RMF functions and the AI 600-1 Generative AI Profile data privacy risk, with honest scope limits.',
    keywords: 'NIST AI RMF, NIST AI 600-1, Generative AI Profile, GOVERN MAP MEASURE MANAGE, AI data privacy risk, PII sanitization, ZTDS',
    headline: 'NIST AI RMF Generative AI Profile (AI 600-1) data privacy risk mapped to ZTDS',
    badge: 'NIST AI RMF · AI 600-1 GENERATIVE AI PROFILE',
    h1: 'NIST AI RMF Generative AI Profile: <span class="block text-emerald-700 hero-display-line mt-0.5">Where PII Sanitization Fits</span>',
    lead: 'NIST AI 600-1 defines generative AI privacy risks under the AI Risk Management Framework. This guide maps client-side tokenization controls across Govern, Map, Measure, and Manage.',
    summary: [
      'The AI RMF is voluntary. It organizes risk work into GOVERN, MAP, MEASURE, and MANAGE, and the Generative AI Profile applies those functions to risks that are new or amplified by generative systems, including data privacy.',
      'ZTDS is a technical control that sits mostly in MANAGE, produces evidence for MEASURE, and depends on data-flow knowledge from MAP and policy from GOVERN. It does not make an organization NIST compliant, because the framework is not a certification scheme.'
    ],
    mapTitle: 'NIST AI RMF Generative AI Profile PII Control Map',
    mapHeaders: ['AI RMF function', 'What the organization does', 'ZTDS contribution'],
    mapRows: [
      ['GOVERN', 'Sets policy on what data may be sent to external models and who owns the decision.', 'Gives policy a concrete enforcement point: sanitization before egress is testable and auditable.'],
      ['MAP', 'Identifies where personal data and confidential content enter prompts, retrieval, and agent tools.', 'Entity category counts from sanitization runs show which data types actually flow toward models.'],
      ['MEASURE', 'Tests whether controls work and tracks leakage metrics.', 'Local compliance receipts and the browser-based scanner provide repeatable egress evidence.'],
      ['MANAGE', 'Applies controls and responds to incidents.', 'Pre-egress tokenization reduces the data exposed if a provider or integration is compromised.']
    ],
    apply: [
      'A practical sequence for a security or risk team:',
      [
        'Record in GOVERN policy that regulated identifiers must be tokenized before reaching any external model.',
        'Use MAP workshops to list the channels: chat interfaces, document upload, retrieval pipelines, and agent tools.',
        'Run sanitization on a representative corpus and keep the receipts as MEASURE evidence.',
        'Treat any channel that bypasses the local step as a MANAGE finding with an owner and a due date.'
      ]
    ],
    limits: [
      'The AI RMF and AI 600-1 are voluntary guidance. There is no formal NIST certification a product can obtain.',
      'ZTDS addresses data privacy exposure at the client boundary. Other profile risks, such as confabulation or harmful content, need other controls.',
      'The mapping above is an interpretation by the ZTDS consortium, not an endorsement by NIST.'
    ],
    faq: [
      { q: 'Is there a NIST certification for AI RMF compliance?', a: 'No. The NIST AI Risk Management Framework and the AI 600-1 Generative AI Profile are voluntary guidance. Organizations describe how their controls align with the framework, but NIST does not certify products or programs.' },
      { q: 'Which AI RMF function does client-side sanitization support most directly?', a: 'MANAGE, because tokenizing identifiers before egress is a risk treatment. It also supports MEASURE through local receipts and MAP through entity category counts.' },
      { q: 'Does AI 600-1 mention data privacy?', a: 'Yes. The Generative AI Profile identifies data privacy as one of its generative AI risk categories, covering concerns such as personal data in training and inputs and unintended disclosure.' }
    ],
    related: [REL_STD, REL_COMP, REL_CISO, REL_WP]
  },
  {
    slug: 'eu-ai-act-article-10-data-governance',
    dateModified: '2026-12-07T00:00:00Z',
    crumb: 'EU AI Act Article 10 Data Governance',
    tag: 'EU AI Act',
    blurb: 'Describes how pre-ingestion sanitization supports Article 10 data governance practices.',
    title: 'EU AI Act Article 10 Data Governance: PII Sanitization Role',
    desc: 'How sanitizing personal data before dataset assembly and model ingestion supports EU AI Act Article 10 data governance, and where obligations remain.',
    keywords: 'EU AI Act Article 10, data governance, high-risk AI systems, training data personal data, data minimization, PII sanitization, ZTDS',
    headline: 'EU AI Act Article 10 data governance and the role of pre-ingestion PII sanitization',
    badge: 'EU AI ACT · ARTICLE 10 · DATA GOVERNANCE',
    h1: 'EU AI Act Article 10 Data Governance: <span class="block text-emerald-700 hero-display-line mt-0.5">What Sanitization Contributes</span>',
    lead: 'EU AI Act Article 10 governs training, validation, and testing datasets for high-risk systems. Sanitizing personal data before ingestion supports these practices without transferring provider obligations.',
    summary: [
      'Article 10 requires providers of high-risk AI systems to apply data governance across collection, annotation, labelling, cleaning, aggregation, suitability checks, and bias examination.',
      'These duties cover training, validation, and testing sets for trained models, and testing sets alone for non-training systems.',
      'Where datasets are assembled from operational records, removing direct identifiers before the data reaches annotation tools, fine-tuning jobs, or external model services reduces the personal data in scope. ZTDS provides that step as a deterministic, reversible, client-side operation.',
      'Under the Digital Omnibus on AI (Regulation (EU) 2026/1744, in force July 2026), compliance dates for stand-alone Annex III high-risk AI obligations—including Article 10 data governance and logging—apply from December 2, 2027 (and August 2, 2028 for Annex I embedded regulated products), while prohibited AI practices (February 2025), GPAI provider rules (August 2025), and Article 50 transparency duties remain in force.'
    ],
    mapTitle: 'Dataset Lifecycle Mapping',
    mapHeaders: ['Lifecycle stage', 'Governance concern', 'ZTDS position'],
    mapRows: [
      ['Collection and export', 'Operational records contain direct identifiers that the dataset does not need.', 'Tokenize identifiers at export time so the dataset carries surrogates only.'],
      ['Preparation and annotation', 'Annotators and tools see personal data unnecessarily.', 'Annotation proceeds on tokenized text; the mapping stays with the data controller.'],
      ['Fine-tuning and evaluation', 'External services receive records for training or testing.', 'The external service receives tokens, not original values (Invariants 1 and 4). Special-category data processed for bias detection under Article 10(5) must not be transmitted to or accessed by other parties, so keep that processing local.'],
      ['Inference-time inputs (not an Article 10 data set)', 'Live prompts to a deployed system include personal data. Article 10 addresses training, validation, and testing data sets. For input data, the Act separately requires a deployer that controls it to ensure it is relevant and sufficiently representative (Article 26(4)), which is not a privacy requirement.', 'Tokenization before egress reduces what a provider can retain. That is a GDPR matter, not an Article 10 or Article 26(4) requirement.']
    ],
    apply: [
      'Use the four invariants as the sanitization contract for dataset work:',
      INVARIANTS,
      'Document the sanitization profile used for each dataset version so reviewers can see which entity categories were removed.'
    ],
    limits: [
      'Article 10 duties rest on the provider of the high-risk system. A tool does not transfer or discharge them.',
      'Sanitization does not address representativeness, bias examination, or error assessment of datasets.',
      'Article 10(5) allows providers to exceptionally process special categories of personal data where strictly necessary for bias detection and correction, only if the purpose cannot be met with synthetic or anonymised data and subject to safeguards that include pseudonymisation and a ban on transmission to other parties. Removing identifiers can conflict with that purpose, so choose the sanitization profile per dataset.',
      'Whether a given system is high-risk is a legal classification that requires its own analysis.',
      'This page is not a conformity assessment and carries no authority from EU institutions.'
    ],
    faq: [
      { q: 'Does EU AI Act Article 10 require removing personal data from training sets?', a: 'Article 10 requires appropriate data governance and management practices for datasets used by high-risk AI systems. Minimizing personal data is one practice that supports it, but the Article does not prescribe a single technique and the obligation stays with the provider.' },
      { q: 'Can sanitization make a system compliant with the EU AI Act?', a: 'No. Sanitization supports one area, data handling. Compliance requires a full assessment of the system classification and every applicable obligation.' },
      { q: 'Why use reversible tokens instead of deleting identifiers?', a: 'Reversible surrogates keep text coherent for annotation and model use, and the controller can restore original values locally when a legitimate need arises, while the external party never holds them.' },
      { q: 'What is the current EU AI Act high-risk enforcement timeline under Regulation (EU) 2026/1744?', a: 'Under the Digital Omnibus on AI (Regulation (EU) 2026/1744), stand-alone Annex III high-risk AI obligations (including Article 10 data governance and logging) apply from December 2, 2027, and Annex I embedded regulated products from August 2, 2028, while prohibited practices, GPAI duties, and Article 50 transparency obligations remain active.' }
    ],
    related: [REL_STD, REL_COMP, REL_BLUE, REL_WP, REL_CISO]
  },
  {
    slug: 'gdpr-article-25-32-ai-prompts',
    dateModified: '2026-12-20T00:00:00Z',
    crumb: 'GDPR Articles 25 and 32 for AI Prompts',
    tag: 'GDPR',
    blurb: 'Explains data protection by design and security of processing for prompts sent to AI providers.',
    title: 'GDPR Pseudonymization for AI Prompts (Art. 25 & 32) | ZTDS.ai',
    desc: 'How client-side GDPR pseudonymization of AI prompts supports Article 25 design and Article 32 security under Recital 26 risk-minimization boundaries.',
    keywords: 'gdpr pseudonymization, gdpr article 32 ai prompts, gdpr article 25 ai, pseudonymization vs anonymization, llm privacy, ZTDS',
    headline: 'GDPR Articles 25 and 32 applied to prompts sent to AI providers through client-side pseudonymization',
    badge: 'GDPR · ARTICLE 25 · ARTICLE 32 · RECITAL 26',
    h1: 'GDPR Articles 25 and 32 for AI Prompts: <span class="block text-emerald-700 hero-display-line mt-0.5">Pseudonymization Before Egress</span>',
    lead: 'Client-side surrogate tokenization before AI egress supports GDPR minimization, data protection by design (Art. 25), and security (Art. 32). Pseudonymized prompts remain personal data under Recital 26.',
    summary: [
      'Article 5(1)(c) requires data minimisation. Article 25 requires data protection by design and by default and names pseudonymisation as an example of an appropriate measure. Article 32 requires appropriate technical and organisational measures and names pseudonymisation as an example.',
      'ZTDS tokenizes identifiers in client memory so the provider receives surrogates. Because the controller can reverse the mapping, the result is pseudonymised data, which Recital 26 says remains personal data when additional information exists. The benefit is a smaller disclosure to the provider and a stronger Article 32 posture, not an exemption.'
    ],
    mapTitle: 'Article-Level Mapping',
    mapHeaders: ['Provision', 'Obligation', 'ZTDS contribution'],
    mapRows: [
      ['Article 5(1)(c)', 'Personal data must be adequate, relevant, and limited to what is necessary.', 'Only surrogates needed for the task leave the client.'],
      ['Article 25', 'Data protection by design and by default.', 'Sanitization is built into the workflow rather than left to user discipline.'],
      ['Article 28', 'Processor obligations when a processor handles personal data.', 'Reduces the personal data a provider receives. Whether an agreement is still required is the controller\'s own analysis.'],
      ['Article 32', 'Security of processing, including pseudonymisation.', 'Pseudonymisation is applied before egress with local evidence receipts.'],
      ['Recital 26', 'Pseudonymised data stays personal data when re-identification is possible.', 'Acknowledged: the mapping is retained by the controller and never leaves volatile memory.']
    ],
    apply: [
      'A defensible rollout combines the technical control with documentation:',
      [
        'Record the sanitization step in the record of processing activities and the data protection impact assessment.',
        'Keep the token map in volatile memory only and zeroize it at session end (Invariant 3).',
        'Retain the local receipts as evidence of the measure operating.',
        'Review the provider agreement with counsel instead of assuming the sanitization removes the need for one.'
      ]
    ],
    limits: [
      'It does not make data anonymous. Under Recital 26, pseudonymised data remains personal data where additional information can re-identify.',
      'It does not remove the need to assess lawful basis, purpose limitation, or international transfer rules.',
      'Free-text can include indirect identifiers that pattern-based methods cannot guarantee to catch.',
      'This page is not legal advice and is not a regulator position.'
    ],
    faq: [
      { q: 'Is tokenized prompt data still personal data under GDPR?', a: 'It can be. Recital 26 states that pseudonymised data which could be attributed to a person with additional information is still personal data. Client-side tokenization reduces what the provider receives but does not by itself make data anonymous.' },
      { q: 'Does pre-egress sanitization remove the need for a data processing agreement?', a: 'Not automatically. It reduces the personal data a provider receives, which can change the analysis, but the controller must make that determination with counsel for its own facts.' },
      { q: 'Which GDPR articles does client-side sanitization support?', a: 'It supports the minimisation principle in Article 5(1)(c), data protection by design in Article 25, and the security of processing in Article 32, which names pseudonymisation as an example of an appropriate measure.' }
    ],
    codeExample: {
      title: 'GDPR Art. 32 Pre-Egress Prompt Pseudonymization + Local SHA-256 Receipt (Python)',
      lang: 'python',
      code: `import hashlib, json
from ztds import sanitize, restore, zeroize

session_id = "gdpr-support-req-42"
prompt = "Draft a follow-up for alice@example.com regarding contract renewal."

# Step 1: Pseudonymize in local volatile RAM before network egress
clean_prompt, token_map = sanitize(prompt, session_id=session_id)
# -> "Draft a follow-up for [EMAIL_1] regarding contract renewal."

# Step 2: Emit local Art. 32 audit receipt (categories & counts only — zero PII)
receipt = {
    "session_ref": hashlib.sha256(session_id.encode()).hexdigest()[:16],
    "token_count": len(token_map),
    "payload_sha256": hashlib.sha256(clean_prompt.encode()).hexdigest(),
}
print(json.dumps(receipt))

# Step 3: Send only clean_prompt to the LLM, restore locally, then zeroize RAM
llm_reply = f"Sent renewal summary to {list(token_map.keys())[0]}."
final_reply = restore(llm_reply, session_id=session_id)
zeroize(session_id)`,
      caption: 'Uses the MIT-licensed ztds Python reference package. The reversible mapping remains strictly inside local host memory and is destroyed when zeroize() runs.'
    },
    related: [{ name: 'Pseudonymization vs Anonymization', url: '/frameworks/pseudonymization-vs-anonymization/', note: 'Compare reversible GDPR pseudonymization against irreversible anonymization for AI.' }, REL_COMP, REL_CISO, REL_WP, REL_STD]
  },
  {
    slug: 'hipaa-safe-harbor-llm-prompts',
    crumb: 'HIPAA Safe Harbor for LLM Prompts',
    tag: 'HIPAA',
    blurb: 'Shows how 18-identifier removal applies to clinical text sent to language models.',
    title: 'HIPAA Safe Harbor for LLM Prompts: 18 Identifier Removal',
    desc: 'How the 45 CFR 164.514(b)(2) Safe Harbor 18-identifier method applies to clinical text sent to language models, with re-identification code rules and limits.',
    keywords: 'HIPAA Safe Harbor, 45 CFR 164.514, 18 identifiers, LLM clinical text, PHI de-identification, re-identification code, covered entity AI, ZTDS',
    headline: 'HIPAA Safe Harbor de-identification applied to clinical text sent to language models',
    badge: 'HIPAA · 45 CFR 164.514(b)(2) · SAFE HARBOR',
    h1: 'HIPAA Safe Harbor for LLM Prompts: <span class="block text-emerald-700 hero-display-line mt-0.5">Removing the 18 Identifiers Before Egress</span>',
    lead: 'HIPAA Safe Harbor (45 CFR 164.514(b)(2)) de-identifies clinical data by removing 18 identifier categories when no re-identification knowledge exists. Client-side tokenization prepares notes before model egress.',
    summary: [
      'Safe Harbor is a rule-based method. It lists identifier categories of the individual and of relatives, employers, and household members that must be removed, including names, geographic subdivisions smaller than a state, date elements other than year, contact numbers, and record numbers.',
      'Section 164.514(c) lets a covered entity assign a re-identification code unrelated to patient attributes, kept unshared with any external party.',
      'Ephemeral session surrogates mapped strictly in volatile client memory satisfy that constraint, whereas deterministic hashes derived from patient values do not.'
    ],
    mapTitle: 'Identifier Handling in Clinical Text',
    mapHeaders: ['Identifier category', 'Typical form in prompts', 'Required handling'],
    mapRows: [
      ['Names', 'Patient, relative, and clinician names in notes.', 'Replace with a surrogate such as [NAME_1].'],
      ['Dates', 'Admission, discharge, and birth dates.', 'Remove all date elements except year. Ages over 89, and any year indicating such an age, must be removed or aggregated into a single category of 90 or older.'],
      ['Contact and record numbers', 'Telephone, email, medical record and account numbers.', 'Replace with typed surrogates.'],
      ['Geographic data', 'Street addresses, small-area locations.', 'Remove below the state level except as the rule permits.'],
      ['Free-text context', 'Narrative details that could single out a person.', 'Specialized profiles reduce risk; residual review remains required.'],
      ['Excluded desktop agent modes', 'Enterprise BAAs often exclude desktop agentic modes such as Claude Cowork.', 'Strip all 18 Safe Harbor identifiers in workstation RAM before clinical text enters non-BAA agent contexts.']
    ],
    apply: [
      'To keep the re-identification code consistent with Section 164.514(c):',
      [
        'Generate surrogates as session counters, not as hashes or transforms of the original values.',
        'Keep the mapping on the covered entity's side in volatile memory and never transmit it.',
        'Zeroize the mapping when the session ends unless the covered entity has a documented reason to retain it.',
        'Retain a local receipt of entity categories and counts as evidence of the step.'
      ]
    ],
    limits: [
      'Safe Harbor requires no actual knowledge that the remaining information could identify an individual. A tool cannot establish that on its own.',
      'Clinical narratives can contain details that identify a person outside the 18 categories; expert determination is the alternative method for those cases.',
      'European regulators treat longitudinal server-side pseudonymization as personal data under GDPR Recital 26 when linkability persists (Garante €7M and CNIL €5M IQVIA rulings); reversible tokenization remains a technical safeguard, not blanket GDPR exemption.',
      'This page is not a legal opinion and does not constitute a determination by HHS.',
      'Business associate and contractual questions remain separate from the de-identification method.'
    ],
    faq: [
      { q: 'What does the HIPAA Safe Harbor method require?', a: 'Under 45 CFR 164.514(b)(2), the covered entity removes 18 listed categories of identifiers and has no actual knowledge that the remaining information could identify an individual. If both hold, the information is treated as de-identified.' },
      { q: 'Can reversible surrogates be used under Safe Harbor?', a: 'A code that permits re-identification is allowed under 164.514(c) if it is not derived from or related to information about the individual, is not otherwise capable of being translated to identify the individual, the code is not used or disclosed for other purposes, and the covered entity does not disclose the mechanism for re-identification. Random session surrogates whose mapping stays only on the covered entity's side meet that design constraint.' },
      { q: 'Is Safe Harbor enough for free-text clinical notes?', a: 'Not always. Free text can carry identifying details beyond the listed categories. Where residual risk remains, the expert determination method or additional review is the appropriate route.' },
      { q: 'Why does pre-egress Safe Harbor matter for desktop agents like Claude Cowork?', a: 'Standard enterprise AI BAAs cover core web chat while excluding agentic desktop or connector modes such as Claude Cowork. Removing all 18 identifiers in local memory keeps raw ePHI out of non-BAA channels, backed by a local SHA-256 execution receipt.' }
    ],
    related: [REL_COMP, REL_STD, REL_SCAN]
  },
  {
    slug: 'mcp-stdio-pii-sanitization',
    dateModified: '2026-12-25T00:00:00Z',
    crumb: 'MCP stdio PII Sanitization',
    tag: 'Model Context Protocol',
    blurb: 'Describes a local gateway that sanitizes JSON-RPC traffic over the MCP stdio transport.',
    title: 'How to Secure an MCP Server: stdio PII Sanitization | ZTDS.ai',
    desc: 'How to secure an MCP server on stdio: wrap JSON-RPC tool calls with an in-RAM PII sanitization gateway so prompts and tool results never leak cleartext.',
    keywords: 'mcp server security, how to secure mcp server, mcp security best practices, model context protocol stdio, json-rpc pii sanitization, ZTDS',
    headline: 'Sanitizing Model Context Protocol stdio traffic with a local in-memory gateway',
    badge: 'MODEL CONTEXT PROTOCOL · STDIO · JSON-RPC',
    h1: 'MCP Server Security: <span class="block text-emerald-700 hero-display-line mt-0.5">How to Secure stdio JSON-RPC Without Leaking PII</span>',
    lead: 'The Model Context Protocol exchanges newline-delimited JSON-RPC 2.0 messages over local stdio subprocess pipes. Wrapping this boundary tokenizes tool outputs and restores arguments before model egress.',
    summary: [
      'With stdio, the MCP client starts the server as a child process and writes JSON-RPC messages to its stdin while reading responses from its stdout. The server may write logs to stderr. Nothing other than valid MCP messages may be written to stdin or stdout.',
      'A ZTDS gateway wraps that boundary. Tool results that flow back toward the model are tokenized before the client forwards them, and tool arguments that come back from the model are restored locally. The model sees surrogates; the local tools operate on real values.',
      'Empirical 2026 disclosures reinforce this boundary: Unit 42 recorded a 78.3% cascading-trust attack success rate across five connected MCP servers, and CVE-2026-120779 (CVSS 9.6 in VS Code &le; 1.145.2) demonstrated untrusted server risk. While IDE RCE requires patching VS Code 1.145.3+, stdio tokenization keeps raw secrets out of MCP, goose, and A2A payloads.',
      'This pattern aligns with the vendor-neutral <a href="https://cheatsheetseries.owasp.org/cheatsheets/MCP_Security_Cheat_Sheet.html#13-data-minimization-host-boundary-tokenization" class="text-emerald-700 font-semibold underline underline-offset-2" rel="noopener noreferrer">OWASP MCP Security Cheat Sheet (Section 13: Data Minimization &amp; Host-Boundary Tokenization)</a>, which recommends session-scoped host-side surrogates following NIST SP 800-188 and explicit per-tool, argument, and destination authorization before detokenizing downstream <code>tools/call</code> requests.'
    ],
    mapTitle: 'MCP Server Security & stdio PII Control Map',
    mapHeaders: ['Flow', 'Content', 'Gateway action'],
    mapRows: [
      ['Server to client (tool result)', 'Records, file contents, and query results that may include PII or secrets.', 'Tokenize before the result is placed into model context.'],
      ['Client to server (tool call)', 'Arguments chosen by the model, which may contain surrogates.', 'Restore surrogates locally so the tool receives real values.'],
      ['Server stderr', 'Diagnostic logs.', 'Excluded from model context; review logging separately.'],
      ['Remote transports', 'Streamable HTTP servers run outside the local boundary.', 'Out of this page's scope; apply the same step in the client before forwarding.']
    ],
    apply: [
      'Deployment pattern for a local agent client:',
      [
        'Configure the client to launch the gateway as the stdio command, with the original server as its child.',
        'Keep the token map in the gateway process memory only (Invariant 3).',
        'Verify no cleartext appears on any network interface using the perimeter scanner.',
        'Document which tools are wrapped and which are not.'
      ]
    ],
    limits: [
      'It does not defend against prompt injection embedded in tool output.',
      'It does not constrain what an authorized tool is allowed to do. That is an authorization question.',
      'Remote servers outside the local process boundary need the same sanitization in the client before forwarding.',
      'The protocol details here follow the public MCP specification; verify against the version your client implements.'
    ],
    faq: [
      { q: 'How does the MCP stdio transport work?', a: 'The client launches the MCP server as a subprocess, writes newline-delimited JSON-RPC messages to its standard input, and reads responses from its standard output. The server can write diagnostic text to standard error.' },
      { q: 'Where should PII sanitization sit in an MCP setup?', a: 'At the local boundary between the tool output and the model context, so surrogates reach the model while tools keep working with real values.' },
      { q: 'Does stdio sanitization protect against malicious tool output?', a: 'No. It reduces personal data exposure. Injection and tool authorization risks need separate controls.' },
      { q: 'Does stdio sanitization stop CVE-2026-120779 or Unit 42 cascading-trust attacks?', a: 'CVE-2026-120779 is an IDE command-injection flaw in VS Code 1.145.2 and earlier that requires updating to 1.145.3+. ZTDS addresses the data-exposure side of untrusted or cascading MCP chains (78.3% success across five servers in Unit 42 testing) so external tools and prompts only see surrogate tokens.' }
    ],
    codeExample: {
      title: 'Local MCP stdio Configuration (Cursor / Claude Desktop)',
      lang: 'json',
      code: `{
  "mcpServers": {
    "ztds": {
      "command": "npx",
      "args": ["-y", "ztds-mcp"]
    }
  }
}`,
      caption: '1-command auto-setup: npx ztds-mcp init. Reference Apache-2.0 server ztds-mcp runs strictly over local stdio pipes (e.g. "Customer alice@example.com" becomes "Customer [EMAIL_1]" before reaching the model, with zero external proxy hops). For sector-specific enterprise profiles, see the ZTDS Verified Registry.'
    },
    related: [REL_MCP, REL_BLUE, REL_SDK, REL_STD]
  },
  {
    slug: 'rag-pipeline-pii-sanitization',
    dateModified: '2026-12-20T00:00:00Z',
    crumb: 'RAG Pipeline PII Sanitization',
    tag: 'Retrieval-Augmented Generation',
    blurb: 'Places sanitization at ingestion, retrieval, and prompt assembly stages of a RAG pipeline.',
    title: 'RAG Security & PII Sanitization: Ingestion to Prompt | ZTDS.ai',
    desc: 'RAG security architecture for PII sanitization across document ingestion, vector stores, retrieval, and prompt assembly, with explicit access-control limits.',
    keywords: 'rag security, rag pipeline pii sanitization, retrieval augmented generation privacy, vector database pii, llm privacy, ZTDS',
    headline: 'PII sanitization stages in a retrieval-augmented generation pipeline',
    badge: 'RAG · VECTOR STORES · PROMPT ASSEMBLY',
    h1: 'RAG Security &amp; PII Sanitization: <span class="block text-emerald-700 hero-display-line mt-0.5">Three Places To Intervene</span>',
    lead: 'RAG pipelines handle personal data across ingestion, embedding, storage, retrieval, and prompt assembly. Deterministic client-side tokenization intervenes before storage and egress, within documented retrieval limits.',
    summary: [
      'Source documents often contain identifiers that the retrieval task does not need. If they are embedded as-is, the vector store becomes a second copy of sensitive data, and retrieved chunks carry those identifiers into every prompt.',
      'Tokenizing at ingestion keeps the vector store free of raw identifiers. Tokenizing at prompt assembly protects the case where the store already holds raw text. Both use the same reversible surrogate contract.'
    ],
    mapTitle: 'Pipeline Stage Mapping',
    mapHeaders: ['Stage', 'Exposure', 'Sanitization option'],
    mapRows: [
      ['Ingestion', 'Raw documents loaded for chunking and embedding.', 'Tokenize before chunking so stored chunks and embeddings derive from surrogates.'],
      ['Vector store', 'Embeddings and chunk text persist in a database with its own access controls.', 'Store only surrogate text; keep the mapping outside the store.'],
      ['Retrieval', 'Top results are returned to the application.', 'Results already carry surrogates when ingestion was sanitized.'],
      ['Prompt assembly', 'Retrieved context and the user question are joined and sent to a provider.', 'Tokenize the assembled prompt as a final gate before egress.'],
      ['Response handling', 'The model answer references surrogates.', 'Restore surrogates locally for the authorized reader.']
    ],
    apply: [
      'Recommended order of adoption:',
      [
        'Add the prompt-assembly gate first because it protects every existing pipeline immediately.',
        'Then sanitize at ingestion for new collections to keep raw identifiers out of the vector store.',
        'Keep one mapping scope per user session or per tenant and never share it across tenants.',
        'Test with a scanner run that confirms no cleartext identifiers appear in outbound requests.'
      ]
    ],
    limits: [
      'Tokenizing before embedding can change retrieval quality for queries that rely on the removed values; measure it on your corpus.',
      'It does not enforce document-level access control. That remains the job of the retrieval layer.',
      'It does not address poisoning of the vector store or injection through retrieved text.',
      'Embeddings of text that still contains free-text context can carry indirect information.'
    ],
    faq: [
      { q: 'Should PII be removed before or after embedding?', a: 'Before, when possible. Tokenizing at ingestion keeps raw identifiers out of both the stored chunks and the embeddings. A gate at prompt assembly is still useful as a final check.' },
      { q: 'Does sanitizing before embedding hurt retrieval?', a: 'It can for queries that depend on the removed values, for example searching by a specific name. Measure retrieval quality on your own corpus and decide per collection.' },
      { q: 'Can the token map be shared across users?', a: 'It should not be. Scope the mapping to a session or tenant and keep it in volatile memory so one user can never restore another user's values.' }
    ],
    codeExample: {
      title: 'Dual-Gate RAG Sanitization: Ingestion & Prompt Assembly (Python)',
      lang: 'python',
      code: `from ztds import sanitize, restore, zeroize

tenant_sid = "rag-tenant-acme-01"

# Gate 1: Sanitize document chunk BEFORE embedding into the vector store
raw_chunk = "Account contact: bob@example.org requested Q4 SLA waiver."
safe_chunk, _ = sanitize(raw_chunk, session_id=tenant_sid)
# Stored chunk & embedding contain [EMAIL_1] instead of raw PII

# Gate 2: Final prompt-assembly gate BEFORE external LLM dispatch
assembled_prompt = f"Context: {safe_chunk}\\nQuestion: Summarize escalation."
safe_prompt, _ = sanitize(assembled_prompt, session_id=tenant_sid)

# Restore locally only for the authorized user, then destroy RAM map
answer = restore("Follow up with [EMAIL_1] on SLA terms.", session_id=tenant_sid)
zeroize(tenant_sid)`,
      caption: 'Sanitizing before chunk embedding keeps raw identifiers out of vector indexes, while the prompt-assembly gate protects legacy collections.'
    },
    related: [REL_BLUE, REL_SDK, REL_STD, REL_SCAN]
  },
  {
    slug: 'client-side-sanitization-vs-proxy-dlp',
    dateModified: '2026-12-20T00:00:00Z',
    crumb: 'Client-Side Sanitization vs Proxy DLP',
    tag: 'Architecture Comparison',
    blurb: 'Compares client-side in-memory sanitization with network proxy and cloud DLP approaches.',
    title: 'AI DLP & DLP for AI: Client-Side vs Proxy DLP | ZTDS.ai',
    desc: 'Compare client-side AI DLP in volatile RAM vs cloud proxy DLP for AI prompts and MCP traffic across raw data path, subprocessors, latency, and bypass.',
    keywords: 'ai dlp, dlp for ai, ai dlp comparison, proxy dlp vs client-side, cloud dlp ai prompts, shadow ai, zero egress, ZTDS',
    headline: 'Client-side in-memory sanitization compared with network proxy and cloud DLP for AI traffic',
    badge: 'ARCHITECTURE COMPARISON · AI DLP',
    h1: 'AI DLP Architecture: <span class="block text-emerald-700 hero-display-line mt-0.5">Client-Side Sanitization vs Proxy DLP for AI</span>',
    lead: 'Teams control AI exposure via network proxies, provider filters, or client-side sanitization. Placement determines who handles cleartext, subprocessor scope, latency, and bypass failure modes.',
    summary: [
      'A network proxy or cloud redaction service must receive the raw content to inspect it. That adds a processing party and a data path that carries cleartext. A client-side step removes identifiers before any outbound call, so no additional party receives the raw values.',
      'Neither placement is universally better. Proxies give central visibility and policy for managed traffic. Client-side sanitization gives a smaller disclosure boundary and works where traffic cannot be inspected. Many programs use both.'
    ],
    mapTitle: 'Placement Comparison',
    mapHeaders: ['Dimension', 'Network or cloud proxy', 'Client-side sanitization'],
    mapRows: [
      ['Raw data path', 'Cleartext reaches the proxy or redaction service.', 'Cleartext stays in client memory.'],
      ['Additional processing party', 'Yes: the proxy or service operator.', 'No external party for the sanitization step.'],
      ['Central policy and visibility', 'Strong for managed network traffic.', 'Depends on how the client is deployed and reported.'],
      ['Unmanaged or encrypted channels', 'Can miss traffic that bypasses the proxy.', 'Applies wherever the client runs.'],
      ['Failure mode', 'Proxy outage or bypass changes what is exposed.', 'A client that skips the step sends raw data.'],
      ['Latency', 'Adds a network hop.', 'Local, in-memory operation.'],
      ['Local desktop and stdio agents', 'Cannot inspect local subprocess pipes (Claude Cowork, Cursor, VS Code, goose) without breaking local execution.', 'Wraps stdio and browser memory at the source before outbound sockets open.'],
      ['Agent sandbox & out-of-band secrets', 'In-sandbox hardcoded keys or external proxy tokens expose secrets inside the agent context or microVM.', 'Enforces out-of-band sanitization in local host RAM outside the LLM/agent sandbox; real credentials stay outside model context.']
    ],
    apply: [
      'A pragmatic pairing:',
      [
        'Use client-side sanitization to shrink what leaves endpoints and agent runtimes.',
        'Use network controls to detect and block channels that bypass the client step.',
        'Compare outcomes with the same test corpus and the perimeter scanner so the decision rests on measured leakage.'
      ]
    ],
    limits: [
      'Client-side sanitization does not replace network monitoring, endpoint management, or access control.',
      'Its protection depends on the step actually running in every client that handles the data.',
      'Proxy products vary widely; the comparison above describes architectural placement, not specific vendors.'
    ],
    faq: [
      { q: 'Is client-side sanitization a replacement for a DLP proxy?', a: 'No. They address different placements. A proxy gives central visibility for managed traffic, while client-side sanitization shrinks the data that leaves the endpoint. Many programs combine them.' },
      { q: 'Why does a proxy add a processing party?', a: 'To inspect content it must receive the cleartext. The operator of that proxy or redaction service then handles the raw data, which a client-side step avoids.' },
      { q: 'What is the main failure mode of client-side sanitization?', a: 'A client that does not run the step sends raw data. Deployment coverage and network-level detection of bypass are the compensating controls.' },
      { q: 'How does in-RAM stdio sanitization differ from MCP DLP proxies like Strac?', a: 'Reverse-proxy MCP connectors route raw payloads through an external vendor service, adding a GDPR Article 28 processor or HIPAA BAA dependency while remaining blind to local desktop stdio pipes. Client-side ZTDS tokenizes in host RAM with zero external subprocessors.' },
      { q: 'Why use a deterministic out-of-band code gate instead of prompt-only LLM guardrails?', a: 'Empirical evaluations show probabilistic system prompts cannot enforce hard egress boundaries under indirect prompt injection. ZTDS executes deterministically out-of-band in host RAM before any socket write. ZTDS executes deterministically out-of-band in host RAM outside the agent sandbox before any token crosses the wire.' }
    ],
    codeExample: {
      title: 'Verify Zero Cleartext Egress Locally vs Cloud Proxy Hop (CLI + Python)',
      lang: 'bash',
      code: `# 1. Audit codebase & AI integration paths locally (0.00 B telemetry)
npx --yes ztds-audit@latest --dir ./src --strict --json > ztds-receipt.json

# 2. Verify protocol invariants on the reference runtime
python3 -c "
from ztds import sanitize, restore, zeroize
out, tmap = sanitize('Contact alice@example.com or bob@example.org', session_id='dlp-check')
print('Egress payload:', out)     # Surrogates only — raw PII stays in RAM
assert 'alice@example.com' not in out
print('Restored local:', restore(out, session_id='dlp-check'))
zeroize('dlp-check')
"`,
      caption: 'Unlike network DLP proxies that must receive cleartext to inspect traffic, local execution strips identifiers before any outbound socket opens.'
    },
    related: [
      { name: 'Zero Data Retention (ZDR) vs Zero-Egress', url: '/frameworks/zero-data-retention-vs-zero-egress/', note: 'Compare provider ZDR policies against pre-egress in-RAM tokenization and threat limits.' },
      REL_SCAN,
      REL_BENCH,
      REL_WP,
      REL_CISO,
      REL_COMP
    ]
  },
  {
    slug: 'ai-agent-credential-leakage-prevention',
    dateModified: '2026-12-20T00:00:00Z',
    crumb: 'AI Agent Credential Leakage Prevention',
    tag: 'Autonomous Agents & Secrets',
    blurb: 'Controls for preventing API keys, tokens, and session credentials from leaking through AI coding agents, MCP tools, and telemetry traces.',
    title: 'AI Agent Security Risks & Zero Trust for AI Agents | ZTDS.ai',
    desc: 'Mitigate AI agent security risks and enforce zero trust for AI agents with out-of-band in-RAM secret tokenization across coding IDEs, MCP tools, and traces.',
    keywords: 'ai agent security risks, zero trust for ai agents, ai agent credential leakage prevention, coding agent secrets, mcp credential hygiene, ZTDS',
    headline: 'Preventing credential leakage in autonomous AI agents and coding IDEs with out-of-band in-RAM sanitization',
    badge: 'AUTONOMOUS AGENTS · CREDENTIAL HYGIENE',
    h1: 'AI Agent Security Risks &amp; Zero Trust: <span class="block text-emerald-700 hero-display-line mt-0.5">In-RAM Credential Isolation for Agents &amp; Tool Loops</span>',
    lead: 'Pre-egress in-RAM sanitization replaces live API keys, OAuth tokens, and secrets with reversible surrogates before coding agents or MCP tools transmit payloads upstream.',
    summary: [
      'AI agent credential leakage occurs whenever an assistant, coding IDE, or Model Context Protocol (MCP) tool ingests live API keys, bearer tokens, private keys, or database URIs from workspace files, terminal output, or third-party integrations and transmits them upstream to a foundation model or external telemetry bucket. Once raw credentials leave the local process boundary, retention logs, trace replay stores, and indirect prompt injection can expose every environment that secret authorizes.',
      'Under ZTDS RFC v1.0, credential leakage prevention operates as a deterministic, out-of-band gate in volatile host RAM outside the agent sandbox. Secrets are matched and replaced with structural surrogates such as <code>[API_KEY_1]</code> and <code>[BEARER_TOKEN_1]</code> prior to socket egress, preserving file syntax and debugging clarity while keeping real credentials physically isolated from the LLM context window and remote logs.'
    ],
    mapTitle: 'Agent Leakage Surface to ZTDS Control Map',
    mapHeaders: ['Leakage surface', 'Failure mode in agent runtimes', 'ZTDS in-RAM control'],
    mapRows: [
      ['IDE context &amp; open workspace files', 'Coding agents index open <code>.env</code> files, local config blobs, and stack traces directly into outbound chat prompts.', 'Interceptor scans workspace snippets in volatile memory before upload and substitutes format-preserving secret surrogates (Invariant 1 &amp; 2).'],
      ['Historical agent traces &amp; telemetry buckets', 'Server-side prompt caching, debug traces, and evaluation logs persist raw credentials months after a session ends.', 'Zero cleartext secret egress means trace stores and upstream telemetry record only ephemeral surrogate tokens, never raw keys.'],
      ['MCP stdio tool outputs &amp; cascading trust', 'Tool responses from Git, CRM, CI, or issue trackers embed tokens that pivot across chained MCP servers.', 'Local stdio wrapper sanitizes JSON-RPC tool arguments and responses in host RAM without introducing an external proxy subprocessor (Invariant 4).'],
      ['Multi-agent shared memory &amp; scratchpads', 'Researcher or planner subagents write fetched secrets into shared vector stores or conversation handoff buffers.', 'Pre-persistence gate strips secrets before chunks enter shared memory or embeddings and zeroizes the host lookup map on session end (Invariant 3).'],
      ['In-sandbox environment variables &amp; tokens', 'Placing raw API credentials inside the microVM or agent container allows prompt-injected shell commands to read or exfiltrate them.', 'Out-of-band proxy executes in host RAM outside the LLM sandbox; the agent operates on surrogate handles without direct access to raw secrets.'],
      ['Pre-commit &amp; CI/CD artifact checks', 'Hardcoded tokens, auth headers, or unredacted session dumps enter commits or LLM context files silently.', 'Headless pre-merge CLI auditor flags cleartext egress vectors and secret strings in milliseconds prior to commit or release.']
    ],
    apply: [
      'Teams implement AI agent credential leakage prevention in four concrete layers using the ZTDS invariants:',
      INVARIANTS,
      'Recommended rollout sequence for engineering and security teams:',
      [
        'Enforce pre-commit scanning on every developer workstation and CI runner so hardcoded keys never reach repository history.',
        'Wrap local IDE and desktop agent MCP servers with a stdio sanitization gateway so JSON-RPC tool outputs cannot inject secrets into model context.',
        'Move live API credentials out of agent container sandboxes into an out-of-band host RAM boundary that injects real headers only at final verified execution.',
        'Verify zero cleartext secret egress across test prompts using an offline network inspector before permitting external provider endpoints.'
      ]
    ],
    limits: [
      'In-RAM credential sanitization does not replace least-privilege IAM, short-lived ephemeral tokens, or automated secret rotation after a suspected exposure.',
      'It does not constrain what an agent executes locally if the host runtime grants unguarded filesystem or shell write privileges.',
      'Custom proprietary token formats without predictable prefixes or entropy signatures require explicit pattern registration in the local ruleset.',
      'If a credential was already committed to remote git history or external logs prior to enabling pre-egress controls, it must still be revoked and rotated.'
    ],
    faq: [
      { q: 'Why are prompt-only instructions insufficient for preventing agent credential leaks?', a: 'Probabilistic system prompt rules ("never print .env secrets") operate inside the same model context exposed to indirect prompt injection and multi-turn tool outputs. A deterministic code gate in host RAM physically strips credentials before bytes cross any outbound network socket.' },
      { q: 'How does out-of-band sanitization protect credentials in coding agents?', a: 'Instead of placing raw tokens inside the agent sandbox or context window, the sanitization boundary holds the surrogate mapping in isolated host RAM outside the sandbox and restores values only for approved local operations.' },
      { q: 'Does sanitizing tool output break agent debugging or code generation?', a: 'No. Because ZTDS replaces keys with deterministic typed surrogates such as [API_KEY_1] or [DSN_1], the LLM sees valid config structure, line offsets, and variable references without needing the raw secret entropy.' },
      { q: 'Does this control replace secret scanning or IAM policies?', a: 'No. It complements repository secret scanning, short-lived OIDC credentials, and least-privilege IAM by ensuring sensitive values discovered in runtime context never leave the local machine unredacted.' }
    ],
    codeExample: {
      title: 'Out-of-Band Agent Secret Isolation & CI Egress Gate (Shell + Python)',
      lang: 'bash',
      code: `# CI / Pre-commit check: fail build if cleartext egress vectors appear
npx --yes ztds-audit@latest --dir ./src --strict

# Runtime host-RAM gate before sending agent tool trace upstream
python3 -c "
from ztds import sanitize, zeroize
trace = 'Owner alice@example.com hit auth error with token DEMO_PLACEHOLDER_TOKEN'
clean, _ = sanitize(
    trace,
    session_id='agent-run-09',
    explicit_entities=[{'value': 'DEMO_PLACEHOLDER_TOKEN', 'type': 'API_TOKEN'}]
)
print('Safe trace:', clean)   # Raw credential never enters model context or logs
zeroize('agent-run-09')
"`,
      caption: 'Combines pre-commit repository auditing with runtime in-RAM explicit entity tokenization so credentials stay out of prompts and trace buckets.'
    },
    related: [
      { name: 'Cursor Agent Trace & IDE Credential Pivot Post-Mortem', url: '/incidents/cursor-coding-agent-trace-credential-pivot/', note: 'Counterfactual on historical coding-agent trace exposure.' },
      { name: 'WorkOS Escaped AI Agent Boundary Post-Mortem', url: '/incidents/workos-escaped-ai-agent-boundary-failure/', note: 'Counterfactual on autonomous agent boundary containment.' },
      REL_MCP,
      REL_BLUE,
      REL_SDK,
      REL_BENCH,
      REL_SCAN,
      { name: 'AI Breach Post-Mortems Hub', url: '/incidents/', note: 'Counterfactual analyses of all verified vendor incidents.' }
    ]
  },
  {
    slug: 'post-quantum-hndl-pre-transit-sanitization',
    datePublished: '2026-12-03T00:00:00Z',
    dateModified: '2026-12-07T00:00:00Z',
    crumb: 'Post-Quantum HNDL & Pre-Transit Sanitization',
    tag: 'NSA CNSA 2.0 · NIST PQC',
    blurb: 'Pairs NIST ML-KEM/ML-DSA transport encryption with pre-transit local RAM data elimination to neutralize Harvest Now, Decrypt Later risks on AI prompts.',
    title: 'Post-Quantum HNDL & Pre-Transit AI Sanitization',
    desc: 'How pre-transit local RAM tokenization pairs with NIST FIPS 203/204 and NSA CNSA 2.0 to stop Harvest Now, Decrypt Later (HNDL) risks on AI prompts.',
    keywords: 'post-quantum cryptography AI, Harvest Now Decrypt Later LLM, NSA CNSA 2.0, NIST ML-KEM ML-DSA, FIPS 203 FIPS 204, pre-transit sanitization, ZTDS-CERT-v2, ztds-audit crypto-inventory',
    headline: 'Post-Quantum HNDL Defense-in-Depth mapped to ZTDS Pre-Transit Elimination & CNSA 2.0',
    badge: 'NSA CNSA 2.0 · NIST FIPS 203 / 204',
    h1: 'Post-Quantum HNDL &amp; AI Prompts: <span class="block text-emerald-700 hero-display-line mt-0.5">Eliminating Sensitive Data Before the Wire</span>',
    lead: 'PQC transport encryption protects network pipes against future decryption; ZTDS eliminates raw PII and secrets in host RAM before any packet enters the pipe.',
    summary: [
      'On December 2, 2026, NSA, CISA, and ONCD issued urgent post-quantum migration guidance alongside a joint Big Tech statement endorsing NIST FIPS 203 (ML-KEM) and FIPS 204 (ML-DSA). In parallel, the EU Coordinated Implementation Roadmap for Post-Quantum Cryptography (paired with the late-2026 EU Quantum Act proposal) sets end-2026 milestones for national cryptographic inventories and pilots, end-2030 transitions for high-risk systems and quantum-safe software/firmware updates, and a 2035 completion horizon aligned with NIST IR 8547 (which deprecates quantum-vulnerable asymmetric algorithms after 2030 and disallows them by 2035).',
      'While agencies confirmed no immediate collapse of active internet encryption, Harvest Now, Decrypt Later (HNDL) remains an active threat for long-lived AI prompts containing source code, personal data, and trade secrets. Cloud DLP proxies do not remove initial wire exposure because raw payloads still cross a network socket to reach the inspection proxy. ZTDS RFC v1.0 complements PQC transport by stripping sensitive identifiers in local volatile memory prior to transmission, paired with SHA-256 receipts and hybrid Ed25519 + ML-DSA-87 token agility across ZTDS-CERT-v2, ZTDS-LIC-v2, and Network Attestation Receipts (NAR v1.0).'
    ],
    mapTitle: 'Control Map: HNDL Exposure Paths vs. Transport PQC and ZTDS',
    mapHeaders: ['Architecture layer', 'HNDL & post-AI risk', 'ZTDS Defense-in-Depth posture'],
    mapRows: [
      ['Plain HTTPS LLM prompt', 'Classical TLS sessions captured today can be stored for future decryption; provider logs hold raw PII.', 'High risk without pre-transit masking. Raw identifiers must be tokenized before leaving the host.'],
      ['Cloud DLP / AI gateway proxy', 'Raw PII and secrets still cross the initial WAN hop to the inspection server and enter proxy queues.', 'Residual HNDL and GDPR Art. 28 subprocessor surface remains open on the first network hop.'],
      ['Hybrid PQC TLS 1.3 (ML-KEM)', 'Protects channel confidentiality in transit, but endpoint or vendor log compromise still exposes cleartext.', 'Necessary transport layer. Does not strip raw PII from upstream AI inference payloads.'],
      ['ZTDS In-RAM + PQC Transport', 'Raw PII/PHI/secrets stay inside local volatile memory (0.00 B wire egress); traffic carries surrogates.', 'Eliminates sensitive identifier value in captured traffic while preserving PQC transport protection.'],
      ['Offline Attestation &amp; Licensing', 'Classical 256-bit ECC signatures face compressed CNSA 2.0, NIST IR 8547 (2030/2035), and EU PQC Roadmap timelines.', 'Supports hybrid ZTDS-CERT-v2, ZTDS-LIC-v2, and NAR v1.0 (<a href="/schemas/network-attestation/v1.json" class="text-emerald-700 underline">schema</a>) combining Ed25519 with ML-DSA-87 (FIPS 204).']
    ],
    apply: [
      'Security and platform engineering teams combine transport migration with pre-transit elimination in four steps:',
      [
        'Run <code>npx ztds-audit --dir ./src --crypto-inventory</code> to flag exposed RSA/EC private keys and map classical asymmetric dependencies against NSA CNSA 2.0.',
        'Upgrade external AI gateways and web origins to TLS 1.3 with hybrid ML-KEM key exchange (FIPS 203).',
        'Place ZTDS local-RAM tokenization ahead of LLM prompts, RAG ingestion, and MCP stdio tool loops so 0.00 bytes of raw PII or credentials ever hit the network socket.',
        'Archive local SHA-256 compliance receipts (CNSA 2.0 safe) and enforce hybrid Ed25519 + ML-DSA-87 (FIPS 204) attestation tokens across ZTDS-CERT-v2, ZTDS-LIC-v2, and air-gapped NAR v1.0 manifests aligned with EU PQC Roadmap (2026/2030/2035) and NIST IR 8547.'
      ]
    ],
    limits: [
      'ZTDS does not replace ML-KEM (FIPS 203) transport encryption for non-PII business text or general network confidentiality.',
      'It does not upgrade hardware roots of trust, firmware signing, or HSMs, which must migrate independently under CNSA 2.0 schedules.',
      'Exposed classical private keys or API secrets discovered during code audits must still be revoked and rotated immediately.',
      'Pre-transit elimination is a Technical Safe Harbor and risk minimization measure (GDPR Art. 32 / Israel Amendment 13 Sec. 17), not formal legal immunity.'
    ],
    faq: [
      { q: 'Did the December 2, 2026 NSA advisory mean HTTPS and RSA broke overnight?', a: 'No. The joint NSA, CISA, and ONCD statement explicitly clarified that recent AI-driven mathematical discoveries do not create an immediate, widespread failure of deployed encryption. The operational urgency targets Harvest Now, Decrypt Later collection and accelerated CNSA 2.0 migration away from classical 256-bit elliptic curves and RSA.' },
      { q: 'Does post-quantum TLS 1.3 make client-side ZTDS sanitization unnecessary?', a: 'No. PQC TLS encrypts the network tunnel, whereas ZTDS removes raw PII and secrets before the payload enters the tunnel or reaches third-party AI model logs. Together they provide layered defense against both wire harvesting and upstream vendor breaches.' },
      { q: 'Why do cloud DLP proxies still leave an HNDL gap?', a: 'Cloud DLP proxies require transmitting unmasked prompts across a network socket to an external inspection endpoint. Local-RAM sanitization removes raw identifiers prior to any outbound socket call.' },
      { q: 'How does ZTDS handle its own offline cryptographic tokens under CNSA 2.0, NIST IR 8547, and the EU PQC Roadmap?', a: 'Local audit receipts use canonical SHA-256 digests (approved under CNSA 2.0), while ZTDS-LIC-v2, ZTDS-CERT-v2, and NAR v1.0 (https://ztds.ai/schemas/network-attestation/v1.json) enforce fail-closed dual signatures combining Ed25519 (RFC 8032) and ML-DSA-87 (NIST FIPS 204) to support crypto-agility ahead of 2030 deprecation milestones.' }
    ],
    related: [
      REL_STD,
      { name: 'Client-Side Sanitization vs Proxy DLP', url: '/frameworks/client-side-sanitization-vs-proxy-dlp/', note: 'Architectural comparison of local RAM vs. cloud inspection proxies.' },
      REL_COMP,
      REL_CISO,
      REL_SCAN,
      REL_WP
    ]
  },
  {
    slug: 'pseudonymization-vs-anonymization',
    datePublished: '2026-12-19T00:00:00Z',
    dateModified: '2026-12-20T00:00:00Z',
    crumb: 'Pseudonymization vs Anonymization',
    tag: 'Privacy Engineering & GDPR',
    blurb: 'Compares reversible GDPR pseudonymization and irreversible anonymization for LLM prompts, RAG pipelines, and Recital 26 boundaries.',
    title: 'Pseudonymization vs Anonymization for AI & GDPR | ZTDS.ai',
    desc: 'Compare pseudonymization vs anonymization for LLM privacy and GDPR: reversibility, Recital 26 boundaries, Article 32 controls, and in-RAM tokenization.',
    keywords: 'pseudonymization vs anonymization, gdpr pseudonymization, llm privacy, data anonymization ai, reversible tokenization, GDPR Recital 26, ZTDS',
    headline: 'Pseudonymization vs anonymization for LLM privacy and GDPR technical safe harbor',
    badge: 'PRIVACY ENGINEERING · GDPR · LLM PRIVACY',
    h1: 'Pseudonymization vs Anonymization: <span class="block text-emerald-700 hero-display-line mt-0.5">GDPR &amp; LLM Privacy Architecture</span>',
    lead: 'GDPR Article 4(5) treats pseudonymization and anonymization differently. Choosing the right transform determines whether an LLM workflow stays reversible, preserves reasoning utility, and meets Article 32 risk minimization.',
    summary: [
      'Teams protecting LLM privacy often use "anonymization" and "pseudonymization" interchangeably. Under GDPR, the distinction is statutory: anonymization irreversibly strips any reasonable means of re-identification (Recital 26), placing the output outside personal-data scope, whereas pseudonymization replaces identifiers with surrogates that can still be re-linked using separately held additional information (Article 4(5)).',
      'For interactive AI prompts, customer support triage, legal review, and MCP tool loops, pure anonymization breaks the workflow whenever the system must act on the model response or send a reply back to the real person. ZTDS RFC v1.0 implements client-side pseudonymization in volatile host RAM: the external model receives deterministic surrogates such as <code>[EMAIL_1]</code> and <code>[PERSON_1]</code>, while the controller keeps the reversible token dictionary exclusively in local memory and destroys it when the session ends.'
    ],
    mapTitle: 'Pseudonymization vs Anonymization: Technical and Regulatory Comparison',
    mapHeaders: ['Dimension', 'Pseudonymization (In-RAM ZTDS)', 'Irreversible Anonymization'],
    mapRows: [
      ['Reversibility', 'Reversible solely inside local host memory via an ephemeral token dictionary.', 'Irreversible by design; original identities cannot be restored for follow-up actions.'],
      ['GDPR legal scope', 'Remains personal data under Art. 4(5) &amp; Recital 26 while re-linking info exists; explicitly recognized as an Art. 25 / Art. 32 technical measure.', 'Outside GDPR scope under Recital 26 only when re-identification is not reasonably likely by any party.'],
      ['LLM semantic utility', 'High. Format-preserving deterministic surrogates keep entity co-reference intact across multi-turn prompts and RAG chunks.', 'Lower for operational tasks; aggressive generalization or suppression degrades entity linking and reasoning accuracy.'],
      ['Re-identification risk', 'Minimized at the external provider boundary when raw values never cross the socket; residual free-text context still requires evaluation.', 'Lowest when combined with statistical disclosure controls (k-anonymity, aggregation), though narrative free text remains difficult to guarantee.'],
      ['Key &amp; mapping custody', 'Retained strictly in volatile client RAM outside third-party cloud storage; zeroized upon session termination (Invariant 3).', 'No mapping table exists; suitable for static analytics releases, training corpora, and public research datasets.'],
      ['Audit evidence', 'Local SHA-256 compliance receipts log entity categories and token counts without storing cleartext identifiers.', 'Statistical disclosure assessment documenting re-identification testing and contextual quasi-identifier removal.']
    ],
    apply: [
      'ZTDS applies four invariants when implementing reversible pseudonymization for live AI workflows:',
      INVARIANTS,
      'Practical selection rule for privacy engineering teams:',
      [
        'Use irreversible anonymization for bulk analytics, public benchmarks, and secondary model training datasets where no record ever needs to be restored.',
        'Use client-side in-RAM pseudonymization for live LLM prompts, coding agents, support drafts, and clinical or legal reviews where the operator needs a usable, re-linkable output without exposing direct identifiers upstream.',
        'Document the Recital 26 perspective accurately in Records of Processing Activities (RoPA) and DPIAs: treat pseudonymization as Statutory Risk Minimization and Technical Safe Harbor, not automatic legal exemption.',
        'Verify outbound network payloads with a local perimeter scanner to confirm zero cleartext identifiers leave the host boundary.'
      ]
    ],
    limits: [
      'Client-side pseudonymization does not convert personal data into anonymous data under GDPR Recital 26 while the controller retains the reversible mapping table.',
      'Free-text descriptions (rare diagnoses, niche job titles, project codenames) can act as quasi-identifiers even after direct identifiers are replaced.',
      'It does not replace lawful-basis analysis, purpose limitation, or legal review of vendor agreements and international transfers.',
      'Statistical anonymization guarantees for tabular datasets require dedicated disclosure-control methods beyond pre-egress prompt sanitization.'
    ],
    faq: [
      { q: 'What is the core difference between pseudonymization and anonymization under GDPR?', a: 'Anonymization irreversibly removes the ability to link data back to a person so GDPR Recital 26 no longer treats it as personal data. Pseudonymization replaces direct identifiers with surrogates while keeping additional re-linking information separate; it remains personal data under Article 4(5) but strengthens security under Articles 25 and 32.' },
      { q: 'Which approach is better for LLM prompts and AI agents?', a: 'Live LLM prompts, RAG queries, and agent tool calls usually require reversible pseudonymization so deterministic surrogates keep entity relationships intact and authorized local software can restore real values in the final output. Irreversible anonymization fits static analytics and training datasets.' },
      { q: 'Does reversible in-RAM tokenization mean the AI provider receives anonymous data?', a: 'Under strict GDPR guidance, the data remains pseudonymized from the controller's perspective because the controller can restore the mapping locally. However, because raw identifiers and the token dictionary never leave host RAM, the external provider exposure is materially minimized as a Technical Safe Harbor measure.' },
      { q: 'How should teams prove pseudonymization operated before an AI API call?', a: 'Generate a local SHA-256 compliance receipt at sanitization time that records entity categories, rule profile, and counts without recording original values, and retain it alongside your Article 32 security documentation.' }
    ],
    codeExample: {
      title: 'Reversible In-RAM Pseudonymization for Live LLM Prompts (Python)',
      lang: 'python',
      code: `from ztds import sanitize, restore, zeroize

sid = "llm-session-eu-01"
raw = "Prepare a summary for alice@example.com comparing invoice terms with bob@example.org."

# Pseudonymize locally: deterministic surrogates keep multi-turn entity links intact
safe_prompt, mapping = sanitize(raw, session_id=sid)
print("Outbound:", safe_prompt)
# -> "Prepare a summary for [EMAIL_1] comparing invoice terms with [EMAIL_2]."

# Restore real identifiers ONLY inside local RAM for the authorized operator
model_output = "Recommendation: notify [EMAIL_1] before confirming terms with [EMAIL_2]."
print("Local UI:", restore(model_output, session_id=sid))

# Theorem 2 teardown: destroy the ephemeral mapping table at session close
zeroize(sid)`,
      caption: 'Unlike irreversible anonymization (which prevents replying to the real party), in-RAM pseudonymization preserves workflow utility while minimizing external exposure.'
    },
    related: [
      { name: 'GDPR Articles 25 and 32 for AI Prompts', url: '/frameworks/gdpr-article-25-32-ai-prompts/', note: 'Statutory mapping of pseudonymization for prompts under GDPR.' },
      { name: 'Data Masking vs Tokenization', url: '/frameworks/data-masking-vs-tokenization/', note: 'Compare static masking, dynamic masking, cloud vaults, and in-RAM tokenization.' },
      REL_STD,
      REL_COMP,
      REL_SDK,
      REL_SCAN
    ]
  },
  {
    slug: 'data-masking-vs-tokenization',
    datePublished: '2026-12-19T00:00:00Z',
    dateModified: '2026-12-20T00:00:00Z',
    crumb: 'Data Masking vs Tokenization',
    tag: 'PII Tokenization & Masking',
    blurb: 'Compares static masking, dynamic masking, cloud vault tokenization, and client-side in-RAM tokenization for PII in LLM and agent workflows.',
    title: 'Data Masking vs Tokenization for PII & LLMs | ZTDS.ai',
    desc: 'Compare data masking vs tokenization for PII in AI prompts, RAG pipelines, and MCP agents: irreversibility, semantic fidelity, RAM vaults, and latency.',
    keywords: 'data masking vs tokenization, pii masking, pii tokenization, reversible tokenization llm, ai data protection, zero egress, ZTDS',
    headline: 'Data masking vs tokenization architectures for protecting PII in LLM prompts and agent pipelines',
    badge: 'PII MASKING · PII TOKENIZATION · ZERO EGRESS',
    h1: 'Data Masking vs Tokenization: <span class="block text-emerald-700 hero-display-line mt-0.5">Choosing PII Masking or Reversible Tokens for LLMs</span>',
    lead: 'Static PII masking destroys original values, while cloud vault tokenization adds a third-party data store. Client-side in-RAM tokenization bridges both for LLM reasoning, RAG ingestion, and local MCP workflows.',
    summary: [
      'Security teams evaluating PII protection for AI pipelines generally weigh two families of techniques: data masking (obscuring or replacing sensitive characters with synthetic or redacted placeholders) and tokenization (substituting sensitive values with surrogate tokens linked to a protected mapping). Traditional database masking works well for non-production testing, yet breaking entity consistency inside prompts degrades multi-turn AI accuracy.',
      'Traditional vault-based tokenization solves reversibility, but centralizing raw PII inside a remote cloud token vault creates a new high-value breach target, network latency overhead, and subprocessor obligation. ZTDS RFC v1.0 specifies client-side, in-RAM reversible tokenization: deterministic typed surrogates leave the host while the token dictionary stays strictly in volatile local memory with zero external vault persistence.'
    ],
    mapTitle: 'Data Masking vs Tokenization: Architectural Trade-Off Matrix',
    mapHeaders: ['Dimension', 'Static &amp; Dynamic Masking', 'Cloud Vault Tokenization', 'Client-Side In-RAM Tokenization (ZTDS)'],
    mapRows: [
      ['Reversibility', 'Static masking is irreversible; dynamic masking hides values only at view time while raw data remains underneath.', 'Reversible via remote API call to a centralized token vault holding raw PII.', 'Reversible locally inside host RAM via an ephemeral token dictionary; zeroized at session close.'],
      ['LLM reasoning fidelity', 'Low to moderate when redactions like <code>[REDACTED]</code> merge distinct people or accounts into identical placeholders.', 'High if tokens are format-preserving and consistent across a document or session.', 'High. Typed deterministic surrogates (<code>[EMAIL_1]</code>, <code>[EMAIL_2]</code>) preserve entity co-reference and syntax.'],
      ['Subprocessor footprint', 'Zero when executed locally; adds a processor if delegated to a SaaS masking endpoint.', 'Adds a third-party vault operator handling raw cleartext values.', 'Zero external subprocessors for the sanitization step (Invariant 4).'],
      ['Storage &amp; vault persistence', 'No vault required for static masking; raw data persists in primary store for dynamic masking.', 'Persistent centralized vault database storing high-value sensitive mappings.', 'No persistent vault. Mapping exists solely in volatile local memory during active session (Invariant 3).'],
      ['Failure mode &amp; latency', 'Minimal local overhead; irreversible masking prevents downstream recovery if over-redacted.', 'Network hop latency plus single point of failure or credential compromise at the vault.', 'Local sub-millisecond in-memory transform; protection depends on enforcing the step on every outbound channel.'],
      ['Best AI &amp; security use case', 'Permanent archival scrubbing, QA test fixtures, and read-only analytics dashboards.', 'PCI-DSS payment card storage and multi-system persistent cross-database joins.', 'Live LLM prompts, RAG ingestion, coding agents, and local MCP stdio tool loops.']
    ],
    apply: [
      'ZTDS turns reversible tokenization into a zero-trust boundary using four normative invariants:',
      INVARIANTS,
      'Implementation guidance for engineering and AppSec teams:',
      [
        'Avoid collapsing every entity into a generic <code>***</code> or <code>[REDACTED]</code> mask in prompts; assign unique deterministic typed tokens so the model can track distinct subjects reliably.',
        'Scope every ephemeral token dictionary to a single user session or tenant so tokens cannot collide or leak across authorization boundaries.',
        'Keep masking strictly for irreversible pipelines (public exports, model training, QA dumps) where re-identification is explicitly undesirable.',
        'Benchmark local in-memory overhead against remote vault or proxy round-trips on your own document sizes before committing to a central gateway.'
      ]
    ],
    limits: [
      'In-RAM tokenization is session-scoped by design; it is not intended as a persistent enterprise database vault for multi-year payment card PAN storage.',
      'Over-aggressive masking or incorrect entity boundaries can still reduce model output quality or miss contextual identifiers in unstructured prose.',
      'If an application bypasses the local sanitization step on one API path or plugin, cleartext reaches the upstream provider.',
      'Tokenization minimizes exposure of direct PII and secrets; it does not replace access control, prompt-injection defense, or retention governance.'
    ],
    faq: [
      { q: 'What is the difference between data masking and tokenization for AI prompts?', a: 'Data masking obscures or replaces characters—often irreversibly with generic placeholders like [REDACTED]—which protects static copies but can confuse LLMs tracking multiple entities. Tokenization replaces each unique value with a deterministic surrogate linked to a mapping table so models retain context and authorized software can restore real values.' },
      { q: 'Why avoid a centralized cloud token vault for LLM prompts?', a: 'Sending raw prompts to a remote token vault adds network round-trip latency, introduces a new subprocessor handling cleartext PII, and creates a high-value persistent target. Client-side in-RAM tokenization keeps both raw values and the ephemeral dictionary inside local host memory.' },
      { q: 'Does PII masking work better than tokenization for training datasets?', a: 'Yes, when reversibility is unwanted. Permanent masking or irreversible anonymization prevents training corpora from storing recoverable personal records, whereas reversible in-RAM tokenization is designed for active inference, support, RAG, and agent workflows.' },
      { q: 'How do deterministic surrogates improve multi-turn LLM outputs?', a: 'Assigning stable typed tokens such as [PERSON_1] and [PERSON_2] across a conversation lets the model reason about relationships, comparisons, and drafts accurately without ever processing the underlying real names, emails, or account identifiers.' }
    ],
    codeExample: {
      title: 'Generic PII Masking vs Deterministic In-RAM Tokenization (Python)',
      lang: 'python',
      code: `from ztds import sanitize, restore, zeroize

text = "Transfer approval from alice@example.com to bob@example.org (cc: alice@example.com)."

# Irreversible generic masking collapses distinct subjects:
# -> "Transfer approval from [REDACTED] to [REDACTED] (cc: [REDACTED])."

# ZTDS deterministic tokenization preserves identity links in RAM:
sid = "mask-vs-tok-demo"
tokenized, _ = sanitize(text, session_id=sid)
print("Tokenized:", tokenized)
# -> "Transfer approval from [EMAIL_1] to [EMAIL_2] (cc: [EMAIL_1])."

# Authorized local restoration works without a remote cloud token vault:
print("Restored: ", restore(tokenized, session_id=sid))
zeroize(sid)`,
      caption: 'Deterministic typed tokens let the model distinguish [EMAIL_1] from [EMAIL_2] and repeat references accurately, with zero remote vault persistence.'
    },
    related: [
      { name: 'Pseudonymization vs Anonymization', url: '/frameworks/pseudonymization-vs-anonymization/', note: 'Statutory GDPR distinction between reversible and irreversible transforms.' },
      { name: 'AI DLP: Client-Side vs Proxy DLP', url: '/frameworks/client-side-sanitization-vs-proxy-dlp/', note: 'Compare raw data paths, latency, and subprocessor footprints.' },
      REL_SDK,
      REL_STD,
      REL_BENCH,
      REL_SCAN
    ]
  },
  {
    slug: 'zero-data-retention-vs-zero-egress',
    datePublished: '2026-12-21T00:00:00Z',
    dateModified: '2026-12-21T00:00:00Z',
    crumb: 'Zero Data Retention (ZDR) vs Zero-Egress',
    tag: 'Zero Trust AI · ZDR',
    blurb: 'Compares provider Zero Data Retention (ZDR) policies against ZTDS client-side zero-egress in RAM, including breach blast radius and honest client-side threat limits.',
    title: 'Zero Data Retention (ZDR) vs Client-Side Zero-Egress | ZTDS.ai',
    desc: 'Compare provider Zero Data Retention (ZDR) vs ZTDS client-side zero-egress in RAM: breach blast radius, Zero Trust AI boundaries, and threat limits.',
    keywords: 'zero data retention, zero data retention ai, zero trust ai, zero data retention llm, client-side sanitization, zero egress, breach blast radius, ZTDS',
    headline: 'Zero Data Retention (ZDR) vs client-side zero-egress sanitization for Zero Trust AI architectures',
    badge: 'ZERO DATA RETENTION (ZDR) · ZERO TRUST AI',
    h1: 'Zero Data Retention (ZDR) vs Zero-Egress: <span class="block text-emerald-700 hero-display-line mt-0.5">Eliminating Server-Side Data Custody in Zero Trust AI</span>',
    lead: 'Provider Zero Data Retention (ZDR) is a server-side policy applied after transit. ZTDS client-side zero-egress removes raw PII in local RAM first, eliminating server data custody.',
    summary: [
      'Zero Data Retention (ZDR) agreements with foundation-model providers are an important contractual guardrail, yet they remain a server-side policy applied <em>after</em> a prompt has already crossed the public network in cleartext. During inference, raw customer identifiers still pass through provider TLS termination, load balancers, volatile GPU memory, and—on many tiers—transient safety or abuse classifiers. Eligibility often depends on enterprise plan negotiation, endpoint flags, and continuous configuration discipline.',
      'ZTDS RFC v1.0 enforces a physical boundary before transit: direct identifiers and secrets are replaced with deterministic surrogate tokens strictly inside local host memory before any network socket opens. Because the sanitization layer maintains zero server-side database of customer prompts or mapping tables, the breach and subpoena blast radius at the sanitization host drops to zero—even if an upstream provider or static edge host is later compromised, no stored cleartext prompt vault exists to exfiltrate.'
    ],
    mapTitle: 'Zero Data Retention (ZDR) vs Client-Side Zero-Egress: Threat & Control Matrix',
    mapHeaders: ['Dimension', 'Standard Cloud AI', 'Provider Zero Data Retention (ZDR)', 'Client-Side Zero-Egress (ZTDS)'],
    mapRows: [
      ['Raw PII network transit', 'Cleartext prompts and documents leave the host boundary to reach the inference API.', 'Cleartext still crosses the network and terminates on provider infrastructure.', 'Direct identifiers are replaced in local volatile RAM before any outbound socket call (Invariant 1).'],
      ['Server-side breach &amp; subpoena blast radius', 'Stored prompt logs, conversation history, and attachments are exposed if compromised.', 'Post-inference persistence is reduced, yet cleartext still traverses provider RAM and classifiers during execution.', 'Zero server-side prompt or PII database exists at the sanitization layer to dump or subpoena.'],
      ['Enforcement model', 'Provider defaults and workspace opt-out toggles.', 'Contractual agreement, enterprise tier eligibility, and endpoint-level configuration flags.', 'Deterministic client-side execution verifiable locally via Airplane Mode and browser DevTools Network inspection.'],
      ['Abuse monitoring &amp; logging windows', 'Prompts may be retained for model safety, trust review, or billing telemetry.', 'Some providers still run transient abuse classifiers or retain operational metadata and audit logs.', 'Upstream systems receive typed surrogates (<code>[EMAIL_1]</code>) rather than raw personal identifiers.'],
      ['Subprocessor &amp; DPA surface', 'AI vendor processes raw personal data as a subprocessor under a DPA.', 'AI vendor still receives cleartext personal data in transit and RAM during inference.', 'Zero external sanitization subprocessor (Invariant 4); minimizes personal data reaching AI vendors.'],
      ['Residual attack surface (honest scope)', 'Full server-side and client-side attack surface.', 'Provider configuration drift, transient inference exposure, and full client-side risks.', 'Removes server DB dumps, SQLi, and backend RCE on the sanitization layer; client-side CSP, SRI, CI/CD supply-chain, DNS/registrar MFA, and DOM XSS controls remain mandatory.']
    ],
    apply: [
      'ZTDS reinforces Zero Trust AI architectures through four normative invariants:',
      INVARIANTS,
      'Recommended defense-in-depth sequence for security engineering and CISO teams:',
      [
        '<strong>Layer ZTDS ahead of provider ZDR:</strong> treat ZDR as a valuable retention control for model outputs and contextual prose, not as your sole privacy boundary for direct identifiers and secrets.',
        '<strong>Verify zero cleartext egress empirically:</strong> run <code>npx ztds-audit</code> in CI/CD and confirm zero outbound payload bytes during local browser Network and offline (Airplane Mode) checks.',
        '<strong>Harden static and client-side delivery integrity:</strong> enforce strict Content Security Policy (CSP), Subresource Integrity (SRI) hashes, pinned dependencies, and hardware-token MFA on Git, CI/CD, DNS registrars, and edge hosts.',
        '<strong>Retain metadata-only compliance evidence:</strong> emit local SHA-256 compliance receipts recording entity categories and counts—with zero cleartext values—for GDPR Art. 32 and SOC 2 evidence binders.'
      ]
    ],
    limits: [
      '<strong>A zero-backend or client-side architecture is not &ldquo;unhackable&rdquo;:</strong> removing a server database eliminates SQL injection, backend RCE, and server-side prompt dumps, but does <em>not</em> eliminate CI/CD or package supply-chain attacks, compromised third-party scripts, DNS or registrar hijacking, or DOM-based XSS.',
      'ZTDS does not replace endpoint hardening; local malware or a malicious browser extension running on the user's workstation can read volatile memory prior to sanitization.',
      'Provider ZDR and client-side zero-egress are complementary: ZDR limits provider-side retention of prompts and outputs, while ZTDS prevents direct identifiers from crossing the wire in the first place.',
      'Unstructured narrative prose can still contain rare contextual quasi-identifiers that no deterministic pattern layer removes automatically.',
      'Client-side sanitization is a Statutory Risk Minimization and Technical Safe Harbor control (e.g., GDPR Article 32), not automatic legal exemption; lawful-basis, retention, and vendor governance remain controller responsibilities.'
    ],
    faq: [
      { q: 'What is Zero Data Retention (ZDR) in AI, and why is it not the same as zero-egress?', a: 'Zero Data Retention (ZDR) is a provider-side policy committing an AI vendor not to store prompts or completions after processing them. It operates after data has already left your host in cleartext. Client-side zero-egress (ZTDS) sanitizes identifiers in local volatile RAM before network transmission, so the provider only ever receives surrogate tokens.' },
      { q: 'Does eliminating a backend make a client-side AI privacy tool unhackable?', a: 'No. Eliminating server-side data custody removes entire vulnerability classes—such as SQL injection, backend remote code execution, and central prompt database breaches—so there is no stored vault to dump. However, CISOs must still defend the client delivery chain against package and CI/CD supply-chain attacks, compromised third-party scripts, DNS/registrar hijacking, DOM-based XSS, and endpoint compromise using strict CSP, SRI, dependency audits, and hardware MFA.' },
      { q: 'How do Zero Data Retention and ZTDS work together in a Zero Trust AI architecture?', a: 'They form complementary defense-in-depth layers. ZTDS ensures direct PII, financial identifiers, and secrets never leave the local host boundary unmasked, while provider ZDR limits post-inference retention of surrogate prompts, contextual free text, and model completions on the vendor side.' },
      { q: 'How can a security team verify zero server-side data custody without relying on vendor promises?', a: 'Unlike contractual ZDR policies that require trusting provider internals, client-side sanitization can be tested directly: disconnect network access after page load (Airplane Mode), inspect browser DevTools Network logs during execution, and audit source code and CI/CD pipelines with npx ztds-audit.' }
    ],
    codeExample: {
      title: 'Pre-Egress Sanitization + Local Receipt Independent of Provider ZDR (Python)',
      lang: 'python',
      code: `import hashlib, json
from ztds import sanitize, restore, zeroize

sid = "zdr-zero-egress-01"
raw = "Summarize the escalation from alice@example.com (account acct-9921) for security review."

# Tokenize in local volatile RAM before calling any AI API (ZDR or standard)
safe_prompt, mapping = sanitize(raw, session_id=sid)
print("Outbound:", safe_prompt)
# -> Summarize the escalation from [EMAIL_1] (account acct-9921) for security review.

# Emit metadata-only SHA-256 receipt locally (zero cleartext stored on any server)
receipt = {
    "session_ref": hashlib.sha256(sid.encode()).hexdigest()[:16],
    "token_count": len(mapping),
    "payload_sha256": hashlib.sha256(safe_prompt.encode()).hexdigest(),
}
print("Receipt:", json.dumps(receipt))
# -> {"session_ref": "8bc3f6fc222de64f", "token_count": 1, "payload_sha256": "e62a1bb538f4bfc815bf3ede577775e8f549678b77ded64671d9a4e796706113"}

# Restore real values solely inside local RAM after the model responds
model_reply = "Action: send review summary to [EMAIL_1] before closing."
print("Local UI:", restore(model_reply, session_id=sid))
# -> Action: send review summary to alice@example.com before closing.
zeroize(sid)`,
      caption: 'Even if an upstream API enables Zero Data Retention (ZDR), sanitizing locally removes cleartext emails before network transit—note that non-standard internal IDs like acct-9921 require custom rules or sector profiles.'
    },
    related: [
      { name: 'AI DLP: Client-Side vs Proxy DLP', url: '/frameworks/client-side-sanitization-vs-proxy-dlp/', note: 'Compare raw data paths, latency, and subprocessor footprints.' },
      { name: 'Pseudonymization vs Anonymization', url: '/frameworks/pseudonymization-vs-anonymization/', note: 'Statutory GDPR distinction between reversible and irreversible transforms.' },
      REL_STD,
      REL_CISO,
      REL_SCAN,
      REL_SDK
    ]
  }
];

const HUB = {
  dateModified: '2026-12-21T00:00:00Z',
  title: 'OWASP LLM02, AI DLP, MCP, RAG & Privacy Mappings | ZTDS.ai',
  desc: 'Control mappings from ZTDS RFC v1.0 to AI DLP, MCP server security, RAG security, pseudonymization, tokenization, OWASP LLM02, NIST AI RMF, GDPR, and HIPAA.',
  keywords: 'ZTDS framework mappings, zero data retention, zero trust ai, ai dlp, mcp server security, rag security, pseudonymization vs anonymization, data masking vs tokenization, gdpr pseudonymization, OWASP LLM02, NIST AI RMF',
  headline: 'ZTDS Framework Mappings: how a client-side sanitization control maps to published security and privacy frameworks',
  h1: 'AI Security &amp; Privacy Framework Mappings <span class="block text-emerald-700 hero-display-line mt-0.5">AI DLP, MCP, RAG, GDPR &amp; Tokenization</span>',
  lead: 'Audit-ready ZTDS RFC v1.0 control mappings for AI DLP, MCP server security, RAG, pseudonymization, tokenization, OWASP LLM02, NIST AI RMF, GDPR, and HIPAA—with explicit limits.',
  method: [
    'Every mapping follows the same structure: a summary, a control-mapping table, how ZTDS applies, and an explicit list of limits. The four ZTDS invariants are the common vocabulary:',
    [
      '<strong>Invariant 1:</strong> zero cleartext network egress.',
      '<strong>Invariant 2:</strong> deterministic, reversible surrogate tokens.',
      '<strong>Invariant 3:</strong> volatile host RAM isolation.',
      '<strong>Invariant 4:</strong> zero external subprocessors.'
    ],
    'External facts on these pages were checked against the public sources of each framework owner. Where a framework is voluntary or has no certification scheme, the page says so.'
  ],
  faq: [
    { q: 'What are the ZTDS Framework Mappings?', a: 'They are pages that map the ZTDS RFC v1.0 client-side sanitization control to specific frameworks and architectures, such as OWASP LLM02, the NIST AI RMF Generative AI Profile, EU AI Act Article 10, GDPR, HIPAA, MCP, and RAG pipelines.' },
    { q: 'Do these mappings certify compliance?', a: 'No. They describe how a technical control supports a framework as a risk minimization measure. Certification, where a scheme exists, is issued by the framework owner or a regulator.' },
    { q: 'Where is the normative specification?', a: 'The normative text is ZTDS RFC v1.0 at the Standard page, with the IETF draft series linked from the IETF hub.' }
  ],
  related: [REL_STD, REL_COMP, REL_BENCH, REL_WP, REL_SDK, { name: 'IETF Standards Track Hub', url: '/ietf/', note: 'Draft series for the ZTDS protocol.' }, REL_SCAN, REL_BLUE, REL_CISO]
};

module.exports = { PAGES, HUB };
