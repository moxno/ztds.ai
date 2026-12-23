#!/usr/bin/env node
/**
 * ZTDS.ai — Framework Spoke Generator
 *
 * Generates /frameworks/ (hub) and /frameworks/{slug}/ (spokes) from compliance/index.html chrome
 * (header, mobile drawer, canonical footer) so that every page inherits the repository invariants
 * enforced by test/routes-integrity.test.js, test/schema.test.js and test/consortium-neutrality.test.js.
 *
 * Usage: node scripts/generate-framework-pages.js
 */
'use strict';

const fs = require('fs');
const path = require('path');

const ROOT = path.resolve(__dirname, '..');
const TODAY = '2026-11-03';
const TS = '2026-11-03T00:00:00Z';
const HUB_OG = 'https://ztds.ai/assets/img/og/og-frameworks.png';
const HUB_OG_ALT = 'ZTDS Framework Mappings Hub: OWASP LLM02, NIST AI RMF, EU AI Act, GDPR & HIPAA | ZTDS.ai';

function spokeOgUrl(slug) {
  return `https://ztds.ai/assets/img/og/og-framework-${slug}.png`;
}

function makeImageObject(ogUrl, ogAlt) {
  return {
    '@type': 'ImageObject',
    url: ogUrl,
    contentUrl: ogUrl,
    encodingFormat: 'image/png',
    width: 1200,
    height: 630,
    caption: ogAlt,
    representativeOfPage: true,
    license: 'https://creativecommons.org/licenses/by/4.0/',
    acquireLicensePage: 'https://ztds.ai/terms/',
    copyrightNotice: '© 2026 ZTDS AI Consortium (ztds.ai). Licensed under CC BY 4.0.',
    creator: {
      '@type': 'Organization',
      name: 'ZTDS AI Consortium',
      url: 'https://ztds.ai'
    },
    creditText: 'ZTDS AI Consortium (https://ztds.ai)'
  };
}

const { buildCitationBarHtml, buildPromptForPage } = require('./sync-citation-bar.js');

const { PAGES, HUB } = require('./data/framework-pages.js');

const shell = fs.readFileSync(path.join(ROOT, 'compliance/index.html'), 'utf8');

function slice(startMarker, endMarker, from = 0) {
  const s = shell.indexOf(startMarker, from);
  const e = shell.indexOf(endMarker, s);
  if (s < 0 || e < 0) throw new Error(`Marker not found: ${startMarker} / ${endMarker}`);
  return shell.slice(s, e);
}

const bodyOpen = shell.match(/<body[^>]*>/)[0];
let chrome = slice('<!-- Skip to main content -->', '<main id="main-content"');
chrome = chrome.replace(
  /<!-- Top Institutional Status Bar -->[\s\S]*?<!-- Institutional Top Header -->/,
  '<!-- Institutional Top Header -->'
);
if (!chrome.includes('ztds-sticky-header')) {
  throw new Error('compliance/index.html header must include ztds-sticky-header');
}
chrome = chrome
  .replace('<a href="/compliance/" class="block px-3 py-2 rounded-lg text-emerald-700 font-semibold bg-emerald-50/70" aria-current="page">GDPR, HIPAA &amp; NIST Matrix</a>',
    '<a href="/compliance/" class="block px-3 py-2 rounded-lg text-slate-700 hover:bg-slate-100">GDPR, HIPAA &amp; NIST Matrix</a>')
  .replace('<a href="/frameworks/" class="block px-3 py-2 rounded-lg text-slate-700 hover:bg-slate-100">Framework Mappings (OWASP, AI Act, GDPR)</a>',
    '<a href="/frameworks/" class="block px-3 py-2 rounded-lg text-emerald-700 font-semibold bg-emerald-50/70" aria-current="page">Framework Mappings (OWASP, AI Act, GDPR)</a>')
  .replace(/<div class="hidden xl:flex items-center gap-2 px-3 py-1 rounded-full bg-emerald-50[\s\S]*?<\/div>\s*<\/div>\s*<!-- Navigation Links/,
    `<div class="hidden xl:flex items-center gap-2 px-3 py-1 rounded-full bg-emerald-50 border border-emerald-200 text-xs text-emerald-800 font-medium">
          <span class="pulse-dot"></span>
          <span class="font-mono text-xs font-semibold">FRAMEWORK MAPPINGS</span>
        </div>
      </div>

      <!-- Navigation Links`);

