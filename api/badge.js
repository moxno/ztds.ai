const fs = require('fs');
const path = require('path');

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

  // Theme-specific styles
  const bgLeft = isLight ? '#f1f5f9' : '#0f172a';
  const textLeft = isLight ? '#0f172a' : '#f8fafc';
  const strokeBorder = isLight ? '#cbd5e1' : '#0f172a';
  const archFill = isLight ? '#ffffff' : '#020617';
  const archStroke = isLight ? '#059669' : '#10b981';
  const diamondFill = '#10b981';
  const circleFill = isLight ? '#0284c7' : '#38bdf8';

  // Geometry calculations
  const wLeft = 58;
  const charWidth = 6.8;
  const wRight = Math.max(64, Math.round(labelRight.length * charWidth + 16));
  const totalWidth = wLeft + wRight;
  const textXRight = wLeft + Math.round(wRight / 2);

  const svg = `<?xml version="1.0" encoding="UTF-8"?>
<svg xmlns="http://www.w3.org/2000/svg" width="${totalWidth}" height="22" viewBox="0 0 ${totalWidth} 22" fill="none">
  <defs>
    <clipPath id="badgeClip">
      <rect width="${totalWidth}" height="22" rx="4"/>
    </clipPath>
  </defs>
  <g clip-path="url(#badgeClip)">
    <rect width="${wLeft}" height="22" fill="${bgLeft}"/>
    <rect x="${wLeft}" width="${wRight}" height="22" fill="${colorRight}"/>
    <rect width="${totalWidth}" height="22" stroke="${strokeBorder}" stroke-width="1" fill="none"/>
    <!-- Official ZTDS Air-Gap Monolith Vector Mark -->
    <g transform="translate(6, 4)">
      <path d="M5.5 1.5C2.5 1.5 1 3.5 1 7C1 10.5 2.5 12.5 5.5 12.5V9.5C3.5 9.5 3.2 8 3.2 7C3.2 6 3.5 4.5 5.5 4.5V1.5Z" fill="${archFill}" stroke="${archStroke}" stroke-width="0.8"/>
      <path d="M8.5 1.5C11.5 1.5 13 3.5 13 7C13 10.5 11.5 12.5 8.5 12.5V9.5C10.5 9.5 10.8 8 10.8 7C10.8 6 10.5 4.5 8.5 4.5V1.5Z" fill="${archFill}" stroke="${archStroke}" stroke-width="0.8"/>
      <path d="M7 3L9.5 7L7 11L4.5 7Z" fill="${diamondFill}"/>
      <circle cx="7" cy="7" r="1" fill="${circleFill}"/>
    </g>
    <text x="24" y="15" font-family="-apple-system, BlinkMacSystemFont, 'Inter', Roboto, sans-serif" font-size="10" font-weight="700" fill="${textLeft}" letter-spacing="0.5">ZTDS</text>
    <text x="${textXRight}" y="15" text-anchor="middle" font-family="-apple-system, BlinkMacSystemFont, 'Inter', Roboto, sans-serif" font-size="9" font-weight="700" fill="${textColorRight}" letter-spacing="0.6">${labelRight}</text>
  </g>
</svg>`.trim();

  res.setHeader('Content-Type', 'image/svg+xml');
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Cache-Control', 'public, max-age=86400, s-maxage=86400, stale-while-revalidate=604800');
  return res.status(200).send(svg);
};
