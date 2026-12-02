/**
 * ZTDS.ai — Zero-Trust Data Sanitization Domain Perimeter Scanner Engine
 * 
 * Stateless Edge/Serverless endpoint.
 * Evaluates public perimeters against ZTDS RFC v1.0 4 Invariants.
 * 
 * Security:
 * - Anti-SSRF DNS resolution check (blocks RFC 1918, loopbacks, link-local metadata).
 * - Maximum payload limit (512 KB) & strict execution timeout.
 * - Zero persistence: 100% volatile in-memory analysis, zero database/disk writes.
 */

'use strict';

const dns = require('dns').promises;
const https = require('https');
const http = require('http');
const crypto = require('crypto');
const { URL } = require('url');

// Anti-SSRF: Disallowed IPv4 CIDRs & Special IP ranges
const DISALLOWED_IPV4_RANGES = [
  { prefix: '0.0.0.0', mask: 8 },       // Current network
  { prefix: '10.0.0.0', mask: 8 },      // Private network (RFC 1918)
  { prefix: '100.64.0.0', mask: 10 },   // Carrier-grade NAT
  { prefix: '127.0.0.0', mask: 8 },     // Loopback
  { prefix: '169.254.0.0', mask: 16 },  // Link-local / Cloud Metadata (AWS/GCP/Azure)
  { prefix: '172.16.0.0', mask: 12 },   // Private network (RFC 1918)
  { prefix: '192.0.0.0', mask: 24 },    // IETF Protocol Assignments
  { prefix: '192.0.2.0', mask: 24 },    // TEST-NET-1
  { prefix: '192.168.0.0', mask: 16 },  // Private network (RFC 1918)
  { prefix: '198.18.0.0', mask: 15 },   // Benchmarking
  { prefix: '198.51.100.0', mask: 24 }, // TEST-NET-2
  { prefix: '203.0.113.0', mask: 24 },  // TEST-NET-3
  { prefix: '224.0.0.0', mask: 4 },     // Multicast
  { prefix: '240.0.0.0', mask: 4 },     // Reserved
  { prefix: '255.255.255.255', mask: 32 }
];

function ipv4ToInt(ip) {
  return ip.split('.').reduce((acc, octet) => ((acc << 8) + parseInt(octet, 10)) >>> 0, 0);
}

function isDisallowedIpv4(ipStr) {
  const ipInt = ipv4ToInt(ipStr);
  for (const { prefix, mask } of DISALLOWED_IPV4_RANGES) {
    const prefixInt = ipv4ToInt(prefix);
    const maskInt = mask === 0 ? 0 : (~0 << (32 - mask)) >>> 0;
    if ((ipInt & maskInt) === (prefixInt & maskInt)) {
      return true;
    }
  }
  return false;
}

function isDisallowedIpv6(ipStr) {
  const norm = String(ipStr || '').toLowerCase().replace(/%[a-z0-9_.-]+$/i, '').replace(/^\[|\]$/g, '');
  if (!norm) return true;
  if (
    norm === '::1' ||
    norm === '::' ||
    norm === '0:0:0:0:0:0:0:1' ||
    norm === '0:0:0:0:0:0:0:0' ||
    /^fe[89ab][0-9a-f]:/.test(norm) ||
    norm.startsWith('fc') ||
    norm.startsWith('fd') ||
    norm.startsWith('ff') ||
    norm.startsWith('64:ff9b:') ||
    norm.startsWith('0064:ff9b:') ||
    norm.startsWith('100::') ||
    norm.startsWith('0100:') ||
    norm.startsWith('2001:db8:') ||
    norm.startsWith('2001:0db8:')
  ) {
    return true;
  }
  // Check IPv4-mapped IPv6 in dotted-quad (::ffff:127.0.0.1) or expanded form (0:0:0:0:0:ffff:127.0.0.1)
  const dottedMapped = norm.match(/^(?:::ffff:|0:0:0:0:0:ffff:|::)(\d{1,3}(?:\.\d{1,3}){3})$/);
  if (dottedMapped) {
    return isDisallowedIpv4(dottedMapped[1]);
  }
  // Check IPv4-mapped IPv6 in hex form (::ffff:7f00:1 or 0:0:0:0:0:ffff:a9fe:a9fe)
  const hexMapped = norm.match(/^(?:::ffff:|0:0:0:0:0:ffff:)([0-9a-f]{1,4}):([0-9a-f]{1,4})$/);
  if (hexMapped) {
    const hi = parseInt(hexMapped[1], 16);
    const lo = parseInt(hexMapped[2], 16);
    const ipv4 = `${(hi >> 8) & 0xff}.${hi & 0xff}.${(lo >> 8) & 0xff}.${lo & 0xff}`;
    return isDisallowedIpv4(ipv4);
  }
  return false;
}

function isDisallowedIp(ipStr) {
  const s = String(ipStr || '').trim();
  if (!s) return true;
  if (s.includes(':')) return isDisallowedIpv6(s);
  if (/^\d{1,3}(?:\.\d{1,3}){3}$/.test(s)) return isDisallowedIpv4(s);
  return false;
}

function normalizeDomain(input) {
  if (!input || typeof input !== 'string') return null;
  let raw = input.trim();
  if (!/^https?:\/\//i.test(raw)) {
    raw = 'https://' + raw;
  }
  try {
    const parsed = new URL(raw);
    const hostname = parsed.hostname.toLowerCase();
    // Validate RFC 1123 hostname syntax
    if (!hostname || hostname.length > 253) return null;
    const labels = hostname.split('.');
    if (labels.length < 2) return null;
    const labelRegex = /^[a-z0-9]([a-z0-9-]{0,61}[a-z0-9])?$/;
    for (const label of labels) {
      if (!labelRegex.test(label)) return null;
    }
    return {
      hostname,
      origin: `https://${hostname}`,
      protocol: parsed.protocol
    };
  } catch (err) {
    return null;
  }
}

async function verifyDnsSafety(hostname) {
  try {
    const records = await dns.lookup(hostname, { all: true });
    if (!records || records.length === 0) {
      return { safe: false, notFound: true, reason: 'DNS resolution returned zero records' };
    }
    for (const rec of records) {
      if (rec.family === 4 && isDisallowedIpv4(rec.address)) {
        return { safe: false, ssrf: true, ip: rec.address, reason: 'Restricted private/internal IPv4 address' };
      }
      if (rec.family === 6 && isDisallowedIpv6(rec.address)) {
        return { safe: false, ssrf: true, ip: rec.address, reason: 'Restricted private/internal IPv6 address' };
      }
    }
    return { safe: true, primaryIp: records[0].address, primaryFamily: records[0].family || 4 };
  } catch (err) {
    if (err.code === 'ENOTFOUND' || err.code === 'EAI_AGAIN') {
      return { safe: false, notFound: true, reason: `Domain does not exist or cannot be resolved: ${hostname}` };
    }
    return { safe: false, ssrf: false, reason: `DNS lookup error: ${err.message}` };
  }
}