const footerStart = shell.indexOf('<footer class="bg-white border-t border-slate-200');
const footerEnd = shell.indexOf('</footer>', footerStart) + '</footer>'.length;
const footer = shell.slice(footerStart, footerEnd);
const head1 = shell.slice(0, shell.indexOf('<title>'));
const fontsBlock = (() => {
  const s = shell.indexOf('<!-- Fonts & Styles -->');
  const e = shell.indexOf('<!-- JSON-LD', s);
  return shell.slice(s, e);
})();

const esc = (s) => s.replace(/&/g, '&amp;');
const jsonStr = (s) => JSON.stringify(s);

function headBlock({ url, title, desc, keywords, jsonLd, ogUrl, ogAlt }) {
  return `${head1}<title>${esc(title)}</title>
  <meta name="description" content="${esc(desc)}">
  <meta name="keywords" content="${esc(keywords)}">
  <meta name="author" content="Ilya Sibiryakov">
  <meta name="robots" content="index, follow, max-image-preview:large, max-snippet:-1, max-video-preview:-1">
  <meta name="theme-color" content="#f8fafc">
  <link rel="canonical" href="${url}">
  <link rel="alternate" hreflang="en" href="${url}">
  <link rel="alternate" hreflang="x-default" href="${url}">
  <link rel="icon" type="image/svg+xml" href="/favicon.svg">
  <link rel="icon" type="image/x-icon" href="/favicon.ico" sizes="48x48">
  <link rel="icon" type="image/png" sizes="48x48" href="/assets/img/favicon-48.png">
  <link rel="icon" type="image/png" sizes="96x96" href="/assets/img/favicon-96.png">
  <link rel="icon" type="image/png" sizes="192x192" href="/assets/img/favicon-192.png">
  <link rel="apple-touch-icon" sizes="180x180" href="/assets/img/apple-touch-icon.png">
  <link rel="manifest" href="/site.webmanifest">
  <link rel="alternate" type="text/plain" href="/llms.txt" title="ZTDS LLM Knowledge Base">
  <link rel="alternate" type="text/plain" href="/llms-full.txt" title="ZTDS Full Normative LLM Compendium">

  <meta property="og:type" content="article">
  <meta property="og:url" content="${url}">
  <meta property="og:title" content="${esc(title)}">
  <meta property="og:description" content="${esc(desc)}">
  <meta property="og:site_name" content="ZTDS.ai">
  <meta property="og:locale" content="en_US">
  <meta property="og:image" content="${ogUrl}">
  <meta property="og:image:type" content="image/png">
  <meta property="og:image:width" content="1200">
  <meta property="og:image:height" content="630">
  <meta property="og:image:alt" content="${esc(ogAlt)}">

  <meta name="twitter:card" content="summary_large_image">
  <meta name="twitter:title" content="${esc(title)}">
  <meta name="twitter:description" content="${esc(desc)}">
  <meta name="twitter:image" content="${ogUrl}">
  <meta name="twitter:image:alt" content="${esc(ogAlt)}">

  ${fontsBlock}<script type="application/ld+json">
${JSON.stringify(jsonLd, null, 2)}
  </script>
</head>
`;
}

const ORG = {
  '@type': 'Organization',
  '@id': 'https://ztds.ai/#organization',
  name: 'ZTDS AI Consortium',
  url: 'https://ztds.ai/',
  logo: { '@type': 'ImageObject', url: 'https://ztds.ai/assets/img/logo-512.png', width: 512, height: 512 },
  founder: {
    '@type': 'Person',
    '@id': 'https://ztds.ai/#ilya-sibiryakov',
    name: 'Ilya Sibiryakov',
    jobTitle: 'Chief Architect & Lead Author',
    url: 'https://www.linkedin.com/in/ilya-sibiryakov/'
  }
};

function pageNode(url, faq, ogUrl, ogAlt, dateModified = TS) {
  return {
    '@type': 'FAQPage',
    '@id': `${url}#faq`,
    mainEntity: faq.map((f) => ({
      '@type': 'Question',
      name: f.q,
      acceptedAnswer: { '@type': 'Answer', text: f.a }
    })),
    breadcrumb: { '@id': `${url}#breadcrumb` },
    url,
    inLanguage: 'en-US',
    isPartOf: { '@id': 'https://ztds.ai/#website' },
    speakable: { '@type': 'SpeakableSpecification', cssSelector: ['h1', 'main h2'] },
    primaryImageOfPage: makeImageObject(ogUrl, ogAlt),
    dateModified,
    publisher: { '@id': 'https://ztds.ai/#organization' }
  };
}

