const fs = require('fs');
const path = require('path');
const { generateSvgBadge } = require('../lib/badge-svg');

const VERIFIED_ALIAS_SLUGS = new Set([
  'privacyscrubber',
  'privacyscrubber-web',
  'privacyscrubber-sdk',
  'privacyscrubber-mcp',
  'privacyscrubber-extension',
  'privacyscrubber-wp-guard',
  'privacyscrubber-ztds-guard',
  'reference'
]);

const RESERVED_STATUS_LABELS = new Set([
  'VERIFIED',
  'SOVEREIGN',
  'NO SUBPROCESSOR',
  'NO-SUBPROCESSOR',
  'DPA EXEMPT',
  'DPA-EXEMPT',
  'AIR-GAPPED',
  'AIRGAPPED',
  'FELLOW',
  'CERTIFIED',
  'REVOKED'
]);

module.exports = (req, res) => {
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'GET, HEAD, OPTIONS');

  const method = String((req && req.method) || 'GET').toUpperCase();
  if (method === 'OPTIONS') {
    return res.status(204).end();
  }
  if (method !== 'GET' && method !== 'HEAD') {
    res.setHeader('Allow', 'GET, HEAD, OPTIONS');
    return res.status(405).json({ error: 'Method Not Allowed', allowed: ['GET', 'HEAD', 'OPTIONS'] });
  }

  const queryDesc = Object.getOwnPropertyDescriptor(req, 'query');
  const plainQuery = (queryDesc && 'value' in queryDesc && queryDesc.value) ? queryDesc.value : {};
  const parsedUrl = new URL(req.url || '/', 'https://ztds.ai');
  const urlQuery = Object.fromEntries(parsedUrl.searchParams);
  const query = Object.assign({}, plainQuery, urlQuery);
  const pathSlugMatch = parsedUrl.pathname.match(/^\/badge\/([^/]+)$/i);
  let slug = query.slug || query.domain || query.id || (pathSlugMatch && pathSlugMatch[1]) || 'default';
  slug = String(slug).replace(/^https?:\/\//i, '').replace(/\/.*$/, '').replace(/\.svg$/i, '').trim().toLowerCase();

  let isVerified = false;
  let isRevoked = false;
  let labelRight = 'SELF-ATTESTED';
  let colorRight = '#d97706'; // Amber for self-attested
  let textColorRight = '#ffffff';

  const markRecord = (record, verifiedLabel, verifiedColor) => {
    if (record && (record.status === 'revoked' || record.revoked === true)) {
      isRevoked = true;
      isVerified = false;
      labelRight = 'REVOKED';
      colorRight = '#dc2626';
      textColorRight = '#ffffff';
      return;
    }
    isVerified = true;
    labelRight = verifiedLabel;
    colorRight = verifiedColor;
    textColorRight = '#ffffff';
  };

  // Handle high-prestige enterprise seals directly
  if (slug === 'seal-verified' || slug === 'seal-sovereign' || slug === 'seal-dpa') {
    const sealPath = path.join(__dirname, `../public/badge/${slug}.svg`);
    if (fs.existsSync(sealPath)) {
      const sealSvg = fs.readFileSync(sealPath, 'utf8');
      res.setHeader('Content-Type', 'image/svg+xml; charset=utf-8');
      res.setHeader('Access-Control-Allow-Origin', '*');
      res.setHeader('Cache-Control', 'public, max-age=86400, s-maxage=86400, stale-while-revalidate=604800');
      return res.status(200).send(sealSvg);
    }
  }

  try {
    const checkRecords = (items, verifiedLabel, verifiedColor) => {
      for (const rec of items || []) {
        if (!rec) continue;
        if (rec.status === 'revoked' || rec.revoked === true) {
          markRecord(rec, verifiedLabel, verifiedColor);
          return true;
        }
        if (!isVerified && !isRevoked) {
          markRecord(rec, verifiedLabel, verifiedColor);
        }
      }
      return false;
    };

    const registryPath = path.join(__dirname, '../data/registry.json');
    if (fs.existsSync(registryPath)) {
      const registry = JSON.parse(fs.readFileSync(registryPath, 'utf8'));
      const matches = (registry.entities || []).filter(e => e.slug === slug || e.id === slug);
      checkRecords(matches, 'VERIFIED', '#059669');
    }

    const companiesPath = path.join(__dirname, '../data/companies.json');
    if (!isRevoked && fs.existsSync(companiesPath)) {
      const companies = JSON.parse(fs.readFileSync(companiesPath, 'utf8'));
      const matches = (companies.companies || []).filter(c => c.slug === slug || c.id === slug);
      checkRecords(matches, 'VERIFIED', '#059669');
    }

    const fellowsPath = path.join(__dirname, '../data/fellows.json');
    if (!isRevoked && fs.existsSync(fellowsPath)) {
      const fellows = JSON.parse(fs.readFileSync(fellowsPath, 'utf8'));
      const matches = (fellows.fellows || []).filter(f => f.slug === slug || f.id === slug);
      checkRecords(matches, 'FELLOW', '#0284c7');
    }

    const domainsPath = path.join(__dirname, '../data/domains.json');
    if (!isRevoked && fs.existsSync(domainsPath)) {
      const domainsData = JSON.parse(fs.readFileSync(domainsPath, 'utf8'));
      const cleanHost = slug.replace(/^www\./, '');
      const matches = (domainsData.domains || []).filter(d => {
        const dHost = String(d.domain || '').toLowerCase().replace(/^www\./, '');
        const dSlug = String(d.slug || '').toLowerCase();
        const dId = String(d.id || '').toLowerCase();
        return cleanHost === dHost || slug === dSlug || slug === dId || slug === `${dId}-ztds`;
      });
      checkRecords(matches, 'VERIFIED', '#059669');
    }
  } catch (err) {
    // Fallback gracefully
  }

  // Exact allowlist for flagship aliases (never substring match — prevents spoofing)
  if (!isRevoked && !isVerified && VERIFIED_ALIAS_SLUGS.has(slug)) {
    isVerified = true;
    labelRight = 'VERIFIED';
    colorRight = '#059669';
  }

  const isLight = (query.theme === 'light');
  const requestedTier = String(query.status || query.tier || '').trim().toLowerCase();

  // Revoked entities always render authoritative red REVOKED state
  if (isRevoked) {
    labelRight = 'REVOKED';
    colorRight = '#dc2626';
    textColorRight = '#ffffff';
  } else if (isVerified) {
    // Resolve tier styling independently so custom labels preserve tier color
    if (requestedTier === 'sovereign') {
      labelRight = 'SOVEREIGN';
      colorRight = '#2563eb';
      textColorRight = '#ffffff';
    } else if (requestedTier === 'dpa' || requestedTier === 'dpa exempt' || requestedTier === 'no subprocessor' || requestedTier === 'no-subprocessor') {
      labelRight = 'NO SUBPROCESSOR';
      colorRight = isLight ? '#f8fafc' : '#0f172a';
      textColorRight = isLight ? '#047857' : '#10b981';
    } else if (requestedTier === 'air-gapped' || requestedTier === 'airgapped') {
      labelRight = 'AIR-GAPPED';
      colorRight = '#4f46e5';
      textColorRight = '#ffffff';
    } else if (requestedTier === 'verified') {
      labelRight = 'VERIFIED';
      colorRight = '#059669';
      textColorRight = '#ffffff';
    } else if (requestedTier === 'self-attested') {
      labelRight = 'SELF-ATTESTED';
      colorRight = '#d97706';
      textColorRight = '#ffffff';
    }

    if (query.label) {
      const cleanLabel = String(query.label).trim().toUpperCase().replace(/[^A-Z0-9 ._\-/]/g, '').slice(0, 28);
      if (cleanLabel) {
        labelRight = cleanLabel;
      }
    }
  } else {
    // Unverified slugs can never spoof authoritative tiers/statuses or green/blue/indigo colors
    labelRight = 'SELF-ATTESTED';
    colorRight = '#d97706';
    textColorRight = '#ffffff';
    if (query.label) {
      const cleanLabel = String(query.label).trim().toUpperCase().replace(/[^A-Z0-9 ._\-/]/g, '').slice(0, 28);
      if (cleanLabel && !RESERVED_STATUS_LABELS.has(cleanLabel)) {
        labelRight = cleanLabel;
      }
    }
  }

  const svg = generateSvgBadge(labelRight, colorRight, textColorRight, { isLight });

  res.setHeader('Content-Type', 'image/svg+xml; charset=utf-8');
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Cache-Control', 'public, max-age=86400, s-maxage=86400, stale-while-revalidate=604800');
  return res.status(200).send(svg);
};
