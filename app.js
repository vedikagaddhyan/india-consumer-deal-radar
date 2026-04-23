/* ── STATE ─────────────────────────────────────────────────── */
const state = {
  activeTab: 'metaAds',
  sector: 'all',
  stage: 'all',
  search: '',
  sort: { metaAds: 'ads-desc', funding: 'date-desc', accelerator: 'accelerator-asc' }
};

/* ── HELPERS ───────────────────────────────────────────────── */
function stageBadgeClass(stage) {
  if (!stage) return '';
  const s = stage.toLowerCase();
  if (s.includes('pre-seed') || s.includes('pre seed')) return 'pre-seed';
  if (s.includes('seed')) return 'seed';
  if (s.includes('series a')) return 'series-a';
  if (s.includes('series b') || s.includes('series c')) return 'series-b';
  if (s.includes('bootstrap')) return 'bootstrapped';
  if (s.includes('angel')) return 'angel';
  if (s.includes('established')) return 'established';
  return 'seed';
}

function spendTierClass(tier) {
  if (!tier) return '';
  const t = tier.toLowerCase();
  if (t === 'high') return 'spend-high';
  if (t === 'medium') return 'spend-medium';
  return 'spend-low';
}

function spendTierIcon(tier) {
  if (!tier) return '';
  const t = tier.toLowerCase();
  if (t === 'high') return '🔴';
  if (t === 'medium') return '🟡';
  return '🟢';
}

function getAccelerator(id) {
  return ACCELERATORS.find(a => a.id === id) || null;
}

function initials(name) {
  return name.split(' ').map(w => w[0]).join('').toUpperCase().slice(0, 2);
}

/* ── FILTER ────────────────────────────────────────────────── */
function filterStartups(list) {
  return list.filter(s => {
    const sectorMatch = state.sector === 'all' || s.sector === state.sector;
    const stageMatch  = state.stage  === 'all' || matchStage(s.stage, state.stage);
    const q = state.search.toLowerCase().trim();
    const searchMatch = !q ||
      s.name.toLowerCase().includes(q) ||
      s.sector.toLowerCase().includes(q) ||
      (SECTORS[s.sector]?.label || '').toLowerCase().includes(q) ||
      s.founders.some(f => f.name.toLowerCase().includes(q) || f.background.toLowerCase().includes(q)) ||
      s.differentiation.toLowerCase().includes(q) ||
      s.tags.some(t => t.toLowerCase().includes(q));
    return sectorMatch && stageMatch && searchMatch;
  });
}

function matchStage(startupStage, filterStage) {
  const s = (startupStage || '').toLowerCase();
  if (filterStage === 'Pre-seed') return s.includes('pre-seed') || s.includes('pre seed');
  if (filterStage === 'Seed')     return s === 'seed';
  if (filterStage === 'Series A') return s.includes('series a');
  if (filterStage === 'Series B') return s.includes('series b') || s.includes('series c');
  if (filterStage === 'Bootstrapped') return s.includes('bootstrap') || s.includes('angel') || s.includes('established');
  return true;
}

/* ── SORT ──────────────────────────────────────────────────── */
function sortStartups(list, tab) {
  const key = state.sort[tab];
  const sorted = [...list];
  if (tab === 'metaAds') {
    if (key === 'ads-desc')     sorted.sort((a,b) => (b.metaAds?.activeAds||0) - (a.metaAds?.activeAds||0));
    if (key === 'spend-desc')   sorted.sort((a,b) => spendOrder(b.metaAds?.spendTier) - spendOrder(a.metaAds?.spendTier));
    if (key === 'founded-desc') sorted.sort((a,b) => b.founded - a.founded);
    if (key === 'name-asc')     sorted.sort((a,b) => a.name.localeCompare(b.name));
  } else if (tab === 'funding') {
    if (key === 'date-desc')    sorted.sort((a,b) => new Date(normDate(b.funding?.lastRoundDate)) - new Date(normDate(a.funding?.lastRoundDate)));
    if (key === 'amount-desc')  sorted.sort((a,b) => parseFunding(b.funding?.total) - parseFunding(a.funding?.total));
    if (key === 'stage-asc')    sorted.sort((a,b) => stageOrder(a.stage) - stageOrder(b.stage));
    if (key === 'name-asc')     sorted.sort((a,b) => a.name.localeCompare(b.name));
  } else if (tab === 'accelerator') {
    if (key === 'accelerator-asc') sorted.sort((a,b) => (a.accelerator||'z').localeCompare(b.accelerator||'z'));
    if (key === 'founded-desc') sorted.sort((a,b) => b.founded - a.founded);
    if (key === 'name-asc')     sorted.sort((a,b) => a.name.localeCompare(b.name));
  }
  return sorted;
}