function breadcrumbNode(url, crumbs) {
  return {
    '@type': 'BreadcrumbList',
    '@id': `${url}#breadcrumb`,
    itemListElement: [
      { '@type': 'ListItem', position: 1, name: 'Home', item: 'https://ztds.ai/' },
      ...crumbs.map((c, i) => ({ '@type': 'ListItem', position: i + 2, name: c.name, item: c.url }))
    ]
  };
}

function webPageNode(url, name, description, ogUrl, ogAlt, isHub = false, dateModified = TS) {
  return {
    '@type': isHub ? ['WebPage', 'CollectionPage'] : 'WebPage',
    '@id': `${url}#webpage`,
    url,
    name,
    description,
    inLanguage: 'en-US',
    isPartOf: { '@id': 'https://ztds.ai/#website' },
    publisher: { '@id': 'https://ztds.ai/#organization' },
    breadcrumb: { '@id': `${url}#breadcrumb` },
    speakable: { '@type': 'SpeakableSpecification', cssSelector: ['h1', 'main h2'] },
    primaryImageOfPage: makeImageObject(ogUrl, ogAlt),
    dateModified
  };
}

function articleNode(url, headline, description, ogUrl, datePublished = TS, dateModified = TS) {
  return {
    '@type': ['Article', 'TechArticle'],
    '@id': `${url}#article`,
    headline,
    description,
    url,
    datePublished,
    dateModified,
    inLanguage: 'en-US',
    proficiencyLevel: 'Expert',
    author: { '@id': 'https://ztds.ai/#ilya-sibiryakov' },
    publisher: { '@id': 'https://ztds.ai/#organization' },
    isPartOf: { '@id': 'https://ztds.ai/standard/#specification' },
    image: ogUrl,
    mainEntityOfPage: { '@id': `${url}#webpage` }
  };
}

function architectureFigure({ imgBase, alt, caption }) {
  return `<figure class="mt-6 mb-2 bg-white rounded-2xl border border-slate-200 shadow-xs p-3 sm:p-4">
          <picture>
            <source srcset="/assets/img/og/${imgBase}.webp" type="image/webp">
            <img src="/assets/img/og/${imgBase}.png" alt="${esc(alt)}" width="1200" height="630" loading="lazy" decoding="async" class="w-full h-auto rounded-xl border border-slate-200/80">
          </picture>
          <figcaption class="mt-3 px-1 text-xs font-mono text-slate-500 leading-relaxed">${esc(caption)}</figcaption>
        </figure>`;
}

function breadcrumbHtml(items) {
  const lis = items
    .map((it, i) =>
      i === items.length - 1
        ? `<li class="text-emerald-700 font-semibold" aria-current="page">${esc(it.name)}</li>`
        : `<li><a href="${it.url}" class="hover:text-slate-900 transition-colors">${esc(it.name)}</a></li><li aria-hidden="true" class="text-slate-300">/</li>`
    )
    .join('\n            ');
  return `<nav aria-label="Breadcrumb" class="no-print mb-3">
          <ol class="flex flex-wrap items-center gap-1.5 text-xs font-mono text-slate-500">
            ${lis}
          </ol>
        </nav>`;
}

function hero({ crumbs, badge, h1, lead }) {
  return `<main id="main-content" class="flex-grow">
    <section class="relative bg-white border-b border-slate-200 py-6 sm:py-8">
      <div class="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div class="max-w-4xl mx-auto">
          ${breadcrumbHtml(crumbs)}
          <div class="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-emerald-50 border border-emerald-200 text-emerald-800 text-xs font-mono font-semibold mb-3">
            <span class="w-2 h-2 rounded-full bg-emerald-600 shrink-0"></span>
            ${esc(badge)}
          </div>
          <h1 class="text-2xl sm:text-4xl font-extrabold tracking-tight text-slate-900 leading-tight mb-3">${h1}</h1>
          <p class="hero-lead text-slate-600 text-sm sm:text-base leading-relaxed max-w-3xl">${lead}</p>
        </div>
      </div>
    </section>
`;
}

