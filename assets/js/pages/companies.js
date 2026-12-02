(function () {
  'use strict';

(function() {
      // Universal Clipboard Helper
      window.ztdsCopy = function(text, onSuccess) {
        if (navigator.clipboard && navigator.clipboard.writeText) {
          navigator.clipboard.writeText(text).then(onSuccess).catch(() => fallbackCopy(text, onSuccess));
        } else {
          fallbackCopy(text, onSuccess);
        }
      };

      function fallbackCopy(text, onSuccess) {
        const ta = document.createElement('textarea');
        ta.value = text;
        ta.style.position = 'fixed';
        ta.style.opacity = '0';
        document.body.appendChild(ta);
        ta.focus();
        ta.select();
        try {
          document.execCommand('copy');
          if (onSuccess) onSuccess();
        } catch (e) {}
        document.body.removeChild(ta);
      }

      // Search & Filter Controller
      const searchInput = document.getElementById('companySearch');
      const filterBtns = document.querySelectorAll('#companyFilterTabs .filter-btn');
      const cards = document.querySelectorAll('#companiesGrid > article[data-industry]');
      const resultsCountEl = document.getElementById('companyResultsCount');
      const btnClearFilters = document.getElementById('btnClearCompanyFilters');
      const companyEmptyState = document.getElementById('companyEmptyState');
      const btnEmptyReset = document.getElementById('btnEmptyCompanyReset');
      const totalCompaniesCount = 3;

      function setActiveCompanyTab(category, shouldScroll) {
        filterBtns.forEach(btn => {
          const isMatch = btn.getAttribute('data-filter') === category;
          if (isMatch) {
            btn.className = 'filter-btn active px-3.5 py-2 rounded-lg text-xs font-semibold bg-slate-900 text-white shadow-sm cursor-pointer transition-all whitespace-nowrap';
            btn.setAttribute('aria-selected', 'true');
            if (shouldScroll && typeof btn.scrollIntoView === 'function') {
              btn.scrollIntoView({ block: 'nearest', inline: 'nearest', container: 'nearest' });
            }
          } else {
            btn.className = 'filter-btn px-3.5 py-2 rounded-lg text-xs font-semibold bg-white border border-slate-200 text-slate-600 hover:bg-slate-50 cursor-pointer transition-all whitespace-nowrap';
            btn.setAttribute('aria-selected', 'false');
          }
        });
      }

      function filterCompanies() {
        const query = (searchInput ? searchInput.value : '').trim().toLowerCase();
        const activeBtn = document.querySelector('#companyFilterTabs .filter-btn.active') || document.querySelector('#companyFilterTabs .filter-btn[data-filter="all"]');
        const activeFilter = activeBtn ? activeBtn.getAttribute('data-filter') : 'all';

        let visibleCount = 0;

        cards.forEach(card => {
          const industry = card.getAttribute('data-industry') || '';
          const text = (card.innerText || '').toLowerCase();
          const matchesFilter = activeFilter === 'all' || industry === activeFilter;
          const matchesQuery = !query || text.includes(query);

          if (matchesFilter && matchesQuery) {
            card.style.display = 'flex';
            visibleCount++;
          } else {
            card.style.display = 'none';
          }
        });

        // Update counter
        if (resultsCountEl) {
          if (visibleCount === 0) {
            resultsCountEl.textContent = '0 verified corporate adopters found';
          } else if (visibleCount === totalCompaniesCount && !query && activeFilter === 'all') {
            resultsCountEl.textContent = `Showing all ${totalCompaniesCount} verified corporate adopters`;
          } else {
            resultsCountEl.textContent = `Showing ${visibleCount} of ${totalCompaniesCount} verified corporate adopters`;
          }
        }

        // Toggle clear filters button
        const hasActiveFilters = query.length > 0 || activeFilter !== 'all';
        if (btnClearFilters) {
          if (hasActiveFilters) {
            btnClearFilters.classList.remove('hidden');
          } else {
            btnClearFilters.classList.add('hidden');
          }
        }

        // Toggle empty state
        if (companyEmptyState) {
          if (visibleCount === 0) {
            companyEmptyState.classList.remove('hidden');
          } else {
            companyEmptyState.classList.add('hidden');
          }
        }
      }

      function resetAllCompanyFilters() {
        if (searchInput) searchInput.value = '';
        setActiveCompanyTab('all');
        filterCompanies();
        if (window.location.hash && ['#all', '#saas', '#agency', '#privacy'].includes(window.location.hash.toLowerCase())) {
          history.replaceState(null, '', window.location.pathname + window.location.search);
        }
      }

      filterBtns.forEach(btn => {
        btn.addEventListener('click', () => {
          const filter = btn.getAttribute('data-filter') || 'all';
          setActiveCompanyTab(filter, true);
          if (filter !== 'all') {
            history.replaceState(null, '', '#' + filter);
          } else if (window.location.hash) {
            history.replaceState(null, '', window.location.pathname + window.location.search);
          }
          filterCompanies();
        });
      });

      if (searchInput) {
        searchInput.addEventListener('input', filterCompanies);
        searchInput.addEventListener('keydown', (e) => {
          if (e.key === 'Escape') {
            searchInput.value = '';
            filterCompanies();
          }
        });
      }

      if (btnClearFilters) {
        btnClearFilters.addEventListener('click', resetAllCompanyFilters);
      }
      if (btnEmptyReset) {
        btnEmptyReset.addEventListener('click', resetAllCompanyFilters);
      }

      // Initialize from URL hash or query parameters (?industry=...&q=...)
      const compUrlParams = new URLSearchParams(window.location.search);
      const initialCompQuery = (compUrlParams.get('q') || compUrlParams.get('search') || '').trim();
      if (initialCompQuery && searchInput) {
        searchInput.value = initialCompQuery;
      }
      const initialCompanyHash = (compUrlParams.get('industry') || window.location.hash.replace('#', '')).toLowerCase();
      const validCompanyIndustries = ['all', 'saas', 'agency', 'privacy'];
      if (validCompanyIndustries.includes(initialCompanyHash)) {
        setActiveCompanyTab(initialCompanyHash);
      }
      filterCompanies();

      function escapeXml(str) {
        return String(str).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;').replace(/'/g, '&apos;');
      }

      function generateBadgeSvg(label) {
        const rawLabel = String(label || 'ADOPTER').trim().toUpperCase();
        const cleanLabel = escapeXml(rawLabel);
        const wLeft = 58;
        const charWidth = 6.8;
        const wRight = Math.max(64, Math.round(rawLabel.length * charWidth + 16));
        const totalWidth = wLeft + wRight;
        const textXRight = wLeft + Math.round(wRight / 2);

        return `<?xml version="1.0" encoding="UTF-8"?>
<svg xmlns="http://www.w3.org/2000/svg" width="${totalWidth}" height="22" viewBox="0 0 ${totalWidth} 22" fill="none">
  <defs>
    <clipPath id="companyBadgeClip">
      <rect width="${totalWidth}" height="22" rx="4"/>
    </clipPath>
  </defs>
  <g clip-path="url(#companyBadgeClip)">
    <rect width="${wLeft}" height="22" fill="#0f172a"/>
    <rect x="${wLeft}" width="${wRight}" height="22" fill="#2563eb"/>
    <rect width="${totalWidth}" height="22" stroke="#0f172a" stroke-width="1" fill="none"/>
    <g transform="translate(6, 4)">
      <path d="M5.5 1.5C2.5 1.5 1 3.5 1 7C1 10.5 2.5 12.5 5.5 12.5V9.5C3.5 9.5 3.2 8 3.2 7C3.2 6 3.5 4.5 5.5 4.5V1.5Z" fill="#020617" stroke="#10b981" stroke-width="0.8"/>
      <path d="M8.5 1.5C11.5 1.5 13 3.5 13 7C13 10.5 11.5 12.5 8.5 12.5V9.5C10.5 9.5 10.8 8 10.8 7C10.8 6 10.5 4.5 8.5 4.5V1.5Z" fill="#020617" stroke="#10b981" stroke-width="0.8"/>
      <path d="M7 3L9.5 7L7 11L4.5 7Z" fill="#10b981"/>
      <circle cx="7" cy="7" r="1" fill="#38bdf8"/>
    </g>
    <text x="24" y="15" font-family="-apple-system, BlinkMacSystemFont, 'Inter', Roboto, sans-serif" font-size="10" font-weight="700" fill="#f8fafc" letter-spacing="0.5">ZTDS</text>
    <text x="${textXRight}" y="15" text-anchor="middle" font-family="-apple-system, BlinkMacSystemFont, 'Inter', Roboto, sans-serif" font-size="9" font-weight="700" fill="#ffffff" letter-spacing="0.6">${cleanLabel}</text>
  </g>
</svg>`.trim();
      }

      // Case Studies Dataset (SSOT)
      const CASE_STUDIES = {
        'brandmeweb': {
          title: 'BrandMeWeb',
          tier: 'Founding Corporate Member',
          sector: 'Technical SEO & GEO Agency',
          monogram: 'BMW',
          headline: 'Client Strategic Assets Shielded Across Automated GEO Workflows',
          egress: '0.00 B',
          dpa: '0 Days',
          latency: '< 0.5ms',
          roi: 'Client IP Shielded',
          challenge: 'Agency AI pipelines process proprietary keyword intelligence, conversion logs, and client strategies daily. Sending raw corpora to cloud foundation models risked competitor data contamination and client breach liability.',
          integration: 'Deployed @privacyscrubber/sdk with Node.js and LangChain callback middleware running in local volatile memory. Reversible surrogates ensure client entity tokens are rehydrated in browser views only.',
          code: `import { ZTDSEngine } from '@privacyscrubber/sdk';

// Initialize in-memory zero-egress sanitizer
const ztds = new ZTDSEngine({
  mode: 'in-ram',
  enableReversibleSurrogates: true,
  profiles: ['seo_brand_assets', 'client_intelligence', 'analytics_ids']
});

// Intercept outgoing prompt to foundation model
const { sanitizedPrompt, sessionTable } = ztds.sanitize(rawClientBrief);
const response = await aiClient.generateText({ prompt: sanitizedPrompt });

// Restore entity values locally before rendering to strategist
const finalBrief = ztds.restore(response.text, sessionTable);`,
          outcome: 'Direct client identifiers withheld from external model prompts via volatile-RAM tokenization with technical safe harbor under GDPR Art. 32 and US DTSA controls.',
          statutory: 'GDPR Recital 26 / Art. 32 Technical Safe Harbor & Defend Trade Secrets Act (DTSA)'
        },
        'privacyscrubber': {
          title: 'PrivacyScrubber',
          tier: 'Canonical Reference Implementation',
          sector: 'Zero-Server Privacy & Data Sanitization',
          monogram: 'PS',
          headline: 'Zero-Egress Client-RAM Sanitization Across 30 Specialized Industry Profiles',
          egress: '0.00 B',
          dpa: '0 Days',
          latency: '< 0.4ms',
          roi: '30 Vertical Profiles',
          challenge: 'Enterprises and knowledge workers need client-side PII protection when pasting data into ChatGPT, Claude, and Gemini, without routing prompts through centralized proxy vendors requiring external DPAs and security audits.',
          integration: 'Pure local execution engine running in browser extensions, @privacyscrubber/mcp-server, and headless @privacyscrubber/sdk packages with zero server logging.',
          code: `import { PrivacyScrubberWasmCore } from '@privacyscrubber/sdk/wasm';

// Pure client-side WebAssembly engine — zero cloud ingress/egress
const scrubber = await PrivacyScrubberWasmCore.init();

// Sanitizes PII / financial tokens in local V8 memory
const result = scrubber.tokenize({
  text: userPastedPrompt,
  preserveFormatting: true,
  strictMode: true
});

// Dispatched directly to LLM endpoint with zero PII
console.log('Sanitized payload:', result.maskedText);
console.log('Perimeter network egress bytes:', result.egressBytes); // 0`,
          outcome: 'Zero remote proxy server infrastructure. Sub-millisecond deterministic tokenization with instant local reversal and zero cleartext network egress.',
          statutory: 'GDPR Art. 28 Sanitization Subprocessor Exclusion & ISO/IEC 27001 Control A.8.11'
        },
        'learningcenterusa': {
          title: 'LearningCenterUsa.net',
          tier: 'Verified Corporate Adopter',
          sector: 'EdTech & Voice AI Simulation',
          monogram: 'LCU',
          headline: 'Zero-Egress Voice & Transcript Sanitization Under Cal. Penal Code § 632 & Illinois BIPA',
          egress: '0.00 B',
          dpa: '0 Days',
          latency: '< 0.4ms',
          roi: 'BIPA & § 632 Safe Harbor',
          challenge: 'During USCIS N-400, IRS CP2000, and US Bank Fraud practice calls, users frequently speak real SSNs, USCIS A-Numbers, and payment card numbers into the microphone instead of test reference digits.',
          integration: 'Client-side @privacyscrubber/sdk volatile RAM interceptor inside the Web-Phone widget sanitizing SpeechRecognition transcripts into reversible tokens prior to scoring.',
          code: `import { sanitizeVoiceTranscriptInRam } from '@/lib/ztds-client';

const { sanitizedText, receiptHash } = sanitizeVoiceTranscriptInRam(rawSpeechTranscript);
return fetch('/api/call/score', {
  method: 'POST',
  body: JSON.stringify({ transcript: sanitizedText, receiptHash })
});`,
          outcome: '0.00 B of raw voice biometric audio or real citizen SSNs/A-Numbers leave the browser tab, establishing defense-in-depth safeguards under California Penal Code § 632 and Illinois BIPA.',
          statutory: 'Cal. Penal Code § 632, Illinois BIPA (740 ILCS 14/) & GDPR Recital 26'
        }
      };

      // Case Study Modal Controller
      const caseStudyModal = document.getElementById('caseStudyModal');
      const caseStudyCloseBtn = document.getElementById('caseStudyCloseBtn');
      const csModalMonogram = document.getElementById('csModalMonogram');
      const csModalName = document.getElementById('csModalName');
      const csModalTier = document.getElementById('csModalTier');
      const csModalSector = document.getElementById('csModalSector');
      const csModalHeadline = document.getElementById('csModalHeadline');
      const csModalEgress = document.getElementById('csModalEgress');
      const csModalDpa = document.getElementById('csModalDpa');
      const csModalLatency = document.getElementById('csModalLatency');
      const csModalRoi = document.getElementById('csModalRoi');
      const csModalChallenge = document.getElementById('csModalChallenge');
      const csModalIntegration = document.getElementById('csModalIntegration');
      const csModalCode = document.getElementById('csModalCode');
      const csModalOutcome = document.getElementById('csModalOutcome');
      const csModalStatutory = document.getElementById('csModalStatutory');
      const csModalClaimCta = document.getElementById('csModalClaimCta');
      const copyCsCodeBtn = document.getElementById('copyCsCodeBtn');

      function openCaseStudyModal(slug) {
        const data = CASE_STUDIES[slug];
        if (!data || !caseStudyModal) return;

        if (csModalMonogram) csModalMonogram.textContent = data.monogram;
        if (csModalName) csModalName.textContent = data.title;
        if (csModalTier) csModalTier.textContent = data.tier;
        if (csModalSector) csModalSector.textContent = data.sector;
        if (csModalHeadline) csModalHeadline.textContent = data.headline;
        if (csModalEgress) csModalEgress.textContent = data.egress;
        if (csModalDpa) csModalDpa.textContent = data.dpa;
        if (csModalLatency) csModalLatency.textContent = data.latency;
        if (csModalRoi) csModalRoi.textContent = data.roi;
        if (csModalChallenge) csModalChallenge.textContent = data.challenge;
        if (csModalIntegration) csModalIntegration.textContent = data.integration;
        if (csModalCode) csModalCode.textContent = data.code;
        if (csModalOutcome) csModalOutcome.textContent = data.outcome;
        if (csModalStatutory) csModalStatutory.textContent = data.statutory;
        if (csModalClaimCta) {
          csModalClaimCta.href = `/apply/?track=company&company=${encodeURIComponent(data.title)}&industry=${encodeURIComponent(data.sector)}`;
        }

        if (window.ztdsModal) {
          window.ztdsModal.open(caseStudyModal, caseStudyCloseBtn);
        } else {
          caseStudyModal.classList.remove('hidden');
          document.body.style.overflow = 'hidden';
        }
      }

      function closeCaseStudyModal() {
        if (!caseStudyModal) return;
        if (window.ztdsModal) {
          window.ztdsModal.close(caseStudyModal);
        } else {
          caseStudyModal.classList.add('hidden');
          document.body.style.overflow = '';
        }
      }

      document.querySelectorAll('.btn-view-case-study').forEach(btn => {
        btn.addEventListener('click', () => {
          const slug = btn.getAttribute('data-slug');
          openCaseStudyModal(slug);
        });
      });

      if (caseStudyCloseBtn) {
        caseStudyCloseBtn.addEventListener('click', closeCaseStudyModal);
      }

      if (caseStudyModal) {
        caseStudyModal.addEventListener('click', (e) => {
          if (e.target === caseStudyModal) closeCaseStudyModal();
        });
      }

      if (copyCsCodeBtn) {
        copyCsCodeBtn.addEventListener('click', () => {
          window.ztdsCopy(csModalCode.textContent, () => {
            copyCsCodeBtn.textContent = 'Copied!';
            setTimeout(() => { copyCsCodeBtn.textContent = 'Copy Code'; }, 2000);
          });
        });
      }

      // Dynamic Badge Modal Controller
      const badgeModal = document.getElementById('badgeModal');
      const modalCloseBtn = document.getElementById('modalCloseBtn');
      const modalTitle = document.getElementById('modalTitle');
      const modalSubtitle = document.getElementById('modalSubtitle');
      const modalBadgeMount = document.getElementById('modalBadgeMount');
      const modalMdSnippet = document.getElementById('modalMdSnippet');
      const modalHtmlSnippet = document.getElementById('modalHtmlSnippet');
      const copyModalMdBtn = document.getElementById('copyModalMdBtn');
      const copyModalHtmlBtn = document.getElementById('copyModalHtmlBtn');
      const modalBadgeUrlText = document.getElementById('modalBadgeUrlText');
      const modalDirectSvgLink = document.getElementById('modalDirectSvgLink');

      function openBadgeModal(slug, name) {
        if (!badgeModal) return;
        const badgeLabel = (name ? name.toUpperCase() : 'ENTERPRISE') + ' · ADOPTER';
        const badgeUrl = `https://ztds.ai/badge/${slug}.svg`;
        const companyUrl = `https://ztds.ai/companies/#${slug}`;

        modalTitle.textContent = `${name} — Trust Seal`;
        modalSubtitle.textContent = `RFC v1.0 Corporate Adopter Seal for ${name}`;
        if (modalBadgeMount && window.ztdsMountBadgeSvg) {
          window.ztdsMountBadgeSvg(modalBadgeMount, badgeLabel, '#059669');
        }
        modalMdSnippet.value = `[![ZTDS Corporate Adopter](${badgeUrl})](${companyUrl})`;
        modalHtmlSnippet.value = `<a href="${companyUrl}" target="_blank" rel="noopener"><img src="${badgeUrl}" alt="ZTDS Corporate Adopter - ${name}" width="168" height="22" decoding="async"></a>`;
        modalBadgeUrlText.textContent = badgeUrl;
        modalDirectSvgLink.href = badgeUrl;

        if (window.ztdsModal) {
          window.ztdsModal.open(badgeModal, modalCloseBtn);
        } else {
          badgeModal.classList.remove('hidden');
          document.body.style.overflow = 'hidden';
        }
      }

      function closeBadgeModal() {
        if (!badgeModal) return;
        if (window.ztdsModal) {
          window.ztdsModal.close(badgeModal);
        } else {
          badgeModal.classList.add('hidden');
          document.body.style.overflow = '';
        }
      }

      document.querySelectorAll('.btn-embed-seal').forEach(btn => {
        btn.addEventListener('click', () => {
          const slug = btn.getAttribute('data-slug');
          const name = btn.getAttribute('data-name');
          openBadgeModal(slug, name);
        });
      });

      if (modalCloseBtn) {
        modalCloseBtn.addEventListener('click', closeBadgeModal);
      }

      if (badgeModal) {
        badgeModal.addEventListener('click', (e) => {
          if (e.target === badgeModal) closeBadgeModal();
        });
      }

      document.addEventListener('keydown', (e) => {
        if (e.key === 'Escape') {
          if (caseStudyModal && !caseStudyModal.classList.contains('hidden')) {
            closeCaseStudyModal();
          }
          if (badgeModal && !badgeModal.classList.contains('hidden')) {
            closeBadgeModal();
          }
        }
      });

      if (copyModalMdBtn) {
        copyModalMdBtn.addEventListener('click', () => {
          window.ztdsCopy(modalMdSnippet.value, () => {
            copyModalMdBtn.textContent = 'Copied!';
            setTimeout(() => { copyModalMdBtn.textContent = 'Copy'; }, 2000);
          });
        });
      }

      if (copyModalHtmlBtn) {
        copyModalHtmlBtn.addEventListener('click', () => {
          window.ztdsCopy(modalHtmlSnippet.value, () => {
            copyModalHtmlBtn.textContent = 'Copied!';
            setTimeout(() => { copyModalHtmlBtn.textContent = 'Copy'; }, 2000);
          });
        });
      }

      // Hash scroll highlight support
      if (window.location.hash) {
        const targetId = window.location.hash.substring(1);
        const targetEl = document.getElementById(targetId);
        if (targetEl) {
          targetEl.classList.add('ring-2', 'ring-emerald-500', 'ring-offset-2');
          targetEl.scrollIntoView({ behavior: 'smooth', block: 'center' });
        }
      }
    })();
})();