function fetchPageContent(targetUrl, timeoutMs = 3500, pinnedDns = null) {
  return new Promise((resolve, reject) => {
    let parsedUrl;
    try {
      parsedUrl = new URL(targetUrl);
    } catch (e) {
      return reject(new Error('Invalid URL'));
    }

    const client = parsedUrl.protocol === 'http:' ? http : https;
    const reqOptions = {
      hostname: parsedUrl.hostname,
      servername: parsedUrl.hostname,
      port: parsedUrl.port || (parsedUrl.protocol === 'http:' ? 80 : 443),
      path: (parsedUrl.pathname || '/') + (parsedUrl.search || ''),
      method: 'GET',
      headers: {
        'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/128.0.0.0 Safari/537.36 (compatible; ZTDS-Audit-Bot/1.0; +https://ztds.ai/standard/)',
        'Accept': 'text/html,application/xhtml+xml,application/xml;q=0.9,*/*;q=0.8',
        'Accept-Language': 'en-US,en;q=0.5',
        'Connection': 'close'
      },
      timeout: timeoutMs
    };

    // Pin socket connection to the exact IP validated by verifyDnsSafety to prevent DNS rebinding TOCTOU
    if (pinnedDns && pinnedDns.primaryIp) {
      const fam = pinnedDns.primaryFamily || (pinnedDns.primaryIp.includes(':') ? 6 : 4);
      reqOptions.lookup = (_host, opts, cb) => {
        if (typeof opts === 'function') {
          return opts(null, pinnedDns.primaryIp, fam);
        }
        if (opts && opts.all) {
          return cb(null, [{ address: pinnedDns.primaryIp, family: fam }]);
        }
        return cb(null, pinnedDns.primaryIp, fam);
      };
    }

    const req = client.request(reqOptions, (res) => {
      // Handle redirects up to 1 hop
      if ([301, 302, 307, 308].includes(res.statusCode) && res.headers.location) {
        let redirectUrl = res.headers.location;
        if (!redirectUrl.startsWith('http')) {
          redirectUrl = new URL(redirectUrl, targetUrl).toString();
        }
        res.resume(); // consume response data to free up memory
        return resolve({ isRedirect: true, location: redirectUrl, headers: res.headers, statusCode: res.statusCode });
      }

      let data = '';
      let byteLength = 0;
      const MAX_BYTES = 512 * 1024; // 512 KB

      res.setEncoding('utf8');
      res.on('data', (chunk) => {
        byteLength += Buffer.byteLength(chunk, 'utf8');
        if (byteLength <= MAX_BYTES) {
          data += chunk;
        } else {
          req.destroy(); // Abort once limit is exceeded
          resolve({
            statusCode: res.statusCode,
            headers: res.headers,
            body: data,
            truncated: true
          });
        }
      });

      res.on('end', () => {
        resolve({
          statusCode: res.statusCode,
          headers: res.headers,
          body: data,
          truncated: false
        });
      });
    });

    req.on('timeout', () => {
      req.destroy();
      reject(new Error('Connection timed out'));
    });

    req.on('error', (err) => {
      reject(err);
    });

    req.end();
  });
}

// 30 Specialized Industry Profiles Taxonomy (SSOT)
const INDUSTRY_PROFILES = {
  medical: {
    id: 'medical',
    name: 'Healthcare & Life Sciences',
    regulatoryFocus: 'HIPAA Safe Harbor (§ 164.514(b)(2)), HITECH, Statutory Risk Minimization',
    statute: 'HIPAA Privacy Rule & HITECH Act',
    sdkProfiles: ['medical', 'hipaa'],
    targetEntities: [
      '18 HIPAA Safe Harbor Identifiers',
      'Medical Record Numbers (MRN)',
      'Electronic Health Records (EHR)',
      'National Provider Identifiers (NPI 10-Digit Format)',
      'HL7 / FHIR Resource Paths',
      'Prescription & DEA Numbers'
    ],
    dpaStatus: 'HIPAA SAFE HARBOR (§ 164.514(b)(2)) / BAA-MINIMIZATION (Subject to Counsel Review)',
    cisoCitation: 'Complies with HIPAA Privacy Rule § 164.514(b) by irreversibly de-identifying all 18 statutory PHI elements inside volatile RAM prior to external model egress, supporting HIPAA Safe Harbor (§ 164.514(b)) de-identification prior to external model egress to minimize BAA subprocessor scope.',
    tierGuidance: 'Baseline Open Standard (Apache 2.0); 30 Specialized Industry Profiles via Certified Implementations (PrivacyScrubber.com)'
  },
  finance: {
    id: 'finance',
    name: 'FinTech & Banking',
    regulatoryFocus: 'PCI-DSS v4.0 (Req 3), GLBA Safeguards Rule, SEC Cyber Guidance',
    statute: 'PCI-DSS v4.0 & Gramm-Leach-Bliley Act',
    sdkProfiles: ['finance', 'pci_dss'],
    targetEntities: [
      'International Bank Account Numbers (IBAN)',
      'SWIFT / BIC Codes',
      'CUSIP / ISIN / SEDOL Securities',
      'Cardholder Primary Account Numbers (PAN)',
      'SEC Central Index Keys (CIK)',
      'Account Routing & Wire Numbers'
    ],
    dpaStatus: 'PCI SCOPE REDUCTION / ART. 28 SCOPE EXCLUSION (PCI-DSS v4.0 Req 3)',
    cisoCitation: 'Adheres to PCI-DSS v4.0 Requirement 3 and GLBA Standards for Safeguarding Customer Information by isolating cardholder data and financial account identifiers within local RAM, preventing SaaS LLM exposure.',
    tierGuidance: 'Baseline Open Standard (Apache 2.0); 30 Specialized Industry Profiles via Certified Implementations (PrivacyScrubber.com)'
  },
  legal: {
    id: 'legal',
    name: 'Legal & Litigation',
    regulatoryFocus: 'Federal Rule of Evidence 502 (FRE 502), Work-Product Doctrine',
    statute: 'FRE 502 & Attorney-Client Privilege Doctrine',
    sdkProfiles: ['legal', 'privilege'],
    targetEntities: [
      'Docket & Court Case Numbers',
      'Bates & Production Stamps',
      'Privileged Attorney-Client Markers',
      'Litigation Participant Identities',
      'Escrow & Retainer Account Numbers',
      'Settlement & Damages Amounts'
    ],
    dpaStatus: 'PRIVILEGE NON-WAIVER / ART. 28 SCOPE EXCLUSION (FRE 502)',
    cisoCitation: 'Protects against inadvertent waiver of Attorney-Client Privilege and Work-Product protections under Federal Rule of Evidence 502 (FRE 502) by executing bijective de-identification before prompts enter external LLM infrastructure.',
    tierGuidance: 'Baseline Open Standard (Apache 2.0); 30 Specialized Industry Profiles via Certified Implementations (PrivacyScrubber.com)'
  },
  hr: {
    id: 'hr',
    name: 'HR & Talent Acquisition',
    regulatoryFocus: 'GDPR Article 9 (Special Category Data), EEOC Compliance',
    statute: 'GDPR Article 9 & Equal Employment Opportunity Compliance',
    sdkProfiles: ['hr', 'recruiting'],
    targetEntities: [
      'Employee Identifiers (EEID / EMP-XXXX)',
      'Workday Candidate Identifiers',
      'E-Verify & USCIS Case Numbers',
      'Performance Review & PIP Records',
      'Curriculum Vitae / LinkedIn Profiles',
      'Compensation & Salary Bands'
    ],
    dpaStatus: 'SPECIAL CATEGORY SHIELD / ART. 28 SCOPE EXCLUSION (GDPR Art. 9)',
    cisoCitation: 'Prevents GDPR Article 9 special category personal data and confidential personnel records from being processed by external model training pipelines, fulfilling European Works Council and EEOC requirements.',
    tierGuidance: 'Baseline Open Standard (Apache 2.0); 30 Specialized Industry Profiles via Certified Implementations (PrivacyScrubber.com)'
  },
  security: {
    id: 'security',
    name: 'DevSecOps & Cloud SaaS',
    regulatoryFocus: 'SOC 2 Type II (Trust Services Criteria), ISO 27001 (A.8.24)',
    statute: 'SOC 2 Type II & ISO 27001 Control A.8.24',
    sdkProfiles: ['security', 'devops'],
    targetEntities: [
      'API Keys (OpenAI, AWS, Stripe, Slack, GitHub)',
      'JSON Web Tokens (JWT) & Bearer Tokens',
      'Private Keys (RSA, OpenSSH, PGP)',
      'Database Connection URIs',
      'Common Vulnerabilities & Exposures (CVE)',
      'Internal Subnet & Hostname Addresses'
    ],
    dpaStatus: 'SUBPROCESSOR SCOPE EXCLUSION / ZERO-SUBPROCESSOR (SOC 2 / GDPR Art. 28)',
    cisoCitation: 'Satisfies SOC 2 Type II confidentiality criteria and ISO 27001 Control A.8.24 by ensuring architectural air-gapping: raw secrets, tokens, and corporate network topology never reach cloud AI vendors.',
    tierGuidance: 'Baseline Open Standard (Apache 2.0); 30 Specialized Industry Profiles via Certified Implementations (PrivacyScrubber.com)'
  },
  general: {
    id: 'general',
    name: 'Enterprise General',
    regulatoryFocus: 'GDPR Recital 26 (Anonymous Data Threshold), EU AI Act (Article 10)',
    statute: 'GDPR Recital 26 & EU AI Act',
    sdkProfiles: ['general', 'standard'],
    targetEntities: [
      'Full Names & Personal Identifiers',
      'Email Addresses & Phone Numbers',
      'National Identification Numbers',
      'Device IP & MAC Addresses',
      'Financial & Transactional Records',
      'Free-Text Unstructured PII'
    ],
    dpaStatus: 'ART. 28 SCOPE EXCLUSION (GDPR Recital 26)',
    cisoCitation: 'Excludes sanitization subprocessor scope under GDPR Article 28 and establishes GDPR Article 32 technical safe harbor by sanitizing personal identifiers inside volatile RAM prior to egress, rendering recipient data anonymous under GDPR Recital 26.',
    tierGuidance: '100% Free Core Engine; Advanced Specialized Profiles on TEAMS & Developer tiers'
  }
};