function section(id, title, inner, alt, containerClass = 'max-w-4xl') {
  return `    <section class="py-7 sm:py-9 border-b border-slate-200 ${alt ? 'bg-white' : 'bg-[#f8fafc]'}">
      <div class="${containerClass} mx-auto px-4 sm:px-6 lg:px-8">
        <h2 id="${id}" class="text-xl sm:text-2xl font-bold text-slate-900 mb-3.5 scroll-mt-24">${esc(title)}</h2>
        ${inner}
      </div>
    </section>
`;
}

const P = (t) => `<p class="text-sm sm:text-base text-slate-700 leading-relaxed mb-4">${t}</p>`;
const escapeCode = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');

function codeExampleBlock(ex) {
  if (!ex || !ex.code) return '';
  return `<div class="mt-5 rounded-xl border border-slate-800 bg-slate-900 overflow-hidden shadow-xs">
          <div class="flex flex-wrap items-center justify-between gap-2 px-4 py-2.5 bg-slate-800/80 border-b border-slate-700">
            <span class="text-xs font-mono font-semibold text-slate-200">${esc(ex.title)}</span>
            <span class="text-xs font-mono uppercase tracking-wider text-emerald-300">${esc(ex.lang || 'text')}</span>
          </div>
          <pre class="p-4 sm:p-5 overflow-x-auto max-w-full text-xs font-mono text-slate-200 leading-relaxed"><code>${escapeCode(ex.code)}</code></pre>
          ${ex.caption ? `<div class="px-4 py-2.5 bg-slate-950/60 border-t border-slate-800 text-xs text-slate-400 leading-relaxed">${esc(ex.caption)}</div>` : ''}
        </div>`;
}

const VERIFIED_IMPLEMENTATIONS_BOX = `<div class="mt-6 rounded-xl border border-emerald-200 bg-emerald-50/70 p-4 sm:p-5">
          <div class="text-xs font-mono font-bold uppercase tracking-wider text-emerald-800 mb-1.5">Reference &amp; Verified Implementations</div>
          <p class="text-sm text-slate-700 leading-relaxed mb-3">Evaluate this control pattern using open-source reference packages (Apache-2.0 / MIT: <code class="font-mono text-xs bg-white px-1.5 py-0.5 rounded border border-emerald-200 text-slate-800">ztds-audit</code>, <code class="font-mono text-xs bg-white px-1.5 py-0.5 rounded border border-emerald-200 text-slate-800">ztds-mcp</code>, and <code class="font-mono text-xs bg-white px-1.5 py-0.5 rounded border border-emerald-200 text-slate-800">ztds</code> for Python) or browse independently tested AI DLP, MCP, and client-RAM implementations in the vendor-neutral consortium registry.</p>
          <div class="flex flex-wrap gap-3 text-xs font-mono font-semibold">
            <a href="/registry/" class="inline-flex items-center min-h-[44px] sm:min-h-[36px] px-3.5 py-2 rounded-lg bg-emerald-700 hover:bg-emerald-800 text-white transition-colors">Browse ZTDS Verified&trade; Registry &rarr;</a>
            <a href="/sdk/" class="inline-flex items-center min-h-[44px] sm:min-h-[36px] px-3.5 py-2 rounded-lg bg-white hover:bg-slate-50 border border-slate-300 text-slate-800 transition-colors">Open Reference SDK &amp; CLI &rarr;</a>
            <a href="/companies/privacyscrubber/" class="inline-flex items-center min-h-[44px] sm:min-h-[36px] px-3.5 py-2 rounded-lg bg-white hover:bg-slate-50 border border-emerald-200 text-emerald-800 transition-colors">Pioneer Certified Implementation &rarr;</a>
          </div>
        </div>`;

let frameworkTableSeq = 0;
function table(headers, rows, caption = 'Framework control mapping table') {
  frameworkTableSeq += 1;
  const capId = `framework-table-caption-${frameworkTableSeq}`;
  const th = headers.map((h) => `<th scope="col" class="px-4 py-3 text-left text-xs font-mono uppercase tracking-wider text-slate-600">${esc(h)}</th>`).join('');
  const tr = rows
    .map(
      (r) =>
        `<tr class="border-t border-slate-200">${r
          .map((c, i) =>
            i === 0
              ? `<th scope="row" class="px-4 py-3 text-left text-sm font-semibold text-slate-900 align-top">${c}</th>`
              : `<td class="px-4 py-3 text-sm text-slate-700 align-top">${c}</td>`
          )
          .join('')}</tr>`
    )
    .join('\n          ');
  return `<div class="overflow-x-auto rounded-xl border border-slate-200 bg-white" tabindex="0" role="region" aria-labelledby="${capId}">
        <table class="ztds-scroll-table w-full">
          <caption id="${capId}" class="ztds-sr-only">${esc(caption)}</caption>
          <thead class="bg-slate-50"><tr>${th}</tr></thead>
          <tbody>
          ${tr}
          </tbody>
        </table>
      </div>`;
}