function spendOrder(tier) {
  if (!tier) return 0;
  const t = tier.toLowerCase();
  if (t === 'high') return 3;
  if (t === 'medium') return 2;
  return 1;
}

function stageOrder(stage) {
  const s = (stage||'').toLowerCase();
  if (s.includes('pre-seed')) return 1;
  if (s.includes('seed')) return 2;
  if (s.includes('series a')) return 3;
  if (s.includes('series b')) return 4;
  return 5;
}

function parseFunding(str) {
  if (!str || str === 'None' || str.includes('backed') || str === 'N/A') return 0;
  const m = str.match(/[\d,]+/);
  return m ? parseInt(m[0].replace(/,/g,'')) : 0;
}

function normDate(str) {
  if (!str || str === '—') return '2010-01';
  const monthMap = { Jan:'01',Feb:'02',Mar:'03',Apr:'04',May:'05',Jun:'06',Jul:'07',Aug:'08',Sep:'09',Oct:'10',Nov:'11',Dec:'12' };
  const parts = str.split(' ');
  if (parts.length === 2) {
    const month = monthMap[parts[0]] || '01';
    return `${parts[1]}-${month}`;
  }
  return str;
}

/* ── RENDER CARD ───────────────────────────────────────────── */
function renderCard(startup, tab) {
  const sector = SECTORS[startup.sector] || SECTORS.all;
  const stageClass = stageBadgeClass(startup.stage);
  const accel = getAccelerator(startup.accelerator);

  // Module-specific bottom info
  let moduleInfo = '';
  if (tab === 'metaAds' && startup.metaAds) {
    const ma = startup.metaAds;
    moduleInfo = `
      <div class="card-module-info">
        <div class="module-badge">
          <span>${ma.activeAds} active ads</span>
          <span class="spend-tier ${spendTierClass(ma.spendTier)}">${spendTierIcon(ma.spendTier)} ${ma.spendTier} spend</span>
        </div>
        <span style="font-size:11px;color:var(--text-muted)">Since ${ma.oldestAdDate}</span>
      </div>`;
  } else if (tab === 'funding' && startup.funding) {
    const f = startup.funding;
    const invStr = f.investors.slice(0, 2).map(i => `<span class="investor-tag">${i}</span>`).join('');
    moduleInfo = `
      <div class="card-module-info">
        <div>
          <div style="font-size:13px;font-weight:700;color:var(--text-primary)">${f.total}</div>
          <div style="font-size:11px;color:var(--text-muted)">${f.lastRound} · ${f.lastRoundDate}</div>
        </div>
        <div class="card-investors">${invStr}</div>
      </div>`;
  } else if (tab === 'accelerator' && accel) {
    moduleInfo = `
      <div class="card-module-info">
        <span class="accel-badge" style="background:${accel.color}">${accel.logo} ${accel.name}</span>
        <span style="font-size:11px;color:var(--text-muted)">${startup.cohort}</span>
      </div>`;
  }

  const foundersHtml = startup.founders.slice(0, 2).map(f => `
    <div class="founder-item">
      <span class="founder-name">${f.name}</span>
      <span class="founder-sep">·</span>
      <span class="founder-bg">${f.background}</span>
    </div>`).join('');

  const hq = startup.hq ? `<span class="card-footer-item">📍 ${startup.hq}</span>` : '';
  const founded = `<span class="card-footer-item">Est. ${startup.founded}</span>`;

  return `
    <div class="startup-card" style="--card-accent:${sector.color}" onclick="openModal(${startup.id})">
      <div class="card-header">
        <div class="card-brand">
          <div class="brand-logo" style="background:${startup.logoColor}">${startup.logoInitials}</div>
          <div class="brand-info">
            <div class="brand-name">${startup.name}</div>
            <div class="brand-tagline">${startup.tagline}</div>
          </div>
        </div>
        <div class="card-badges">
          <span class="badge badge-sector" style="color:${sector.color};background:${sector.bg};border-color:${sector.color}30">${sector.label}</span>
          <span class="badge badge-stage ${stageClass}">${startup.stage}</span>
        </div>
      </div>

      <div class="card-founders">${foundersHtml}</div>

      <div class="card-metrics">
        <div class="metric-cell">
          <div class="metric-value">${startup.metrics.arr || '—'}</div>
          <div class="metric-label">ARR</div>
        </div>
        <div class="metric-cell">
          <div class="metric-value">${startup.metrics.repeatRate || '—'}</div>
          <div class="metric-label">Repeat</div>
        </div>
        <div class="metric-cell">
          <div class="metric-value">${startup.metrics.grossMargin || '—'}</div>
          <div class="metric-label">GM%</div>
        </div>
      </div>

      <div class="card-diff">${startup.differentiation}</div>

      ${moduleInfo}

      <div class="card-footer">
        <div style="display:flex;gap:10px">${hq}${founded}</div>
        <button class="view-btn" onclick="event.stopPropagation();openModal(${startup.id})">View Details →</button>
      </div>
    </div>`;
}