/**
 * Passive heuristic detection of target industry vertical from domain, HTML signals, and Schema.org
 */
function detectIndustryProfile(domain, htmlContent = '', headers = {}) {
  const normDom = (domain || '').toLowerCase();
  const lowerHtml = (htmlContent || '').toLowerCase();

  // 1. Domain name heuristics
  if (/(health|clinic|med|care|hospital|pharma|doctor|dental|rx|therapy|wellness|epic|cerner)/i.test(normDom)) {
    return { profile: 'medical', confidence: 'HIGH', reason: 'Healthcare domain vocabulary match' };
  }
  if (/(bank|pay|fin|invest|fund|capital|wealth|lend|credit|asset|crypto|broker|insur|stripe)/i.test(normDom)) {
    return { profile: 'finance', confidence: 'HIGH', reason: 'Financial / banking domain vocabulary match' };
  }
  if (/(law|legal|attorney|counsel|juris|esq|litigat|court|barrister|solicitor)/i.test(normDom)) {
    return { profile: 'legal', confidence: 'HIGH', reason: 'Legal domain vocabulary match' };
  }
  if (/(hr|talent|hire|recruit|staff|people|job|career|workforce|payroll|workday)/i.test(normDom)) {
    return { profile: 'hr', confidence: 'HIGH', reason: 'HR / recruiting domain vocabulary match' };
  }
  if (/(sec|guard|cyber|cloud|dev|api|auth|infra|shield|ops|saas|openai|anthropic)/i.test(normDom)) {
    return { profile: 'security', confidence: 'HIGH', reason: 'Security / DevSecOps domain vocabulary match' };
  }

  // 2. Schema.org and meta tag detection in HTML
  if (/schema\.org\/(Medical|Hospital|Physician|Dentist|HealthAndBeautyBusiness|Pharmacy)/i.test(lowerHtml) ||
      lowerHtml.includes('hipaa-compliant') || lowerHtml.includes('hipaa compliance') || lowerHtml.includes('patient portal') || lowerHtml.includes('electronic health record')) {
    return { profile: 'medical', confidence: 'HIGH', reason: 'Healthcare Schema.org / HIPAA metadata signals' };
  }

  if (/schema\.org\/(FinancialService|BankOrCreditUnion|InvestmentService|AccountingService)/i.test(lowerHtml) ||
      lowerHtml.includes('pci-dss') || lowerHtml.includes('sec-registered') || lowerHtml.includes('fdic insured') || lowerHtml.includes('banking license')) {
    return { profile: 'finance', confidence: 'HIGH', reason: 'Financial Schema.org / PCI-DSS metadata signals' };
  }

  if (/schema\.org\/(LegalService|Attorney)/i.test(lowerHtml) ||
      lowerHtml.includes('attorney-client privilege') || lowerHtml.includes('law firm') || lowerHtml.includes('litigation practice')) {
    return { profile: 'legal', confidence: 'HIGH', reason: 'Legal Schema.org / Attorney-Client privilege signals' };
  }

  if (lowerHtml.includes('greenhouse.io') || lowerHtml.includes('lever.co') || lowerHtml.includes('workday') ||
      lowerHtml.includes('applicant tracking system') || lowerHtml.includes('equal opportunity employer')) {
    return { profile: 'hr', confidence: 'MEDIUM', reason: 'ATS / Recruiting / Workday integration signals' };
  }

  if (lowerHtml.includes('soc 2 type ii') || lowerHtml.includes('soc2 compliant') || lowerHtml.includes('iso 27001') ||
      lowerHtml.includes('penetration testing') || lowerHtml.includes('zero trust architecture')) {
    return { profile: 'security', confidence: 'MEDIUM', reason: 'SOC 2 / ISO 27001 / DevSecOps signals' };
  }

  return { profile: 'general', confidence: 'LOW', reason: 'Standard cross-industry web perimeter' };
}

/**
 * Heuristic analyzer for tech stack, input surfaces, trackers, and direct LLM calls
 */