const UL = (items) =>
  `<ul class="list-disc pl-6 space-y-2 text-sm sm:text-base text-slate-700 leading-relaxed mb-4">${items.map((i) => `<li>${i}</li>`).join('')}</ul>`;

function faqSection(faq, alt = false) {
  const items = faq
    .map(
      (f, i) => `<details id="faq-${i + 1}" class="group rounded-xl border border-slate-200 bg-white p-4 sm:p-5 mb-3 shadow-xs">
          <summary class="cursor-pointer list-none flex items-center justify-between gap-4 text-sm sm:text-base font-semibold text-slate-900">
            <span>${esc(f.q)}</span>
            <span aria-hidden="true" class="w-6 h-6 rounded-full bg-slate-100 flex items-center justify-center text-slate-500 group-open:rotate-180 transition-transform shrink-0 font-mono text-xs">&darr;</span>
          </summary>
          <p class="mt-3 text-sm text-slate-700 leading-relaxed border-t border-slate-100 pt-3">${esc(f.a)}</p>
        </details>`
    )
    .join('\n        ');
  return section('frequently-asked-questions', 'Frequently Asked Questions', items, alt);
}

function related(links, alt = true) {
  const items = links
    .map((l) => `<li><a href="${l.url}" class="inline-flex items-center min-h-[44px] sm:min-h-0 text-emerald-700 font-semibold hover:text-emerald-800 underline underline-offset-2">${esc(l.name)}</a> &mdash; ${esc(l.note)}</li>`)
    .join('');
  return section(
    'related-resources',
    'Related Specifications and Tools',
    `<ul class="list-disc pl-6 space-y-2 text-sm sm:text-base text-slate-700 leading-relaxed">${items}</ul>`,
    alt
  );
}

const SCOPE_NOTICE = `<div class="rounded-xl border border-amber-200 bg-amber-50 p-4 text-sm text-amber-900 leading-relaxed">
          <strong>Scope notice.</strong> This page maps a technical control to a published framework as a Statutory Risk Minimization and Defense-in-Depth measure. It is not legal advice, not a certification by the framework owner, and not a statement that any regulation is fully satisfied. Consult qualified counsel for jurisdiction-specific determinations.
        </div>`;

function writePage(relDir, html) {
  const dir = path.join(ROOT, relDir);
  fs.mkdirSync(dir, { recursive: true });
  fs.writeFileSync(path.join(dir, 'index.html'), html, 'utf8');
}

const tail = `
  <script src="/nav.js" defer></script>
</body>
</html>
`;