/* ── RENDER GRID ───────────────────────────────────────────── */
function renderGrid(tab) {
  const source = STARTUPS_BY_MODULE[tab] || [];
  const filtered = filterStartups(source);
  const sorted   = sortStartups(filtered, tab);

  const grid  = document.getElementById(`grid-${tab}`);
  const empty = document.getElementById(`empty-${tab}`);
  const count = document.getElementById(`count-${tab}`);

  if (sorted.length === 0) {
    grid.innerHTML = '';
    empty.style.display = 'block';
  } else {
    grid.innerHTML = sorted.map(s => renderCard(s, tab)).join('');
    empty.style.display = 'none';
  }

  if (count) count.textContent = sorted.length;
}

function renderAll() {
  renderGrid('metaAds');
  renderGrid('funding');
  renderGrid('accelerator');
  updateStats();
}

function updateStats() {
  document.getElementById('stat-total').textContent     = STARTUPS.length;
  document.getElementById('stat-meta').textContent      = filterStartups(STARTUPS_BY_MODULE.metaAds).length;
  document.getElementById('stat-funding').textContent   = filterStartups(STARTUPS_BY_MODULE.funding).length;
  document.getElementById('stat-cohorts').textContent   = filterStartups(STARTUPS_BY_MODULE.accelerator).length;
}

