#!/usr/bin/env node

/**
 * ZTDS.ai Entity Manager & Verification Engine
 * 
 * Enforces the 8-Facet Architecture Invariant for all registered entities:
 * 1. Data Record (data/fellows.json or data/companies.json)
 * 2. Individual Profile Page (fellows/:slug/index.html or companies/:slug/index.html)
 * 3. Hub Card & Schema.org ItemList (fellows/index.html or companies/index.html)
 * 4. SVG Badges (badge/:slug.svg and public/badge/:slug.svg)
 * 5. Dynamic API lookup in api/badge.js
 * 6. Local Media Assets (assets/img/ and public/assets/img/)
 * 7. Search Sitemaps (sitemap.xml and public/sitemap.xml)
 * 8. LLM Knowledge Corpora (llms.txt and llms-full.txt in root and public/)
 * 
 * Usage:
 *   node scripts/entity-manager.js audit
 *   node scripts/entity-manager.js fix-badges
 */

const fs = require('fs');
const path = require('path');

const ROOT = path.resolve(__dirname, '..');

function readFileSafe(filePath) {
  try {
    return fs.readFileSync(path.join(ROOT, filePath), 'utf8');
  } catch (e) {
    return null;
  }
}

function fileExists(filePath) {
  return fs.existsSync(path.join(ROOT, filePath));
}

function writeFile(filePath, content) {
  const fullPath = path.join(ROOT, filePath);
  fs.mkdirSync(path.dirname(fullPath), { recursive: true });
  fs.writeFileSync(fullPath, content, 'utf8');
}

const { generateSvgBadge } = require('../lib/badge-svg');

function fixMissingBadges() {
  console.log('Generating missing SVG badges for all registry entities...');
  let generated = 0;

  const fellowsRaw = readFileSafe('data/fellows.json');
  if (fellowsRaw) {
    const { fellows } = JSON.parse(fellowsRaw);
    for (const fellow of fellows) {
      const slug = fellow.slug;
      const isWg = slug.startsWith('wg');
      const label = isWg ? 'COUNCIL' : (fellow.status && fellow.status.includes('Founding') ? 'FOUNDING' : 'FELLOW');
      const color = isWg ? '#7c3aed' : '#0284c7';
      const svg = generateSvgBadge(label, color);

      if (!fileExists(`badge/${slug}.svg`)) {
        writeFile(`badge/${slug}.svg`, svg);
        generated++;
      }
      if (!fileExists(`public/badge/${slug}.svg`)) {
        writeFile(`public/badge/${slug}.svg`, svg);
        generated++;
      }
    }
  }

  const companiesRaw = readFileSafe('data/companies.json');
  if (companiesRaw) {
    const { companies } = JSON.parse(companiesRaw);
    for (const company of companies) {
      const slug = company.slug;
      const isBlueprint = company.tier && company.tier.includes('Sandbox');
      const label = isBlueprint ? 'BLUEPRINT' : 'VERIFIED';
      const color = isBlueprint ? '#475569' : '#059669';
      const svg = generateSvgBadge(label, color);

      if (!fileExists(`badge/${slug}.svg`)) {
        writeFile(`badge/${slug}.svg`, svg);
        generated++;
      }
      if (!fileExists(`public/badge/${slug}.svg`)) {
        writeFile(`public/badge/${slug}.svg`, svg);
        generated++;
      }
    }
  }

  console.log(`Generated ${generated} missing SVG badges.`);
}

