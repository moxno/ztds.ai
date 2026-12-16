#!/usr/bin/env node
'use strict';

/**
 * Per-Framework Open Graph (1200x630 PNG + WebP) Card Generator
 *
 * Reads scripts/data/framework-pages.js and renders unique 1200x630 OG cards
 * (`assets/img/og/og-framework-<slug>.png` + `.webp` + `public/` mirror)
 * using Headless Chrome and Pillow WebP optimization.
 */

const fs = require('fs');
const path = require('path');
const os = require('os');
const { execFileSync } = require('child_process');
const { PAGES } = require('./data/framework-pages');
const { buildCardHtml, findChrome, generateWebpCompanions } = require('./generate-og-images');

const ROOT = path.resolve(__dirname, '..');
const OUT_DIRS = [
  path.join(ROOT, 'assets', 'img', 'og'),
  path.join(ROOT, 'public', 'assets', 'img', 'og')
];

function stripHtml(str) {
  return String(str || '')
    .replace(/<[^>]+>/g, ' ')
    .replace(/&mdash;/g, '—')
    .replace(/&ndash;/g, '–')
    .replace(/&sect;/g, '§')
    .replace(/&amp;/g, '&')
    .replace(/&quot;/g, '"')
    .replace(/\s+/g, ' ')
    .trim();
}

function truncateText(str, max) {
  const s = stripHtml(str);
  return s.length > max ? `${s.slice(0, max - 3)}...` : s;
}

function buildFrameworkCardSpec(pg) {
  const rows = (pg.mapRows || []).slice(0, 5).map((r, idx) => ({
    badge: truncateText(r[0] || `CTRL-${idx + 1}`, 12).toUpperCase(),
    code: truncateText(r[1] || r[2] || '', 44),
    status: idx % 2 === 0 ? 'IN-RAM' : 'MAPPED',
    statusColor: idx % 2 === 0 ? '#10b981' : '#38bdf8'
  }));

  return {
    filename: `og-framework-${pg.slug}.png`,
    kicker: truncateText(pg.badge || pg.tag || 'ZTDS FRAMEWORK MAP', 52),
    routeLabel: `ztds.ai/frameworks/${truncateText(pg.slug, 32)}`,
    accent: '#10b981',
    accentSecondary: '#38bdf8',
    title: truncateText(pg.crumb || pg.title, 48),
    subtitle: truncateText(pg.desc, 148),
    metrics: [
      { value: '0.00 B', label: 'Raw PII Network Egress' },
      { value: '42.8 µs', label: 'In-RAM Surrogate Gate' },
      { value: 'RFC v1.0', label: 'Invariants 1–4 Mapped' }
    ],
    diagramTitle: `CONTROL CROSSWALK // ${truncateText(pg.tag || pg.crumb, 30).toUpperCase()}`,
    diagramRows: rows
  };
}

function main() {
  const args = process.argv.slice(2);
  const force = args.includes('--force');
  const slugArg = args.find((a) => a.startsWith('--slug='));
  const targetSlug = slugArg ? slugArg.split('=')[1] : null;

  for (const dir of OUT_DIRS) {
    fs.mkdirSync(dir, { recursive: true });
  }

  const targets = targetSlug ? PAGES.filter((p) => p.slug === targetSlug) : PAGES;
  if (targetSlug && targets.length === 0) {
    throw new Error(`No framework spoke found matching --slug=${targetSlug}`);
  }

  const chromeBin = findChrome();
  const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'ztds-fw-og-'));
  let generated = 0;

  try {
    for (const pg of targets) {
      const card = buildFrameworkCardSpec(pg);
      const outPrimary = path.join(OUT_DIRS[0], card.filename);
      const outPublic = path.join(OUT_DIRS[1], card.filename);

      if (!force && fs.existsSync(outPrimary) && fs.statSync(outPrimary).size > 0) {
        fs.copyFileSync(outPrimary, outPublic);
        continue;
      }

      const htmlPath = path.join(tmpDir, `${card.filename}.html`);
      fs.writeFileSync(htmlPath, buildCardHtml(card), 'utf8');

      execFileSync(
        chromeBin,
        [
          '--headless=new',
          '--disable-gpu',
          '--hide-scrollbars',
          '--force-device-scale-factor=1',
          '--window-size=1200,630',
          `--screenshot=${outPrimary}`,
          `file://${htmlPath}`
        ],
        { stdio: 'ignore' }
      );

      fs.copyFileSync(outPrimary, outPublic);
      generated++;
      const stat = fs.statSync(outPrimary);
      console.log(`[Framework OG] Rendered ${card.filename} (${(stat.size / 1024).toFixed(1)} KB)`);
    }
  } finally {
    fs.rmSync(tmpDir, { recursive: true, force: true });
  }

  generateWebpCompanions();
  console.log(`[Framework OG] Complete: ${generated} new PNG(s) rendered across ${targets.length} framework spoke(s).`);
}

if (require.main === module) {
  main();
}

module.exports = { buildFrameworkCardSpec };