/* ── MODAL ─────────────────────────────────────────────────── */
function openModal(id) {
  const s = STARTUPS.find(x => x.id === id);
  if (!s) return;
  const sector = SECTORS[s.sector] || SECTORS.all;
  const accel  = getAccelerator(s.accelerator);
  const stageClass = stageBadgeClass(s.stage);

  const foundersHtml = s.founders.map(f => `
    <div class="modal-founder">
      <div class="founder-avatar">${initials(f.name)}</div>
      <div>
        <div class="modal-founder-name">${f.name}</div>
        <div class="modal-founder-role">${f.role}</div>
        <div class="modal-founder-bg">${f.background}</div>
      </div>
    </div>`).join('');

  const metricsHtml = Object.entries({
    'ARR':               s.metrics.arr,
    'Revenue Growth':    s.metrics.revenueGrowth,
    'Repeat Rate':       s.metrics.repeatRate,
    'Gross Margin':      s.metrics.grossMargin,
    'Avg Order Value':   s.metrics.avgOrderValue,
    'Inventory Turns':   s.metrics.inventoryTurns,
    'Unit Economics':    s.metrics.unitEconomics,
    'PAT / Profitability': s.metrics.pat,
    'Channels':          s.metrics.channels,
    'SKUs':              s.metrics.skus ? `${s.metrics.skus}` : null,
  }).filter(([,v]) => v).map(([label, value]) => `
    <div class="modal-metric">
      <div class="modal-metric-value">${value}</div>
      <div class="modal-metric-label">${label}</div>
    </div>`).join('');

  const metaAdsSection = s.metaAds ? `
    <div class="modal-section">
      <div class="modal-section-title">📱 Meta Ads Activity</div>
      <div class="meta-ads-detail">
        <div class="detail-item">
          <div class="detail-value">${s.metaAds.activeAds}</div>
          <div class="detail-label">Active Ads</div>
        </div>
        <div class="detail-item">
          <div class="detail-value">${s.metaAds.spendTier}</div>
          <div class="detail-label">Spend Tier</div>
        </div>
        <div class="detail-item">
          <div class="detail-value">${s.metaAds.spendEstimate}</div>
          <div class="detail-label">Est. Monthly Spend</div>
        </div>
        <div class="detail-item">
          <div class="detail-value">${s.metaAds.oldestAdDate}</div>
          <div class="detail-label">Running Since</div>
        </div>
        <div class="detail-item">
          <div class="detail-value">${s.metaAds.primaryCreative}</div>
          <div class="detail-label">Creative Type</div>
        </div>
      </div>
      <a class="modal-link" href="${s.metaAds.adLibraryUrl}" target="_blank" rel="noopener">
        🔗 View in Meta Ad Library
      </a>
    </div>` : '';

  const fundingSection = `
    <div class="modal-section">
      <div class="modal-section-title">💰 Funding</div>
      <div class="funding-detail">
        <div class="detail-item">
          <div class="detail-value">${s.funding.total}</div>
          <div class="detail-label">Total Raised</div>
        </div>
        <div class="detail-item">
          <div class="detail-value">${s.funding.lastRound}</div>
          <div class="detail-label">Stage</div>
        </div>
        <div class="detail-item">
          <div class="detail-value">${s.funding.lastRoundDate || '—'}</div>
          <div class="detail-label">Last Round</div>
        </div>
        <div class="detail-item">
          <div class="detail-value">${s.funding.valuation || '—'}</div>
          <div class="detail-label">Valuation</div>
        </div>
      </div>
      <div style="margin-top:10px;display:flex;flex-wrap:wrap;gap:6px">
        ${s.funding.investors.map(i => `<span class="investor-tag" style="font-size:12px;padding:4px 10px">${i}</span>`).join('')}
      </div>
    </div>`;

  const accelSection = accel ? `
    <div class="modal-section">
      <div class="modal-section-title">🚀 Accelerator</div>
      <div style="display:flex;align-items:center;gap:10px;flex-wrap:wrap">
        <span class="accel-badge" style="background:${accel.color};font-size:13px;padding:6px 14px">${accel.logo} ${accel.name}</span>
        <span style="font-size:13px;color:var(--text-secondary)">${s.cohort}</span>
      </div>
    </div>` : '';

  const mentionsHtml = s.mentions && s.mentions.length
    ? `<div class="modal-section">
        <div class="modal-section-title">📰 Press Mentions</div>
        <div class="mentions-list">
          ${s.mentions.map(m => `<span class="mention-tag">${m}</span>`).join('')}
        </div>
       </div>` : '';

  const tagsHtml = s.tags && s.tags.length
    ? `<div class="modal-section">
        <div class="modal-section-title">🏷 Tags</div>
        <div class="tags-list">
          ${s.tags.map(t => `<span class="tag-chip">${t}</span>`).join('')}
        </div>
       </div>` : '';

  document.getElementById('modal-content').innerHTML = `
    <div class="modal-hero">
      <div class="modal-logo" style="background:${s.logoColor}">${s.logoInitials}</div>
      <div class="modal-brand-info">
        <div class="modal-brand-name">${s.name}</div>
        <div class="modal-tagline">${s.tagline}</div>
        <div class="modal-meta">
          <span class="badge badge-sector" style="color:${sector.color};background:${sector.bg};border-color:${sector.color}40;border:1px solid">${sector.label}</span>
          <span class="badge badge-stage ${stageClass}">${s.stage}</span>
          ${s.hq ? `<span style="font-size:12px;color:var(--text-muted)">📍 ${s.hq}</span>` : ''}
          <span style="font-size:12px;color:var(--text-muted)">Est. ${s.founded}</span>
          ${s.website ? `<a href="https://${s.website}" target="_blank" rel="noopener" style="font-size:12px;color:var(--accent);text-decoration:none">🌐 ${s.website}</a>` : ''}
        </div>
      </div>
    </div>

    <div class="modal-section">
      <div class="modal-section-title">👥 Founders</div>
      <div class="modal-founders-list">${foundersHtml}</div>
    </div>

    <div class="modal-section">
      <div class="modal-section-title">💡 Differentiation</div>
      <p class="modal-text">${s.differentiation}</p>
    </div>

    <div class="modal-section">
      <div class="modal-section-title">📊 Key Metrics</div>
      <div class="modal-grid">${metricsHtml}</div>
      ${s.metrics.channels ? `<p style="font-size:12px;color:var(--text-muted);margin-top:8px">Channels: ${s.metrics.channels}</p>` : ''}
    </div>

    ${s.pricePoint ? `
    <div class="modal-section">
      <div class="modal-section-title">💲 Price Point</div>
      <p class="modal-text" style="font-size:16px;font-weight:700;color:var(--text-primary)">${s.pricePoint}</p>
    </div>` : ''}

    <div class="modal-section">
      <div class="modal-section-title">📈 Traction</div>
      <p class="modal-text">${s.traction}</p>
    </div>

    ${metaAdsSection}
    ${fundingSection}
    ${accelSection}
    ${mentionsHtml}
    ${tagsHtml}
  `;

  document.getElementById('modal-overlay').classList.add('open');
  document.body.style.overflow = 'hidden';
}