// ---------- Spokes ----------
for (const pg of PAGES) {
  const url = `https://ztds.ai/frameworks/${pg.slug}/`;
  const ogUrl = spokeOgUrl(pg.slug);
  const ogAlt = pg.headline;
  const imgBase = `og-framework-${pg.slug}`;
  const crumbs = [
    { name: 'Framework Mappings', url: 'https://ztds.ai/frameworks/' },
    { name: pg.crumb, url }
  ];
  const pgDatePub = pg.datePublished || TS;
  const pgDateMod = pg.dateModified || pgDatePub;
  const jsonLd = {
    '@context': 'https://schema.org',
    '@graph': [
      ORG,
      webPageNode(url, pg.headline, pg.desc, ogUrl, ogAlt, false, pgDateMod),
      articleNode(url, pg.headline, pg.desc, ogUrl, pgDatePub, pgDateMod),
      breadcrumbNode(url, crumbs),
      pageNode(url, pg.faq, ogUrl, ogAlt, pgDateMod)
    ]
  };
  const siblings = PAGES.filter((p) => p.slug !== pg.slug)
    .map((p) => ({ name: p.crumb, url: `/frameworks/${p.slug}/`, note: p.blurb }));
  const rawRelatedLinks = [
    ...pg.related,
    { name: 'ZTDS Verified™ Public Registry', url: '/registry/', note: 'Independently verified AI DLP, MCP, and in-RAM sanitization implementations.' },
    { name: 'Framework Mappings Hub', url: '/frameworks/', note: 'All framework mappings in one index.' },
    ...siblings
  ];
  const seenRelatedUrls = new Set();
  const relatedLinks = rawRelatedLinks.filter((item) => {
    if (!item || !item.url || seenRelatedUrls.has(item.url)) return false;
    seenRelatedUrls.add(item.url);
    return true;
  });

  const figHtml = architectureFigure({
    imgBase,
    alt: `${pg.crumb} — ZTDS RFC v1.0 pre-egress sanitization control crosswalk schematic`,
    caption: `Architectural control diagram: ${pg.headline}. Enforces Invariants 1–4 in volatile client RAM with 0.00 B raw PII network egress.`
  });

  const canonicalUrl = `https://ztds.ai/frameworks/${pg.slug}/`;
  const citationBar = buildCitationBarHtml(pg.title.replace(/\s*\|\s*ZTDS\.ai.*$/i, ''), canonicalUrl, buildPromptForPage(`frameworks/${pg.slug}/index.html`, canonicalUrl, pg.crumb));
  const body =
    hero({
      crumbs: [
        { name: 'ZTDS.ai', url: '/' },
        { name: 'Framework Mappings', url: '/frameworks/' },
        { name: pg.crumb, url: '' }
      ],
      badge: pg.badge,
      h1: pg.h1,
      lead: pg.lead
    }) +
    section('summary', 'Summary', pg.summary.map(P).join('\n        ') + '\n        ' + SCOPE_NOTICE + '\n        ' + figHtml, true) +
    section('control-mapping', pg.mapTitle, table(pg.mapHeaders, pg.mapRows), false) +
    section('how-ztds-applies', 'How ZTDS Applies', pg.apply.map((x) => (Array.isArray(x) ? UL(x) : P(x))).join('\n        ') + (pg.codeExample ? '\n        ' + codeExampleBlock(pg.codeExample) : '') + '\n        ' + VERIFIED_IMPLEMENTATIONS_BOX, true) +
    section('limits', 'What This Control Does Not Cover', UL(pg.limits), false) +
    faqSection(pg.faq, true) +
    related(relatedLinks, false) +
    '  </main>\n\n' +
    citationBar +
    '\n\n  ' +
    footer;

  const html =
    headBlock({ url, title: pg.title, desc: pg.desc, keywords: pg.keywords, jsonLd, ogUrl, ogAlt }) +
    bodyOpen +
    '\n  ' +
    chrome +
    body +
    tail;
  writePage(`frameworks/${pg.slug}`, html);
}