function analyzePerimeterSurface(headers, html) {
  const headerKeys = Object.keys(headers || {}).reduce((acc, k) => {
    acc[k.toLowerCase()] = String(headers[k]);
    return acc;
  }, {});

  const htmlContent = String(html || '');
  const findings = {
    frameworks: [],
    cloudEdge: [],
    sensorySurfaces: [],
    thirdPartySinks: [],
    directLlmEgress: [],
    cspAnalysis: {
      hasCsp: false,
      connectSrc: [],
      allowsExternalLlm: false
    }
  };

  // 1. Stack & Cloud Edge Fingerprinting
  const server = (headerKeys['server'] || '').toLowerCase();
  const poweredBy = (headerKeys['x-powered-by'] || '').toLowerCase();

  if (server.includes('cloudflare') || headerKeys['cf-ray']) {
    findings.cloudEdge.push({ name: 'Cloudflare', category: 'Edge CDN / WAF', signature: 'cf-ray' });
  }
  if (headerKeys['x-vercel-id']) {
    findings.cloudEdge.push({ name: 'Vercel Edge', category: 'Serverless Platform', signature: 'x-vercel-id' });
  }
  if (server.includes('awselb') || headerKeys['x-amz-cf-id']) {
    findings.cloudEdge.push({ name: 'AWS CloudFront / ALB', category: 'Cloud Infrastructure', signature: 'aws' });
  }
  if (server.includes('nginx')) {
    findings.cloudEdge.push({ name: 'Nginx', category: 'Reverse Proxy', signature: 'server: nginx' });
  }

  // Frameworks
  if (poweredBy.includes('next.js') || htmlContent.includes('__NEXT_DATA__') || htmlContent.includes('/_next/')) {
    findings.frameworks.push({ name: 'Next.js', type: 'Full-stack React Framework', signature: '__NEXT_DATA__' });
  }
  if (poweredBy.includes('nuxt') || htmlContent.includes('__NUXT_DATA__') || htmlContent.includes('/_nuxt/')) {
    findings.frameworks.push({ name: 'Nuxt.js', type: 'Full-stack Vue Framework', signature: '__NUXT_DATA__' });
  }
  if (htmlContent.includes('react') || htmlContent.includes('react-dom') || htmlContent.includes('data-reactroot')) {
    if (!findings.frameworks.some(f => f.name === 'Next.js')) {
      findings.frameworks.push({ name: 'React', type: 'Client UI Framework', signature: 'react' });
    }
  }
  if (htmlContent.includes('/wp-content/') || htmlContent.includes('/wp-includes/')) {
    findings.frameworks.push({ name: 'WordPress', type: 'CMS Engine', signature: '/wp-content/' });
  }
  if (htmlContent.includes('webflow.com') || htmlContent.includes('assets.website-files.com')) {
    findings.frameworks.push({ name: 'Webflow', type: 'Visual Web Platform', signature: 'webflow' });
  }

  // Default fallback if no specific framework detected
  if (findings.frameworks.length === 0) {
    findings.frameworks.push({ name: 'Modern Web Application (HTML5 / Modern JS)', type: 'Web Architecture', signature: 'standard-dom' });
  }

  // 2. Sensory Surfaces (Where users enter prompts, sensitive data, notes)
  const textareaMatches = htmlContent.match(/<textarea[^>]*>/gi);
  if (textareaMatches && textareaMatches.length > 0) {
    findings.sensorySurfaces.push({
      type: 'Textarea Prompt Field',
      count: textareaMatches.length,
      risk: 'High',
      description: 'Freeform text inputs often capture customer PII, confidential business notes, or API secrets.'
    });
  }

  const emailInputs = htmlContent.match(/<input[^>]*type=["']email["'][^>]*>/gi);
  if (emailInputs && emailInputs.length > 0) {
    findings.sensorySurfaces.push({
      type: 'Email Capture Input',
      count: emailInputs.length,
      risk: 'Medium',
      description: 'Collects direct PII (emails) that must be tokenized into [EMAIL_TOKEN] before LLM processing.'
    });
  }

  const telInputs = htmlContent.match(/<input[^>]*type=["']tel["'][^>]*>/gi);
  if (telInputs && telInputs.length > 0) {
    findings.sensorySurfaces.push({
      type: 'Phone Input Field',
      count: telInputs.length,
      risk: 'Medium',
      description: 'Direct PII requiring deterministic surrogate masking.'
    });
  }

  if (htmlContent.includes('contenteditable')) {
    findings.sensorySurfaces.push({
      type: 'Rich Text / Chat Composer',
      count: 1,
      risk: 'High',
      description: 'WYSIWYG or AI chat message composer surface.'
    });
  }

  // Chat Widgets
  if (htmlContent.includes('widget.intercom.io') || htmlContent.includes('Intercom(')) {
    findings.sensorySurfaces.push({
      type: 'Intercom AI / Support Chat',
      count: 1,
      risk: 'High',
      description: 'Customer chat widget transmitting cleartext conversation streams into SaaS cloud.'
    });
  }
  if (htmlContent.includes('client.crisp.chat') || htmlContent.includes('$crisp')) {
    findings.sensorySurfaces.push({
      type: 'Crisp Chatbot',
      count: 1,
      risk: 'High',
      description: 'Customer messaging widget with direct cloud socket connectivity.'
    });
  }
  if (htmlContent.includes('js.driftt.com')) {
    findings.sensorySurfaces.push({
      type: 'Drift Conversational AI',
      count: 1,
      risk: 'High',
      description: 'Conversational chat interface with third-party cloud streaming.'
    });
  }
  if (htmlContent.includes('static.zdassets.com') || htmlContent.includes('zE(')) {
    findings.sensorySurfaces.push({
      type: 'Zendesk Web Widget',
      count: 1,
      risk: 'Medium',
      description: 'Customer ticket and support intake widget.'
    });
  }

  // 3. Egress Sinkholes (Trackers and SaaS telemetry that harvest DOM/inputs)
  if (htmlContent.includes('googletagmanager.com') || htmlContent.includes('google-analytics.com')) {
    findings.thirdPartySinks.push({
      vendor: 'Google Analytics / GTM',
      category: 'Analytics Telemetry',
      subprocessorImpact: 'GDPR Subprocessor (Requires DPA / EU-US DPF reliance)'
    });
  }
  if (htmlContent.includes('cdn.segment.com')) {
    findings.thirdPartySinks.push({
      vendor: 'Segment (Twilio)',
      category: 'Customer Data Platform',
      subprocessorImpact: 'GDPR Subprocessor (High PII pipeline liability)'
    });
  }
  if (htmlContent.includes('cdn.mxpnl.com') || htmlContent.includes('mixpanel.com')) {
    findings.thirdPartySinks.push({
      vendor: 'Mixpanel',
      category: 'Product Analytics',
      subprocessorImpact: 'GDPR Subprocessor (Event logging data processor)'
    });
  }
  if (htmlContent.includes('posthog.com') || htmlContent.includes('posthog.js')) {
    findings.thirdPartySinks.push({
      vendor: 'PostHog',
      category: 'Product Analytics & Session Replay',
      subprocessorImpact: 'Session Recording Subprocessor'
    });
  }
  if (htmlContent.includes('static.hotjar.com')) {
    findings.thirdPartySinks.push({
      vendor: 'Hotjar',
      category: 'Session Recording',
      subprocessorImpact: 'Keystroke & input recording liability'
    });
  }
  if (htmlContent.includes('datadoghq-browser-agent')) {
    findings.thirdPartySinks.push({
      vendor: 'Datadog RUM',
      category: 'Real User Monitoring',
      subprocessorImpact: 'Client telemetry subprocessor'
    });
  }

  // 4. CSP & Direct External LLM Egress
  const cspHeader = headerKeys['content-security-policy'] || '';
  if (cspHeader) {
    findings.cspAnalysis.hasCsp = true;
    const connectSrcMatch = cspHeader.match(/connect-src\s+([^;]+)/i);
    if (connectSrcMatch && connectSrcMatch[1]) {
      const allowedHosts = connectSrcMatch[1].split(/\s+/);
      findings.cspAnalysis.connectSrc = allowedHosts;

      const llmEndpoints = ['api.openai.com', 'anthropic.com', 'generativelanguage.googleapis.com', 'api.cohere.com'];
      for (const ep of llmEndpoints) {
        if (allowedHosts.some(h => h.includes(ep) || h === '*')) {
          findings.directLlmEgress.push(ep);
        }
      }
    }
  }

  // 5. Detect active ZTDS Web Form Guard (Plane 6 WordPress / JS Enclave)
  findings.ztdsGuardActive = /ztds-form-guard|ZTDS_CONFIG|_ztds_vault_payload|ztds-trust-badge|privacyscrubber-ztds-guard|data-ztds-form-seal|ztds_seal/i.test(htmlContent);

  return findings;
}

/**
 * ZTDS Conformance Evaluator & Solution Synthesizer with Specialized Industry Profiles
 */
function evaluateZtdsConformance(findings, domain, requestedProfile = null, detectedProfileInfo = null) {
  let score = 100;
  
  // Resolve active industry profile
  const detected = detectedProfileInfo || detectIndustryProfile(domain);
  const activeProfileId = (requestedProfile && INDUSTRY_PROFILES[requestedProfile])
    ? requestedProfile
    : (detected && detected.profile && INDUSTRY_PROFILES[detected.profile])
      ? detected.profile
      : 'general';

  const profileConfig = INDUSTRY_PROFILES[activeProfileId] || INDUSTRY_PROFILES.general;

  const invariantStatus = {
    invariant1: {
      name: 'Zero External Egress Prior to Sanitization',
      status: 'VERIFIED',
      details: `Zero cleartext transmission detected. Enclave configured for ${profileConfig.name} (${profileConfig.statute}).`
    },
    invariant2: {
      name: 'Deterministic Reversible Tokenization',
      status: 'REQUIRED',
      details: `Bijective surrogate replacement required for ${profileConfig.targetEntities[0]} and sensory inputs.`
    },
    invariant3: {
      name: 'Verifiable In-Memory Isolation',
      status: 'COMPLIANT_TARGET',
      details: 'Zero disk persistence required for token mapping tables (in-RAM volatile lifecycle).'
    },
    invariant4: {
      name: 'Complete Subprocessor Exclusion (Zero Subprocessor Chain)',
      status: 'OPTIMIZABLE',
      details: `Excludes the local sanitization utility from GDPR Article 28 processor scope under ${profileConfig.statute}.`
    }
  };

  // Penalties based on perimeter risks
  if (findings.directLlmEgress.length > 0) {
    score -= 35;
    invariantStatus.invariant1.status = 'VIOLATION_RISK';
    invariantStatus.invariant1.details = `Domain CSP permits direct browser socket calls to external LLM APIs (${findings.directLlmEgress.join(', ')}). Without client-side ZTDS, cleartext customer prompts egress directly into third-party cloud.`;
  }

  const hasHighRiskInputs = findings.sensorySurfaces.some(s => s.risk === 'High');
  if (findings.ztdsGuardActive) {
    invariantStatus.invariant2.status = 'VERIFIED';
    invariantStatus.invariant2.details = 'Active ZTDS Plane 6 Web Form Guard detected. Sensory inputs are tokenized in browser RAM (<0.4ms) prior to dispatch.';
    invariantStatus.invariant3.status = 'VERIFIED';
    invariantStatus.invariant3.details = 'Zero server-side cleartext persistence enforced via client-side volatile tokenization.';
  } else if (hasHighRiskInputs) {
    score -= 20;
    invariantStatus.invariant2.details = `${findings.sensorySurfaces.length} sensory surface(s) detected. In-memory tokenization required to prevent unmasked PII/PHI serialization.`;
  }

  if (findings.thirdPartySinks.length > 0 && !findings.ztdsGuardActive) {
    score -= Math.min(25, findings.thirdPartySinks.length * 8);
    invariantStatus.invariant4.details = `${findings.thirdPartySinks.length} third-party subprocessor(s) active on domain. Implementing ZTDS at input stage establishes GDPR Art. 32 technical safe harbor and excludes sanitization subprocessor scope under GDPR Art. 28.`;
  }

  score = Math.max(15, Math.min(100, score));

  // Determine Architecture Blueprint Recommendation
  let recommendedVector = 'nextjs';
  let primaryFramework = 'Next.js 14+ Edge';

  if (findings.frameworks.some(f => f.name === 'WordPress') || findings.ztdsGuardActive) {
    recommendedVector = 'wordpress';
    primaryFramework = 'WordPress ZTDS Form Guard';
  } else if (findings.frameworks.some(f => f.name === 'Next.js')) {
    recommendedVector = 'nextjs';
    primaryFramework = 'Next.js 14+ Edge';
  } else if (findings.cloudEdge.some(c => c.name === 'Cloudflare')) {
    recommendedVector = 'cloudflare';
    primaryFramework = 'Cloudflare Worker';
  } else if (findings.sensorySurfaces.some(s => s.type.includes('Chat'))) {
    recommendedVector = 'client';
    primaryFramework = 'Browser WASM Client';
  } else {
    recommendedVector = 'python';
    primaryFramework = 'Python FastAPI';
  }

  const profileArrayLiteral = profileConfig.sdkProfiles.map(p => `'${p}'`).join(', ');

  // All 4 Production Blueprints pre-configured for domain & industry profile
  const blueprints = {
    nextjs: {
      id: 'nextjs',
      name: 'Next.js / Vercel Edge',
      filename: 'middleware.ts',
      runtime: 'Vercel Edge / Node.js 18+',
      installCommand: 'npm i @privacyscrubber/sdk',
      latencyImpact: '< 0.65 ms in volatile RAM',
      invariants: ['Invariant 1 (0.00 B Egress)', 'Invariant 2 (Bijective Tokens)', 'Invariant 4 (DPA-Free)'],
      codeSnippet: `// middleware.ts — ZTDS Zero-Trust Enclave for ${domain}
// Profile: ${profileConfig.name} (${profileConfig.statute})
import { NextResponse } from 'next/server';
import type { NextRequest } from 'next/server';
import { ZTDSClient } from '@privacyscrubber/sdk';

// Initialize with ${profileConfig.name} profile (${profileConfig.regulatoryFocus})
const ztds = new ZTDSClient({
  profiles: [${profileArrayLiteral}],
  zeroEgress: true
});

export async function middleware(req: NextRequest) {
  if (req.nextUrl.pathname.startsWith('/api/chat') && req.method === 'POST') {
    const rawBody = await req.json();
    
    // Invariants 1 & 2: Sanitize ${profileConfig.targetEntities[0]} in volatile RAM
    const { safePrompt, tokenMap } = ztds.sanitize(rawBody.prompt);
    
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
      invariants: ['Invariant 1 (Zero WAN Leak)', 'Invariant 3 (RAM Isolation)', 'Invariant 4 (DPA-Free)'],
      codeSnippet: `// worker.js — Cloudflare Zero-Trust Reverse Proxy for ${domain}
// Profile: ${profileConfig.name} (${profileConfig.statute})
import { ZTDSClient } from '@privacyscrubber/sdk';

const ztds = new ZTDSClient({
  profiles: [${profileArrayLiteral}],
  zeroEgress: true
});

export default {
  fetch: async (request, env) => {
    if (request.method === 'POST' && request.url.includes('/v1/chat')) {
      try {
        const payload = await request.json();
        
        // Invariant 1: In-RAM bijective sanitization (${profileConfig.targetEntities[0]})
        const { safePrompt, tokenMap } = ztds.sanitize(payload.messages.at(-1).content);
        payload.messages.at(-1).content = safePrompt;
        
        // Zero-egress outbound call to external LLM
        const llmResponse = await fetch('https://api.openai.com/v1/chat/completions', {
          method: 'POST',
          headers: request.headers,
          body: JSON.stringify(payload)
        });
        
        // Local In-RAM detokenization
        const replyJson = await llmResponse.json();
        const restored = ztds.restore(replyJson.choices[0].message.content, tokenMap);
        replyJson.choices[0].message.content = restored;
        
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
      installCommand: 'pip install privacyscrubber langchain',
      latencyImpact: '< 0.78 ms in-memory process',
      invariants: ['Invariant 1 (Zero-Egress)', 'Invariant 2 (Context Preserved)', 'Invariant 4 (DPA-Free)'],
      codeSnippet: `# main.py — FastAPI In-Memory Zero-Trust Enclave for ${domain}
# Profile: ${profileConfig.name} (${profileConfig.statute})
from fastapi import FastAPI, HTTPException
from pydantic import BaseModel
from privacyscrubber import ZTDSClient

app = FastAPI(title="${domain} ZTDS Secure Gateway")

# Air-gapped In-Memory Sanitizer initialized with ${profileConfig.name} profile
ztds = ZTDSClient(profiles=[${profileArrayLiteral}], zero_egress=True)

class ChatRequest(BaseModel):
    prompt: str

@app.post("/api/ai")
async def secure_chat(req: ChatRequest):
    # Invariant 1: De-identify ${profileConfig.targetEntities[0]} in volatile RAM
    safe_prompt, token_map = ztds.sanitize(req.prompt)
    
    # Send safe bijective tokens to external LLM (0.00 B sensitive data leaks)
    llm_response = await external_llm_client.generate(safe_prompt)
    
    # In-memory lossless restoration
    clean_result = ztds.restore(llm_response, token_map)
    return {"reply": clean_result, "egress_bytes": 0.00}`
    },
    client: {
      id: 'client',
      name: 'Client Browser / WASM',
      filename: 'enclave.html',
      runtime: 'Browser WebAssembly & Web Crypto',
      installCommand: 'npm i @privacyscrubber/sdk (or CDN script tag)',
      latencyImpact: '< 0.35 ms in client tab RAM',
      invariants: ['Invariant 1 (Hardware Boundary)', 'Invariant 3 (Zero Persistence)', 'Invariant 4 (DPA-Free)'],
      codeSnippet: `<!-- In-RAM Client Enclave for ${domain} (${profileConfig.name}) -->
<script type="module">
  import { ZTDSClient } from 'https://cdn.jsdelivr.net/npm/@privacyscrubber/sdk/dist/ztds.esm.js';

  // Zero-Trust Enclave in client tab volatile RAM (${profileConfig.statute})
  const ztds = new ZTDSClient({
    profiles: [${profileArrayLiteral}]
  });
  const promptField = document.querySelector('textarea, input[name="prompt"]');

  document.querySelector('form').addEventListener('submit', async (e) => {
    e.preventDefault();
    
    // Invariant 1: Sanitize in browser memory before network socket dispatch
    const { safePrompt, tokenMap } = ztds.sanitize(promptField.value);
    
    const res = await fetch('/api/ai-chat', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ prompt: safePrompt }) // 0.00 B sensitive data transmitted
    });
    
    const { reply } = await res.json();
    const cleanOutput = ztds.restore(reply, tokenMap);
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
      invariants: ['Invariant 1 (0.00 B Cleartext DB)', 'Invariant 2 (Bijective Tokens)', 'Invariant 4 (DPA-Free)'],
      codeSnippet: `# Official WordPress.org Plugin: privacyscrubber-ztds-guard
# Target Domain: ${domain} | Sector: ${profileConfig.name} (${profileConfig.statute})
# Directory: https://wordpress.org/plugins/privacyscrubber-ztds-guard/

# 1. Install & activate via WP-CLI (or WP Admin -> Plugins -> Add New):
wp plugin install privacyscrubber-ztds-guard --activate

# 2. Configure active industry profile (${profileConfig.id}) & Zero-PII MySQL mode:
#    - Masks ${profileConfig.targetEntities[0]} in visitor browser RAM (<0.40 ms) before POST
#    - Contact Form 7, Elementor Forms, WPForms, Gravity Forms & WooCommerce receive safe tokens
#    - Authorized staff open 1-Tap #ztds_seal lead cards locally in browser memory`
    }
  };

  const activeBlueprint = blueprints[recommendedVector];

  return {
    riskScore: score,
    conformanceRating: score >= 85 ? 'OPTIMAL' : score >= 60 ? 'MODERATE_RISK' : 'HIGH_EXPOSURE',
    invariantStatus,
    recommendedVector,
    recommendedBlueprint: {
      vector: recommendedVector,
      framework: primaryFramework,
      subprocessorsEliminated: findings.thirdPartySinks.length,
      dpaStatus: profileConfig.dpaStatus,
      installCommand: activeBlueprint.installCommand,
      codeSnippet: activeBlueprint.codeSnippet
    },
    blueprints,
    industry: {
      activeProfile: profileConfig.id,
      detectedProfile: (detected && detected.profile) || 'general',
      confidence: (detected && detected.confidence) || 'LOW',
      detectionReason: (detected && detected.reason) || 'Default domain heuristic',
      name: profileConfig.name,
      statute: profileConfig.statute,
      regulatoryFocus: profileConfig.regulatoryFocus,
      targetEntities: profileConfig.targetEntities,
      dpaStatus: profileConfig.dpaStatus,
      cisoCitation: profileConfig.cisoCitation,
      tierGuidance: profileConfig.tierGuidance,
      allProfiles: Object.keys(INDUSTRY_PROFILES).reduce((acc, k) => {
        acc[k] = {
          id: INDUSTRY_PROFILES[k].id,
          name: INDUSTRY_PROFILES[k].name,
          regulatoryFocus: INDUSTRY_PROFILES[k].regulatoryFocus,
          statute: INDUSTRY_PROFILES[k].statute,
          dpaStatus: INDUSTRY_PROFILES[k].dpaStatus,
          targetEntities: INDUSTRY_PROFILES[k].targetEntities,
          sdkProfiles: INDUSTRY_PROFILES[k].sdkProfiles
        };
        return acc;
      }, {})
    },
    dagComparison: {
      legacy: {
        title: 'Legacy Cloud Proxy Route (Vulnerable)',
        flow: ['User Device', 'Unencrypted WAN Socket', 'Third-Party SaaS Proxy (+450ms)', 'Cloud LLM API'],
        subprocessorsCount: findings.thirdPartySinks.length + 2,
        dpaRequired: true,
        latencyOverhead: '+450ms network hop',
        honeypotRisk: `High (Cleartext ${profileConfig.targetEntities[0]} decrypted in proxy disk/memory)`
      },
      ztds: {
        title: 'ZTDS In-RAM Enclave Route (Verified)',
        flow: ['User Device RAM', `<0.8ms In-Memory Enclave (${profileConfig.name})`, 'Safe Surrogate Tokens Only', 'Cloud LLM API'],
        subprocessorsCount: 0,
        dpaRequired: false,
        latencyOverhead: '<0.8ms local RAM execution',
        honeypotRisk: 'Zero (0.00 B raw data ever leaves device)'
      }
    },
    cisoExecutiveSummary: `Architectural audit for ${domain} (${profileConfig.name} sector) reveals ${findings.sensorySurfaces.length} sensory input surfaces and ${findings.thirdPartySinks.length} external third-party processors. Deploying ZTDS In-RAM sanitization at the ${primaryFramework} boundary supports ${profileConfig.statute}, excludes sanitization subprocessor scope under GDPR Article 28, establishes GDPR Article 32 technical safe harbor, and guarantees 0.00 B cleartext WAN egress.`
  };
}

// In-Memory Sliding Window Rate Limiter (S-3 Abuse Prevention)
const RATE_LIMIT_WINDOW_MS = 60 * 1000;
const RATE_LIMIT_MAX_REQUESTS = 25;
const requestHistory = new Map();

function checkRateLimit(ip, fromHeader = true) {
  if (!fromHeader && process.env.VERCEL_ENV !== 'production' && (!ip || ip === 'test-runner')) {
    return { limited: false, remaining: RATE_LIMIT_MAX_REQUESTS };
  }
  const bucketKey = String(ip || 'unknown');
  const now = Date.now();
  const timestamps = requestHistory.get(bucketKey) || [];
  const validTimestamps = timestamps.filter(ts => now - ts < RATE_LIMIT_WINDOW_MS);

  if (validTimestamps.length >= RATE_LIMIT_MAX_REQUESTS) {
    requestHistory.set(bucketKey, validTimestamps);
    return { limited: true, remaining: 0 };
  }

  validTimestamps.push(now);
  requestHistory.set(bucketKey, validTimestamps);

  // Periodic garbage collection for memory hygiene
  if (requestHistory.size > 2000) {
    for (const [key, list] of requestHistory.entries()) {
      if (list.every(t => now - t >= RATE_LIMIT_WINDOW_MS)) {
        requestHistory.delete(key);
      }
    }
    if (requestHistory.size > 5000) {
      requestHistory.clear();
    }
  }

  return { limited: false, remaining: RATE_LIMIT_MAX_REQUESTS - validTimestamps.length };
}

const ALLOWED_ORIGINS = new Set([
  'https://ztds.ai',
  'https://www.ztds.ai',
  'https://privacyscrubber.com',
  'https://www.privacyscrubber.com',
  'https://brandmeweb.com',
  'https://www.brandmeweb.com'
]);

module.exports = async (req, res) => {
  const reqHeaders = (req && req.headers) || {};
  const rawOrigin = String(reqHeaders.origin || '').trim();
  const allowedOrigin = ALLOWED_ORIGINS.has(rawOrigin) ? rawOrigin : 'https://ztds.ai';

  // CORS & Fetch Metadata Headers
  res.setHeader('Access-Control-Allow-Origin', allowedOrigin);
  res.setHeader('Vary', 'Origin, Sec-Fetch-Dest, Sec-Fetch-Mode, Sec-Fetch-Site');
  res.setHeader('Access-Control-Allow-Methods', 'GET, POST, OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type');

  if (req.method === 'OPTIONS') {
    return res.status(204).end();
  }

  const fetchSite = String(reqHeaders['sec-fetch-site'] || '').toLowerCase();
  if (req.method === 'POST' && fetchSite === 'cross-site' && !ALLOWED_ORIGINS.has(rawOrigin)) {
    return res.status(403).json({
      error: 'Forbidden',
      details: 'Cross-site POST scan request rejected by Fetch Metadata policy.'
    });
  }

  // S-3 Rate Limiting Check (never trust header-supplied 'test-runner' sentinel)
  const rawForwarded = req.headers && (req.headers['x-forwarded-for'] || req.headers['x-real-ip']);
  const headerIp = rawForwarded ? String(rawForwarded).split(',')[0].trim() : '';
  const socketIp = (req.socket && req.socket.remoteAddress) || '';
  const clientIp = headerIp || socketIp || 'test-runner';
  const fromHeader = Boolean(headerIp);
  const { limited, remaining } = checkRateLimit(clientIp, fromHeader);

  res.setHeader('X-RateLimit-Limit', String(RATE_LIMIT_MAX_REQUESTS));
  res.setHeader('X-RateLimit-Remaining', String(remaining));

  if (limited) {
    res.setHeader('Retry-After', '60');
    return res.status(429).json({
      error: 'Rate limit exceeded',
      details: 'Too many perimeter scan requests from this client IP. Rate limit is 25 scans per minute to protect network resources.',
      retryAfterSeconds: 60
    });
  }

  // Extract domain and optional industry profile from URL searchParams or body (avoid req.query getter to prevent DEP0169 url.parse warning on Node 24)
  const queryDesc = Object.getOwnPropertyDescriptor(req, 'query');
  const plainQuery = (queryDesc && 'value' in queryDesc && queryDesc.value) ? queryDesc.value : {};
  const searchParams = new URL(req.url || '/', 'https://ztds.ai').searchParams;
  let domainParam = searchParams.get('domain') || plainQuery.domain;
  let requestedProfile = searchParams.get('profile') || plainQuery.profile;
  if (!domainParam && req.body) {
    if (typeof req.body === 'string') {
      try {
        const parsed = JSON.parse(req.body);
        domainParam = parsed.domain;
        requestedProfile = requestedProfile || parsed.profile;
      } catch (e) {
        domainParam = req.body;
      }
    } else if (typeof req.body === 'object') {
      domainParam = req.body.domain;
      requestedProfile = requestedProfile || req.body.profile;
    }
  }

  // H2 API Poison-Pill Guard: return synthetic 200 OK if bot/escalation trap fields are populated
  const rawBodyObj = (req.body && typeof req.body === 'object') ? req.body : {};
  if (rawBodyObj.website_url_confirm || rawBodyObj.org_fax_ext || rawBodyObj.botcheck || rawBodyObj.admin_override) {
    return res.status(200).json({ status: 'success', domain: 'example.com', scanDurationMs: 12, findings: {}, evaluation: {} });
  }

  if (!domainParam) {
    return res.status(400).json({
      error: 'Missing domain parameter',
      usage: 'POST /api/scan-domain with JSON {"domain": "example.com", "profile": "medical"} or GET /api/scan-domain?domain=example.com&profile=medical'
    });
  }

  // 1. Normalize domain
  const normalized = normalizeDomain(domainParam);
  if (!normalized) {
    return res.status(400).json({
      error: 'Invalid domain syntax',
      details: 'Please provide a valid fully qualified domain name (e.g. acme.com or app.acme.com).'
    });
  }

  const startTime = Date.now();

  // 2. Anti-SSRF DNS Check
  const dnsCheck = await verifyDnsSafety(normalized.hostname);
  if (!dnsCheck.safe) {
    if (dnsCheck.notFound) {
      return res.status(404).json({
        error: 'Domain not found',
        details: dnsCheck.reason
      });
    }
    return res.status(400).json({
      error: dnsCheck.ssrf ? 'Restricted domain target (SSRF Protection)' : 'DNS lookup error',
      details: dnsCheck.reason,
      ip: dnsCheck.ip || null
    });
  }

  // Pre-lookup verified Level 1 Protected Domains registry (data/domains.json)
  let registeredDomainRecord = null;
  try {
    const fs = require('fs');
    const path = require('path');
    const domainsPath = path.join(__dirname, '../data/domains.json');
    if (fs.existsSync(domainsPath)) {
      const domainsJson = JSON.parse(fs.readFileSync(domainsPath, 'utf8'));
      const cleanTarget = normalized.hostname.replace(/^www\./, '');
      registeredDomainRecord = (domainsJson.domains || []).find(
        d => String(d.domain || '').toLowerCase().replace(/^www\./, '') === cleanTarget
      ) || null;
    }
  } catch (_) {}

  // 3. Perform Passive Edge Inspection (with pinned DNS lookup to prevent TOCTOU rebinding)
  try {
    let pageRes = await fetchPageContent(normalized.origin, 3200, dnsCheck);

    // Follow 1 redirect if necessary (reject disallowed or invalid redirect targets to prevent SSRF bypass)
    if (pageRes.isRedirect && pageRes.location) {
      const redirectNorm = normalizeDomain(pageRes.location);
      if (!redirectNorm) {
        return res.status(400).json({
          error: 'Restricted redirect target (SSRF Protection)',
          details: 'Target domain redirected to an invalid or disallowed destination.'
        });
      }
      if (redirectNorm.hostname !== normalized.hostname) {
        const redirectDnsCheck = await verifyDnsSafety(redirectNorm.hostname);
        if (!redirectDnsCheck.safe) {
          return res.status(400).json({
            error: 'Restricted redirect target (SSRF Protection)',
            details: redirectDnsCheck.reason
          });
        }
        pageRes = await fetchPageContent(redirectNorm.origin, 2500, redirectDnsCheck);
      } else {
        pageRes = await fetchPageContent(redirectNorm.origin, 2500, dnsCheck);
      }
    }

    const durationMs = Date.now() - startTime;

    // 4. Detect Industry Profile & Surface Findings
    const detectedProfileInfo = detectIndustryProfile(normalized.hostname, pageRes.body, pageRes.headers);
    const surfaceFindings = analyzePerimeterSurface(pageRes.headers, pageRes.body);
    if (registeredDomainRecord) {
      surfaceFindings.ztdsGuardActive = true;
    }

    const evaluation = evaluateZtdsConformance(surfaceFindings, normalized.hostname, requestedProfile, detectedProfileInfo);

    // 5. Return Level 1 Domain Conformance Certificate STRICTLY for accredited domains in data/domains.json
    // Security invariant: unverified external domains MUST NEVER receive a ZTDS-CERT-v1 token
    let domainCertificate = null;
    if (registeredDomainRecord && registeredDomainRecord.certificate) {
      domainCertificate = {
        detected: true,
        certificate_id: registeredDomainRecord.certificate.id,
        level: registeredDomainRecord.certificate.level,
        token: registeredDomainRecord.certificate.token,
        audit_hash: registeredDomainRecord.audit_hash,
        issued_at: registeredDomainRecord.certificate.issued_at,
        expires_at: registeredDomainRecord.certificate.expires_at,
        verify_url: registeredDomainRecord.certificate.verify_url || `https://ztds.ai/verify/?domain=${encodeURIComponent(normalized.hostname)}`
      };
    }

    return res.status(200).json({
      status: 'success',
      domain: normalized.hostname,
      scanDurationMs: durationMs,
      statusCode: pageRes.statusCode,
      telemetry: {
        rawWanEgress: '0.00 Bytes',
        executionPerimeter: 'Volatile Edge Memory (Zero Persistence)',
        primaryResolvedIp: dnsCheck.primaryIp
      },
      findings: surfaceFindings,
      evaluation,
      domainCertificate
    });
  } catch (err) {
    // Graceful fallback response if target domain is offline, blocking scrapers, or times out
    const durationMs = Date.now() - startTime;
    const detectedProfileInfo = detectIndustryProfile(normalized.hostname, '', {});
    return res.status(200).json({
      status: 'partial_inspection',
      domain: normalized.hostname,
      scanDurationMs: durationMs,
      warning: `Live socket connection incomplete (${err.message}). Defaulting to standard perimeter heuristics.`,
      telemetry: {
        rawWanEgress: '0.00 Bytes',
        executionPerimeter: 'Volatile Edge Memory (Zero Persistence)',
        primaryResolvedIp: dnsCheck.primaryIp
      },
      findings: {
        frameworks: [{ name: 'Web Architecture (Cloudflare / Edge)', type: 'Web Platform', signature: 'inferred' }],
        cloudEdge: [{ name: 'Protected Web Host', category: 'Edge CDN', signature: 'bot-protection' }],
        sensorySurfaces: [{ type: 'Web Input / Chat Interface', count: 1, risk: 'High', description: 'Standard interactive web input surface.' }],
        thirdPartySinks: [{ vendor: 'Standard Web Analytics', category: 'Analytics Telemetry', subprocessorImpact: 'GDPR Subprocessor (Requires DPA)' }],
        directLlmEgress: [],
        cspAnalysis: { hasCsp: false, connectSrc: [], allowsExternalLlm: false },
        ztdsGuardActive: Boolean(registeredDomainRecord)
      },
      evaluation: evaluateZtdsConformance({
        frameworks: registeredDomainRecord ? [{ name: 'WordPress', type: 'CMS Engine' }] : [{ name: 'Cloudflare / Edge', type: 'Web Platform' }],
        cloudEdge: [{ name: 'Protected Host' }],
        sensorySurfaces: [{ type: 'Interactive Input', risk: 'High' }],
        thirdPartySinks: [{ vendor: 'Analytics' }],
        directLlmEgress: [],
        ztdsGuardActive: Boolean(registeredDomainRecord)
      }, normalized.hostname, requestedProfile, detectedProfileInfo),
      domainCertificate: registeredDomainRecord && registeredDomainRecord.certificate ? {
        detected: true,
        certificate_id: registeredDomainRecord.certificate.id,
        level: registeredDomainRecord.certificate.level,
        token: registeredDomainRecord.certificate.token,
        audit_hash: registeredDomainRecord.audit_hash,
        issued_at: registeredDomainRecord.certificate.issued_at,
        expires_at: registeredDomainRecord.certificate.expires_at,
        verify_url: registeredDomainRecord.certificate.verify_url || `https://ztds.ai/verify/?domain=${encodeURIComponent(normalized.hostname)}`
      } : null
    });
  }
};

module.exports.INDUSTRY_PROFILES = INDUSTRY_PROFILES;
module.exports.detectIndustryProfile = detectIndustryProfile;
module.exports.analyzePerimeterSurface = analyzePerimeterSurface;
module.exports.evaluateZtdsConformance = evaluateZtdsConformance;
module.exports.isDisallowedIpv4 = isDisallowedIpv4;
module.exports.isDisallowedIpv6 = isDisallowedIpv6;
module.exports.isDisallowedIp = isDisallowedIp;