function closeModal() {
  document.getElementById('modal-overlay').classList.remove('open');
  document.body.style.overflow = '';
}

/* ── TABS ──────────────────────────────────────────────────── */
function switchTab(tab) {
  state.activeTab = tab;
  document.querySelectorAll('.tab').forEach(el => {
    el.classList.toggle('active', el.dataset.tab === tab);
  });
  document.querySelectorAll('.tab-panel').forEach(el => {
    el.classList.toggle('active', el.id === `panel-${tab}`);
  });
}

/* ── INIT & EVENTS ─────────────────────────────────────────── */
document.addEventListener('DOMContentLoaded', () => {
  // Tabs
  document.querySelectorAll('.tab').forEach(btn => {
    btn.addEventListener('click', () => switchTab(btn.dataset.tab));
  });

  // Filters
  document.getElementById('sector-filter').addEventListener('change', e => {
    state.sector = e.target.value;
    renderAll();
  });

  document.getElementById('stage-filter').addEventListener('change', e => {
    state.stage = e.target.value;
    renderAll();
  });

  // Search
  const searchInput = document.getElementById('search-input');
  const searchClear = document.getElementById('search-clear');

  searchInput.addEventListener('input', e => {
    state.search = e.target.value;
    searchClear.style.display = state.search ? 'block' : 'none';
    renderAll();
  });

  searchClear.addEventListener('click', () => {
    searchInput.value = '';
    state.search = '';
    searchClear.style.display = 'none';
    renderAll();
  });

  // Sort selects
  ['metaAds', 'funding', 'accelerator'].forEach(tab => {
    const el = document.getElementById(`sort-${tab}`);
    if (el) {
      el.addEventListener('change', e => {
        state.sort[tab] = e.target.value;
        renderGrid(tab);
      });
    }
  });

  // Modal close
  document.getElementById('modal-close').addEventListener('click', closeModal);
  document.getElementById('modal-overlay').addEventListener('click', e => {
    if (e.target === document.getElementById('modal-overlay')) closeModal();
  });
  document.addEventListener('keydown', e => { if (e.key === 'Escape') closeModal(); });

  // Dark mode
  const themeToggle = document.getElementById('theme-toggle');
  const themeIcon   = document.getElementById('theme-icon');
  const savedTheme  = localStorage.getItem('deal-radar-theme') || 'light';
  document.documentElement.setAttribute('data-theme', savedTheme);
  themeIcon.textContent = savedTheme === 'dark' ? '☀️' : '🌙';

  themeToggle.addEventListener('click', () => {
    const current = document.documentElement.getAttribute('data-theme');
    const next = current === 'dark' ? 'light' : 'dark';
    document.documentElement.setAttribute('data-theme', next);
    themeIcon.textContent = next === 'dark' ? '☀️' : '🌙';
    localStorage.setItem('deal-radar-theme', next);
  });

  // Initial render
  renderAll();
});