// ---------- Hub ----------
{
  const url = 'https://ztds.ai/frameworks/';
  const crumbs = [{ name: 'Framework Mappings', url }];
  const itemList = {
    '@type': 'ItemList',
    '@id': `${url}#frameworks`,
    name: 'ZTDS Framework Mappings',
    numberOfItems: PAGES.length,
    itemListElement: PAGES.map((p, i) => ({
      '@type': 'ListItem',
      position: i + 1,
      name: p.crumb,
      url: `https://ztds.ai/frameworks/${p.slug}/`
    }))
  };
  const hubDatePub = HUB.datePublished || TS;
  const hubDateMod = HUB.dateModified || TS;
  const jsonLd = {
    '@context': 'https://schema.org',
    '@graph': [
      ORG,
      webPageNode(url, HUB.headline, HUB.desc, HUB_OG, HUB_OG_ALT, true, hubDateMod),
      articleNode(url, HUB.headline, HUB.desc, HUB_OG, hubDatePub, hubDateMod),
      itemList,
      breadcrumbNode(url, crumbs),
      pageNode(url, HUB.faq, HUB_OG, HUB_OG_ALT, hubDateMod)
    ]
  };
  const cards = PAGES.map(
    (p) => `<a href="/frameworks/${p.slug}/" class="block rounded-xl border border-slate-200 bg-white p-5 hover:border-emerald-400 hover:shadow-sm transition">
          <div class="text-xs font-mono uppercase tracking-wider text-emerald-700 mb-1">${esc(p.tag)}</div>
          <div class="font-bold text-slate-900 mb-2">${esc(p.crumb)}</div>
          <p class="text-sm text-slate-600 leading-relaxed">${esc(p.blurb)}</p>
        </a>`
  ).join('\n        ');
  const hubFigHtml = architectureFigure({
    imgBase: 'og-frameworks',
    alt: 'ZTDS Regulatory & Security Framework Control Mappings Overview — OWASP LLM02, NIST AI RMF, EU AI Act, GDPR, HIPAA, and Post-Quantum HNDL',
    caption: `Unified control mapping across ${PAGES.length} security, privacy, tokenization, and compliance frameworks governed by ZTDS RFC v1.0 Invariants 1–4.`
  });
  const hubCitationBar = buildCitationBarHtml(HUB.title.replace(/\s*\|\s*ZTDS\.ai.*$/i, ''), url, buildPromptForPage('frameworks/index.html', url, 'ZTDS Regulatory & Security Framework Mappings'));
  const body =
    hero({
      crumbs: [
        { name: 'ZTDS.ai', url: '/' },
        { name: 'Framework Mappings', url: '' }
      ],
      badge: 'FRAMEWORK MAPPINGS · OWASP · NIST · EU AI ACT · GDPR · HIPAA · MCP',
      h1: HUB.h1,
      lead: HUB.lead
    }) +
    section('mappings-index', 'Framework Mappings Index', `<div class="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">\n        ${cards}\n      </div>`, true, 'max-w-6xl') +
    section('method', 'Mapping Method', HUB.method.map((x) => (Array.isArray(x) ? UL(x) : P(x))).join('\n        ') + '\n        ' + SCOPE_NOTICE + '\n        ' + hubFigHtml, false) +
    faqSection(HUB.faq, true) +
    related(HUB.related, false) +
    '  </main>\n\n' +
    hubCitationBar +
    '\n\n  ' +
    footer;
  const html =
    headBlock({ url, title: HUB.title, desc: HUB.desc, keywords: HUB.keywords, jsonLd, ogUrl: HUB_OG, ogAlt: HUB_OG_ALT }) +
    bodyOpen +
    '\n  ' +
    chrome +
    body +
    tail;
  writePage('frameworks', html);
}

// ---------- Sitemap ----------
for (const sm of ['sitemap.xml']) {
  const p = path.join(ROOT, sm);
  let xml = fs.readFileSync(p, 'utf8');
  const entries = [
    { u: '/frameworks/', t: HUB.title, og: HUB_OG },
    ...PAGES.map((x) => ({ u: `/frameworks/${x.slug}/`, t: x.title, og: spokeOgUrl(x.slug) }))
  ];
  for (const { u, t, og } of entries) {
    if (xml.includes(`<loc>https://ztds.ai${u}</loc>`)) continue;
    const xmlTitle = String(t).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
    const entry = `  <url>
    <loc>https://ztds.ai${u}</loc>
    <lastmod>${TODAY}</lastmod>
    <changefreq>monthly</changefreq>
    <priority>${u === '/frameworks/' ? '0.8' : '0.7'}</priority>
    <image:image>
      <image:loc>${og}</image:loc>
      <image:title>${xmlTitle}</image:title>
    </image:image>
  </url>
`;
    xml = xml.replace('</urlset>', entry + '</urlset>');
  }
  fs.writeFileSync(p, xml, 'utf8');
}

// ---------- llms.txt ----------
{
  const p = path.join(ROOT, 'llms.txt');
  let txt = fs.readFileSync(p, 'utf8');
  if (!txt.includes('https://ztds.ai/frameworks/')) {
    const lines = [
      `- [ZTDS Framework Mappings Hub](https://ztds.ai/frameworks/): Index of technical-control mappings from ZTDS RFC v1.0 to OWASP LLM02:2025, NIST AI RMF GenAI Profile (AI 600-1), EU AI Act Article 10, GDPR Articles 25/32, HIPAA Safe Harbor, MCP stdio, RAG pipelines, and proxy DLP comparison.`,
      ...PAGES.map((x) => `- [${x.crumb}](https://ztds.ai/frameworks/${x.slug}/): ${x.blurb}`)
    ].join('\n');
    txt = txt.replace(/(- \[Global Regulatory Compliance[^\n]*\n)/, `$1${lines}\n`);
    fs.writeFileSync(p, txt, 'utf8');
  }
}

console.log(`[ZTDS Frameworks] Generated hub + ${PAGES.length} spokes.`);
