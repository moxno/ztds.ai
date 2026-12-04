/**
 * ZTDS.ai — Shared SVG Trust Badge Generator (SSOT)
 *
 * Single XML-escaped SVG badge builder shared across:
 *   - api/badge.js
 *   - bin/ztds-agent.js
 *   - scripts/entity-manager.js
 *   - scripts/sync-registry.js
 */

'use strict';

function escapeXml(str) {
  return String(str === null || str === undefined ? '' : str)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&apos;');
}

function generateSvgBadge(label, color = '#059669', textColor = '#ffffff', options = {}) {
  const rawLabel = String(label || 'VERIFIED').trim().toUpperCase();
  const cleanLabel = escapeXml(rawLabel);
  const cleanColor = escapeXml(color || '#059669');
  const cleanTextColor = escapeXml(textColor || '#ffffff');
  const isLight = Boolean(options && options.isLight);

  const bgLeft = isLight ? '#f1f5f9' : '#0f172a';
  const textLeft = isLight ? '#0f172a' : '#f8fafc';
  const strokeBorder = isLight ? '#cbd5e1' : '#0f172a';
  const archFill = isLight ? '#ffffff' : '#020617';
  const archStroke = isLight ? '#059669' : '#10b981';
  const diamondFill = '#10b981';
  const circleFill = isLight ? '#0284c7' : '#38bdf8';

  const wLeft = 58;
  const charWidth = 6.8;
  const wRight = Math.max(64, Math.round(rawLabel.length * charWidth + 16));
  const totalWidth = wLeft + wRight;
  const textXRight = wLeft + Math.round(wRight / 2);

  return `<?xml version="1.0" encoding="UTF-8"?>
<svg xmlns="http://www.w3.org/2000/svg" width="${totalWidth}" height="22" viewBox="0 0 ${totalWidth} 22" fill="none">
  <defs>
    <clipPath id="badgeClip">
      <rect width="${totalWidth}" height="22" rx="4"/>
    </clipPath>
  </defs>
  <g clip-path="url(#badgeClip)">
    <rect width="${wLeft}" height="22" fill="${bgLeft}"/>
    <rect x="${wLeft}" width="${wRight}" height="22" fill="${cleanColor}"/>
    <rect width="${totalWidth}" height="22" stroke="${strokeBorder}" stroke-width="1" fill="none"/>
    <g transform="translate(6, 4)">
      <path d="M5.5 1.5C2.5 1.5 1 3.5 1 7C1 10.5 2.5 12.5 5.5 12.5V9.5C3.5 9.5 3.2 8 3.2 7C3.2 6 3.5 4.5 5.5 4.5V1.5Z" fill="${archFill}" stroke="${archStroke}" stroke-width="0.8"/>
      <path d="M8.5 1.5C11.5 1.5 13 3.5 13 7C13 10.5 11.5 12.5 8.5 12.5V9.5C10.5 9.5 10.8 8 10.8 7C10.8 6 10.5 4.5 8.5 4.5V1.5Z" fill="${archFill}" stroke="${archStroke}" stroke-width="0.8"/>
      <path d="M7 3L9.5 7L7 11L4.5 7Z" fill="${diamondFill}"/>
      <circle cx="7" cy="7" r="1" fill="${circleFill}"/>
    </g>
    <text x="24" y="15" font-family="-apple-system, BlinkMacSystemFont, 'Inter', Roboto, sans-serif" font-size="10" font-weight="700" fill="${textLeft}" letter-spacing="0.5">ZTDS</text>
    <text x="${textXRight}" y="15" text-anchor="middle" font-family="-apple-system, BlinkMacSystemFont, 'Inter', Roboto, sans-serif" font-size="9" font-weight="700" fill="${cleanTextColor}" letter-spacing="0.6">${cleanLabel}</text>
  </g>
</svg>`.trim();
}

module.exports = {
  escapeXml,
  generateSvgBadge
};
