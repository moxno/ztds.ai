const fs = require('fs');
const path = require('path');
const { generateSvgBadge } = require('../lib/badge-svg');

module.exports = (req, res) => {
  const queryDesc = Object.getOwnPropertyDescriptor(req, 'query');
  const plainQuery = (queryDesc && 'value' in queryDesc && queryDesc.value) ? queryDesc.value : {};
  const parsedUrl = new URL(req.url || '/', 'https://ztds.ai');
  const urlQuery = Object.fromEntries(parsedUrl.searchParams);
  const query = Object.assign({}, plainQuery, urlQuery);
  const pathSlugMatch = parsedUrl.pathname.match(/^\/badge\/([^/]+)$/i);
  let slug = query.slug || query.domain || query.id || (pathSlugMatch && pathSlugMatch[1]) || 'default';
  slug = String(slug).replace(/^https?:\/\//i, '').replace(/\/.*$/, '').replace(/\.svg$/i, '').trim().toLowerCase();

  let isVerified = false;
  let labelRight = 'SELF-ATTESTED';
  let colorRight = '#d97706'; // Amber for self-attested
  let textColorRight = '#ffffff';

  // Handle high-prestige enterprise seals directly
  if (slug === 'seal-verified' || slug === 'seal-sovereign' || slug === 'seal-dpa') {
    const sealPath = path.join(__dirname, `../public/badge/${slug}.svg`);
    if (fs.existsSync(sealPath)) {
      const sealSvg = fs.readFileSync(sealPath, 'utf8');
      res.setHeader('Content-Type', 'image/svg+xml');
      res.setHeader('Access-Control-Allow-Origin', '*');
      res.setHeader('Cache-Control', 'public, max-age=86400, s-maxage=86400, stale-while-revalidate=604800');
      return res.status(200).send(sealSvg);
    }
  }

  try {
    const registryPath = path.join(__dirname, '../data/registry.json');
    if (fs.existsSync(registryPath)) {
      const registry = JSON.parse(fs.readFileSync(registryPath, 'utf8'));
      const entity = (registry.entities || []).find(e => e.slug === slug || e.id === slug);
      if (entity) {
        isVerified = true;
        labelRight = 'VERIFIED';
        colorRight = '#059669'; // Emerald
      }
    }

    const companiesPath = path.join(__dirname, '../data/companies.json');
    if (!isVerified && fs.existsSync(companiesPath)) {
      const companies = JSON.parse(fs.readFileSync(companiesPath, 'utf8'));
      const comp = (companies.companies || []).find(c => c.slug === slug || c.id === slug);
      if (comp) {
        isVerified = true;
        labelRight = 'VERIFIED';
        colorRight = '#059669'; // Emerald
      }
    }

    const fellowsPath = path.join(__dirname, '../data/fellows.json');
    if (!isVerified && fs.existsSync(fellowsPath)) {
      const fellows = JSON.parse(fs.readFileSync(fellowsPath, 'utf8'));
      const fel = (fellows.fellows || []).find(f => f.slug === slug || f.id === slug);
      if (fel) {
        isVerified = true;
        labelRight = 'FELLOW';
        colorRight = '#0284c7'; // Sky blue / Blue
      }
    }

    const domainsPath = path.join(__dirname, '../data/domains.json');
    if (!isVerified && fs.existsSync(domainsPath)) {
      const domainsData = JSON.parse(fs.readFileSync(domainsPath, 'utf8'));
      const cleanHost = slug.replace(/^www\./, '');
      const dom = (domainsData.domains || []).find(d => {
        const dHost = String(d.domain || '').toLowerCase().replace(/^www\./, '');
        const dSlug = String(d.slug || '').toLowerCase();
        const dId = String(d.id || '').toLowerCase();
        return cleanHost === dHost || slug === dSlug || slug === dId || slug === `${dId}-ztds`;
      });
      if (dom) {
        isVerified = true;
        labelRight = 'VERIFIED';
        colorRight = '#059669'; // Emerald
      }
    }
  } catch (err) {
    // Fallback gracefully
  }

  // Pre-approved flagship aliases
  if (slug.includes('privacyscrubber') || slug === 'reference') {
    isVerified = true;
    labelRight = 'VERIFIED';
    colorRight = '#059669';
  }

  const isLight = (query.theme === 'light');

  // Custom label overrides via query parameters (sanitized against XML/SVG injection)
  if (query.label) {
    const cleanLabel = String(query.label).trim().toUpperCase().replace(/[^A-Z0-9 ._\-/]/g, '').slice(0, 28);
    if (cleanLabel) {
      labelRight = cleanLabel;
    }
  } else if (query.status === 'sovereign' || query.tier === 'sovereign' || slug.includes('sovereign')) {
    labelRight = 'SOVEREIGN';
    colorRight = '#2563eb';
    textColorRight = '#ffffff';
  } else if (query.status === 'dpa' || query.tier === 'dpa' || query.tier === 'dpa exempt' || query.tier === 'no subprocessor' || query.tier === 'no-subprocessor' || slug.includes('dpa')) {
    labelRight = 'NO SUBPROCESSOR';
    colorRight = isLight ? '#f8fafc' : '#0f172a';
    textColorRight = isLight ? '#047857' : '#10b981';
  } else if (query.status === 'air-gapped' || query.status === 'airgapped' || query.tier === 'air-gapped' || query.tier === 'airgapped' || slug.includes('air-gapped')) {
    labelRight = 'AIR-GAPPED';
    colorRight = '#4f46e5';
    textColorRight = '#ffffff';
  } else if (query.status === 'verified' || query.tier === 'verified') {
    labelRight = 'VERIFIED';
    colorRight = '#059669';
    textColorRight = '#ffffff';
  } else if (query.status === 'self-attested' || query.tier === 'self-attested') {
    labelRight = 'SELF-ATTESTED';
    colorRight = '#d97706';
    textColorRight = '#ffffff';
  }

  const svg = generateSvgBadge(labelRight, colorRight, textColorRight, { isLight });

  res.setHeader('Content-Type', 'image/svg+xml');
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Cache-Control', 'public, max-age=86400, s-maxage=86400, stale-while-revalidate=604800');
  return res.status(200).send(svg);
};