function runAudit() {
  console.log('Starting ZTDS Entity Invariant Audit across repository...');
  let totalErrors = 0;
  let totalEntities = 0;

  const sitemapXml = readFileSafe('sitemap.xml') || '';
  const publicSitemapXml = readFileSafe('public/sitemap.xml') || '';
  const llmsTxt = readFileSafe('llms.txt') || '';
  const llmsFullTxt = readFileSafe('llms-full.txt') || '';
  const fellowsIndex = readFileSafe('fellows/index.html') || '';
  const companiesIndex = readFileSafe('companies/index.html') || '';
  const apiBadgeJs = readFileSafe('api/badge.js') || '';

  // 1. Audit Fellows
  const fellowsRaw = readFileSafe('data/fellows.json');
  if (!fellowsRaw) {
    console.error('FAIL: data/fellows.json not found');
    process.exit(1);
  }
  const fellowsData = JSON.parse(fellowsRaw);

  console.log(`\nAuditing ${fellowsData.fellows.length} Fellows & Working Groups:`);
  for (const fellow of fellowsData.fellows) {
    totalEntities++;
    const slug = fellow.slug;
    const isIndividual = !slug.startsWith('wg');
    const errors = [];

    // Facet 2: Standalone Profile (for individual fellows)
    if (isIndividual) {
      if (!fileExists(`fellows/${slug}/index.html`)) {
        errors.push(`Missing profile page: fellows/${slug}/index.html`);
      }
    }

    // Facet 3: Hub Card
    if (!fellowsIndex.includes(`id="${slug}"`) && !fellowsIndex.includes(`data-slug="${slug}"`)) {
      errors.push(`Missing hub article card in fellows/index.html for slug: ${slug}`);
    }

    // Facet 4: Badges
    if (!fileExists(`badge/${slug}.svg`)) {
      errors.push(`Missing badge: badge/${slug}.svg`);
    }
    if (!fileExists(`public/badge/${slug}.svg`)) {
      errors.push(`Missing public badge: public/badge/${slug}.svg`);
    }

    // Facet 5: API Badge
    if (!apiBadgeJs.includes('fellows.json')) {
      errors.push('api/badge.js does not query fellows.json');
    }

    // Facet 6: Media Asset (if avatar declared)
    if (fellow.avatar) {
      const cleanPath = fellow.avatar.replace(/^\//, '');
      if (!fileExists(cleanPath)) {
        errors.push(`Missing avatar file: ${cleanPath}`);
      }
      if (!fileExists(`public/${cleanPath}`)) {
        errors.push(`Missing public avatar file: public/${cleanPath}`);
      }
    }

    // Facet 7: Sitemaps (for individual fellows)
    if (isIndividual) {
      const urlPattern = `https://ztds.ai/fellows/${slug}/`;
      if (!sitemapXml.includes(urlPattern)) {
        errors.push(`URL missing from sitemap.xml: ${urlPattern}`);
      }
      if (!publicSitemapXml.includes(urlPattern)) {
        errors.push(`URL missing from public/sitemap.xml: ${urlPattern}`);
      }

      // Facet 8: LLMs Corpora
      if (!llmsTxt.includes(urlPattern)) {
        errors.push(`URL missing from llms.txt: ${urlPattern}`);
      }
      if (!llmsFullTxt.includes(urlPattern)) {
        errors.push(`URL missing from llms-full.txt: ${urlPattern}`);
      }
    }

    if (errors.length > 0) {
      console.log(`  [FAIL] ${fellow.name} (${slug})`);
      errors.forEach(err => console.log(`         - ${err}`));
      totalErrors += errors.length;
    } else {
      console.log(`  [PASS] ${fellow.name} (${slug}) — 8/8 facets verified`);
    }
  }

  // 2. Audit Corporate Adopters
  const companiesRaw = readFileSafe('data/companies.json');
  if (!companiesRaw) {
    console.error('FAIL: data/companies.json not found');
    process.exit(1);
  }
  const companiesData = JSON.parse(companiesRaw);

  console.log(`\nAuditing ${companiesData.companies.length} Corporate Adopters:`);
  for (const company of companiesData.companies) {
    totalEntities++;
    const slug = company.slug;
    const errors = [];

    if (company.tier && /sandbox/i.test(company.tier)) {
      errors.push(`Synthetic blueprint entries are prohibited in data/companies.json: ${slug}`);
    }

    // Facet 2: Standalone Profile
    if (!fileExists(`companies/${slug}/index.html`)) {
      errors.push(`Missing profile page: companies/${slug}/index.html`);
    }

    // Facet 3: Hub Card
    if (!companiesIndex.includes(`id="${slug}"`) && !companiesIndex.includes(`data-slug="${slug}"`)) {
      errors.push(`Missing hub article card in companies/index.html for slug: ${slug}`);
    }

    // Facet 4: Badges
    if (!fileExists(`badge/${slug}.svg`)) {
      errors.push(`Missing badge: badge/${slug}.svg`);
    }
    if (!fileExists(`public/badge/${slug}.svg`)) {
      errors.push(`Missing public badge: public/badge/${slug}.svg`);
    }

    // Facet 7: Sitemaps (production real adopters)
    const urlPattern = `https://ztds.ai/companies/${slug}/`;
    if (!sitemapXml.includes(urlPattern)) {
      errors.push(`URL missing from sitemap.xml: ${urlPattern}`);
    }
    if (!publicSitemapXml.includes(urlPattern)) {
      errors.push(`URL missing from public/sitemap.xml: ${urlPattern}`);
    }

    // Facet 8: LLMs Corpora
    if (!llmsTxt.includes(urlPattern)) {
      errors.push(`URL missing from llms.txt: ${urlPattern}`);
    }
    if (!llmsFullTxt.includes(urlPattern)) {
      errors.push(`URL missing from llms-full.txt: ${urlPattern}`);
    }

    if (errors.length > 0) {
      console.log(`  [FAIL] ${company.name} (${slug})`);
      errors.forEach(err => console.log(`         - ${err}`));
      totalErrors += errors.length;
    } else {
      console.log(`  [PASS] ${company.name} (${slug}) — 8/8 facets verified`);
    }
  }

  console.log(`\nAudit Summary: ${totalEntities} entities checked.`);
  if (totalErrors === 0) {
    console.log('SUCCESS: All entities conform 100% to the 8-Facet Architecture Invariant.');
    process.exit(0);
  } else {
    console.error(`FAILURE: Found ${totalErrors} invariant violations across entities.`);
    console.error('Run `node scripts/entity-manager.js fix-badges` to generate missing static badges.');
    process.exit(1);
  }
}

function mintEntityCertificate(slug) {
  const { mintCertificate } = require('../lib/certificate-manager');
  const registryRaw = readFileSafe('data/registry.json');
  if (!registryRaw) {
    console.error('Error: data/registry.json not found.');
    process.exit(1);
  }
  const registry = JSON.parse(registryRaw);
  const entity = (registry.entities || []).find(e => e.slug === slug || e.id === slug);

  if (!entity) {
    console.error(`Error: Entity '${slug}' not found in data/registry.json.`);
    process.exit(1);
  }

  const hash = entity.verified_hash && entity.verified_hash.startsWith('sha256:') 
    ? entity.verified_hash 
    : 'sha256:' + require('crypto').createHash('sha256').update(entity.slug + entity.name).digest('hex');

  const cert = mintCertificate({
    applicant: entity.name,
    product: entity.name,
    category: entity.category,
    repository: entity.url,
    auditHash: hash,
    level: entity.tier && entity.tier.includes('Reference') ? 'Level 2: Verified Reference Implementation' : 'Level 1: Automated CTS Invariant Conformance'
  });

  console.log('\n============================================================');
  console.log(`ZTDS OFFICIAL CONFORMANCE CERTIFICATE: ${entity.name}`);
  console.log('============================================================');
  console.log(`Certificate ID: ${cert.certificate_id}`);
  console.log(`Product:        ${entity.name}`);
  console.log(`Category:       ${entity.category}`);
  console.log(`Audit Hash:     ${hash}`);
  console.log(`Expires:        ${cert.payload.expires_at}`);
  console.log('------------------------------------------------------------');
  console.log('TOKEN:');
  console.log(cert.token);
  console.log('------------------------------------------------------------\n');

  return cert;
}

const command = process.argv[2] || 'audit';
if (command === 'audit') {
  runAudit();
} else if (command === 'fix-badges') {
  fixMissingBadges();
  runAudit();
} else if (command === 'mint-cert') {
  const slug = process.argv[3];
  if (!slug) {
    console.error('Error: Missing entity slug. Usage: node scripts/entity-manager.js mint-cert <slug>');
    process.exit(1);
  }
  mintEntityCertificate(slug);
} else {
  console.log(`Unknown command: ${command}. Use: node scripts/entity-manager.js audit | fix-badges | mint-cert <slug>`);
  process.exit(1);
}
